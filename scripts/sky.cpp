// Crossfall sky baker. Produces a 360 degree by 90 degree upper hemisphere.
// Build with clang++ -std=c++17 -O3 -ffast-math scripts/sky.cpp -o sky
// Run ./sky 4096 > sky.bmp and encode as a high quality JPEG.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <thread>
#include <vector>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
 V operator*(float s) const {return {x*s,y*s,z*s};}
 float dot(V b) const {return x*b.x+y*b.y+z*b.z;}
 V unit()const{return *this*(1.f/sqrtf(dot(*this)));}
};
const V sun=V{-28,37,-17}.unit();
const float pi=3.14159265f;
float sat(float x){return clamp(x,0.f,1.f);}
float ease(float x){return x*x*(3.f-2.f*x);}
float smooth(float a,float b,float t){return ease(sat((t-a)/(b-a)));}
float lerpf(float a,float b,float t){return a+(b-a)*t;}
V mix(V a,V b,float t){return a*(1-t)+b*t;}
float lattice[128*128*128];
float N(V v){
 float i=floorf(v.x),j=floorf(v.y),k=floorf(v.z);
 float x=ease(v.x-i),y=ease(v.y-j),z=ease(v.z-k);
 int a=int(i)&127,b=(a+1)&127,c=(int(j)&127)<<7,d=(c+128)&16256;
 auto plane=[&](int z){auto p=lattice+((z&127)<<14);
  return lerpf(lerpf(p[a+c],p[b+c],x),lerpf(p[a+d],p[b+d],x),y);};
 return lerpf(plane(int(k)),plane(int(k)+1),z);
}
float fractal(V v,int count){
 float sum=0,a=.52f;
 for(int i=0;i<count;i++){
  sum+=(N(v)-.5f)*a;
  v={1.62f*v.x+1.24f*v.z+7,2.07f*v.y+53,1.62f*v.z-1.24f*v.x-17};
  a*=.545f;
 }
 return sum;
}
float density(V v,int n){
 float h=v.y-1.12f;
 if(h<0||h>1.13f)return 0;
 V q={v.x*.91f+17.4f,1.48f*v.y+6.71f,v.z*.91f+9.3f};
 float s=N({q.x*.45f,3.71f,q.z*.45f});
 float core=.087f+(s-.5f)*.49f-.27f*h-.145f*h*h-.162f*expf(-h*14);
 float shape=core+fractal(q,n)+.124f*(N(q*10.f)-.5f)+.07f*(N(q*24.f)-.5f);
 return smooth(.0f,.182f,shape)*smooth(0,.11f,h)*smooth(1.13f,.81f,h);
}
V render(V d,float jitter){
 float mu=max(0.f,d.dot(sun)),h=d.y;
 V blue=mix({.85,.88,.91},{.155,.375,.646},powf(sat(h),.56f));
 blue=blue+V{1,.84,.63}*(.21f*powf(mu,5)+.24f*powf(mu,19));
 // Thin cirrus, high above the cumuliform layer.
 V st=d*(2.4f/(.17f+h));
 st.x*=.5f;st.z*=2.8f;
 float cirrus=smooth(.035f,.29f,fractal(st,7))*.37f;
 blue=mix(blue,{.96,.96,1},cirrus);
 float transmission=1;
 V result={0,0,0};
 float step=.014f+.014f*powf(1-h,3.f);
 float t=(1.12f+jitter*step)/max(h,.024f);
 for(int i=0;i<106&&transmission>.004f;i++,t+=step/max(h,.024f)){
  V p=d*t;
  if(p.y>2.25||t>24)break;
  float v=density(p,7);
  if(v<.001f)continue;
  float optical=0,dist=.022f;
  for(int j=0;j<7;j++){
   optical+=density(p+sun*dist,5)*dist*.68f;
   dist=dist*1.67f+.008f;
  }
  float lighting=.54f*expf(-optical*8)+.46f*expf(-optical*2.8f);
  float a=1-expf(-v*step*14.f/max(.12f,h));
  float elevation=smooth(1.07f,1.93f,p.y);
  V shade=mix({.433,.516,.663},{.61,.68,.78},elevation);
  V direct={.62,.565,.48};
  V lit=shade+direct*(lighting*(.95f+.45f*powf(mu,12.f)));
  lit=mix(lit,blue,smooth(4,21,t)*.95f);
  result=result+lit*(a*transmission);
  transmission*=1-a;
 }
 result=result+blue*transmission;
 result=result+V{1,.91,.65}*((.048f+transmission)*(.59f*powf(mu,65)+.55f*powf(mu,612)+1.7f*powf(mu,17500)));
 return mix({.92,.91,.855},result,smooth(.01f,.25f,h));
}
void U(int x){fwrite(&x,4,1,stdout);}
int main(int argc,char**argv){
 unsigned seed=14981;
 for(auto &x:lattice){seed=seed*1664525u+1013904223u;x=(seed>>8)/16777216.f;}
 int w=argc>1?atoi(argv[1]):2048,h=w/4;
 if(w<32||w%4!=0||w>8192)return 1;
 vector<uint8_t> pixels(w*h*3);
 auto rows=[&](int t){
 for(int y=t;y<h;y+=4)for(int x=0;x<w;x++){
  float u=((x+.5f)/w-.5f)*2*pi,v=((y+.5f)/h)*pi*.5f;
  V dir={sinf(u)*cosf(v),sinf(v),-cosf(u)*cosf(v)};
  V c=render(dir,lattice[(x*1777+y*1307)&2097151]);
  auto p=&pixels[(x+y*w)*3];
  p[0]=roundf(255*sat(c.z));p[1]=roundf(255*sat(c.y));p[2]=roundf(255*sat(c.x));
 }};
 thread a(rows,0),b(rows,1),c(rows,2);rows(3);
 a.join();b.join();c.join();
 fwrite("BM",2,1,stdout);U(54+w*h*3);U(0);U(54);U(40);U(w);U(h);
 U(24*65536+1);U(0);U(w*h*3);U(0);U(0);U(0);U(0);
 fwrite(pixels.data(),1,pixels.size(),stdout);
}
