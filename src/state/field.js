
import {rankOf} from '../spells/book.js'
import {gate} from '../enemies/road.js'
import {randomFor} from './progress.js'
import {hit,distance} from '../spells/combat.js'

export function objective(g){
  const boss=g.kind==='rush'||g.wave%5===0
  if(boss)return {type:'boss',count:0,time:0}
  let type=['gate','fire','gate','combo'][g.wave%4]
  const knows=i=>rankOf(g.p,i)>0
  const canCombine=knows(2)||knows(10)||knows(12)&&knows(4)||
    (knows(7)||knows(8)||knows(1)&&g.perks?.ice)&&(knows(0)||knows(4)||knows(6))
  if(type==='combo'&&!canCombine)type='fire'
  if(type==='fire'&&!knows(0))type='gate'
  return {type,count:0,time:0}
}
export function achieved({type,count}){
  return type==='gate'?count<=20:count>=(type==='fire'?5:type==='combo'?3:1)
}
export function goalText(o){
  const n=o.count
  return ({fire:'Hạ bằng Hỏa cầu '+n+'/5',gate:'Cổng mất tối đa 20 máu · '+n+'/20',combo:'Kết hợp nguyên tố '+n+'/3',boss:n?'Đã hạ trùm kịp giờ':'Hạ trùm · còn '+Math.max(0,Math.ceil(30-o.time))+' giây'})[o.type]
}
export function beginField(g){
  const rand=randomFor(g.seed,'field'+g.wave)
  g.day=(g.wave-1)%4
  g.rain=rand()<.26
  g.goal=objective(g)
  g.localTime=0;g.climber=null;g.villagers=[]
  g.ladders=g.kind!=='rush'&&g.wave%2===0?[4,...(g.wave>5?[12]:[])]:[]
  if(g.kind!=='rush'&&g.wave%3!==1){
    const side=g.wave%2?1:-1
    g.villagers.push({x:side*13,z:-34,side,age:0,cow:side===1})
  }
}
export function shove(g){
  const e=g.climber
  if(!e||e.flight||e.age<1)return
  e.flight=.001
  g.fx?.shove?.()
  g.shake=9
  g.ui.pop('shout','Xuống thang máy nhé!')
  g.onKill({...e,gold:16},-1)
}
export function collateral(g,site,r){
  for(const v of g.villagers||[]){
    if(v.hit||distance(v,site)>r)continue
    v.hit=true
    g.p.gold=Math.max(0,g.p.gold-25)
    g.ui.pop('banner','Xin lỗi bác! · −25 vàng')
    g.persist()
  }
}
export const slots=[[-4.3,-7],[4.3,-7],[0,-21],[0,-13]]
export const structures={
  bow:['Nỏ Thần',85,'Tự bắn quái gần cổng'],
  frost:['Tháp Băng',75,'Làm chậm quanh tháp'],
  trap:['Bẫy Lửa',35,'Nổ một lần trên đường'],
  dummy:['Bù Nhìn',55,'Hứng đòn thay cổng']
}
export function build(g,type,index){
  const old=g.defenses[index],level=(old?.level||0)+1
  if(!Number.isInteger(index)||!slots[index]||!Object.hasOwn(structures,type)||level>3||old&&old.type!==type)return false
  if((index<2)!==['bow','frost'].includes(type))return false
  const cost=structures[type][1]*level
  if(g.p.gold<cost)return false
  const [x,z]=slots[index]
  g.p.gold-=cost
  g.defenses[index]={type,x,z,level,hp:120*level,tick:0}
  return true
}
export function lure(g,e,dt){
  const dummy=g.defenses?.find(d=>d?.type==='dummy'&&d.hp>0&&distance(e,d)<6)
  if(!dummy)return false
  if(distance(e,dummy)>1.6){
    const t=Math.min(1,dt*e.speed/distance(e,dummy))
    e.x+=(dummy.x-e.x)*t;e.z+=(dummy.z-e.z)*t
  }else if((e.attack-=dt)<=0){
    dummy.hp-=e.damage;e.attack=1.3
    g.number(dummy.x,2,dummy.z,'Rơm ơi! −'+e.damage,'#ffe184')
    if(dummy.hp<=0)g.defenses[g.defenses.indexOf(dummy)]=null
  }
  return true
}
export function defenses(g,dt){
  g.defenses.forEach((d,index)=>{
    if(!d||d.type==='dummy')return
    if(d.bolt&&(d.bolt.age+=dt)>.24)d.bolt=null
    if((d.tick-=dt)>0)return
    d.tick=.18
    const targets=g.enemies.filter(e=>e.hp>0&&!e.grabbed&&distance(d,e)<({bow:38,frost:12+2*d.level,trap:6})[d.type])
    if(!targets.length)return
    const e=targets.reduce((a,b)=>a.z>b.z?a:b)
    if(d.type==='bow'){
      d.tick=1.6
      d.bolt={age:0,x:e.x,y:e.size+(e.altitude||0),z:e.z}
      hit(g,e,32*d.level)
    }else if(d.type==='frost'){
      d.tick=.85
      for(const t of targets)t.slow=1+d.level*.35
      g.fx.impact({i:1,x:e.x,y:1,z:e.z})
    }else if(targets.some(t=>distance(d,t)<3)){
      g.defenses[index]=null
      g.fx.impact({...d,i:6,y:1,radius:6})
      for(const t of targets)hit(g,t,170*d.level)
    }
  })
}
export function fieldTick(g,dt,real){
  defenses(g,dt)
  g.localTime+=dt
  if(g.enemies.some(e=>e.boss&&e.hp>0))g.goal.time+=real
  if(!g.climber&&g.localTime>=g.ladders[0]){
    g.ladders.shift()
    g.climber={type:'goblin',x:g.wave%4?1.1:-1.1,z:-4.6,size:1,phase:0,age:0,lift:0}
  }
  const e=g.climber
  if(e){
    e.age+=dt
    e.lift=Math.min(4,e.age*3)
    if(e.flight){
      e.flight+=dt;e.z-=dt*13;e.roll=14*e.flight
      e.lift+=7*e.flight-10*e.flight**2
      if(e.flight>1.05)g.climber=null
    }else if(e.age>5){
      g.mana=Math.max(0,g.mana-35);g.shake=28;g.flashA=.65;g.wallHit?.()
      g.ui.pop('shout','Ăn dép! −35 ma lực')
      g.climber=null
    }
  }
  for(const v of g.villagers){
    v.age+=dt
    v.z+=3*dt
    v.x=v.side*(13-15*(v.z+34)/(34-gate))
    if(v.z>=-gate&&!v.hit){
      g.p.gold+=40;g.run.gold+=40;g.persist()
      g.ui.pop('banner',v.cow?'Bò về chuồng! +40 vàng':'Gà còn đủ lông! +40 vàng')
    }
  }
  if(g.villagers.length&&g.villagers[0].z>=-gate)g.villagers.shift()
}
