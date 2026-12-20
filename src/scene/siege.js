import {atmosphere} from './biomes.js'
// Primitives use centre coordinates in both renderers.
const wood='#81462b',iron='#384256',gold='#ffc154',straw='#e7b562',snow='#f9f4df',red='#c43725'
export function scenery(g,t,put){
  atmosphere(g,t,put)
  if(g.mode==='menu')return
  if(g.mode==='pvp'){
    // The far keep and the parapet beneath the player's hands.
    const stone='#575974',trim='#ac9a9a'
    // Canvas has a higher viewpoint, twelve units behind the WebGL camera.
    const near=g.fx.webgl?-4:5,far=g.fx.webgl?-30:-14
    put(0,stone,0,2,far,14,5,3)
    put(0,wood,0,1.8,far+1.6,3,3.6,.3)
    put(0,gold,0,3.65,far+1.6,3.5,.2,.4)
    for(const x of [-1.5,1.5])put(0,iron,x,1.8,far+1.7,.18,3.6,.3)
    for(let j=-5;j<=5;j++){
      put(0,trim,j*1.1,4.8,far+1,.66,.8,1)
      put(0,stone,j*1.6,2,near,1.58,3,.9)
      put(0,trim,j*1.6,3.56,near,1.6,.16,1)
      if(j)put(0,stone,j*1.6,3.94,near,.84,.7,.86)
    }
    for(const j of [-1,0,1]){
      const h=j?7:9,x=j*6,z=far+(j?1:-3)
      put(0,stone,x,h/2,z,3,h,3)
      put(0,trim,x,h,z,3.5,.45,3.5)
      put(2,'#702444',x,h+1.7,z,4,3.5,4)
      put(3,gold,x,h+3.5,z,.16,.8,.16)
      for(const d of [-1,1])put(3,gold,x+d*.6,h-1.2,z+1.52,.28,1,.1)
    }
    return
  }
  if(g.hazard){
    const {x,z}=g.hazard
    put(1,'#514856',x,.57,z,1.9,1.4,1.75)
    put(3,'#ffba26',x,1.64+.18*Math.sin(t*4),z,.82,.82,.82,.785,t)
  }
  function at(x,y,z){
    return (c,u,v,d,w,h,l,k=0,rz=0,rx=0)=>put(k,c,x+u,y+v,z+d,w,h,l,rz,rx)
  }
  for(const e of g.enemies){
    if(e.captured)continue
    if(e.dummy){
      const b=at(e.x,e.lift||0,e.z),hay=e.flash>0?snow:straw
      b(wood,0,1.1,0,.16,2.2,.16)
      b(wood,0,1.68,0,2.6,.14,.14)
      b('#387478',0,1.32,0,1,1.18,.69,1)
      b(hay,0,2.16,0,.8,.82,.74,1)
      b('#aa622b',0,2.5,0,1.4,.1,1.4,1)
      b(hay,0,2.68,0,.93,.53,.93,2)
      b(red,0,1.87,0,.94,.19,.77,1)
      for(const s of [-1,1]){
        b(iron,s*.15,2.21,.34,.09,.13,.06,1)
        b('#397579',s*.69,1.65,0,.76,.43,.43)
        for(let j=-2;j<=2;j++){
          b(hay,s*1.14,1.64+j*.065,0,.46,.07,.13,0,s*j*.12)
          b(hay,s*(.13+j*.07),.85,0,.09,.53,.19,0,s*.24)
        }
      }
      for(let j=0;j<3;j++)b(j===1?snow:red,0,1.38,.34+j*.04,.69-.24*j,.69-.24*j,.08,1)
      continue
    }
    if(e.variant){
      const y=(e.lift||0)+(e.altitude||0),b=at(e.x,y,e.z)
      if(e.boss){
        for(let j=-1;j<=1;j++)b(e.color,j*.65,e.size*2.15,0,.66,1.8,.75,4,j*-.31)
      }else if(e.variant==='scorpion'){
        for(let j=0;j<5;j++)b('#ac552c',.82+j*.15,.37+.43*j,-.4,.55,.62,.5,1)
        b('#ff8d20',1.3,2.26,-.4,.55,.83,.5,2,.9)
        for(const s of [-1,1])b('#bd662e',s*.87,.86,.55,.68,.57,.7,1)
      }else if(e.variant==='frog'){
        for(const s of [-1,1]){
          b('#95d948',s*.37,1.92,.23,.62,.62,.62,1)
          b('#171528',s*.37,1.94,.51,.24,.3,.18,1)
        }
      }else if(e.variant==='mummy'){
        for(let j=0;j<5;j++)b('#f4dfb3',0,.85+j*.41,0,1.94,.33,1.72,1,.09*(j%2?1:-1))
      }else if(e.variant==='zombie'){
        for(const s of [-1,1])b('#77b990',s*.66,1.7,.91,.43,.45,1.83,1)
      }else b(e.color,0,e.size*2,0,.53,.88,.63,4)
    }
    if(!e.machine)continue
    const b=at(e.x,.05+(e.lift||0),e.z),cat=e.type==='catapult',body=e.flash>0?snow:wood
    b(body,0,.86,0,2.7,.52,3.6)
    for(const s of [-1,1]){
      for(const d of [-1,1]){
        b(iron,s*1.35,.59,d*1.17,.48,1.2,1.2,1)
        b(straw,s*1.56,.59,d*1.17,.2,.53,.53,1)
        b(body,s,1.68,d, .24,1.55,.24)
      }
      b(red,s,2.62,0,.33,.42,3.4)
    }
    if(cat){
      b(iron,0,1.97,0,2.75,.22,.24)
      b(wood,0,2.4,0,.38,4.4,.4,0,0,-.62+Math.max(0,e.attack-4)*1.2)
      b(iron,0,4,-1.17,1.45,.55,1.4,1)
      if(e.attack<3)b('#696575',0,4.5,-1.17,1.1,1.1,1.1,1)
    }else{
      b(wood,0,1.7,.65,.96,.96,5.4)
      b(iron,0,1.7,3.3,1.47,1.47,1.4,1)
      b(red,0,2.8,0,3,.3,3.75)
      for(const s of [-1,1])b(gold,s*.38,1.88,3.86,.24,.24,.17,1)
    }
    b(iron,0,5,0,4,.33,.15)
    b('#ff5131',-2+2*e.hp/e.max,5,.1,4*e.hp/e.max,.23,.15,3)
  }
  for(const a of g.arrows)if(a.rock)put(1,'#625a55',a.x,a.y,a.z,1.5,1.4,1.6,t*4,t*5)
  if(g.climber){
    const b=at(g.climber.x,0,-4.85)
    for(const s of [-1,1])b(wood,.59*s,2.55,0,.16,5.2,.2)
    for(let j=1;j<=9;j++)b(straw,0,j*.53,0,1.28,.12,.14)
  }
  for(const v of g.villagers){
    const b=at(v.x,.12*Math.abs(Math.sin(t*12)),v.z)
    b(v.hit?red:'#238692',0,1.18,0,.85,.99,.62,1)
    b('#edb181',0,1.91,0,.72,.78,.72,1)
    b(straw,0,2.37,0,1.64,.66,1.64,2)
    b('#52ffb1',0,3+.12*Math.sin(t*5),0,.48,.48,.48,3,.785)
    for(const s of [-1,1]){
      b(iron,s*.14,1.98,.33,.095,.12,.09,1)
      b(iron,s*.22,.45,s*.24*Math.sin(t*12),.25,.82,.3,0,0,s*.58*Math.cos(t*12))
      b('#edb181',s*.53,1.46,s*.2,.23,.87,.22,0,s*.85)
    }
    if(v.cow){
      b(snow,1.5,1.06,0,1.5,1.28,2.15,1)
      b(iron,1.14,1.29,.1,.88,.85,1.46,1)
      b(snow,1.5,1.45,1,1.22,1.2,1,1)
      b('#ee9994',1.5,1.23,1.45,.98,.47,.43,1)
      for(const s of [-1,1]){
        b(iron,1.5+s*.24,1.62,1.45,.12,.14,.12,1)
        b(gold,1.5+s*.52,1.98,1,.2,.54,.22,2,-s*.6)
        for(const k of [-1,1])b(iron,1.5+s*.4,.43,k*.59,.24,.74,.24,0,0,k*s*.32*Math.sin(t*11))
      }
    }else for(const s of [-1,1]){
      b(snow,s*.97,1.38,0,.77,.87,.74,1)
      b(red,s*.97,1.87,0,.24,.27,.28,1)
      b(gold,s*.97,1.4,.42,.24,.24,.29,2,0,1.57)
      b(iron,s*.97,1.59,.32,.12,.12,.12,1)
    }
  }
  for(const d of g.defenses){
    if(!d)continue
    const b=at(d.x,0,d.z)
    if(d.type==='trap'){
      b(iron,0,.14,0,3,.23,2)
      for(let n=-3;n<=3;n++)b('#ff6223',n*.4,.36,0,.29,.55,1,4)
    }else if(d.type==='dummy'){
      b(wood,0,1.4,0,.24,2.8,.23)
      b(red,0,1.61,0,2.86,.44,.51)
      b(straw,0,2.3,0,1.12,1.14,.88,1)
      b(wood,0,2.95,0,1.65,.71,1.65,2)
      for(const s of [-1,1])b(iron,.2*s,2.33,.44,.16,.16,.14)
    }else{
      b('#555469',0,1.6,0,1.25,3.2,1.25)
      b(iron,0,3.32,0,1.7,.36,1.65)
      if(d.type==='bow'){
        if(d.bolt){
          const {x,y,z,age}=d.bolt
          for(let j=0;j<9;j++){
            const u=Math.max(0,age/.24-j*.012)
            b(j?gold:snow,(x-d.x)*u,4+(y-4)*u,(z-d.z)*u,.12,.12,.42,3)
          }
        }
        b(wood,0,3.85,0,.42,.46,3.25)
        for(const s of [-1,1])b(straw,s*.72,3.93,-.55,1.56,.21,.26,0,s*.25)
        b(iron,0,3.9,-1.83,.64,.97,.63,2,0,-1.57)
      }else{
        b('#65eaff',0,4.24+.15*Math.sin(4*t),0,1.18,1.72,1.18,4)
      }
    }
    for(let j=0;j<d.level;j++)b(gold,(j-(d.level-1)/2)*.28,d.type==='trap'?.5:2.9,.86,.19,.19,.2,3,.78)
  }
  if(g.day===3)for(const s of [-1,1]){
    const b=at(2.05*s,4,-3.4)
    b(wood,0,.52,0,.14,1.25,.14)
    b(iron,0,1.04,0,.33,.36,.33)
    b('#ff7721',0,1.49,0,.49,.91+.14*Math.sin(t*21),.45,4)
    b('#fff097',0,1.37,.13,.25,.55,.25,4)
  }
  const p=g.vision
  if(!p)return
  const a=p.age,b=at(p.x,0,p.z)
  if(p.i===16)for(let n=-3;n<=3;n++)b('#8aefff',n*1.3,3+Math.max(0,12-45*a),0,4,10-Math.abs(n)*1.7,4,4,n*-.17)
  if(p.i===19)b('#130627',0,3,0,6,6,6,1)
  if(p.i===15){
    for(let j=0;j<18;j++){
      const u=Math.max(0,Math.min(1,a*2.4-j*.032)),x=p.x*u+Math.sin(u*13)*1.6
      put(1,j%2?red:gold,x,2+Math.sin(u*7),p.z*u,1.9-j*.07,1.6-j*.06,2,0,0)
      if(!j)for(const s of [-1,1])put(2,gold,x+.58*s,3+Math.sin(u*7),p.z*u,.46,1.8,.5,-s*.47,0)
    }
  }
  for(let n=0;n<24;n++){
    const angle=n*Math.PI/12+a*5,r=p.i===19?10-8*a:2+a*10
    b(['#ff8131','#80eaff',gold,'#479fff','#bd56ff','#ea91ff'][p.i-15],r*Math.cos(angle),1+Math.sin(n*4+a*9),r*Math.sin(angle),.28,1.2,.3,4,angle)
  }
}
