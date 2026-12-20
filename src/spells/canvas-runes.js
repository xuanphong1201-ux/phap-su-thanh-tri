import {paintSeal} from './rune-art.js'
import {holeRadius} from './black-hole.js'
import {gravityRadius} from './fields.js'
import {skyDepth,barrel,isCharging,runeCount,runeColor,runeSpin,runeCharge,runeFlash,runePulse,descent,layerOpacity,palettes,runeSequence} from './rune-stack.js'

export function sealCanvas(k,hollow=false,color=hollow?'#ff3855':'#fff'){
  const map=document.createElement('canvas')
  map.width=map.height=hollow?256:512
  paintSeal(map.getContext('2d'),map.width,k,color,hollow)
  return map
}
const hex=c=>'#'+c.toString(16).padStart(6,'0')

const stamps=new Map()
export function stamp(i,k){
  const key=i*5+k
  if(!stamps.has(key))stamps.set(key,sealCanvas(k,true,hex(runeColor(i,k))))
  return stamps.get(key)
}

// Smaller, cached stamps for machines without WebGL. All positions still
// come from the fallback camera, including the start of the meteor.
export function canvasRunes(ctx,r){
  const sequence=runeSequence(),seals=descent.map((_,k)=>sealCanvas(k))
  let time,detail
  function disc(map,x,y,width,ratio,angle){
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(1,ratio)
    ctx.rotate(angle)
    ctx.drawImage(map,-width/2,-width/2,width,width)
    ctx.restore()
  }
  function stack(i,x,z,q,alpha,angles,c){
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
      const h=skyDepth(k,detail),opacity=layerOpacity(k,q,detail)
      if(!opacity)continue
      const flash=c?runeFlash(c,k):0,pulse=c?runePulse(c,q):1
      ctx.globalAlpha=Math.min(1,alpha*opacity*(.48+.34*q+.5*flash)*pulse)
      disc(c?stamp(i,k):seals[k],u+(a-u)*h,v+(b-v)*h,size*(1-h*.58)*(1+.08*flash+.3*(pulse-1)),.255-.09*h,angles[k])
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
      const c=g.channel
      if(!isCharging(c)||barrel(c.i)||!g.aim)return
      const [x,y,d]=r.project(g.aim.x,.15,g.aim.z)
      const q=runeCharge(c),pulse=runePulse(c,q)
      const n=c.i===4||c.i===10?1:runeCount(q,detail)
      const size=innerHeight*(c.i===21?2*holeRadius(g,q):c.i===12?2*gravityRadius(g,q):c.i===7?8*(1+q):5+5*q)/d
      ctx.save()
      ctx.globalCompositeOperation='lighter'
      ctx.shadowColor=hex(runeColor(c.i,0))
      ctx.shadowBlur=detail<.54?0:6
      for(let k=0;k<n;k++){
        const flash=runeFlash(c,k)
        ctx.globalAlpha=Math.min(1,.72*pulse+.28*flash)
        disc(stamp(c.i,k),x,y,size*(1-.15*k)*(1+.09*flash+.25*(pulse-1)),.29+.01*k,runeSpin(k,c.age))
      }
      ctx.restore()
    }
  }
}
