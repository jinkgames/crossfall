// Use the same simulation routines as the game, with rendering and audio stubbed out.
import * as T from 'three'
import * as race from '../race.js'
import { weapons } from '../armory.js'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
let dummy = new Proxy(() => dummy, {
  get: (f, k) => (k === 'canvas' ? {} : k == 'createImageData' ? () => ({ data: [] }) : dummy),
})
global.document = { createElement: () => ({ getContext: dummy }) }
const { world, vec } = await import('../world.js')
const { pathDistance } = await import('../grove.js')
const { soldier, pose } = await import('../models.js')
const src = readFileSync('game.js', 'utf8')
const test = new Function(
  'world',
  'vec',
  'T',
  'assert',
  'soldier',
  'pose',
  'pathDistance',
  'race',
  'weapons',
  `
let controller={active:false},scene=new T.Scene(),room=null,party=null,story=null,mapID,atBase=()=>me.p.z>18,roaming=false,gunGame=false,raceStarts,S={size:5,diff:1,kills:0,wins:0},people=[],me,focus,streaks=[],feed=[],side=[0,0],round=0,time,phase,modal='',money=800,owned,slot,primary=2,ammo,stock,perk=[0,0],shopTime,bonus,winTimer,info,hintT,recoil,reload,disp,sprint,aim,hit,injury,delay,jumpT,watch,matchKills,headshot,over,notice,noticeT,blocks,keys={},fire=false,ads=false,joyX=0,joyY=0,spy=false,mouseKick=0,queued=false,mobile=false
let fx=new Proxy({},{get:(obj,k)=>obj[k]??(()=>{})}),$=()=>({hidden:true,classList:{remove(){},toggle(){}}}),save=()=>{}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(x,y,k)=>x+(y-x)*k,sin=Math.sin,cos=Math.cos,PI=Math.PI,rnd=()=>((seed=seed*16807%2147483647)/2147483647);let seed=1248
` +
    src.slice(src.indexOf('let stages ='), src.indexOf('let models')) +
    src.slice(src.indexOf('function doReload()'), src.indexOf('function equip(')) +
    src.slice(src.indexOf('let grid'), src.indexOf('function newAgent')) +
    src.slice(src.indexOf('function nextRound'), src.indexOf('function render()')) +
    `
for(let m of [0,1,2,3,4,5,6,7,8,9,10]){
 mapID=m
 let w=world(new T.Scene(),m)
 blocks=w.blocks;navigation()
 people=Array.from({length:10},(_,i)=>({team:+(i>=5),name:'A'+i,p:vec(),root:{},blob:{},k:0,d:0}))
 me=people[0];side=[0,0];round=0
 for(let x of [0,-10,12,-3,4,-6,-3.8,-6.2,-4.9])for(let sign of [-1,1]){
   for(let z=24.04;z<24.58;z+=.02)assert(!blocks.some(b=>b.min.y<1.8&&overlap(b,x*sign,z*sign,.32)), 'spawn overlap in arena '+m+' at '+x*sign+','+z*sign)
 }
 assert(route(vec(0,0,24.5),0,-24.5).length>0, 'missing route across arena '+m)

 for(let health of [200,500,100]){
  S.health=health;round=0;nextRound()
  assert(people.every(p=>p.hp===health))
  me.hp-=38;me.kit.utility=2;activate();assert.equal(me.hp,health-3)
  activate();assert.equal(me.hp,health-3)
 }
 S.toggleAim=1;requestAim(true);requestAim(false);assert(ads)
 requestAim(true);assert(!ads)
 S.toggleAim=0;requestAim(true);assert(ads);requestAim(false);assert(!ads)
 for(const [index,count] of [[5,3],[8,2],[7,1]]){
  slot=index;queued=true;delay=0
  for(let j=0;j<23;j++){delay-=1/90;player(1/90)}
  assert.equal(ammo[slot],weapons[index].cap-count)
  assert.equal(me.kit.charge,0)
  assert.equal(me.kit.burst,0)
 }
 round=0;nextRound()
 assert.equal(me.kit.used,false)
 if(m===0){
  me.kit.utility=3
  activate()
  assert(!me.kit.used,'a full item should leave the utility ready')
  ammo[slot]=1;const reserve=stock[slot]
  reload=.27;activate()
  assert.equal(ammo[slot],32)
  assert.equal(stock[slot],reserve)
  assert.equal(reload,0)
  ammo[slot]--;activate()
  assert.equal(ammo[slot],31,'one use per round')
  round=0;nextRound()
 }
 const run=(t)=>{for(let i=0;i<Math.round(t*90);i++)player(1/90)}
 keys={ShiftLeft:true};run(.5);assert.equal(me.energy,100)
 if(m<7)assert(w.blocks.some(b=>b.surface==='wood'))
 if(m===2) assert.equal(me.surface,'grass');else if(m<4)assert(w.blocks.some(b=>b.surface==='metal'))
 keys={KeyW:true,ShiftLeft:true};run(1)
 console.log('map',m,'one second sprint',24.5-me.p.z,me.energy)
 assert(Math.abs(me.energy-83)<.01)
 if(m===10){
   me.p.set(0,0,6);run(.2)
   assert.equal(tread(me),'wet')
   me.p.set(-7,0,7);run(.2)
   assert.equal(tread(me),'stone')
 }else if(m===9){
   assert.equal(tread(me),'carpet')
   me.p.set(0,0,5.2);run(.103)
   assert.equal(tread(me),'stone')
   // The two pairs of stairs meet at the same oak reading gallery.
   me.p.set(4.319,0,18.51);run(1.7)
   assert.equal(me.p.y,3.6);assert.equal(me.surface,'wood')
   keys={KeyA:true,ShiftLeft:true}
   me.p.set(18.76,0,-4.716);run(1.67)
   assert.equal(me.p.y,3.6)
   keys={KeyW:true,ShiftLeft:true}
 }else if(m===8){
   // Both raised floors are accessible from ground level without jumping.
   me.p.set(12,0,11.1);run(.828)
   assert.equal(me.p.y,1);assert.equal(me.surface,'wood')
   me.p.set(18.36,0,18.85);run(1.74)
   assert.equal(me.p.y,4.05)
 }else if(m===7){
   // Both levels are passable at the same midscreen crossing.
   me.p.set(9.4,0,18.1);run(1.6)
   assert.equal(me.p.y,3.6);assert.equal(me.surface,'metal')
   me.p.set(0,0,6.4);run(1.7)
   assert(me.p.z < -3 && me.p.y===0);assert.equal(me.surface,'stone')
 }else if(m===6){
   // Climb the gallery, turn east on the landing and follow the parapet north.
   me.p.set(7.5,0,19);run(1.65)
   assert.equal(me.p.y,3.6)
   keys={KeyD:true,ShiftLeft:true};run(1.05)
   keys={KeyW:true,ShiftLeft:true};run(1.36)
   assert(me.p.z<2 && me.p.y===3.6,'lost the upper gallery')
 }else if(m===5){
   // Follow the south steps onto the open canal, then sprint to the gate.
   me.p.set(10.5,0,11);run(1.9)
   assert.equal(me.p.y,4.5)
   keys={KeyD:true,ShiftLeft:true};run(1.6)
   assert(me.p.x>19 && me.p.x<20.5 && me.p.y===4.5,'left aqueduct at the east gate')
 }else{
   me.p.set(m===3?5:m===4?10.5:8,0,m===3?10:9);run(m===3?1.45:1.18);console.log('stairs',me.p.toArray());assert(me.p.y>=2.9)
   me.p.set(18,0,18);run(2.3);console.log('ladder',me.p.toArray());assert(me.p.y>7)
   keys={KeyD:true,ShiftLeft:true};run(1.6)
   assert(me.p.x>19 && me.p.x<20.5 && me.p.y>7,'left arena from service roof on map '+m)
 }
 keys={KeyW:true,ShiftLeft:true}
 me.energy=100;me.vy=0;me.ground=.1;me.p.set(0,0,23);jumpT=.16;run(.4);console.log('jump',me.p.toArray());assert(me.p.y>1)
 if(m===1){
   // The original 60 Hz walk covered 3.884 m in its first second at
   // this spawn. The jump from rest peaked at 1.317 m.
   for(const hz of [120,240,480]){
     round=0;nextRound()
     keys={KeyW:true}
     for(let i=0;i<hz;i++)player(1/hz)
     assert(Math.abs(24.5-me.p.z-3.884)<.005,'first second of walking at '+hz+' Hz')
     round=0;nextRound();keys={};jumpT=.16
     let peak=0
     for(let i=0;i<hz;i++){
       player(1/hz)
       peak=Math.max(peak,me.p.y)
     }
     assert(Math.abs(peak-1.317)<.004&&me.p.y===0,'jump and landing at '+hz+' Hz')
   }
   // Foundry spawn is level concrete. Check the rendered mesh against that floor,
   // including the leg that produces each audible contact while strafing.
   round=0;nextRound()
   Object.assign(me, soldier(scene, false))
   const contacts=[]
   fx.step=(_,pan,surface,foot)=>contacts.push(foot)
   keys={KeyC:true}
   for(let i=0;i<135;i++){
     if(i===45)keys.KeyD=true
     const before=contacts.length
     player(1/90)
     animateActor(me,1/90)
     pose(me,false,blocks)
     if(i===44 || contacts.length>before) {
       const feet=i===44?me.legs:[me.legs[contacts.at(-1)>0?1:0]]
       for(const leg of feet) assert(Math.abs(new T.Box3().setFromObject(leg,true).min.y)<.01,
         'contact should put the sole within 1 cm of the floor')
     }
   }
   assert(contacts.length>=2 && contacts.every((foot,i)=>Math.abs(foot)===1 && foot!==contacts[i-1]))
   delete fx.step
   // Check both soles on the frame that triggers the landing sound.
   let landed=false
   fx.land=()=>{landed=true}
   keys={KeyW:true};jumpT=.16
   for(let i=0;i<90&&!landed;i++){
     player(1/90)
     animateActor(me,1/90)
     pose(me,false,blocks)
   }
   assert(landed)
   for(const leg of me.legs) assert(Math.abs(new T.Box3().setFromObject(leg,true).min.y)<.01,
     'both boots should touch the flat floor on landing')
   delete fx.land
 }
 keys={};round=0
 while(!side.includes(4)&&round<9){
 nextRound()
 for(let i=0;i<8150&&phase=='active';i++)update(1/90)
 console.log('Round',round,side,'duration',Math.round(90-time),'s','bot kills',people.reduce((n,a)=>n+a.k,0))
 }
 assert(side.includes(4))
 if(m===4){
   // On Sunport, a player can wait directly below the west overlook.
   // The last opponent on the deck should find a way to engage them.
   people=[me,people[5]]
   side=[0,0]
   nextRound()
   time=60
   me.p.set(-10.8,0,-1.96)
   const rival=people[1]
   rival.p.set(-11,3,-1.82)
   rival.opening=false
   assert(!canSee(rival,me))
   for(let i=0;i<90*15&&me.hp===100;i++)update(1/90)
   assert(me.hp<100,'opponent above the quay could not find the player')

   // Each selectable course keeps progress through a respawn and ends on its advertised item.
   for(const [mode,ladder] of [
    [1,['Vector 32','Kestrel','Torrent','Triptych','Helio','Summit','Gemini','Flare','Pulsar','Edge']],
    [2,['Firefly','Vector 32','Rivet','Kestrel','Tempest','Torrent','Cascade','Triptych','Orbit','Helio',
        'Petal','Summit','Comet','Gemini','Chorus','Flare','Lumen','Pulsar','Cinder','Crown']]
   ]){
    stages=race.course(mode)
    gunGame=true
    raceStarts=race.starts(grid)
    round=0;side=[0,0];S.kills=S.wins=0
    for(const a of people)a.k=a.d=0
    nextRound()
    const play=ticks=>{for(let i=0;i<ticks;i++)update(1/90)}
    for(const name of ladder){
      assert.equal(weapons[slot].name,name)
      if(name==='Helio'){
        damage(rival,me,100)
        assert.equal(me.hp,0)
        play(180)
        assert.equal(me.hp,100)
        assert.equal(weapons[slot].name,'Helio')
        damage(rival,me,100)
        assert.equal(me.hp,100,'newly respawned player should be protected')
      }
      // Give the rival time to respawn and let their shield expire.
      if(!rival.hp) play(180)
      play(120)
      assert.equal(rival.hp,100)
      me.p.set(0,0,24.5)
      rival.p.set(0,0,22.7)
      me.yaw=0;me.pitch=-.11
      fire=true
      const limit=name==='Edge'?1:180
      for(let i=0;i<limit&&rival.hp;i++){
        // Keep the practice target in the open at the same range.
        rival.p.set(0,0,22.7)
        update(1/90)
      }
      fire=false
      assert.equal(rival.hp,0,'did not clear '+name)
      if(name!==ladder.at(-1))assert.equal(phase,'active')
    }
    assert(over)
    assert.equal(S.kills,ladder.length)
    assert.equal(S.wins,1)
    assert.equal(me.d,1)
    gunGame=false
   }
 }
}
`,
)
test(world, vec, T, assert, soldier, pose, pathDistance, race, weapons)
