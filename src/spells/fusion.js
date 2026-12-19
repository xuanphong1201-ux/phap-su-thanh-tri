import {hit,burn,distance} from './combat.js'
import {summonWolves} from './dynamic.js'
import {spells} from './book.js'
import {chord} from '../audio/sfx.js'

export function fuse(g,i,start){
  const point={...g.aim,y:.6},radius=[9,11,10,9,14,16][i-15]
  g.ui?.pop('element',spells[i].name)
  chord(i-15)
  g.shake=24
  g.vision={...point,i,age:0}
  const burst=(id,p=point,r=radius)=>g.fx?.impact?.({...p,i:id,radius:r,charge:1,end:true})
  if(i===15){
    let prev=start
    for(let j=1;j<=9;j++){
      const t=j/9,p={x:point.x*t+Math.sin(t*13)*1.6,y:2+Math.sin(t*7),z:point.z*t}
      g.fx?.arc(prev,p,t*.17)
      if(j%3===0)burn(g,{...p,i},true)
      prev=p
    }
    burst(6)
  }else if(i===16){burst(12);burst(1)}
  else if(i===17){
    for(let j=-2;j<=2;j++){
      const p={...point,x:point.x+j*3}
      g.fx?.arc({...p,y:24,z:p.z-6},p,(j+2)*.06)
      burst(6,p,3)
    }
  }else if(i===18){
    summonWolves(g,start,3,1,point)
    burst(1)
  }else if(i===19){burst(14);burst(12)}
  else {burst(8);burst(10)}
  if(g.mods?.['special'+i])burn(g,{...point,i},true)
  const inside=e=>distance(point,e)<=radius||i===15&&e.z>=point.z&&Math.abs(e.x-point.x*e.z/point.z)<4
  for(const v of g.villagers||[])if(inside(v))g.collateral(v,1)
  for(const e of g.enemies){
    if(!inside(e)||e.hp<=0)continue
    if(i===16||i===18)e.stun=e.frozen=4
    if(i===19&&!e.machine){e.x=point.x;e.z=point.z;e.flat=.85}
    if(i===20)e.stun=5
    hit(g,e,[580,630,810,510,740,550][i-15],i)
  }
}
