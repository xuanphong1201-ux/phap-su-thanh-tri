import {handRune,isCharging,barrel,runeCount,runeSpin,runeCharge,runePulse,runeFlash} from '../spells/rune-stack.js'
import {poseGesture} from './pose.js'
import {spells} from '../spells/book.js'
import {sealCanvas,stamp} from '../spells/canvas-runes.js'

// Draw the same finger curls and thrust keyframes when WebGL is unavailable.
export function canvasHands(ctx,g){
  const seal=sealCanvas(2,true)
  let action,sign
  function cue(i,event){action={i,age:0,side:event?.side||1,finger:event?.finger}}
  function prepare(dt,s){
    sign=s
    if(action&&(action.age+=dt)>.72)action=null
  }
  function paint(w,h,time,project){
    const motion=g.channel||action
    const id=motion?.i??sign?.combo?.i??sign?.id??g.active
    for(const side of [-1,1]){
      const live=sign?.hands.find(p=>p.side===side)
      const key=live&&motion?.stage?null:poseGesture(motion,side)
      const p=key||live
      const curls=p?.curls||[.4,...[1,2,3,4].map(j=>side===1&&id>=0&&id<=3&&id!==2&&(id===3||j>id+1)?1:0)]
      const unit=Math.min(w/18,h/10)
      ctx.save()
      ctx.translate(w*(p?.x??.5+side*.31),h*(p?.y??.83))
      ctx.rotate(id===21&&key&&motion.stage?-key.roll:p?.roll??side*.35);ctx.scale(side*unit,unit)
      function stroke(x,y,u,v,r,color){
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v)
        ctx.strokeStyle=color;ctx.lineWidth=r;ctx.lineCap='round';ctx.stroke()
      }
      stroke(0,.32,.23,4,.86,'#282642')
      stroke(-.4,.56,.4,.56,.18,'#cd9749')
      stroke(0,.12,0,-.26,1,'#ac6546')
      for(let j=0;j<5;j++){
        const x=(j-2.5)*.22,c=curls[j],y=j?-.39:0
        const u=x*(1.42-.4*c),v=y-(j?.89:.43)*(1-.88*c)
        stroke(x,y,u,v,.23,'#804938')
        stroke(x,y,u,v,.17,'#e39968')
      }
      if(motion||live||g.fury){
        const color=g.fury?'#ff6814':spells[id]?.color||'#ffdc78'
        const r=.24+.5*(g.channel?.charge||sign?.combo?.progress||sign?.progress||Math.max(0,1-(action?.age||0)*2))
        const halo=ctx.createRadialGradient(0,-.42,0,0,-.42,r)
        halo.addColorStop(0,color);halo.addColorStop(1,color+'00')
        ctx.fillStyle=halo;ctx.fillRect(-r,-.42-r,2*r,2*r)
      }
      if(isCharging(g.channel)&&(id===2||id===4||(motion.side||1)===side)){
        const q=runeCharge(motion),pulse=runePulse(motion,q)
        const n=runeCount(q,g.detail)
        const x=w*(p?.x??.5+side*.31),y=h*(p?.y??.83)-unit*.4
        const [u,v]=barrel(id)&&g.aim?project(g.aim.x,1.4,g.aim.z):[x,y]
        ctx.restore()
        ctx.save()
        ctx.globalCompositeOperation='lighter'
        for(let k=0;k<n;k++){
          const flash=runeFlash(motion,k),t=k*.104
          const size=unit*(1+.23*k)*(1+.1*flash+.3*(pulse-1))
          ctx.save()
          ctx.translate(x+(u-x)*t,y+(v-y)*t)
          ctx.scale(1,.96-.05*k)
          ctx.rotate(runeSpin(k,motion.age))
          ctx.globalAlpha=Math.min(1,.74*pulse+.26*flash)
          ctx.drawImage(stamp(id,k),-size,-size,2*size,2*size)
          ctx.restore()
        }
      }else if(motion&&!g.channel&&(motion.side||1)===side&&handRune(id)&&motion.age<.32){
        ctx.translate(0,-.24)
        ctx.rotate(-time*.88)
        ctx.shadowBlur=g.detail<.54?0:6
        ctx.shadowColor='#ff1939'
        ctx.globalAlpha=1-motion.age/.32
        const size=1+.6*(motion.charge||0)
        ctx.scale(size,size)
        ctx.drawImage(seal,-1,-1,2,2)
      }
      ctx.restore()
    }
  }
  function position(side){
    return sign?.hands.find(p=>p.side===side)||poseGesture(action,side)||{x:.5+side*.31,y:.83}
  }
  return {prepare,cue,paint,position}
}
