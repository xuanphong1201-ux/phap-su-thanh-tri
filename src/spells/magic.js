import {maxMana} from '../state/save.js'
import {spawn} from '../enemies/road.js'
import {spells} from './book.js'
import {hit as hitSound} from '../audio/sfx.js'
import {releaseSpell,moveDynamic,stepWolves} from './dynamic.js'

export {spells}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function nearest(g,point){
  let best,range=Infinity
  for(const e of g.enemies){
    if(e.hp<=0)continue
    const d=distance(e,point)
    if(d<range){range=d;best=e}
  }
  return best
}
function hit(g,e,base,ice=false,frontal=false){
  if(frontal&&e.ward>0&&!e.stun&&!e.flat){
    e.ward--
    base*=.24
    g.number(e.x,2.5*e.size,e.z,e.ward?'Đỡ!':'Vỡ khiên!','#b2e5ff')
  }
  const dmg=Math.round(base*(1+.2*g.p.power))
  e.hp-=dmg;e.flash=.11
  hitSound(e.x,dmg)
  // Knock enemies back and rock them on their heels; heavy hits shove harder.
  const heft=e.boss?.15:e.type==='orc'?.5:1
  e.push=Math.max(e.push||0,Math.min(2.6,.25+dmg*.012)*heft)
  e.recoil=Math.min(1,(e.recoil||0)+.35+dmg*.004)
  if(ice)e.slow=3.5
  g.number(e.x,2*e.size,e.z,'−'+dmg,ice?'#9eeaff':'#ffe9a4')
  if(e.hp<=0){
    g.p.gold+=e.gold;g.persist()
    g.fx?.kill(e)
    g.number(e.x,e.size,e.z,'+'+e.gold+' ◈','#ffce58')
  }
}

export function blocked(g,i){
  const s=spells[i]
  if(s.unlock&&!g.p[s.unlock])return 'Chưa học '+s.name
  if(i>=6&&g.advancedLock>0)return 'Đợi một chút rồi xòe tay lại'
  if(g.cool[i]>0)return 'Đang hồi chiêu'
  if(g.mana<s.cost)return 'Không đủ ma lực'
}
export function cast(g,i,sign=null){
  const s=spells[i]
  if(g.cool[i]>0)return
  const reason=blocked(g,i)
  if(reason)return reason
  if(i===11&&!(sign?.path?.length>=2))return 'Hãy vẽ một đường kiếm'
  const target=i===0||i===2?nearest(g,g.aim):null
  if(i===2&&!target)return 'Chưa có mục tiêu'
  if(i>=6)g.advancedLock=.42
  g.mana-=s.cost;g.cool[i]=s.cd*(1-.08*g.p.haste)
  g.active=i
  const {x,y,z}=g.fx?.launch?.(i,sign)??{x:0,y:5,z:-1}
  const start={x,y,z}
  if(i>=5)releaseSpell(g,i,sign||{},start,hit)
  else if(i===0){
    g.shots.push({i,x,y,z,start,target,serial:target?.serial,point:{...g.aim}})
  }else if(i===1){
    const angle=Math.atan2(g.aim.x-x,z-g.aim.z)
    const vy=(1-y)*35/Math.max(1,distance(g.aim,start))
    for(let n=-2;n<=2;n++){
      const a=angle+n*.115
      g.shots.push({i,x,y,z,start,vy,vx:Math.sin(a)*35,vz:-Math.cos(a)*35})
    }
  }else if(i===2){
    let prev=start,next=target
    const seen=new Set()
    while(next&&seen.size<6){
      const end={x:next.x,y:next.size+(next.altitude||0),z:next.z}
      g.fx?.arc(prev,end,seen.size*.045)
      hit(g,next,82)
      seen.add(next)
      prev=end;next=null
      let range=12
      for(const e of g.enemies){
        const d=distance(e,prev)
        if(e.hp>0&&!seen.has(e)&&d<=range){next=e;range=d}
      }
    }
    g.shake=6
  }else if(i===3){
    g.mana=Math.min(maxMana(g.p),g.mana+36);g.shield=2
  }else g.shots.push({i,x,y,z,start,point:{...g.aim},age:0})
}

function moveShot(g,p,dt){
  if(p.i>=5)return moveDynamic(g,p,dt,hit)
  if(p.i===0){
    // Pooled enemies can be reused before an earlier bolt reaches them.
    if(p.target&&(p.target.hp<=0||p.target.serial!==p.serial)){
      p.target=nearest(g,p.point);p.serial=p.target?.serial
    }
    const dest=p.target||p.point,d=distance(p,dest)
    const fraction=Math.min(1,dt*53/Math.max(.001,d))
    p.x+=(dest.x-p.x)*fraction;p.z+=(dest.z-p.z)*fraction
    p.y+=(((dest.size||.2)+(dest.altitude||0))-p.y)*fraction
    if(fraction<1)return true
    if(p.target)hit(g,p.target,46,false,true)
  }else if(p.i===1){
    const dx=p.vx*dt,dz=p.vz*dt
    // Test each swept segment so a shard cannot skip a goblin at low FPS.
    let victim,travel=1
    for(const e of g.enemies){
      if(e.hp<=0)continue
      const x=e.x-p.x,z=e.z-p.z
      const t=Math.max(0,Math.min(1,(dx*x+dz*z)/(dx*dx+dz*dz||1)))
      if(t<=travel&&Math.hypot(x-dx*t,z-dz*t)<.65*e.size+.33){victim=e;travel=t}
    }
    p.x+=dx*travel;p.z+=dz*travel;p.y=Math.max(.95,p.y+p.vy*dt*travel)
    if(!victim)return p.z>-spawn-3&&Math.abs(p.x)<17
    p.y=victim.size+(victim.altitude||0)
    hit(g,victim,38,true,true)
  }else{
    // The seal launches a spark upward. It grows into a meteor over the aim point.
    const t=Math.min(1,(p.age+=dt)/(23/32)),f=1-(1-t)**3
    p.x=p.start.x+(p.point.x-p.start.x)*f
    p.z=p.start.z+(p.point.z-p.start.z)*f
    p.y=p.start.y*(1-t)+56*t*(1-t)
    if(t<1)return true
    for(const e of g.enemies)if(e.hp>0&&distance(e,p)<=10)hit(g,e,360)
    g.shake=26
  }
  g.fx?.impact(p)
  return false
}

export function stepMagic(g,dt){
  g.advancedLock=Math.max(0,(g.advancedLock||0)-dt)
  g.shield=Math.max(0,g.shield-dt)
  g.cool=g.cool.map(v=>Math.max(0,v-dt))
  g.mana=Math.min(maxMana(g.p),g.mana+dt*(11+g.p.regen*2))
  if(g.flash)g.flash.age+=dt
  if(g.flash?.age>.42)g.flash=null
  stepWolves(g,dt,hit)
  g.shots=g.shots.filter(p=>moveShot(g,p,dt))
  g.enemies=g.enemies.filter(e=>{
    if(e.hp>0)return true
    g.pool.push(e)
    return false
  })
}
