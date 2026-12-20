import {T,textureCanvas} from '../scene/common.js'

// Glowing spell circles painted on the battlefield before a big spell lands,
// and a rune portal that tears open in the sky above a falling meteor.
// Each spell gets its own glyph layout and colour so they read at a glance.
const TAU=Math.PI*2
const looks={
  6:{color:0xff7235,points:5,rings:3,glyphs:15},
  7:{color:0x72eaff,points:6,rings:3,glyphs:24},
  9:{color:0xffdf67,points:11,rings:2,glyphs:22},
  8:{color:0xffae32,points:7,rings:4,glyphs:14},
  4:{color:0xff8a3d,points:7,rings:3,glyphs:18},
  10:{color:0x8fd8ff,points:6,rings:2,glyphs:12},
  11:{color:0xbfe9ff,points:4,rings:2,glyphs:10},
  12:{color:0xb06bff,points:8,rings:3,glyphs:20},
  13:{color:0x7fe0ff,points:5,rings:2,glyphs:10},
  14:{color:0xe3a6ff,points:9,rings:3,glyphs:16}
}

// Runes are drawn from short strokes so no font or external art is needed.
function glyph(g,x,y,s,seed){
  const r=n=>{seed=(seed*9301+49297)%233280;return seed/233280*n}
  g.beginPath()
  g.moveTo(x,y-s)
  g.lineTo(x,y+s)
  for(let k=0;k<2+Math.floor(r(2));k++){
    const a=r(1)<.5?-1:1,h=y-s+r(2*s)
    g.moveTo(x,h);g.lineTo(x+a*s*.7,h+(r(1)<.5?-1:1)*s*.5)
  }
  g.stroke()
}
function circleTexture({points,rings,glyphs},size=512){
  return textureCanvas(size,size,(g,w)=>{
    const c=w/2
    g.strokeStyle='#fff';g.fillStyle='#fff';g.lineCap='round';g.lineJoin='round'
    g.shadowColor='#fff';g.shadowBlur=10
    // Outer double ring with tick marks.
    g.lineWidth=7;g.beginPath();g.arc(c,c,c*.94,0,TAU);g.stroke()
    g.lineWidth=3;g.beginPath();g.arc(c,c,c*.86,0,TAU);g.stroke()
    for(let k=0;k<72;k++){
      const a=k/72*TAU,l=k%6?.025:.06
      g.beginPath();g.moveTo(c+Math.cos(a)*c*.86,c+Math.sin(a)*c*.86)
      g.lineTo(c+Math.cos(a)*c*(.86-l),c+Math.sin(a)*c*(.86-l));g.stroke()
    }
    // Rune band.
    g.lineWidth=3.2
    for(let k=0;k<glyphs;k++){
      const a=k/glyphs*TAU,x=c+Math.cos(a)*c*.75,y=c+Math.sin(a)*c*.75
      g.save();g.translate(x,y);g.rotate(a+Math.PI/2);glyph(g,0,0,c*.05,k*37+points);g.restore()
    }
    g.lineWidth=4;g.beginPath();g.arc(c,c,c*.65,0,TAU);g.stroke()
    // Star polygon.
    g.lineWidth=4.5;g.beginPath()
    const step=points%2?2:Math.max(2,points/2-1)
    for(let k=0;k<=points;k++){
      const a=(k*step%points)/points*TAU-Math.PI/2
      const x=c+Math.cos(a)*c*.63,y=c+Math.sin(a)*c*.63
      k?g.lineTo(x,y):g.moveTo(x,y)
    }
    g.stroke()
    // Inner rings and nodes.
    for(let k=1;k<=rings;k++){
      g.lineWidth=2.5;g.beginPath();g.arc(c,c,c*(.12+.11*k),0,TAU);g.stroke()
    }
    for(let k=0;k<points;k++){
      const a=k/points*TAU-Math.PI/2
      g.beginPath();g.arc(c+Math.cos(a)*c*.63,c+Math.sin(a)*c*.63,c*.03,0,TAU);g.fill()
    }
    g.beginPath();g.arc(c,c,c*.05,0,TAU);g.fill()
  },false)
}
function portalTexture(size=512){
  return textureCanvas(size,size,(g,w)=>{
    const c=w/2
    // Spiral arms that fade into the centre.
    for(let arm=0;arm<5;arm++){
      g.beginPath()
      for(let t=0;t<1;t+=.01){
        const a=arm/5*TAU+t*4.4,r=c*(.95-t*.85)
        const x=c+Math.cos(a)*r,y=c+Math.sin(a)*r
        t?g.lineTo(x,y):g.moveTo(x,y)
      }
      g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=14;g.shadowColor='#fff';g.shadowBlur=18;g.stroke()
    }
    const glow=g.createRadialGradient(c,c,0,c,c,c*.5)
    glow.addColorStop(0,'rgba(255,255,255,1)');glow.addColorStop(.4,'rgba(255,255,255,.55)');glow.addColorStop(1,'rgba(255,255,255,0)')
    g.fillStyle=glow;g.beginPath();g.arc(c,c,c*.5,0,TAU);g.fill()
  },false)
}

export function createRunes(scene,crater){
  const flat=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
  const textures=new Map(Object.entries(looks).map(([i,look])=>[+i,circleTexture(look)]))
  const portalMap=portalTexture()
  const pool=[]
  function material(map,color){
    return new T.MeshBasicMaterial({map,color,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4})
  }
  for(let i=0;i<20;i++){
    const inner=new T.Mesh(flat,material(textures.get(4),0xffffff))
    const outer=new T.Mesh(flat,material(textures.get(4),0xffffff))
    const root=new T.Group()
    root.add(outer,inner);root.renderOrder=3;root.visible=false;scene.add(root)
    pool.push({root,inner,outer})
  }
  let cursor=0,detail=1
  function circle(){return pool[cursor++]}
  // Sky portal: two counter-rotating discs plus a rune ring around them.
  const portal=new T.Group()
  const swirl=new T.Mesh(new T.CircleGeometry(1,48),material(portalMap,0xffb070))
  const swirl2=new T.Mesh(new T.CircleGeometry(1,48),material(portalMap,0xff5a2a))
  const ring=new T.Mesh(new T.PlaneGeometry(2.6,2.6),material(textures.get(4),0xffd29a))
  swirl2.scale.setScalar(.7)
  portal.add(ring,swirl,swirl2);portal.visible=false;scene.add(portal)
  const flashes=[],spare=Array.from({length:8},()=>({}))
  // Flying earth: rocks and dirt clods burst up from big impacts, bounce once
  // and settle. One instanced mesh keeps it to a single draw call.
  const MAX=320
  const rockGeo=new T.DodecahedronGeometry(1,0)
  const rockMat=new T.MeshStandardMaterial({roughness:.95,flatShading:true})
  const rocks=new T.InstancedMesh(rockGeo,rockMat,MAX)
  rocks.castShadow=true;rocks.frustumCulled=false
  rocks.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const tint=new T.Color(),dummy=new T.Object3D(),palette=[0x6b5440,0x7d6650,0x5a4636,0x8f8a80,0x6e6a62,0x4e6a2e]
  for(let k=0;k<MAX;k++){rocks.setColorAt(k,tint.setHex(palette[k%palette.length]))}
  rocks.count=0;scene.add(rocks)
  const bits=[],free=Array.from({length:MAX},()=>({}))
  function debris(x,z,count,power){
    for(let k=0;k<count*detail&&free.length;k++){
      const b=free.pop()
      const a=Math.random()*TAU,r=Math.random()*power*.35
      bits.push(b)
      b.x=x+Math.cos(a)*r;b.y=.2;b.z=z+Math.sin(a)*r
      b.vx=Math.cos(a)*(1+Math.random()*power*.8);b.vz=Math.sin(a)*(1+Math.random()*power*.8)
      b.vy=4+Math.random()*power*1.6;b.size=.07+Math.random()**2*.32*Math.min(2,power/4)
      b.rx=Math.random()*TAU;b.ry=Math.random()*TAU;b.spin=(Math.random()-.5)*14
      b.age=0;b.bounced=false;b.color=palette[Math.floor(Math.random()*palette.length)]
    }
  }
  function stepDebris(dt){
    let n=0
    for(let k=bits.length-1;k>=0;k--){
      const b=bits[k]
      b.age+=dt
      b.vy-=22*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
      b.rx+=b.spin*dt;b.ry+=b.spin*.7*dt
      const floor=(crater?.groundOffset?.(b.x,b.z)||0)+b.size*.6
      if(b.y<floor){
        b.y=floor
        if(!b.bounced&&b.vy<-3){b.vy*=-.32;b.vx*=.5;b.vz*=.5;b.bounced=true}
        else{b.vy=0;b.vx*=.8;b.vz*=.8;b.spin*=.8}
      }
      const fade=Math.min(1,(3.2-b.age)/.6)
      if(fade<=0){free.push(b);const tail=bits.pop();if(k<bits.length)bits[k]=tail;continue}
      dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(b.rx,b.ry,0)
      dummy.scale.setScalar(b.size*fade);dummy.updateMatrix()
      rocks.setMatrixAt(n,dummy.matrix);rocks.setColorAt(n,tint.setHex(b.color));n++
    }
    rocks.count=n
    rocks.instanceMatrix.needsUpdate=true
    if(rocks.instanceColor)rocks.instanceColor.needsUpdate=true
  }

  function place(m,i,x,z,size,spin,alpha,time){
    if(!m)return
    m.root.visible=true
    const look=looks[i]
    const tex=textures.get(i)
    m.inner.material.map=m.outer.material.map=tex
    m.inner.material.color.setHex(0xffffff).lerp(tint.setHex(look.color),.35)
    m.outer.material.color.setHex(look.color)
    m.inner.material.opacity=alpha;m.outer.material.opacity=alpha*.8
    m.root.position.set(x,(crater?.groundOffset?.(x,z)||0)+.06,z)
    m.inner.scale.setScalar(size*.62);m.outer.scale.setScalar(size)
    m.inner.rotation.y=-spin*1.6;m.outer.rotation.y=spin
    m.inner.position.y=.02+.04*Math.sin(time*6)
  }
  function update(g,time,dt=1/60){
    cursor=0;detail=g.detail??1
    stepDebris(Math.min(.05,dt))
    for(const m of pool){m.root.visible=false}
    portal.visible=false
    // Charging spells project their circle onto the aim point.
    const c=g.channel
    if(c&&looks[c.i]&&g.aim){
      const grow=Math.min(1,(c.age||0)*2.5),charge=c.charge??Math.min(1,(c.age||0)/1.5)
      place(circle(),c.i,g.aim.x,g.aim.z,(3.2+2.4*charge)*grow,time*(.8+charge*2),.55+.45*Math.sin(time*9)*.3,time)
    }
    // Charging a meteor opens the sky portal; it widens with the charge.
    if(c?.i===4&&g.aim){
      const q=c.charge||0,open=Math.min(1,(c.age||0)*2)
      place(circle(),4,g.aim.x,g.aim.z,(5+30*q)*open,time*(1+2*q),.6+.4*q,time)
      portal.visible=true
      portal.position.set(g.aim.x*(1-q),24+6*q,(g.aim.z-6)*(1-q)+(-22)*q)
      portal.lookAt(0,5.6,0)
      portal.scale.setScalar((.1+5*open)*(1+2.2*q))
      swirl.rotation.z=time*(3+6*q);swirl2.rotation.z=-time*(4.5+8*q);ring.rotation.z=time*(.6+1.5*q)
      ring.material.opacity=swirl.material.opacity=open;swirl2.material.opacity=open*.9
    }
    // Meteors: a circle marks the landing zone, a portal opens above it.
    for(const p of g.shots||[]){
      if(p.i===7||p.i===9)place(circle(),p.i,p.x,p.z,2*p.radius,time,.62,time)
      if(p.i!==4||!p.point)continue
      const t=Math.min(1,(p.age||0)/(23/32))
      place(circle(),4,p.point.x,p.point.z,4+(2*p.radius-4)*Math.min(1,t*2),time*1.4,.9,time)
      portal.visible=true
      portal.position.set(p.point.x,24,p.point.z-6)
      portal.lookAt(0,5.6,0)
      const open=Math.min(1,t*3)
      portal.scale.setScalar(.1+7*open)
      swirl.rotation.z=time*3;swirl2.rotation.z=-time*4.5;ring.rotation.z=time*.6
      ring.material.opacity=swirl.material.opacity=open;swirl2.material.opacity=open*.9
    }
    // Afterglow where a big spell has just landed.
    for(let k=flashes.length-1;k>=0;k--){
      const f=flashes[k]
      f.age+=dt
      const life=1-f.age/1.1
      if(life<=0){spare.push(f);const tail=flashes.pop();if(k<flashes.length)flashes[k]=tail;continue}
      place(circle(),f.i,f.x,f.z,f.size*(1+f.age*.6),time*.5,life*life,time)
    }
  }
  const rubble={4:46,8:10,6:22,10:20,12:102,13:14,14:28}
  function flash(event){
    if(event.i===14&&!event.end)return
    if(rubble[event.i])debris(event.x,event.z,rubble[event.i],{4:9,12:7,14:6,10:5}[event.i]||3.5)
    if(!looks[event.i]||event.i===11)return
    const size={4:2*(event.radius||10),10:9,12:20,13:7,14:8}[event.i]||6
    const f=spare.pop()||flashes.shift()
    f.i=event.i;f.x=event.x;f.z=event.z;f.size=size;f.age=0
    flashes.push(f)
  }
  function clear(){while(flashes.length)spare.push(flashes.pop());while(bits.length)free.push(bits.pop());rocks.count=0;for(const m of pool){m.root.visible=false}portal.visible=false}
  return {update,flash,clear,dispose(){for(const map of textures.values())map.dispose()}}
}
