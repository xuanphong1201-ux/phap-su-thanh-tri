import {pullProjectile} from '../spells/black-hole.js'
import {mapOf,terrainSpeed} from '../state/maps.js'
import {randomFor} from '../state/progress.js'
import {lure} from '../state/field.js'
import {gate,spawn,pace,laneX} from './road.js'

export const types={
  catapult:{machine:true,name:'Máy bắn đá',hp:195,speed:0,damage:32,size:1.8,color:'#ae7233',gold:58},
  ram:{machine:true,name:'Xe phá cổng',hp:320,speed:1.55,damage:105,size:1.7,color:'#ae5233',gold:68},
  goblin:{hp:39,speed:3.6,damage:7,size:1,color:'#82b638',gold:11},
  orc:{hp:116,speed:1.85,damage:16,size:1.55,color:'#42866c',gold:20},
  archer:{hp:57,speed:2.55,damage:9,size:1.12,color:'#bd6791',gold:16},
  guard:{hp:85,speed:2.25,damage:12,size:1.4,color:'#5085bb',gold:22},
  bat:{hp:36,speed:4.45,damage:6,size:.88,color:'#9150b2',gold:14},
  shaman:{hp:65,speed:2.12,damage:8,size:1.13,color:'#40cd99',gold:24},
  bomb:{hp:52,speed:3.1,damage:44,size:1,color:'#ee6522',gold:18},
  troll:{boss:true,name:'Vua Heo Đá',hp:820,speed:1.34,damage:46,size:2.65,color:'#84a899',gold:155},
  monarch:{boss:true,name:'Nữ Hoàng Dơi',hp:720,speed:1.65,damage:32,size:2.3,color:'#b952ce',gold:165},
  boss:{boss:true,name:'Gà Trùm',hp:630,speed:1.45,damage:34,size:2.5,color:'#cf394b',gold:115}
}
export const bossType=wave=>['boss','troll','boss','monarch'][(wave/5-1)%4]
export function startWave(g){
  g.wave++
  g.pool??=[]
  g.pool.push(...(g.enemies||[]))
  g.enemies=[];g.arrows=[];g.delay=.35;g.spawned=0
  g.random=randomFor(g.seed,'spawn'+g.wave)
  if(g.kind==='rush'){g.queue=[mapOf(g.map).body||bossType(g.wave*5)];return}
  g.queue=Array.from({length:5+g.wave*2+Math.floor(g.wave/3)},(_,i)=>{
    if(g.wave>=3&&i===2&&g.wave%3===0)return 'catapult'
    if(g.wave>=4&&i===3&&g.wave%4===0)return 'ram'
    if(g.wave%5===0 && i===1)return mapOf(g.map).body||bossType(g.wave)
    if(g.wave>=2&&i%8===4)return 'bat'
    if(g.wave>=3&&i%8===5)return 'guard'
    if(g.wave>=4&&i%8===0)return 'bomb'
    if(g.wave>=5&&i%8===7)return 'shaman'
    if(g.wave>=2 && i%5===3)return 'archer'
    return i%4===2?'orc':'goblin'
  })
  // Keep the boss introduction early but vary the marching order each day.
  if(g.kind==='daily')for(let j=g.queue.length-1;j>2;j--){
    const k=2+Math.floor(g.random()*(j-1))
    const swap=g.queue[j]
    g.queue[j]=g.queue[k]
    g.queue[k]=swap
  }
}

function shoot(g,e,heavy){
  const y=heavy?3.9:1.5
  const duration=((-e.z-gate)/pace+2)/(heavy?14:21)
  g.arrows.push({x:e.x,y,z:e.z,damage:heavy?42:e.damage,heavy,age:0,duration,
    vx:-e.x/duration,vy:(4.9-y)/duration,vz:(-2-e.z)/duration})
}

export function advance(g,dt){
  g.delay-=dt
  if(g.queue.length&&g.delay<=0){
    const type=g.queue.shift(),spec=types[type]
    const n=g.wave-1,k=g.spawned++
    const elite=!spec.boss&&n>=3&&(k+g.wave)%Math.max(4,10-Math.floor(n/2))===0
    const giant=g.event==='giant'&&k===2
    const origin=type==='catapult'?39:g.event==='fog'&&!spec.boss?33:spawn
    const hp=(giant?4:1)*Math.round(spec.hp*(1+n*.138+.003*n*n)*(elite?1.52:1))
    const m=mapOf(g.map),lanes=m.lanes
    const lane=spec.boss?lanes.reduce((a,b)=>Math.abs(a)<Math.abs(b)?a:b):lanes[k%lanes.length]+(g.random()-.5)*.13
    const e=g.pool.pop()||{}
    Object.assign(e,{boss:false,machine:false,name:null},spec,{type,elite,giant,size:spec.size*(giant?2.15:1),age:0,gravity:0,wind:0,rage:false,altitude:0,frozen:0,heal:2,ward:type==='guard'?2:0,
      speed:spec.speed*(g.kind==='daily'?2:1)*(g.event==='blood'?1.3:1)*(1+Math.min(.65,n*.032))*(elite?1.15:1),damage:Math.round(spec.damage*(giant?2:1)*(elite?1.4:1)),gold:(spec.gold+(elite?10:0))*(giant?4:1),hp,max:hp,lane,x:laneX(lane,origin),z:-origin,
      slow:0,flash:0,attack:.7,special:6,phase:g.random()*6,serial:(e.serial||0)+1,
      stun:0,push:0,recoil:0,flat:0,chillFlash:0,captured:false,pulled:false,throwLeft:0,grabbed:false,lift:0,roll:0})
    e.variant=null
    if(g.map&&!e.machine){
      if(e.boss){e.name=m.boss;e.variant='lord';e.special=4}
      else if(type==='goblin'||type==='orc'){
        e.variant=[null,type==='orc'?'mummy':'scorpion','frost',type==='orc'?'zombie':'frog','ember'][g.map]
        e.speed*=({frog:1.18,zombie:.8,scorpion:1.12,mummy:.92})[e.variant]||1
      }
      e.color=m.sky
    }
    g.enemies.push(e)
    if(e.boss)g.introduce?.(e)
    g.delay=Math.max(.39,1.84-.135*g.wave)
  }
  for(const e of g.enemies){
    e.chillFlash=(e.chillFlash||0)-dt
    e.age+=dt;e.wind-=dt;e.gravity-=dt
    e.frozen=Math.max(0,e.frozen-dt);e.slow-=dt;e.flash-=dt
    e.recoil=Math.max(0,(e.recoil||0)-dt*3.5)
    e.flat=Math.max(0,(e.flat||0)-dt)
    e.stun=Math.max(0,(e.stun||0)-dt)
    if(e.pulled||e.throwLeft>0||e.hp<=0||e.grabbed||e.frozen>0||e.flat>0)continue
    if(e.push>0){
      const step=Math.min(e.push,dt*(7+e.push*4))
      e.push-=step
      e.z=Math.max(-spawn,e.z-step)
      if(!g.practice)e.x=laneX(e.lane,-e.z)
      continue
    }
    if(g.practice){
      if(e.type==='bat')e.altitude=2.1+.38*Math.sin(e.phase+=dt*5)
      continue
    }
    if(e.stun>0)continue
    if(e.type==='catapult'){
      if((e.attack-=dt)<=0){
        shoot(g,e,true)
        const rock=g.arrows.at(-1)
        rock.rock=true;rock.damage=e.damage;rock.y=3
        e.attack=5
      }
      continue
    }
    if(lure(g,e,dt))continue
    const archer=e.type==='archer'
    if(e.type==='shaman'&&(e.heal-=dt)<=0){
      for(const ally of g.enemies){
        if(ally===e||ally.hp<=0||ally.hp>=ally.max||Math.hypot(e.x-ally.x,e.z-ally.z)>9)continue
        const amount=Math.min(ally.max-ally.hp,18+g.wave)
        ally.hp+=amount
        g.number(ally.x,ally.size*2,ally.z,'+'+amount,'#75ffab')
      }
      e.heal=3
    }
    if(e.boss){
      if(!e.rage&&e.hp<=e.max*.5){
        e.rage=true;e.speed*=1.45;e.special=Math.min(1.4,e.special)
        if(e.type==='monarch')g.queue.unshift('bat','bat','bat')
      }
      if((e.special-=dt)<=0){
        shoot(g,e,true)
        if(g.map===1)g.queue.push('orc')
        if(g.map===2)e.ward=2
        if(g.map===3)e.hp=Math.min(e.max,e.hp+30)
        if(g.map===4)g.queue.push('bomb')
        if(e.type==='troll')e.z=Math.min(-gate,e.z+3)
        if(e.type==='monarch')g.queue.unshift('bat')
        e.special=e.rage?3.6:6
      }
    }
    if(e.type==='bat'||e.type==='monarch')e.altitude=(e.type==='bat'?2.1:1.45)+.38*Math.sin(e.phase+=dt*5)
    const dash=e.type==='bomb'&&e.z>-gate-9?1.85:1
    const end=-gate-(archer?13*pace:0)
    if(e.z<end){
      e.z=Math.min(end,e.z+terrainSpeed(g,e)*e.speed*dash*pace*dt*(e.slow>0?.4:1))
      e.x=laneX(e.lane,-e.z)
    }else if((e.attack-=dt)<=0){
      if(e.type==='bomb'){
        g.hurt(e.damage);e.hp=0
        g.fx?.kill(e)
        g.fx?.impact?.({i:6,x:e.x,y:.3,z:e.z,radius:3})
        continue
      }
      if(archer)shoot(g,e,false)
      else g.hurt(e.damage,e)
      e.attack=archer?Math.max(1.2,2.2-.055*g.wave):e.rage?1:1.48
    }
  }
  g.arrows=g.arrows.filter(a=>{
    const pulled=pullProjectile(g,a,dt)
    if(pulled!==null)return pulled
    a.age+=dt
    a.x+=dt*a.vx;a.y+=dt*a.vy;a.z+=dt*a.vz
    if(a.rock){
      const t=a.age/a.duration
      a.y=3+1.9*t+32*t*(1-t)
    }
    if(a.age<a.duration)return true
    g.hurt(a.damage)
    return false
  })
}
