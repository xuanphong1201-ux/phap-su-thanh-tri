import {T,V,PI,sin,cos,quad,radial,textureCanvas} from '../scene/common.js'
import {paintSeal} from './rune-art.js'
import {skyDepth,runeFlash,runePulse,crownHeight,descent,layerOpacity,palettes,runeSequence} from './rune-stack.js'

export function createSkyRunes(scene,camera,sprite){
  const sequence=runeSequence()
  // Single-channel coverage keeps fine script bright in distant mip levels.
  const seals=descent.map((_,k)=>textureCanvas(512,512,(ctx,w)=>{
    ctx.fillStyle='#000'
    ctx.fillRect(0,0,w,w)
    paintSeal(ctx,w,k)
  },false))
  const shaft=textureCanvas(128,128,(ctx,w)=>{
    const beam=ctx.createLinearGradient(0,0,w,0)
    for(const [p,a] of [[0,0],[.32,.08],[.47,.36],[.495,1],[.505,1],[.53,.36],[.68,.08],[1,0]]){
      const v=Math.round(a*255)
      beam.addColorStop(p,'rgb('+v+','+v+','+v+')')
    }
    ctx.fillStyle=beam
    ctx.fillRect(0,0,w,w)
  },false)
  // Shade the air behind the seals just enough for white strokes to read
  // against bright midday clouds. This layer writes no bloom marker.
  const veil=radial([[0,'#301432'],[.54,'#421943aa'],[1,'#4c205600']])
  function plane(map){
    const backdrop=map===veil
    const material=new T.MeshBasicMaterial({
      ...(backdrop?{map}:{alphaMap:map,blending:T.AdditiveBlending}),
      transparent:true,depthWrite:false,fog:false,side:T.DoubleSide})
    material.forceSinglePass=true
    const m=new T.Mesh(quad,material)
    m.renderOrder=backdrop?1:4
    m.visible=false
    scene.add(m)
    return m
  }
  const pool=Array.from({length:3},()=>({discs:seals.map(plane),beam:plane(shaft),air:plane(veil)}))
  const pos=V(),tint=new T.Color()
  let time,detail,count
  function draw(i,x,z,q,alpha,angles,c){
    if(alpha<=0)return
    const {discs,beam,air}=pool[count++]
    const [color,core]=palettes[i]
    const top=crownHeight(z,camera.fov),span=top-2.45
    const height=-2*z*Math.tan(camera.fov*PI/360)
    const size=Math.min(height*.42,height*camera.aspect*.72,span*1.35)*(.66+.34*q)*(.86+.14*alpha)
    const pulse=c?runePulse(c):1,power=(3.6+4.1*q)*pulse
    if(detail>=.54){
      air.visible=true
      air.position.set(x,top-span*.27,z)
      air.scale.set(size*1.65,span*1.6,1)
      air.material.opacity=alpha*.34
    }
    for(let k=0;k<discs.length;k++){
      const opacity=alpha*layerOpacity(k,q,detail)
      if(!opacity)continue
      const disc=discs[k],h=skyDepth(k,detail),flash=c?runeFlash(c,k):0,y=top-span*h
      disc.visible=true
      disc.position.set(x,y,z)
      // Slight cant toward the lens keeps even the horizon disc legible.
      disc.rotation.set(-PI/2+Math.atan2(y-5.65,-z)-(.26-.09*h),0,angles[k])
      disc.scale.setScalar(size*(1-.58*h)*(1+.07*flash+.3*(pulse-1)))
      disc.material.opacity=opacity
      disc.material.color.setHex(color).lerp(tint.setHex(core),k%2?.55:.19).multiplyScalar(power*(1-.27*h)*(1+2*flash))
      sprite(pos.set(x,y,z),size*(.82-.4*h),color,opacity*(.6+.48*q),0,.29)
    }
    beam.visible=true
    beam.position.set(x,top-.5*span,z)
    beam.scale.set(size*.16,span,1)
    beam.material.color.setHex(color).lerp(tint.setHex(core),.45).multiplyScalar(power*.64)
    beam.material.opacity=alpha
    const orb=size*(.12+.036*q+.006*sin(6*time))
    pos.set(x,top+size*.032,z)
    sprite(pos,orb*4,color,alpha*2.4)
    sprite(pos,orb,core,alpha*18)
    sprite(pos,orb*3,core,alpha*3,0,.056,2)
    const motes=Math.floor((22+36*q)*detail)
    for(let k=0;k<motes;k++){
      const u=(k*.618+time*(.26+.075*(k%4)))%1
      const angle=k*2.4+u*2.5,r=size*(.12+.39*u)*(.61+.39*cos(k*17))
      pos.set(x+r*cos(angle),2.45+u*(span+size*.13),z+r*sin(angle))
      const twinkle=sin(PI*u)*(.6+.4*cos(k+time*7))
      sprite(pos,size*(k%5?.027:.055),k%3?core:color,alpha*twinkle*7,0,1.5,2)
    }
  }
  function hide(){
    for(const {discs,beam,air} of pool){
      air.visible=beam.visible=false
      for(const disc of discs)disc.visible=false
    }
  }
  return {
    update(g,dt,clock){
      hide()
      time=clock;detail=g.detail??1;count=0
      sequence.update(g,dt,draw)
    },
    clear(){hide();sequence.clear()}
  }
}
