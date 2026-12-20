import {waveMesh} from './wave.js'
import {towerField} from './pylons.js'
import {gravityRadius,towerCapacity} from './fields.js'
import {T,V,PI,TAU,clamp,sin,cos,rand,pick,group,mesh} from '../scene/common.js'
import {spells} from './book.js'

// All flashes, arcs, streaks, rings and particles share the bounded instanced
// batches in vfx.js.
export function createDynamicFX({scene,crater,burst,streak,ring,arc,emit,illuminate,scorch,glow}){
  const pulses=[],spare=Array.from({length:24},()=>({pos:V()}))
  const velocity=V(),site=V(),orbitColors=[0xff7a2a,0x52c8ff],wolves=[]
  let detail=1
  function addPulse(i,origin,life,radius,color,face=false){
    const p=spare.pop()||pulses.shift()
    p.pos.copy(origin);p.age=0;p.i=i;p.life=life;p.radius=radius;p.color=color;p.face=face
    pulses.push(p)
  }
  const a=V(),b=V(),axis=V(),pos=V()
  const wave=waveMesh(scene),towers=towerField()
  const steel=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({metalness:.45}),towerCapacity)
  steel.frustumCulled=false
  steel.count=0
  steel.instanceMatrix.setUsage(T.DynamicDrawUsage)
  scene.add(steel)
  const bar=new T.Object3D(),tint=new T.Color()
  function line(x,y,z,u,v,w,size,color,electric){
    a.set(x,y,z);b.set(u,v,w)
    if(electric){
      streak(a,b,size,0x496bff,1.8)
      streak(a,b,size*.37,color,6)
      return
    }
    bar.position.copy(a).lerp(b,.5)
    bar.lookAt(b)
    bar.scale.set(size,size,a.distanceTo(b))
    bar.updateMatrix()
    steel.setMatrixAt(steel.count,bar.matrix)
    steel.setColorAt(steel.count++,tint.setHex(color))
  }
  function sparks(x,y,z,q){
    pos.set(x,y,z)
    glow(pos,2+q*2,0x75beff,3)
    if(rand()<detail*(.3+q))emit('spark',pos,velocity.set(rand(-3,3),rand(1,5),rand(-2,2)),0xddffff,.026,.43,10)
  }

  // Spectral wolves: translucent additive fur shell over a brighter core.
  const fur=new T.MeshBasicMaterial({color:0x6fcfff,transparent:true,opacity:.5,
    blending:T.AdditiveBlending,depthWrite:false})
  const core=new T.MeshBasicMaterial({color:0xe8fbff,transparent:true,opacity:.55,
    blending:T.AdditiveBlending,depthWrite:false})
  const eyeMat=new T.MeshBasicMaterial({color:0xfff6c2})
  const fangMat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9})
  const capsule=(r,l)=>new T.CapsuleGeometry(r,l,8,16)
  // A giant wolf head built along +z (snout forward), hinge at the jaw.
  function makeHead(){
    const root=group(scene),head=group(root)
    mesh(head,new T.SphereGeometry(1.6,24,18),fur,0,0,0).scale.set(1.05,.95,1.15)
    mesh(head,new T.SphereGeometry(1.05,20,14),core,0,.1,.2).scale.set(1,.9,1.1)
    // Mane: layered cones streaming backwards like ghost fire.
    for(let k=0;k<9;k++){
      const a=k/8*PI-PI/2
      const m=mesh(head,new T.ConeGeometry(.55,2.6,10),fur,Math.sin(a)*1.4,Math.cos(a)*1.2,-1.3)
      m.rotation.set(-PI/2-.5,0,-a*.6)
    }
    for(const x of [-1,1]){
      const ear=mesh(head,new T.ConeGeometry(.5,1.5,10),fur,x*.95,1.55,-.3);ear.rotation.set(-.35,0,-x*.3)
      const eye=mesh(head,new T.SphereGeometry(.2,12,8),eyeMat,x*.75,.45,1.35);eye.scale.set(1.4,.7,.6)
      const brow=mesh(head,capsule(.12,.6),fur,x*.7,.75,1.35);brow.rotation.z=x*1.9
    }
    const upper=group(head);upper.position.set(0,-.15,1.2)
    const snout=mesh(upper,capsule(.62,1.8),fur,0,0,1.15);snout.rotation.x=PI/2;snout.scale.set(1,.8,1)
    mesh(upper,new T.SphereGeometry(.28,12,8),eyeMat,0,.25,2.25).scale.set(1,.6,.7)
    const jaw=group(head);jaw.position.set(0,-.55,.9)
    const lower=mesh(jaw,capsule(.5,1.7),fur,0,-.1,1.3);lower.rotation.x=PI/2;lower.scale.set(.9,.55,1)
    for(const [grp,y,flip] of [[upper,-.45,1],[jaw,.22,-1]]){
      for(let k=0;k<6;k++){
        const side=k%2?1:-1,z=.6+Math.floor(k/2)*.6
        const fang=mesh(grp,new T.ConeGeometry(k<2?.17:.11,k<2?.75:.42,8),fangMat,side*.42,y,z+.3)
        fang.rotation.x=flip>0?PI:0
      }
    }
    root.visible=false
    return {root,head,jaw}
  }
  const heads=[makeHead(),makeHead()]
  function drawWolves(g,time){
    wolves.length=0
    if(g.wolves)for(const w of g.wolves)if(w.age>=0)wolves.push(w)
    heads.forEach((m,n)=>{
      const w=wolves[n]
      m.root.visible=!!w
      if(!w)return
      const fade=clamp(w.age*5)*clamp((1.95-w.age)*3)
      m.root.position.set(w.x,2.4+crater.groundOffset(w.x,w.z)+.25*Math.sin(time*9),w.z)
      // Face across the field toward the snap point, tilting with the bite.
      m.root.rotation.set(0,-w.side*PI/2,0)
      m.head.rotation.x=-.25*w.jaw+(w.age>.62?.18*Math.sin(w.age*24):0)
      m.head.rotation.z=w.age>.62?.2*Math.sin(w.age*20):0
      m.jaw.rotation.x=.95*w.jaw
      m.root.scale.setScalar(1.25+.1*w.level)
      fur.opacity=.5*fade;core.opacity=.55*fade;fangMat.opacity=.9*fade
      for(let k=0;k<3;k++){
        pos.set(w.x+w.side*rand(1,4),2.4+rand(-1.5,2),w.z+rand(-1.6,1.6))
        emit('haze',pos,velocity.set(w.side*rand(2,5),rand(.4,1.4),rand(-.5,.5)),0x9fe3ff,rand(.5,1.1),rand(.4,.8),-.3)
      }
      a.copy(m.root.position);a.x-=w.side*2.5
      glow(a,7,0x7fd8ff,1.6*fade)
      illuminate(a,0x7fd8ff,14*fade,16)
    })
  }

  function launch(i,p){
    if(i!==5&&i!==8)return
    const color=spells[i].light
    addPulse(i,p,i===5?.115:.2,i===5?.12:.28,color,true)
    for(let j=0;j<12;j++){
      const t=j*TAU/12,s=rand(.38,1.45)
      emit('spark',p,velocity.set(s*cos(t),s*sin(t),rand(-1.2,-.1)),j%2?color:0xfff9e1,.004,rand(.07,.16))
    }
  }

  function crush(site,radius){
    // The columns fall as a wave, then a second, slower plume hangs over the rim.
    for(let j=0;j<22;j++){
      const t=TAU*(j+rand())/22,d=rand(.27,.73)*radius,speed=rand(1.5,4)
      const r=rand(.45,1.08)
      a.set(site.x+d*cos(t),r*.58,site.z+d*sin(t))
      emit('boulder',a,velocity.set(speed*cos(t),rand(5,11.6),speed*sin(t)),
        pick([0x735245,0x57453b,0x998678,0x675654]),r,rand(1.45,2.15),17)
    }
    for(let j=0;j<110;j++){
      const t=rand(0,TAU),d=radius*rand(.17,.71),speed=rand(1,9)
      a.set(site.x+d*cos(t),.2,site.z+d*sin(t))
      emit('stone',a,velocity.set(speed*cos(t),rand(3,13),speed*sin(t)),
        pick([0x493a2d,0x96735a,0x615753]),rand(.034,.175),rand(.72,1.67),20)
      if(j%2)continue
      const lingering=j%4===0
      emit('haze',a,velocity.set(6*cos(t),rand(1.7,4),6*sin(t)),lingering?0xa68c81:0xceb79c,
        rand(2.3,4.6),lingering?rand(3,5):rand(1,1.7),lingering?.13:1.6)
    }
  }

  function impact(event){
    const {i,x,y,z,radius=1,charge=0}=event
    site.set(x,y,z)
    const color=spells[i].light
    if(i===5||i===11){
      burst(site,color,i===5?.8:2.5,false)
      return
    }
    if(i===6){
      scorch(site,radius*.37)
      for(let j=0;j<38;j++)emit('fire',site,velocity.set(rand(-6,6),rand(2,13),rand(-6,6)),color,rand(1,3),.68,9)
    }
    if(i===13){
      burst(site,0xbfefff,radius*.6,false)
      for(let j=0;j<6;j++)emit('haze',site,velocity.set(rand(-2,2),rand(1,3),rand(-2,2)),0x9fe3ff,rand(.4,.8),.6)
      return
    }
    if(i===14){
      burst(site,j2(),event.end?radius:1.2,!!event.end)
      if(event.end){
        scorch(site,radius*.8)
        addPulse(8,site,.7,radius*1.6,0xd9a8ff)
      }
      return
    }
    if(i===10){
      // A broad central channel restrikes between two independent forks.
      arc(velocity.set(x+1,29,z-2),site,0,3.1+charge*2)
      arc(velocity.set(x-4,17,z+1),site,.087,1.4+charge)
      arc(velocity.set(x+2,12,z-2),site,.16,1.8+charge)
      scorch(site,.85+charge*.66)
    }else if(i===12){
      crater.impact(event)
      crush(site,radius)
    }
    burst(site,color,radius,true)
    if(i===21)addPulse(8,site,.88,radius,color)
    if(i===8||i===12)addPulse(i,site,i===8?.92:.65,radius,color)
  }

  function pulse(p){
    const {i,pos:q,color,radius}=p,t=p.age/p.life
    if(p.face){
      ring(q,radius*Math.sqrt(t),color,6*(1-t),true)
      glow(q,radius*3,color,2*(1-t)**3)
    }else if(i===8){
      for(let j=0;j<4;j++){
        const u=clamp(1.6*t-j*.19)
        if(!u||u>=1)continue
        a.copy(q);a.y=.32+j*.43
        ring(a,radius*(1-(1-u)**3),j%2?0xfff5cf:color,5*(1-u))
      }
    }else{
      // Three discs of condensed air feed into the expanding pressure front.
      for(let j=0;j<3;j++){
        const h=clamp(1+j*.28-3*t)
        a.copy(q);a.y=.25+7*h*h
        ring(a,radius*(.66+h*.24+j*.05),color,5*(1-t))
      }
      for(let j=0;j<45;j++){
        const h=clamp(1-2.8*t+.23*sin(j*71)),r=radius*(.74+.18*sin(j*13))
        if(!h)continue
        a.set(q.x+r*cos(j*2.4),.21,q.z+r*sin(j*2.4))
        b.copy(a);b.y+=h*(3+2*cos(j))
        streak(a,b,.032,color,3*h)
      }
    }
  }

  function charged(p,time,light,core){
    const r=p.radius,q=p.charge
    if(p.i===6){
      axis.set(p.vx,0,p.vz).normalize()
      a.copy(pos).addScaledVector(axis,-Math.min(p.age*55,5+q*4))
      streak(pos,a,.12+q*.16,light,3)
      streak(pos,a,.085,core,7)
      for(let j=0;j<6;j++){
        b.copy(pos).lerp(a,rand())
        emit('fire',b,velocity.set(rand(-1,1),rand(1,4),1),light,rand(.45,1.45),.34)
      }
      glow(pos,4,light,4)
    }else if(p.i===7){
      ring(pos,r,light,2)
      for(let j=0;j<58;j++){
        const u=(j/58+time*.44)%1,t=u*TAU*3+j*PI+time*2,d=r*(.45+.53*u)
        a.set(p.x+d*cos(t),.25+u*5,p.z+d*sin(t))
        b.set(p.x+d*cos(t+.19),a.y+.11,p.z+d*sin(t+.19))
        streak(a,b,.018+.025*u,j%4?light:core,1.6)
        if(j%13===0)emit('spark',a,velocity.set(-3*sin(t),-4,3*cos(t)),core,.044,.52)
      }
    }else{
      a.copy(p.start)
      streak(pos,a,r*.27,light,1.6);streak(pos,a,r*.11,core,6)
      for(let j=0;j<8;j++){
        const t=time*4+j*PI/4
        b.set(p.x+cos(t)*r,.14,p.z+sin(t)*r)
        a.copy(b);a.y=3+2*sin(2*t)
        streak(a,b,.034,core,3)
        if(j%3===0)emit('spark',b,velocity.set(0,6,0),light,.036,.45)
      }
      ring(pos,r,core,4);glow(pos,r*3,light,4)
    }
    illuminate(pos,light,26+q*36)
  }

  function slash(p){
    wave.draw(p,detail)
    const step=Math.max(1,Math.ceil(p.path.length/(30*detail)))
    for(let k=0;k<p.path.length;k+=step){
      const v=p.path[k]
      a.set(v.x,v.y,p.z)
      glow(a,1.7*p.radius,0x37afff,1.3)
      b.copy(a);b.z+=Math.min(3,p.age*49)
      streak(a,b,.04*p.radius,0x41bfff,.85)
      if(rand()<.12)emit('spark',a,velocity.set(rand(-1,1),rand(-1,1),3),0xbaffff,.025,.25)
    }
  }

  const j2=()=>Math.random()<.5?0xff8a3c:0x6fd4ff
  // The fused orb: white-violet core, a fire and an ice orb orbiting it,
  // and a scorched-and-frosted trail behind it.
  function fusion(p,time){
    const r=p.radius*.42
    glow(pos,r*4.2,0xc77dff,4)
    glow(pos,r*2,0xffffff,6)
    for(let k=0;k<2;k++){
      const color=orbitColors[k],t=time*9+k*PI
      const steps=detail>.6?24:12
      for(let j=0;j<=steps;j++){
        const u=j/steps,phase=t-7.8*u,d=r*(1.25-.92*u)
        b.set(pos.x+cos(phase)*d,pos.y+sin(phase)*d*.74,pos.z+u*Math.min(5,p.age*20))
        if(j)streak(a,b,(.035+.105*(1-u))*r,color,3.8*(1-u))
        a.copy(b)
      }
      a.set(pos.x+cos(t)*r*1.25,pos.y+sin(t)*r*.925,pos.z)
      glow(a,r*1.6,color,5)
      emit(k?'spark':'fire',a,velocity.set(rand(-1,1),rand(0,2),rand(1,4)),color,k?.03:rand(.5,.9),rand(.25,.5),k?2:0)
    }
    // Short tapered comet tail, never long enough to reach the camera.
    b.copy(pos);b.z+=Math.min(5,p.age*20)
    streak(pos,b,r*.32,0xc77dff,1.6)
    streak(pos,b,r*.12,0xffffff,3)
    for(const x of [-1,1]){
      a.set(pos.x+x*p.radius,.12,pos.z)
      emit(x<0?'fire':'spark',a,velocity.set(x*rand(1,3),rand(1,4),rand(0,3)),x<0?0xff7a2a:0x8fe4ff,x<0?rand(.5,1):.03,.5,x<0?0:4)
    }
  }
  function missile(p,time){
    pos.copy(p)
    const {light,core}=spells[p.i]
    if(p.i===14){fusion(p,time);illuminate(pos,light,40);return}
    if(spells[p.i].charge)return charged(p,time,light,core)
    if(p.i===11)slash(p)
    else if(p.i===10){
      a.copy(pos)
      for(let j=1;j<=10;j++){
        b.copy(pos).lerp(p.start,.062*j)
        b.x+=rand(-.28,.28);b.y+=rand(-.34,.34)
        streak(a,b,.19,light,1.4)
        streak(a,b,.06,core,6)
        a.copy(b)
      }
      glow(pos,4.6,light,4)
    }else{
      const len=2.2
      axis.subVectors(p.start,pos)
      a.copy(pos).addScaledVector(axis,Math.min(1,len/Math.max(.01,axis.length())))
      streak(pos,a,.032,light,3.8)
      a.lerp(pos,.79)
      streak(pos,a,.062,core,7)
      glow(pos,.77,light,3)
    }
    illuminate(pos,light,p.i===5?2:p.i===10?54:18)
  }

  function status(e,time){
    if(!e.stun&&!e.grabbed)return
    if(e.frozen>0){
      for(let j=0;j<7;j++){
        const t=j*TAU/7
        a.set(e.x+.55*e.size*cos(t),.08+(e.altitude||0),e.z+.55*e.size*sin(t))
        b.copy(a);b.y+=e.size*(1.6+.6*cos(t*3))
        streak(a,b,.15*e.size,0x65dcff,.74)
      }
      return
    }
    const held=e.grabbed
    pos.set(e.x,crater.groundOffset(e.x,e.z)+(e.lift||0)+e.size*(held?1:2.38),e.z)
    const r=e.size*(held?.94:.53),color=held?0xff9c40:0xffdb51
    ring(pos,r,color,3.7)

    for(let j=0;j<3;j++){
      const t=5*time+TAU*j/3
      a.set(pos.x+r*cos(t),pos.y+.15*sin(t*2),pos.z+r*sin(t))
      glow(a,.66,color,4.3)
      b.copy(a);a.y-=.13;b.y+=.13;streak(a,b,.025,color,5)
      a.y+=.13;b.y-=.13;a.x-=.1;b.x+=.1;streak(a,b,.025,color,5)
    }
  }

  function update(g,dt,time){
    wave.hide()
    detail=g.detail??1
    steel.count=0
    towers.draw(g,dt,time,line,sparks)
    if(steel.count)steel.instanceMatrix.needsUpdate=steel.instanceColor.needsUpdate=true
    if(g.channel?.i===12){
      const q=g.channel.charge,r=gravityRadius(g,q)
      for(let j=0;j<72*detail;j++){
        const u=(j*.618+time*.58)%1,t=time*5+j*2.4+u*4,d=r*(1-.68*u)
        a.set(g.aim.x+d*cos(t),.2+u*(2+4*q),g.aim.z+d*sin(t))
        b.set(g.aim.x+d*cos(t+.22),a.y+.14,g.aim.z+d*sin(t+.22))
        streak(a,b,.035+.04*q,j%3?0x943aff:0xffbcff,2)
      }
    }
    crater.update(dt)
    for(let j=pulses.length-1;j>=0;j--){
      const p=pulses[j]
      if((p.age+=dt)>=p.life){spare.push(p);const tail=pulses.pop();if(j<pulses.length)pulses[j]=tail}
      else pulse(p)
    }
    for(const p of g.shots)if(p.i>=5)missile(p,time)
    for(const e of g.enemies)if(!e.captured)status(e,time)
    drawWolves(g,time)
  }
  function clear(){
    wave.hide();steel.count=0;towers.clear()
    for(const m of heads)m.root.visible=false
    while(pulses.length)spare.push(pulses.pop())
    crater.clear()
  }
  return {launch,impact,update,clear}
}
