import {stepHole,collapseHole,pullProjectile} from './black-hole.js'
import {gravityRadius} from './fields.js'
import {atHazard,strikeLane} from '../state/maps.js'
import {maxMana} from '../state/save.js'
import {spawn} from '../enemies/road.js'
import {fuse} from './fusion.js'
import {spells,rankOf,consumed} from './book.js'
import {hit,distance,spellHits,lightning,burn,stepFire,frost} from './combat.js'
import {releaseSpell,moveDynamic,stepWolves} from './dynamic.js'

export {spells}
export const manaCost=(g,i)=>g.practice||g.fury>0?0:Math.ceil(spells[i].cost*(g.perks?.cheap ? .8 : 1))
function nearest(g,point){
  let best,range=Infinity
  for(const e of g.enemies){
    if(e.hp<=0)continue
    const d=distance(e,point)
    if(d<range){range=d;best=e}
  }
  return best
}
export function blocked(g,i){
  const s=spells[i]
  if(consumed(g.p,i))return 'Chiêu đã hợp nhất'
  if(s.unlock&&!g.p[s.unlock])return 'Chưa học '+s.name
  if(i>=6&&g.advancedLock>0)return 'Đợi một chút rồi xòe tay lại'
  if(g.cool[i]>0)return 'Đang hồi chiêu'
  if(g.mana<manaCost(g,i))return 'Không đủ ma lực'
}
export function cast(g,i,sign=null){
  const s=spells[i]
  if(g.cool[i]>0)return
  const reason=blocked(g,i)
  if(reason)return reason
  if(i===11&&!(sign?.path?.length>=2))return 'Hãy vẽ một đường kiếm'
  const target=i===0||i===2?nearest(g,g.aim):null
  if(i===2&&!target&&!atHazard(g))return 'Chưa có mục tiêu'
  if(i>=6&&!g.practice)g.advancedLock=.42
  if(g.practice)g.report={i,damage:0,targets:new Set(),charge:sign?.charge||0}
  const cost=manaCost(g,i)
  if(cost&&g.perks?.refund&&(g.combatRandom||Math.random)()<.1)g.number(0,4,-9,'Hoàn ma lực!','#88ffff')
  else g.mana-=cost
  const rank=rankOf(g.p,i)
  g.cool[i]=g.practice?.free?0:s.cd*(1-.06*(rank-1))*(1-.08*g.p.haste)*(g.fury>0?.5:1)
  if(g.run){
    g.run.casts[i]=(g.run.casts[i]||0)+1
    if(i!==0)g.pure=false
  }
  g.active=i
  const {x,y,z}=g.fx?.launch?.(i,sign)??{x:0,y:5,z:-1}
  const start={x,y,z}
  if(i!==3&&atHazard(g)){
    strikeLane(g,g.hazard.lane,hit)
    g.hazard=null
    return
  }
  if(i===21)return collapseHole(g,sign?.charge||0)
  if(s.pair)return fuse(g,i,start)
  if(i>=5)releaseSpell(g,i,sign||{},start,spellHits[i])
  else if(i===0){
    const others=g.perks?.split?g.enemies.filter(e=>e!==target&&e.hp>0):null
    for(const side of g.perks?.split?[0,-1,1]:[0]){
      const dest=side?others.shift()||target:target
      g.shots.push({report:g.report,i,x:x+side*.6,y,z,start,target:dest,serial:dest?.serial,point:{...g.aim},side})
    }
  }else if(i===1){
    const angle=Math.atan2(g.aim.x-x,z-g.aim.z)
    const vy=(1-y)*35/Math.max(1,distance(g.aim,start))
    const fan=g.perks?.fan?3:2
    for(let n=-fan;n<=fan;n++){
      const a=angle+n*.115
      g.shots.push({report:g.report,i,x,y,z,start,vy,vx:Math.sin(a)*35,vz:-Math.cos(a)*35})
    }
  }else if(i===2){
    lightning(g,start,target,sign?.charge||0)
  }else if(i===3){
    g.mana=Math.min(maxMana(g.p),g.mana+36+6*(rank-1));g.shield=(g.perks?.guard?3:2)+(g.mods?.special3?1:0)
    if(g.mods?.frost3)frost(g,{x:0,z:-11})
    if(g.mods?.special3)g.fx?.impact?.({i:8,x:0,z:-10,y:2,radius:5})
  }else{
    // Meteor: the longer both palms charged, the wider and harder it lands.
    // A full charge blankets the whole battlefield.
    const charge=i===4?Math.min(1,sign?.charge||0):0
    const base=g.perks?.rock?14:10
    g.shots.push({report:g.report,i,x,y,z,start,point:{...g.aim},age:0,radius:base+34*charge**1.4,dmg:360*(1+2*charge),charge})
  }
}

function moveShot(g,p,dt){
  if(p.i>=5)return moveDynamic(g,p,dt,spellHits[p.i])
  if(p.i===0){
    // Pooled enemies can be reused before an earlier bolt reaches them.
    if(p.target&&(p.target.hp<=0||p.target.serial!==p.serial)){
      p.target=nearest(g,p.point);p.serial=p.target?.serial
    }
    const dest=p.target||p.point,d=distance(p,dest)
    const fraction=Math.min(1,dt*53/Math.max(.001,d))
    p.x+=(dest.x-p.x)*fraction;p.z+=(dest.z-p.z)*fraction
    g.collateral?.(p,1.1)
    p.y+=(((dest.size||.2)+(dest.altitude||0))-p.y)*fraction
    if(fraction<1)return true
    g.collateral?.(p,g.mods?.special0?5:1.45)
    if(g.mods?.special0){
      for(const e of g.enemies)if(e!==p.target&&distance(e,p)<=5)hit(g,e,30,0)
      g.fx?.impact?.({...p,i:6,radius:5})
    }
    if(p.target)hit(g,p.target,p.side?25.3:46,0,false,true)
    burn(g,p)
  }else if(p.i===1){
    const dx=p.vx*dt,dz=p.vz*dt
    // Test each swept segment so a shard cannot skip a goblin at low FPS.
    let victim,travel=1
    for(const e of g.enemies){
      if(e.hp<=0||p.seen?.has(e))continue
      const x=e.x-p.x,z=e.z-p.z
      const t=Math.max(0,Math.min(1,(dx*x+dz*z)/(dx*dx+dz*dz||1)))
      if(t<=travel&&Math.hypot(x-dx*t,z-dz*t)<.65*e.size+.33){victim=e;travel=t}
    }
    p.x+=dx*travel;p.z+=dz*travel;p.y=Math.max(.95,p.y+p.vy*dt*travel)
    g.collateral?.(p,1.1)
    if(!victim)return p.z>-spawn-3&&Math.abs(p.x)<17
    p.y=victim.size+(victim.altitude||0)
    hit(g,victim,38,1,true,true)
    if(g.mods?.special1){
      ;(p.seen??=new Set()).add(victim)
      g.fx?.impact?.(p)
      return true
    }
  }else{
    // The seal launches a spark upward. It grows into a meteor over the aim point.
    const t=Math.min(1,(p.age+=dt)/(23/32)),f=1-(1-t)**3
    p.x=p.start.x+(p.point.x-p.start.x)*f
    p.z=p.start.z+(p.point.z-p.start.z)*f
    p.y=p.start.y*(1-t)+56*t*(1-t)
    if(t<1)return true
    g.collateral?.(p,p.radius)
    if(g.mods?.special4)burn(g,p,true)
    for(const e of g.enemies)if(e.hp>0&&distance(e,p)<=p.radius)hit(g,e,p.dmg||360,4)
    g.shake=26+20*(p.charge||0)
  }
  g.fx?.impact(p)
  return false
}

export function stepMagic(g,dt){
  g.advancedLock=Math.max(0,(g.advancedLock||0)-dt)
  g.shield=Math.max(0,g.shield-dt)
  g.cool=g.cool.map(v=>Math.max(0,v-dt))
  g.mana=Math.min(maxMana(g.p),g.mana+dt*(11+g.p.regen*2+2*(g.perks?.regen||0)))
  if(g.flash)g.flash.age+=dt
  if(g.flash?.age>.42)g.flash=null
  const field=g.channel?.i===12?g.channel:null
  const radius=field?gravityRadius(g,field.charge):0
  for(const e of g.enemies){
    if(e.grabbed)continue
    if(field&&distance(e,g.aim)<=radius){
      e.lift=(.5+2.8*field.charge)*Math.min(1,field.age*5)
      e.slow=Math.max(e.slow||0,.15)
    }else if(e.lift)e.lift=0
  }
  stepHole(g,dt)
  stepFire(g,dt)
  stepWolves(g,dt,spellHits[13])
  g.shots=g.shots.filter(p=>{
    if(g.practice)g.report=p.report
    return pullProjectile(g,p,dt)??moveShot(g,p,dt)
  })
  g.enemies=g.enemies.filter(e=>{
    if(e.hp>0)return true
    g.pool.push(e)
    return false
  })
}
