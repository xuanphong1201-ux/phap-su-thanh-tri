import {gate,spawn,pace,laneX} from './road.js'

export const types={
  goblin:{hp:39,speed:3.6,damage:7,size:1,color:'#82b638',gold:11},
  orc:{hp:116,speed:1.85,damage:16,size:1.55,color:'#42866c',gold:20},
  archer:{hp:57,speed:2.55,damage:9,size:1.12,color:'#bd6791',gold:16},
  boss:{hp:630,speed:1.45,damage:34,size:2.5,color:'#cf394b',gold:115}
}
export function startWave(g){
  g.wave++
  g.pool??=[]
  g.pool.push(...(g.enemies||[]))
  g.enemies=[];g.arrows=[];g.delay=.35
  g.queue=Array.from({length:5+g.wave*2},(_,i)=>{
    if(g.wave%5===0 && i===1)return 'boss'
    if(g.wave>=2 && i%5===3)return 'archer'
    return i%4===2?'orc':'goblin'
  })
}

function shoot(g,e,heavy){
  const y=heavy?3.9:1.5
  const duration=((-e.z-gate)/pace+2)/(heavy?13:16)
  g.arrows.push({x:e.x,y,z:e.z,heavy,age:0,duration,
    vx:-e.x/duration,vy:(4.9-y)/duration,vz:(-2-e.z)/duration})
}

export function advance(g,dt){
  g.delay-=dt
  if(g.queue.length&&g.delay<=0){
    const type=g.queue.shift(),spec=types[type]
    const hp=Math.round(spec.hp*(1+(g.wave-1)*.115))
    const lane=type==='boss'?0:(Math.random()*2-1)*.88
    const e=g.pool.pop()||{}
    Object.assign(e,spec,{type,hp,max:hp,lane,x:laneX(lane,spawn),z:-spawn,
      slow:0,flash:0,attack:.7,special:6,phase:Math.random()*6,serial:(e.serial||0)+1,
      stun:0,push:0,recoil:0,flat:0,grabbed:false,fling:null,lift:0,roll:0})
    g.enemies.push(e)
    g.delay=Math.max(.53,1.85-.11*g.wave)
  }
  for(const e of g.enemies){
    e.slow-=dt;e.flash-=dt
    e.recoil=Math.max(0,(e.recoil||0)-dt*3.5)
    e.flat=Math.max(0,(e.flat||0)-dt)
    e.stun=Math.max(0,(e.stun||0)-dt)
    if(e.grabbed||e.fling||e.flat>0)continue
    if(e.push>0){
      const step=Math.min(e.push,dt*(7+e.push*4))
      e.push-=step
      e.z=Math.max(-spawn,e.z-step)
      e.x=laneX(e.lane,-e.z)
      continue
    }
    if(e.stun>0)continue
    const archer=e.type==='archer'
    if(e.type==='boss'&&(e.special-=dt)<=0){
      shoot(g,e,true)
      e.special=7
    }
    const end=-gate-(archer?13*pace:0)
    if(e.z<end){
      e.z=Math.min(end,e.z+e.speed*pace*dt*(e.slow>0?.4:1))
      e.x=laneX(e.lane,-e.z)
    }else if((e.attack-=dt)<=0){
      if(archer)shoot(g,e,false)
      else g.hurt(e.damage)
      e.attack=archer?2.7:1.55
    }
  }
  g.arrows=g.arrows.filter(a=>{
    a.age+=dt
    a.x+=dt*a.vx;a.y+=dt*a.vy;a.z+=dt*a.vz
    if(a.age<a.duration)return true
    g.hurt(a.heavy?42:9)
    return false
  })
}
