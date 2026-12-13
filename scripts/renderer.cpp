// Crossfall's GPU compositor and ambient visibility baker. Freestanding C++17.
// Shader source lives with the frame graph. The only imports are the browser's
// commands for allocating targets, submitting geometry and drawing a triangle.
#define API(n) extern "C" __attribute__((export_name(#n)))
#define IMPORT(n) extern "C" __attribute__((import_module("gpu"), import_name(#n)))
IMPORT(target) void target(int id, int w, int h, int depth, int samples);
IMPORT(geometry) void geometry(int output, int foreground);
IMPORT(pass) void pass(int program, int output, int a, int b, int c, int d, float param, float exposure);
using byte = unsigned char;

namespace volume {
// Storage is XZY. A probe covers a third of a metre along each axis.
constexpr int X=144,Z=192,Y=36,P=X*Z,N=P*Y;
static byte field[N*2], occ[N], tmp[N];
inline int clamp(int v,int n){return v<0 ? 0 : v>n ? n : v;}
API(clear) void clear(){
  for(int i=0;i<N;++i) occ[i]=0;
}
API(solid) void solid(float x0,float y0,float z0,float x1,float y1,float z1){
  const int a=clamp(int(x0*3+X/2+.28f),X),b=clamp(int(x1*3+X/2+.72f),X);
  const int c=clamp(int(z0*3+Z/2+.28f),Z),d=clamp(int(z1*3+Z/2+.72f),Z);
  const int h=clamp(int(y1*3+.72f),Y);
  for(int y=clamp(int(y0*3+.28f),Y);y<h;y++)
    for(int z=c;z<d;z++)
      for(int x=a;x<b;x++) occ[y*P+z*X+x]=255;
}
template<int stride,int count,int radius>
void blur(const byte *src,byte *dst){
  constexpr int width=radius*2+1;
  for(int base=0;base<N;base+=stride*count){
    for(int j=base;j<base+stride;++j){
      int sum=0;
      for(int k=0;k<=radius;k++) sum+=src[j+k*stride];
      for(int i=0;i<count;++i){
        dst[j+i*stride]=byte((sum+radius)/width);
        if(i>=radius)sum-=src[j+(i-radius)*stride];
        if(i+radius+1<count)sum+=src[j+(i+radius+1)*stride];
      }
    }
  }
}
API(bake) byte* bake(){
  // Light propagates down through a widening cone. Solids absorb skylight.
  // A component returns at every step to model indirect diffuse bounce.
  for(int y=Y-1;y>=0;y--){
    for(int z=0;z<Z;z++){
      for(int x=0;x<X;x++){
        const int i=y*P+z*X+x,t=i+P;
        int cover=0;
        if(y<Y-1 && x>0 && x<X-1 && z>0 && z<Z-1)
          cover=(tmp[t]*4+tmp[t+1]+tmp[t-1]+tmp[t-X]+tmp[t+X])*29/256;
        tmp[i]=occ[i]?255:byte(cover);
        field[i*2+1]=byte(cover);
      }
    }
  }
  // Two spatial scales of occlusion, at fixed cost per voxel.
  blur<1,X,1>(occ,tmp);
  blur<X,Z,1>(tmp,occ);
  blur<P,Y,1>(occ,tmp);
  for(int i=0;i<N;++i) field[i*2]=tmp[i];
  blur<1,X,4>(tmp,occ);
  blur<X,Z,4>(occ,tmp);
  blur<P,Y,3>(tmp,occ);
  for(int i=0;i<N;++i) field[i*2]=byte((field[i*2]*3+occ[i]*2)/5);
  return field;
}
}

// Close-up surface occupancy, independent of the much coarser arena field.
// Rasterise the actual model triangles in object space, so the contact shadows
// remain stable during camera motion. Reuse the baking scratch buffers.
namespace closeup {
constexpr int X=96,Y=96,Z=192,N=X*Y*Z,Capacity=8192;
struct V {
  float x,y,z;
  V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
  V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
  V operator*(float a)const{return {x*a,y*a,z*a};}
  float length()const{return __builtin_sqrtf(x*x+y*y+z*z);}
};
static V tris[Capacity*3];
static byte mask[N];
API(model_begin) V* model_begin(){
  for(int i=0;i<N;i++)mask[i]=0;
  return tris;
}
inline V grid(V p){return p*200.f+V{65.f,44.f,136.f};}
inline int steps(V v){
  const float n=v.length()*1.37f;
  return n<320.f?int(n)+1:320;
}
API(model_add) byte* model_add(int count){
  if(count<0||count>Capacity)return nullptr;
  for(int i=0;i<count*3;i+=3){
    V a=grid(tris[i]),b=grid(tris[i+1]),c=grid(tris[i+2]);
    V ab=b-a,ac=c-a;
    const int m=steps(ab),n=steps(ac),rows=m>n?m:n;
    for(int j=0;j<=rows;j++){
      float t=float(j)/rows;
      V origin=a+ab*t,span=(ac-ab)*t;
      int cols=steps(span);
      V inc=span*(1.f/cols);
      for(int k=0;k<=cols;k++){
        V p=origin+inc*float(k);
        if(p.x>=0&&p.x<X&&p.y>=0&&p.y<Y&&p.z>=0&&p.z<Z)
          mask[int(p.x)+X*(int(p.y)+Y*int(p.z))]=255;
      }
    }
  }
  return mask;
}

// The hand shader starts with a two-cell footprint. Keep the full grid
// while filling triangles, then average the first usable mip in place.
// We read eight source cells before writing one byte behind the cursor.
API(model_finish) byte* model_finish(){
  constexpr int plane=X*Y;
  int out=0;
  for(int z=0;z<Z;z+=2)for(int y=0;y<Y;y+=2){
    const byte* a=mask+z*plane+y*X;
    const byte* b=a+plane;
    for(int x=0;x<X;x+=2){
      int sum=a[x]+a[x+1]+a[x+X]+a[x+X+1]+b[x]+b[x+1]+b[x+X]+b[x+X+1];
      mask[out++]=byte((sum+4)/8);
    }
  }
  return mask;
}
}

namespace camera {
const char* stages[]={
// Collect highlights in linear space, using four bilinear taps with a soft knee.
R"glsl(
float energy(vec3 c){return max(max(c.r,c.g),c.b);}
vec3 prefilter(vec3 c){
 float y=energy(c);
 float w=smoothstep(gain*.54,gain*1.34,y);
 return min(vec3(5.),c)*w*w;
}
void main(){
 vec2 v=texel*.92;
 vec3 br=prefilter(texture2D(src,uv0+v).rgb)+prefilter(texture2D(src,uv0-v).rgb)
        +prefilter(texture2D(src,uv0+vec2(v.x,-v.y)).rgb)+prefilter(texture2D(src,uv0+vec2(-v.x,v.y)).rgb);
 gl_FragColor=vec4(br*.25,1.);
}
)glsl",
// A separable soft glow around practical lamps and sunlit surfaces.
R"glsl(
void main(){
 vec2 v=vec2(param,1.-param)*texel*1.63;
 vec3 b=texture2D(src,uv0).rgb*.227027;
 b+=.316216*(texture2D(src,uv0+v*1.384615).rgb+texture2D(src,uv0-v*1.384615).rgb);
 b+=.070270*(texture2D(src,uv0+v*3.230769).rgb+texture2D(src,uv0-v*3.230769).rgb);
 gl_FragColor=vec4(b,1.);
}
)glsl",
// Two horizontal convolution stages. A highlight has to survive the depth
// test in the world pass to produce a streak. Falloff depends on image width.
R"glsl(
void main(){
 vec2 v=vec2(param*texel.x,0.);
 vec3 col=texture2D(src,uv0).rgb*.22;
 for(int i=1;i<=5;i++){
    vec2 ds=v*float(i);
    vec3 a=texture2D(src,uv0+ds).rgb, b=texture2D(src,uv0-ds).rgb;
    float f=1.-float(i)/6.;
    if(param<2.){
      a*=smoothstep(.38,1.14,max(max(a.r,a.g),a.b));
      b*=smoothstep(.38,1.14,max(max(b.r,b.g),b.b));
    }
    col+=(a+b)*f*.156;
 }
 gl_FragColor=vec4(col,1.);
}
)glsl",
// Linear composite with edge-aware resolve, film shoulder, and off-axis ghosting.
R"glsl(
// Transient water beads refract a small patch of the image. Only the outside
// of the frame is affected, and a sheltered camera sheds water over time.
uniform vec2 rain;
uniform sampler2D mediumTex, sceneZ;
uniform float fogLight;
uniform vec2 mediumPixel;
// Joint bilateral reconstruction. Medium alpha is the length along the
// viewing axis, in metres. Reject the far background at foreground edges.
float eyeDepth(float z){return .045/(1.-z*(1.-.045/160.));}
vec3 inscatter(float z) {
  if(z<.004)return vec3(0.);
  float metres=min(eyeDepth(z),42.);
  vec2 p=uv0/mediumPixel-.5;
  vec2 a=(floor(p)+.5)*mediumPixel;
  vec2 f=fract(p);
  vec3 rgb=vec3(0.);
  float denom=.006;
  for(int j=0;j<4;j++){
    vec2 d=vec2(float(j%2),float(j/2));
    vec4 s=texture2D(mediumTex,a+mediumPixel*d);
    vec2 filterW=mix(1.-f,f,d);
    float t=(metres-s.a)/(.17+metres*.089);
    float w=(filterW.x*filterW.y+.075)/(1.+t*t);
    if(s.a<.02)w=0.;
    rgb+=s.rgb*w;
    denom+=w;
  }
  return rgb/denom;
}
vec3 bead(vec2 uv,float zoom,float t){
 vec2 p=uv*zoom*vec2(texel.y/texel.x,1.);
 vec2 cell=floor(p);
 vec3 seed=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
 seed+=dot(seed,seed.yzx+19.19);
 seed=fract((seed.xxy+seed.yzz)*seed.zyx);
 float age=fract(seed.z+t*(.153+.202*seed.x));
 float size=.052+.087*seed.y;
 vec2 q=fract(p)-(.22+.56*seed.xy);
 q.y+=.118*age*age;
 q.x+=q.y*(.21*seed.x-.1);
 q.y*=.94-.29*age;
 float d=length(q)/size;
 float fade=smoothstep(0.,.09,age)*(1.-smoothstep(.37,.97,age));
 return vec3(q/size,(1.-smoothstep(.5,1.24,d))*fade*step(.48,seed.z));
}
float luma(vec3 v){return dot(v,vec3(.2126,.7152,.0722));}
vec3 film(vec3 c){
 c=max(vec3(0.),c);
 vec3 a=c*(2.21*c+.23);
 vec3 b=c*(2.16*c+.93)+.163;
 return mix(c/(1.+c*.84),a/b,.65);
}
void main(){
 vec2 q=uv0-.5;
 float r2=dot(q,q);
 vec3 m=texture2D(src,uv0).rgb;
 vec3 l=texture2D(src,uv0-vec2(texel.x,0.)).rgb,r=texture2D(src,uv0+vec2(texel.x,0.)).rgb;
 vec3 u=texture2D(src,uv0+vec2(0.,texel.y)).rgb,d=texture2D(src,uv0-vec2(0.,texel.y)).rgb;
 vec3 mean=(l+r+u+d)*.25;
 // Judge contrast against local brightness, so a dark rail still resolves
 // in shade. Reuse the four existing samples for the range and tangent.
 vec4 y4=vec4(luma(l),luma(r),luma(d),luma(u));
 float y0=luma(m);
 float hi=max(y0,max(max(y4.x,y4.y),max(y4.z,y4.w)));
 float lo=min(y0,min(min(y4.x,y4.y),min(y4.z,y4.w)));
 float span=hi-lo;
 float t=smoothstep(.013+hi*.16,.039+hi*.56,span);
 vec2 gradient=y4.xz-y4.yw;
 float edge=dot(gradient,gradient);
 vec3 color=m+.23*(m-mean);
 if(t>.01){
   vec2 v=vec2(gradient.y,-gradient.x)*inversesqrt(.00003+edge)*texel*.72;
   vec3 blend=.5*(texture2D(src,uv0-v).rgb+texture2D(src,uv0+v).rgb);
   // Limit sharpening on isolated subpixel highlights even when opposing
   // neighbours cancel out the gradient. Keep longer, coherent strokes.
   float isolated=abs(y0-dot(y4,vec4(.25)))/(span+.001);
   float weight=smoothstep(.32,.77,isolated);
   vec3 resolved=mix(m,blend,.6)+(m-mean)*mix(.08,-.19,weight);
   color=mix(color,resolved,t);
 }
 vec3 glow=texture2D(aux1,uv0).rgb;
 vec3 flare=texture2D(aux2,uv0).rgb;
 vec3 core=texture2D(aux3,uv0).rgb;
 vec3 ghost=texture2D(aux1,.5-q*.88).rgb;
 color+=glow*.105+param*(vec3(.24,.47,.81)*flare+vec3(.12,.18,.24)*core);
 color+=ghost*vec3(.018,.044,.038)*param*smoothstep(.005,.15,r2);
 // A second internal reflection has a different focal plane. Split only
 // its highlights so fine world detail and the HUD stay in registration.
 vec2 reflection=.5-q*.58;
 vec2 split=q*.026;
 vec3 fringe=vec3(texture2D(aux1,reflection-split).r,
                  texture2D(aux1,reflection).g,
                  texture2D(aux1,reflection+split).b);
 color+=max(fringe-.16,vec3(0.))*param*vec3(.105,.042,.011)*smoothstep(.006,.16,r2);
 if(rain.y>.002&&r2>.069){
   vec3 drop=bead(uv0,10.,rain.x);
   vec3 fine=bead(uv0+vec2(2.3,1.7),23.,rain.x*.72);
   if(fine.z>drop.z)drop=fine;
   float wet=rain.y*drop.z*smoothstep(.069,.21,r2);
   if(wet>.001){
     vec2 bent=uv0-vec2(texel.x/texel.y,1.)*drop.xy*.024;
     vec3 through=texture2D(src,bent).rgb;
     float rim=smoothstep(.34,1.,length(drop.xy));
     float spot=max(0.,dot(drop.xy,vec2(-.57,.82)));
     vec3 flash=texture2D(aux1,bent).rgb+vec3(.088,.139,.18);
     color=mix(color,through*(1.-.39*rim)+flash*(.079+spot*spot*1.23),.71*wet);
   }
 }
 if(fogLight>.0){
   vec3 haze=inscatter(texture2D(sceneZ,uv0).r);
   color=color*exp(-haze*.73)+haze;
 }
 color*=gain*(1.02-.45*r2);
 vec3 mapped=film(color);
 float y=luma(mapped);
 mapped=mix(vec3(y),mapped,1.115);
 mapped=mix(mapped,mapped*mapped*(3.-2.*mapped),.122);
 mapped+=vec3(.0003,.002,.005)*(1.-smoothstep(.04,.21,y));
 mapped*=vec3(1.025,1.,.976);
 // Dither after the display transform, at sub-code-value amplitude.
 gl_FragColor=vec4(clamp(mapped,0.,1.),1.);
 #include <colorspace_fragment>
 gl_FragColor.rgb+=(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.;
}
)glsl",
// Single scattering along each camera ray. Reuse the sun's depth atlas,
// including alpha-tested canopy and the latticework of the skylights.
R"glsl(
uniform sampler2D sceneZ;
uniform highp sampler2DShadow canopy;
uniform mat4 cameraToLight;
uniform mat4 eyeInverse;
uniform vec3 sunlight;
uniform vec3 sunInEye;
void main(){
  float z=texture2D(sceneZ,uv0).r;
  if(z<.004){gl_FragColor=vec4(0.);return;}
  float depth=min(42.,.045/(1.-z*(1.-.045/160.)));
  vec3 ray=(eyeInverse*vec4(2.*uv0-1.,1.,1.)).xyz;
  vec3 dir=normalize(ray);
  float distanceInAir=min(depth*length(ray),34.);
  vec3 start=cameraToLight[3].xyz;
  vec3 delta=mat3(cameraToLight)*dir*distanceInAir;
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float sum=0.;
  for(int i=0;i<32;i++){
    float t=(float(i)+jitter)/32.;
    vec3 pt=start+t*delta;
    float lit=texture(canopy,pt);
    float inside=1.-smoothstep(.45,.495,max(abs(pt.x-.5),abs(pt.y-.5)));
    sum+=inside*lit*(1.-.47*t);
  }
  float mu=max(0.,dot(dir,sunInEye));
  float phase=.34+.79*mu*mu+2.26*pow(mu,13.);
  vec3 light=sunlight*sum*(phase*distanceInAir/32.);
  gl_FragColor=vec4(light,depth);
}
)glsl"
};
API(shader) const char* shader(int i){return i>=0 && i<5 ? stages[i] : nullptr;}
enum Buffer{Display,World,Bright,Temp,Glow,Line,Wing,Medium};
API(frame) void frame(int width,int height,int mode,int district,int foreground,float intensity){
  if(!mode||district<0||district>=5||width<=0||height<=0){geometry(Display,foreground);return;}
  int q=mode==1?5:4;
  int w=(width+q-1)/q,h=(height+q-1)/q;
  const bool scattering=mode>=2&&(district==1||district==2||district==4);
  target(World,width,height,scattering?2:1,mode>=3?2:0);
  target(Bright,w,h,0,0);target(Temp,w/2+1,h/2+1,0,0);target(Glow,w/2+1,h/2+1,0,0);
  target(Line,w,h,0,0);target(Wing,w,h,0,0);
  geometry(World,foreground);
  if(scattering) {
    int r=mode==3?2:3;
    target(Medium,(width+r-1)/r,(height+r-1)/r,0,0);
    pass(4,Medium,World,0,0,0,0,1);
  }
  const bool night=district==3;
  pass(0,Bright,World,0,0,0,0,night?.84f:1.19f);
  pass(1,Temp,Bright,0,0,0,1,1);
  pass(1,Glow,Temp,0,0,0,0,1);
  pass(2,Line,Bright,0,0,0,1.5f,1);
  pass(2,Wing,Line,0,0,0,w/39.f,1);
  const float gains[]={1.16f,1.15f,1.15f,1.13f,1.11f};
  pass(3,Display,World,Glow,Wing,Line,intensity*(night?1.08f:.51f),gains[district]);
}
}
