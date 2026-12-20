import {hit,distance} from './combat.js'
import {bend,fork,gate,spawn} from '../enemies/road.js'

export const holeRadius=(g,q)=>(5+14*q+Math.max(0,(g.p.blackHole||1)-1))*(g.mods?.special21?1.5:1)
export const pullSpeed=(q,d,r)=>(6+23*q)*(1-.65*Math.min(1,d/r))
const collapse=.16

// A polar step avoids overshoot even at the minimum frame rate.
export function attract(p,h,dt,weight=1){
  const d=distance(p,h)
  if(d>h.radius)return false
  const r=Math.max(0,d-dt*weight*pullSpeed(h.charge,d,h.radius))
  const a=Math.atan2(p.z-h.z,p.x-h.x)+(p.boss?0:dt*weight*(2+3*h.charge))
  p.x=h.x+r*Math.cos(a)
  p.z=h.z+r*Math.sin(a)
  if(p.y!=null)p.y+=(h.y-p.y)*Math.min(1,dt*8)
  return r<.4
}

function field(g,q,h={}){
  h.x=g.aim.x;h.z=g.aim.z;h.y=3.1+q
  h.charge=q;h.radius=holeRadius(g,q);h.size=.64+1.62*q
  return h
}
export function collapseHole(g,q){
  const report=g.report
  if(g.hole?.left!=null)explode(g,g.hole)
  g.hole={...field(g,q),left:collapse,report}
}

function road(e){
  e.z=Math.max(-spawn,Math.min(-gate,e.z))
  e.lane=(e.x-bend(-e.z))/fork(-e.z)
}
function explode(g,h){
  g.report=h.report
  g.collateral?.(h,h.radius)
  let n=0
  for(const e of g.enemies){
    if(e.hp<=0||e.grabbed)continue
    const d=distance(e,h)
    if(!e.captured&&d>h.radius)continue
    const a=d<.5?n++*2.4+.5:Math.atan2(e.z-h.z,e.x-h.x)
    e.captured=e.pulled=false
    e.lift=e.roll=0
    hit(g,e,220+1060*h.charge**1.4,21)
    if(e.hp>0){
      e.push=0
      e.throwAngle=a
      e.throwLeft=.55
      e.throwSpeed=(14+20*h.charge)*(e.boss?.22:1)
    }
  }
  g.fx?.impact?.({...h,i:21,y:.22})
  g.shake=38
  g.hole=null
}
export function stepHole(g,dt){
  const c=g.channel
  if(g.hole?.left!=null){
    if((g.hole.left-=dt)<=0)explode(g,g.hole)
    else g.hole.size=(.64+1.62*g.hole.charge)*g.hole.left/collapse
  }else if(c?.i===21){
    const h=g.hole=field(g,c.charge,g.hole||undefined)
    h.size*=Math.min(1,c.age*6)
  }else g.hole=null
  const h=g.hole
  for(const e of g.enemies){
    if(e.grabbed||e.hp<=0)continue
    if(h&&(e.captured||distance(h,e)<=h.radius)){
      e.pulled=true
      e.throwLeft=e.push=0
      e.slow=Math.max(e.slow||0,.18)
      if(e.boss)attract(e,h,dt,.09)
      else{
        if(e.captured||attract(e,h,dt)){
          e.x=h.x;e.z=h.z;e.captured=true
        }
        const rise=1-Math.min(1,distance(e,h)/h.radius)
        e.lift=rise*Math.max(0,h.y-e.size-(e.altitude||0))
        e.roll=(e.roll||0)+dt*rise*7
      }
      road(e)
    }else if(e.pulled){
      e.captured=e.pulled=false
      e.roll=e.lift=0
    }
    if(e.throwLeft>0){
      const step=dt*e.throwSpeed*e.throwLeft/.55
      e.x+=step*Math.cos(e.throwAngle)
      e.z+=step*Math.sin(e.throwAngle)
      e.throwLeft=Math.max(0,e.throwLeft-dt)
      e.lift=Math.sin(Math.PI*e.throwLeft/.55)*(e.boss?.35:2)
      road(e)
    }
  }
}

// Return null outside the field so normal trajectory simulation resumes.
export function pullProjectile(g,p,dt){
  const h=g.hole
  if(!h||p.i===7||p.i===9||distance(p,h)>h.radius){
    if(p.pulled)p.pulled=false
    return null
  }
  p.pulled=true
  return !attract(p,h,dt,1.7)
}
