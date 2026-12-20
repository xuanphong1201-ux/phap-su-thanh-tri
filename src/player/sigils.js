import {barrel,isCharging,runeCount,runeCharge,runeColor,runePulse,runeSpin,runeFlash} from '../spells/rune-stack.js'
import {spells} from '../spells/book.js'
import {T,V,PI,TAU,Y,clamp,sin,cos,group,add,mesh,quad,textureCanvas,halo,poseDummy} from '../scene/common.js'

// A two-ended lightning spear. The continuous channel crosses behind the
// knuckles and its smaller forks jump over the glove on separate paths.
function lightning(parent){
  const root=group(parent)
  const glow=halo(root,0x437dff,.58,0,0,.074)
  const material=new T.MeshBasicMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false})
  const arcs=add(root,new T.InstancedMesh(new T.CylinderGeometry(1,1,1,5),material,256))
  const tint=new T.Color(),axis=V(),a=V(),b=V(),branch=V(),tip=V()
  arcs.frustumCulled=false
  arcs.instanceMatrix.setUsage(T.DynamicDrawUsage)
  function stroke(p,q,width,color,strength){
    axis.subVectors(q,p)
    const length=axis.length()
    poseDummy.position.lerpVectors(p,q,.5)
    poseDummy.quaternion.setFromUnitVectors(Y,axis.normalize())
    poseDummy.scale.set(width,length+width,width)
    poseDummy.updateMatrix()
    arcs.setMatrixAt(arcs.count,poseDummy.matrix)
    arcs.setColorAt(arcs.count++,tint.setHex(color).multiplyScalar(strength))
  }
  function pulse(time,charge,side){
    const beat=Math.floor(time*21)
    const flicker=.85+.15*sin(144*time)
    glow.material.opacity=flicker*(.51+.47*charge)
    arcs.count=0
    for(const end of [-1,1]){
      const reach=end*(end===1?.44:.28)*(.65+.59*charge)
      a.set(0,0,0)
      for(let k=1;k<=18;k++){
        const u=k/18,x=u*reach
        const zig=.032*sin(k*1.73)+.016*sin(k*14.1+beat)
        b.set(-side*x,.42*x+zig,.017*cos(beat+k))
        const r=(.0037+charge*.0046)*(1.08-.8*u)
        stroke(a,b,3*r,0x1b57ff,.96*flicker)
        stroke(a,b,r,0x94eaff,7*flicker)
        if(k%4===1){
          branch.copy(a)
          const fork=sin(beat+k+end)
          for(let j=1;j<=6;j++){
            const h=j/6
            tip.copy(a)
            tip.x-=h*.104*side*end
            tip.y+=.12*fork*h+.015*sin(beat+j*5)
            tip.z+=k<6?.16*h:.031*h
            stroke(branch,tip,.0021*(1.1-h),0x65baff,6*flicker)
            branch.copy(tip)
          }
        }
        a.copy(b)
      }
    }
    arcs.instanceMatrix.needsUpdate=arcs.instanceColor.needsUpdate=true
  }
  return {root,pulse}
}

function sword(parent){
  const root=group(parent)
  const sigil=textureCanvas(256,256,g=>{
    g.translate(128,128)
    g.lineJoin='round'
    g.strokeStyle='#79f5ff'
    g.lineWidth=3
    g.beginPath();g.arc(0,0,97,0,TAU);g.stroke()
    for(let i=0;i<24;i++){
      g.rotate(TAU/24)
      g.beginPath();g.moveTo(0,-94);g.lineTo(0,i%3?-88:-78);g.stroke()
    }
    // Faceted blade, swept quillons and a diamond pommel.
    g.fillStyle='#ebffff'
    g.beginPath()
    g.moveTo(0,-79);g.lineTo(15,-46);g.lineTo(8,24)
    g.lineTo(39,13);g.lineTo(33,29);g.lineTo(5,35)
    g.lineTo(5,56);g.lineTo(12,63);g.lineTo(0,74)
    g.lineTo(-12,63);g.lineTo(-5,56);g.lineTo(-5,35)
    g.lineTo(-33,29);g.lineTo(-39,13);g.lineTo(-8,24)
    g.lineTo(-15,-46);g.closePath();g.fill()
    g.fillStyle='#2195cb'
    g.beginPath();g.moveTo(0,-71);g.lineTo(11,-46);g.lineTo(5,20);g.lineTo(0,28);g.fill()
    for(const s of [-1,1]){
      g.beginPath();g.moveTo(s*42,-33);g.lineTo(s*53,-15)
      g.lineTo(s*42,3);g.lineTo(s*31,-15);g.closePath();g.stroke()
    }
  })
  const light={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
  const blade=mesh(root,quad,new T.MeshBasicMaterial({...light,map:sigil}))
  blade.material.color.setRGB(2.3,3.6,4.6)
  blade.scale.setScalar(.177)
  const ring=new T.RingGeometry(.073,.077,96,1,PI/2)
  const timer=mesh(root,ring,new T.MeshBasicMaterial(light))
  timer.material.color.setRGB(.51,3.6,4.8)
  const glow=halo(root,0x28cdff,.21)
  function pulse(time,charge){
    glow.material.opacity=.3+.14*sin(8*time)
    ring.setDrawRange(0,6*Math.ceil(96*clamp(charge)))
    blade.rotation.z=-.41+.083*sin(4*time)
  }
  return {root,pulse}
}

function gravity(parent){
  const root=group(parent)
  // A dark core, spiralling accretion disc and a thin ring of bright glyphs.
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{clock:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){
        v=uv*2.-1.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 v;
      uniform float clock;
      float band(float d,float w){return 1.-smoothstep(.0,w,abs(d));}
      void main(){
        float r=length(v);
        float a=atan(v.y,v.x+.00001);
        float arm=a*3.+log(r+.1)*8.+clock*6.;
        float stream=pow(.5+.5*sin(arm+.25*sin(a*8.-clock)),3.);
        float corona=band(r-.248,.084);
        float ring=band(r-.257,.021);
        float rim=band(r-.73,.014)+.62*band(r-.778,.008);
        float tick=band(r-.752,.049)*smoothstep(.88,.99,cos(32.*a-clock*33.));
        float haze=1.-smoothstep(.21,.98,r);
        float gas=haze*stream*(.58+.42*sin(arm*4.-r*14.));
        vec3 color=vec3(.013,.003,.041)+vec3(.47,.037,1.5)*(gas+corona+.21*haze);
        color+=vec3(2.5,.91,5.)*(ring+.45*rim+tick);
        color*=smoothstep(.166,.251,r);
        gl_FragColor=vec4(color,clamp(haze*(.36+stream)+ring+rim+tick+1.-smoothstep(.21,.34,r),0.,1.));
      }`
  })
  mesh(root,quad,material).scale.setScalar(.419)
  const motes=add(root,new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshStandardMaterial({
    color:0x352749,flatShading:true,roughness:.81,emissive:0x330978
  }),21))
  motes.frustumCulled=false
  motes.instanceMatrix.setUsage(T.DynamicDrawUsage)
  function pulse(time){
    material.uniforms.clock.value=time
    for(let k=0;k<motes.count;k++){
      const u=(time*.91+k*.473)%1,a=k*2.4-u*(2.6+4*u),r=.207-.152*u
      poseDummy.position.set(r*cos(a),r*sin(a),.033*sin(k+a))
      poseDummy.rotation.set(a,k,a*.71)
      poseDummy.scale.setScalar((k%3?.006:.012)*sin(PI*u))
      poseDummy.updateMatrix()
      motes.setMatrixAt(k,poseDummy.matrix)
    }
    motes.instanceMatrix.needsUpdate=true
  }
  return {root,pulse}
}

export function createSigils(handCamera,seals){
  const palm=Array.from({length:2},()=>seals.map(map=>{
    const disc=mesh(handCamera,quad,new T.MeshBasicMaterial({map,transparent:true,
      depthWrite:false,depthTest:false,blending:T.AdditiveBlending}))
    disc.renderOrder=6
    return disc
  }))
  const focus=group(handCamera)
  const light=new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending})
  const meter=mesh(focus,new T.RingGeometry(.105,.114,96,1,PI/2),light)
  mesh(focus,new T.RingGeometry(.099,.101,96),light)
  const spear=group(focus)
  mesh(spear,new T.CylinderGeometry(.006,.009,.6,8),light)
  mesh(spear,new T.ConeGeometry(.036,.16,6),light,0,.37)
  const haloLight=halo(focus,0xffffff,.42)
  const orbit=add(focus,new T.InstancedMesh(new T.OctahedronGeometry(),light,36))
  orbit.frustumCulled=false
  function charge(c,rig,time){
    const q=c.charge,color=spells[c.i].light
    focus.visible=true
    rig.focus.getWorldPosition(focus.position)
    focus.position.z+=.06
    focus.scale.setScalar(rig.root.scale.x*(.78+.48*q))
    light.color.setHex(color).multiplyScalar(2+q)
    haloLight.material.emissive.setHex(color)
    haloLight.material.opacity=.28+.57*q
    meter.geometry.setDrawRange(0,Math.ceil(q*96)*6)
    spear.visible=c.i===6
    spear.rotation.z=rig.s*.84
    spear.scale.setScalar(.35+q)
    for(let k=0;k<36;k++){
      const u=k/36,a=u*TAU*3+time*(3+q*5)
      const r=(.04+.12*u)*(.65+.6*q)
      if(c.i===6)poseDummy.position.set(-rig.s*(u-.5)*.5,(u-.5)*.45+.026*sin(a),.04*cos(a))
      else if(c.i===7)poseDummy.position.set(r*cos(a),u*.24-.08,r*sin(a))
      else poseDummy.position.set(r*cos(a),r*sin(a),.04*sin(a*3))
      poseDummy.rotation.set(time,a,a)
      poseDummy.scale.set(.004,.008+q*(c.i===9?.036:.012),.004)
      poseDummy.updateMatrix();orbit.setMatrixAt(k,poseDummy.matrix)
    }
    orbit.instanceMatrix.needsUpdate=true
  }
  const bolt=lightning(handCamera),blade=sword(handCamera),vortex=gravity(handCamera)
  function hide(){
    for(const stack of palm)for(const disc of stack)disc.visible=false
    focus.visible=bolt.root.visible=blade.root.visible=vortex.root.visible=false
  }
  function update(channel,rig,time,detail,other){
    hide()
    if(isCharging(channel)&&!barrel(channel.i)){
      const q=runeCharge(channel),pulse=runePulse(channel,q)
      const n=runeCount(q,detail)
      const both=channel.i===2||channel.i===4
      for(let j=0;j<(both?2:1);j++)for(let k=0;k<n;k++){
        const hand=j?other:rig
        const disc=palm[j][k],flash=runeFlash(channel,k)
        disc.visible=true
        hand.focus.getWorldPosition(disc.position)
        disc.scale.setScalar(hand.root.scale.x*(.24+.057*k)*(1+.04*flash))
        disc.rotation.set(.18+.04*k,hand.s*(.26-.07*k),runeSpin(k,channel.age))
        disc.material.color.setHex(runeColor(channel.i,k)).multiplyScalar((2+4*flash)*pulse)
        disc.material.opacity=.55+.3*flash
      }
    }
    if(channel&&channel.i!==12&&channel.i!==2&&spells[channel.i].charge)return charge(channel,rig,time)
    if(!channel||channel.i<10||channel.i>12)return
    const {i,age,stage}=channel
    const effect=i===10?bolt:i===11?blade:vortex
    const {root}=effect
    root.visible=true
    // Anchor the shaft inside the grip. Keep the two seals facing the player.
    if(i===10)rig.wrist.localToWorld(root.position.set(0,.041,-.064))
    else rig.focus.getWorldPosition(root.position)
    const size=rig.root.scale.x
    if(i!==10)root.position.z=Math.max(root.position.z,rig.root.position.z+.069*size)
    const drawing=stage==='drawing'
    root.scale.setScalar(size*(.41+.59*clamp(age*8))*(drawing?.79:1)*(i!==11?.72+.64*channel.charge:1))
    const fill=i!==11?channel.charge:clamp(1-age/8)
    effect.pulse(time,fill,rig.s)
  }
  hide()
  return {update,hide,get vortex(){return vortex.root.visible?vortex.root:null}}
}
