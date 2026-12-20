import {paintSeal} from './rune-art.js'
import {gravityRadius} from './fields.js'
import {handRune,descent,layerOpacity,palettes,runeSequence} from './rune-stack.js'

export function sealCanvas(k,hollow=false){
  const map=document.createElement('canvas')
  map.width=map.height=hollow?256:512
  paintSeal(map.getContext('2d'),map.width,k,hollow?'#ff3855':'#fff',hollow)
  return map
}
const hex=c=>'#'+c.toString(16).padStart(6,'0')

// Smaller, cached stamps for machines without WebGL. All positions still
// come from the fallback camera, including the start of the meteor.
export function canvasRunes(ctx,r){
  const sequence=runeSequence(),seals=descent.map((_,k)=>sealCanvas(k))
  const target=sealCanvas(2,true)
  let time,detail
  function disc(map,x,y,width,ratio,angle){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(1,ratio)
    ctx.rotate(angle)
    ctx.drawImage(map,-width/2,-width/2,width,width)
    ctx.restore()
  }
  function stack(i,x,z,q,alpha,angles){
    const [u,v]=r.project(x,r.crown(z),z),[a,b]=r.project(x,1.5,z)
    const size=Math.min(innerHeight*.39,innerWidth*.65,Math.max(32,(b-v)*1.55))*(.66+.34*q)
    const [color,core]=palettes[i].map(hex)
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    ctx.shadowColor=color
    ctx.shadowBlur=detail<.54?0:10
    ctx.globalAlpha=alpha*(.54+.46*q)
    ctx.strokeStyle=color
    ctx.lineWidth=size*.032
    ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(u,v)
    ctx.globalAlpha*=.28
    ctx.stroke()
    ctx.globalAlpha=alpha
    ctx.lineWidth=Math.max(1,size*.006)
    ctx.strokeStyle=core
    ctx.stroke()
    for(let k=0;k<5;k++){
      const h=descent[k],opacity=layerOpacity(k,q,detail)
      if(!opacity)continue
      ctx.globalAlpha=alpha*opacity*(.52+.45*q)
      disc(seals[k],u+(a-u)*h,v+(b-v)*h,size*(1-h*.58),.255-.09*h,angles[k])
    }
    ctx.shadowBlur=0
    ctx.globalAlpha=alpha
    const radius=size*.22,orb=ctx.createRadialGradient(u,v,0,u,v,radius)
    orb.addColorStop(0,'#fff')
    orb.addColorStop(.17,core)
    orb.addColorStop(.4,color+'80')
    orb.addColorStop(1,color+'00')
    ctx.fillStyle=orb
    ctx.fillRect(u-radius,v-radius,2*radius,2*radius)
    ctx.fillStyle=core
    for(let k=0;k<32*detail;k++){
      const t=(time*.35+k*.618)%1
      ctx.globalAlpha=alpha*Math.sin(t*Math.PI)
      ctx.beginPath()
      ctx.arc(a+(u-a)*t+Math.sin(k*7+t*3)*size*(.15+.33*t),b+(v-b)*t,1+k%3*.42,0,7)
      ctx.fill()
    }
    ctx.restore()
  }
  return {
    clear:sequence.clear,
    draw(g,dt,clock){
      time=clock;detail=g.detail??1
      sequence.update(g,dt,stack)
      if(!g.channel||handRune(g.channel.i)||g.channel.i===2)return
      const [x,y,d]=r.project(g.aim.x,.15,g.aim.z)
      ctx.save()
      ctx.shadowColor='#ff163b'
      ctx.shadowBlur=detail<.54?0:9
      ctx.globalAlpha=Math.min(1,g.channel.age*8)
      disc(target,x,y,innerHeight*(g.channel.i===12?2*gravityRadius(g,g.channel.charge):5)/d,.29,time*.76)
      ctx.restore()
    }
  }
}
