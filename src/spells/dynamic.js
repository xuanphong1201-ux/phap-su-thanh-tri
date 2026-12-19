import {gate,spawn,laneX,bend} from '../enemies/road.js'
import {spells} from './book.js'

const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
const rand=(a,b)=>a+Math.random()*(b-a)
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const rank=(g,i)=>Math.max(0,g.p[spells[i].unlock]-1)
const impact=(g,p)=>g.fx?.impact?.(p)
const shake=(g,n)=>{g.shake=Math.max(g.shake||0,n)}

// Sweep the whole frame, including corners of a polyline, even on slow GPUs.
function swept(g,a,b,radius,seen,visit,firstOnly=false){
  const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz
  let victim,best=Infinity
  for(const e of g.enemies){
    if(e.hp<=0||seen.has(e))continue
    const t=clamp(((e.x-a.x)*dx+(e.z-a.z)*dz)/(len2||1))
    if(Math.hypot(e.x-a.x-dx*t,e.z-a.z-dz*t)>radius+.66*e.size)continue
    if(firstOnly){
      if(t<best){best=t;victim=e}
    }else{
      seen.add(e)
      visit(e)
    }
  }
  if(victim)visit(victim)
  return !!victim
}

function blast(g,i,point,level,charge,hit){
  const radius=i===8?12+level:i===10?5+charge*3+level*.5:7+level*.65
  const site={i,...point,y:.18,radius,charge,duration:5+level}
  for(const e of g.enemies){
    if(e.hp<=0||distance(e,point)>radius)continue
    if(i===8){
      e.stun=2.1+.45*level
      hit(g,e,24)
    }else if(i===10)hit(g,e,(105+charge*245)*(1+.23*level))
    else{
      e.flat=.85
      e.slow=Math.max(e.slow||0,4)
      e.push=0
      hit(g,e,270+65*level)
    }
  }
  if(i!==8)g.flash={i,age:0,charge}
  shake(g,i===8?10:i===10?16+charge*12:36)
  impact(g,site)
}

export function releaseSpell(g,i,sign,start,hit){
  const level=i===5?0:rank(g,i),point={...g.aim}
  const p={i,...start,start,point,level,age:0,seen:new Set()}
  if(i===8||i===12)return blast(g,i,point,level,0,hit)
  if(i===13)return summonWolves(g,start,level,sign.side||(point.x<0?-1:1),point)
  if(i===14){
    const charge=clamp(sign.charge||0)
    const d=Math.max(.01,distance(start,point)),speed=34
    Object.assign(p,{charge,radius:3+charge*2.6+level*.6,
      damage:(150+270*charge)*(1+.23*level),
      vx:(point.x-start.x)*speed/d,vz:Math.min(-8,(point.z-start.z)*speed/d),y:Math.max(1.4,start.y)})
    shake(g,8+charge*10)
    g.shots.push(p)
    return
  }
  if(i===9){
    const e=sign.enemy
    e.grabbed=true
    e.lift=1
    e.push=0
    return
  }
  if(i===11){
    const path=sign.path
    const lengths=path.map((v,j)=>j?distance(v,path[j-1]):0)
    const length=lengths.reduce((a,b)=>a+b,0)
    const damage=(78+Math.min(90,length*5))*(1+.23*level)
    Object.assign(p,{path,lengths,length,damage,progress:0,segment:1,travel:0,
      radius:.87+level*.15,...path[0],y:.55})
    shake(g,7)
  }else if(i===10){
    p.charge=clamp(sign.charge||0)
  }else if(i===7){
    Object.assign(p,{radius:5.2+.6*level,direction:sign.direction||1,vx:0,vz:-32})
  }else{
    const speed=i===5?85:106
    const d=Math.max(.01,distance(start,point))
    Object.assign(p,{vx:(point.x-start.x)*speed/d,vz:(point.z-start.z)*speed/d,vy:(1-start.y)*speed/d})
  }
  g.shots.push(p)
}

export function moveDynamic(g,p,dt,hit){
  p.age+=dt
  const {i,level,start,point}=p
  if(i===14){
    const prev={x:p.x,z:p.z}
    p.x+=p.vx*dt;p.z+=p.vz*dt
    p.y+=(1.6+p.radius*.32-p.y)*Math.min(1,dt*6)
    swept(g,prev,p,p.radius,p.seen,e=>{
      hit(g,e,p.damage)
      if(e.hp>0){
        e.stun=Math.max(e.stun||0,1.1)
        if(e.type==='boss')e.push=4
        else fling(g,{enemy:e,vx:(e.x>=p.x?1:-1)*rand(18,30),vz:-rand(4,14)})
      }
      impact(g,{i,x:e.x,y:e.size,z:e.z,radius:1.4})
    })
    shake(g,3+p.charge*4)
    if(p.z>-spawn-4&&p.age<3)return true
    impact(g,{i,x:p.x,y:.3,z:p.z,radius:p.radius,charge:p.charge,end:true})
    return false
  }
  if(i===10){
    const t=clamp(p.age/.21)
    p.x=start.x+(point.x-start.x)*t
    p.z=start.z+(point.z-start.z)*t
    p.y=start.y*(1-t)+19*t*(1-t)
    if(t<1)return true
    blast(g,i,point,level,p.charge,hit)
    return false
  }
  if(i===11){
    p.progress=clamp(p.age/.52)
    const end=p.length*p.progress
    while(p.segment<p.path.length){
      const a=p.path[p.segment-1],b=p.path[p.segment],len=p.lengths[p.segment]
      const t=len&&p.progress<1?clamp((end-p.travel)/len):1
      const next={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t}
      swept(g,p,next,p.radius,p.seen,e=>hit(g,e,p.damage))
      Object.assign(p,next)
      if(t<1)return true
      p.travel+=len
      if(p.segment===p.path.length-1)break
      p.segment++
    }
    impact(g,p)
    return false
  }
  const prev={x:p.x,z:p.z}
  p.z+=p.vz*dt
  if(i===7){
    const t=clamp(p.age/.23)
    p.x=start.x*(1-t)+point.x*t
    p.y=start.y*(1-t)+t*.96
  }else{
    p.x+=p.vx*dt
    p.y=Math.max(.85,p.y+p.vy*dt)
  }
  const stopped=swept(g,prev,p,i===7?p.radius:.21,p.seen,e=>{
    if(i===7){
      e.push=(5+level)*(e.type==='boss'?.45:1)
      hit(g,e,48+14*level)
    }else{
      hit(g,e,i===5?19:135+36*level)
      impact(g,{i,x:e.x,y:e.size,z:e.z})
    }
  },i===5)
  return !stopped&&p.z>-spawn-3&&Math.abs(p.x)<35&&p.age<2
}

// Recover the road coordinate after dragging across lanes. Recycling or
// releasing a target must never leave a reference attached to the next spawn.
export function drop(e){
  e.grabbed=false
  e.fling=null
  e.lift=e.roll=0
  const d=-e.z
  e.lane=clamp((e.x-bend(d))/(laneX(1,d)-bend(d)),-1,1)
  e.x=laneX(e.lane,d)
}
export function fling(g,c){
  const e=c.enemy
  e.grabbed=false
  const level=rank(g,9),radius=2+.33*level
  const v=Math.hypot(c.vx,c.vz),k=Math.min(.29,10/(v||1))
  e.fling={age:0,level,radius,seen:new Set([e]),x:e.x,z:e.z,
    dx:c.vx*k,dz:c.vz*k,spin:Math.sign(c.vx)||1}
}

export function stepThrows(g,dt,hit){
  for(const e of g.enemies){
    const f=e.fling
    if(!f||e.hp<=0)continue
    const t=clamp((f.age+=dt)/.52),travel=1-(1-t)**2
    const prev={x:e.x,z:e.z}
    e.z=clamp(f.z+f.dz*travel,-spawn,-gate)
    e.x=clamp(f.x+f.dx*travel,laneX(-1,-e.z),laneX(1,-e.z))
    e.lift=(1-t)*(1.15+12*t)
    e.roll=f.spin*t*4*Math.PI
    const damage=83+f.level*24
    swept(g,prev,e,f.radius,f.seen,other=>{
      other.stun=.68
      hit(g,other,damage)
    })
    if(t>=1){
      drop(e)
      impact(g,{i:9,x:e.x,y:.28,z:e.z,radius:f.radius})
      e.stun=1.2
      hit(g,e,damage)
      shake(g,8)
    }
  }
}

// Sói Hồn: a giant spectral wolf head lunges in from the side of the field,
// snaps its jaws on the aim point and drags everything it caught off-screen.
// Rank 2+ sends a second head from the other side a moment later.
const LUNGE=.5,SNAP=.62,DRAG=1.5
export function summonWolves(g,start,level,side=1,point=g.aim){
  g.wolves??=[]
  const sides=level>=2?[side,-side]:[side]
  sides.forEach((s,n)=>{
    const p={x:point.x+n*1.5*s,z:Math.min(-gate-6,point.z-n*3)}
    g.wolves.push({side:s,point:p,x:s*30,z:p.z,age:-n*.55,level,jaw:0,
      radius:3.4+.45*level,carried:[],done:false})
  })
  shake(g,4)
}
export function commandBite(){return false}
export function stepWolves(g,dt,hit){
  if(!g.wolves?.length)return
  for(const w of g.wolves){
    const before=w.age
    w.age+=dt
    if(w.age<0)continue
    const edge=w.side*30,mouth=w.point.x+w.side*1.2
    if(w.age<LUNGE){
      // Lunge in with the jaws wide open.
      const t=w.age/LUNGE,f=1-(1-t)**3
      w.x=edge+(mouth-edge)*f;w.z=w.point.z;w.jaw=1
    }else if(w.age<SNAP){
      w.x=mouth;w.jaw=1-(w.age-LUNGE)/(SNAP-LUNGE)
      if(before<SNAP-.04&&w.age>=SNAP-.04)chomp(g,w,hit)
    }else{
      // Drag the catch back out of the field, shaking it like a rag doll.
      const t=Math.min(1,(w.age-SNAP)/DRAG),f=t*t
      w.jaw=0
      w.x=mouth+(edge*1.15-mouth)*f
      w.z=w.point.z-Math.sin(t*Math.PI)*2
      w.carried.forEach((e,k)=>{
        if(e.hp<=0||e.serial!==e.wolfSerial)return
        e.x=w.x-w.side*(1.2+.4*k)+Math.sin(w.age*22+k)*.4
        e.z=w.z+Math.cos(w.age*17+k)*.5
        e.lift=2.2+Math.sin(w.age*25+k)*.5
        e.roll=Math.sin(w.age*30+k)*1.2
      })
      if(t>=1)release(g,w,hit)
    }
  }
  g.wolves=g.wolves.filter(w=>!w.done)
}
function chomp(g,w,hit){
  shake(g,14+2*w.level)
  impact(g,{i:13,x:w.point.x,y:1.2,z:w.point.z,radius:w.radius})
  for(const e of g.enemies){
    if(e.hp<=0||e.grabbed||distance(e,w.point)>w.radius+.5*e.size)continue
    if(e.type==='boss'){hit(g,e,(220+60*w.level));continue}
    hit(g,e,8+4*w.level)
    if(e.hp<=0)continue
    e.grabbed=true;e.fling=null;e.wolfSerial=e.serial
    w.carried.push(e)
  }
}
function release(g,w,hit){
  w.done=true
  for(const e of w.carried){
    if(e.serial!==e.wolfSerial||e.hp<=0)continue
    // Dragged off the battlefield: gone for good, gold still paid.
    e.grabbed=false;e.lift=e.roll=0
    hit(g,e,e.hp+1)
  }
  w.carried.length=0
}
