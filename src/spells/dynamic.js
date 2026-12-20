import {gravityRadius} from './fields.js'
import {burn} from './combat.js'
import {gate,spawn} from '../enemies/road.js'
import {spells} from './book.js'

const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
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
  const radius=i===8?12+level:i===10?5+charge*3+level*.5:gravityRadius(g,charge)
  g.collateral?.(point,radius)
  const site={i,...point,y:.18,radius,charge,duration:5+level}
  for(const e of g.enemies){
    if(e.hp<=0||distance(e,point)>radius)continue
    if(i===8){
      e.stun=2.1+.45*level
      hit(g,e,24)
    }else if(i===10)hit(g,e,(105+charge*245)*(1+.23*level))
    else{
      if(!e.grabbed)e.lift=0
      e.flat=.85
      e.slow=Math.max(e.slow||0,4)
      e.push=0
      hit(g,e,(135+270*charge)*(1+.24*level))
    }
  }
  if(i!==8)g.flash={i,age:0,charge}
  shake(g,i===8?10:i===10?16+charge*12:36)
  impact(g,site)
}

export function releaseSpell(g,i,sign,start,hit){
  const level=i===5?0:rank(g,i),point={...g.aim}
  const p={report:g.report,i,...start,start,point,level,age:0,seen:new Set()}
  if(i===8||i===12)return blast(g,i,point,level,clamp(sign.charge||0),hit)
  if(i===13)return summonWolves(g,start,level,sign.side||(point.x<0?-1:1),point)
  if(i===14){
    const charge=clamp(sign.charge||0)
    const d=Math.max(.01,distance(start,point)),speed=34
    Object.assign(p,{charge,radius:(3+charge*13+level*.6)*(g.mods?.special14?1.5:1),
      damage:(150+270*charge)*(1+.23*level),
      vx:(point.x-start.x)*speed/d,vz:Math.min(-8,(point.z-start.z)*speed/d),y:Math.max(1.4,start.y)})
    shake(g,8+charge*10)
    g.shots.push(p)
    return
  }
  if(spells[i].charge){
    const q=clamp(sign.charge||0)
    Object.assign(p,{charge:q,tick:0,damage:(1+.21*level)*(1+2*q)})
    if(i===6){
      const d=Math.max(1,distance(start,point))
      Object.assign(p,{vx:55*(point.x-start.x)/d,vz:55*(point.z-start.z)/d,
        radius:.55+q,range:d+Math.min(8,Math.max(0,spawn+point.z))})
    }else{
      Object.assign(p,point,{y:.24,radius:(i===7?4:1.1)*(1+q)+level*.34,life:i===7?3+q*2:1+q*1.6,originCursor:g.cursor})
      if(g.mods?.['special'+i])p.radius*=i===7?1.5:2
      impact(g,p)
    }
    g.shots.push(p)
    return
  }
  if(i===11){
    const path=sign.path
    let length=0
    for(let j=1;j<path.length;j++)length+=Math.hypot(path[j].x-path[j-1].x,path[j].y-path[j-1].y)
    const power=Math.min(1,length/12)
    Object.assign(p,{path,length,damage:(78+90*power)*(1+.23*level),
      radius:.55+.75*power+level*.15,x:path[0].x,y:path[0].y,z:-5,seen:new Map()})
    shake(g,7)
  }else if(i===10){
    p.charge=clamp(sign.charge||0)
  }else{
    const speed=85
    const d=Math.max(.01,distance(start,point))
    Object.assign(p,{vx:(point.x-start.x)*speed/d,vz:(point.z-start.z)*speed/d,vy:(1-start.y)*speed/d})
  }
  if(i===5&&g.mods?.special5)for(const side of [-1,1])g.shots.push({...p,vx:p.vx+side*7})
  g.shots.push(p)
}

function trail(g,p){
  if(!g.mods?.['special'+p.i]||p.age<(p.nextFire||0))return
  p.nextFire=p.age+.08
  burn(g,p,true)
}
export function moveDynamic(g,p,dt,hit){
  p.age+=dt
  const {i,level,start,point}=p
  if(i===14){
    const prev={x:p.x,z:p.z}
    p.x+=p.vx*dt;p.z+=p.vz*dt
    p.y+=(1.6+p.radius*.32-p.y)*Math.min(1,dt*6)
    g.collateral?.(p,p.radius)
    swept(g,prev,p,p.radius,p.seen,e=>{
      hit(g,e,p.damage)
      if(e.hp>0){
        e.stun=Math.max(e.stun||0,1.1)
        e.push=e.boss?4:9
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
    if(g.mods?.special10)for(const side of [-1,1])blast(g,i,{...point,x:point.x+side*5},level,p.charge*.5,hit)
    return false
  }
  if(i===11){
    const from=p.z
    p.z-=49*dt
    // Sweep the entire upright polyline in depth. Clip each segment against
    // the actor's expanded vertical bounds before testing horizontal overlap.
    for(const e of g.enemies){
      if(e.hp<=0||p.seen.has(e)&&p.seen.get(e)===e.serial)continue
      const r=p.radius+.65*e.size
      if(e.z>from+r||e.z<p.z-r)continue
      const foot=(e.altitude||0)+(e.lift||0)
      for(let j=1;j<p.path.length;j++){
        const a=p.path[j-1],b=p.path[j],dx=b.x-a.x,dy=b.y-a.y
        const lo=foot-p.radius,hi=foot+2.2*e.size+p.radius
        if(Math.min(a.y,b.y)>hi||Math.max(a.y,b.y)<lo)continue
        const x1=a.x+dx*(dy?clamp((lo-a.y)/dy):0)
        const x2=a.x+dx*(dy?clamp((hi-a.y)/dy):1)
        if(e.x<Math.min(x1,x2)-r||e.x>Math.max(x1,x2)+r)continue
        p.seen.set(e,e.serial)
        hit(g,e,p.damage)
        break
      }
    }
    // Sample the whole edge for fire upgrades and collateral, not just its tip.
    for(const v of g.villagers||[]){
      if(v.z>from+p.radius||v.z<p.z-p.radius)continue
      for(let j=1;j<p.path.length;j++){
        const a=p.path[j-1],b=p.path[j]
        if(v.x<Math.min(a.x,b.x)-p.radius||v.x>Math.max(a.x,b.x)+p.radius)continue
        g.collateral?.(v,1)
        break
      }
    }
    if(g.mods?.special11&&p.age>=(p.nextFire||0)){
      p.nextFire=p.age+.08
      const ember=p.path[Math.floor(p.age*83)%p.path.length]
      burn(g,{i,x:ember.x,z:p.z},true)
    }
    return p.z>-spawn-4
  }
  if(i===7||i===9){
    if(i===9&&g.cursor&&g.fx?.ground&&(Math.hypot(g.cursor.x-(p.originCursor?.x??0),g.cursor.y-(p.originCursor?.y??0))>6||p.follow)){
      p.follow=true
      const q=g.fx.ground(g.cursor.x,g.cursor.y)
      const follow=1-Math.exp(-14*dt)
      p.x+=(q.x-p.x)*follow;p.z+=(q.z-p.z)*follow
    }
    if((p.tick-=dt)<=0){
      g.collateral?.(p,p.radius)
      p.tick+=i===7?.38:.14
      for(const e of g.enemies){
        if(e.hp<=0||distance(p,e)>p.radius+.5*e.size)continue
        hit(g,e,(i===7?9:12)*p.damage,i===7)
        e.push=0
        if(i===7&&p.charge>=1)e.frozen=e.stun=Math.max(.65,e.stun||0)
      }
    }
    return p.age<p.life
  }
  const prev={x:p.x,z:p.z}
  p.z+=p.vz*dt;p.x+=p.vx*dt
  g.collateral?.(p,p.radius||1)
  if(i===6){
    trail(g,p)
    p.y=Math.max(1.15,start.y-p.age*14)
    swept(g,prev,p,p.radius,p.seen,e=>hit(g,e,66*p.damage))
    if(p.age*55<p.range)return true
    p.radius=3+4*p.charge+.5*level
    g.collateral?.(p,p.radius)
    for(const e of g.enemies)if(e.hp>0&&distance(e,p)<p.radius)hit(g,e,54*p.damage)
    p.y=.26
    impact(g,p)
    return false
  }
  p.y=Math.max(.85,p.y+p.vy*dt)
  const stopped=swept(g,prev,p,.21,p.seen,e=>{
    hit(g,e,19,false,true)
    impact(g,{i,x:e.x,y:e.size,z:e.z})
  },true)
  return !stopped&&p.z>-spawn-3&&Math.abs(p.x)<35&&p.age<2
}

// Sói Hồn: a giant spectral wolf head lunges in from the side of the field,
// snaps its jaws on the aim point and drags everything it caught off-screen.
// Rank 2+ sends a second head from the other side a moment later.
const LUNGE=.5,SNAP=.62,DRAG=1.5
export function summonWolves(g,start,level,side=1,point=g.aim){
  g.wolves??=[]
  const sides=level>=2?[side,-side]:[side]
  if(g.mods?.special13)sides.push(-sides.at(-1))
  sides.forEach((s,n)=>{
    const p={x:point.x+n*1.5*s,z:Math.min(-gate,point.z-n*3)}
    g.wolves.push({report:g.report,side:s,point:p,x:s*30,z:p.z,age:-n*.55,level,jaw:0,
      radius:3.4+.45*level,carried:[],done:false})
  })
  shake(g,4)
}
export function stepWolves(g,dt,hit){
  if(!g.wolves?.length)return
  for(const w of g.wolves){
    if(g.practice)g.report=w.report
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
  g.collateral?.(w.point,w.radius)
  shake(g,14+2*w.level)
  impact(g,{i:13,x:w.point.x,y:1.2,z:w.point.z,radius:w.radius})
  for(const e of g.enemies){
    if(e.hp<=0||e.grabbed||distance(e,w.point)>w.radius+.5*e.size)continue
    if(e.machine||e.boss||e.type==='boss'){hit(g,e,(220+60*w.level));continue}
    hit(g,e,8+4*w.level)
    if(e.hp<=0)continue
    e.grabbed=true;e.wolfSerial=e.serial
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
