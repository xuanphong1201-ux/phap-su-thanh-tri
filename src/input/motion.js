import {sensitivityScale} from './sensitivity.js'

// Gesture timing uses captured video timestamps (ms), never render frames.
const unit=n=>Math.max(0,Math.min(1,n))
function event(i,action,hand,point=hand){
  return {i,action,side:hand.side,x:unit(point.x),y:unit(point.y)}
}

// Use the hand's own scale for contact/release. Depth matters: fingertips can
// cross in the preview while still being several centimetres apart.
function sample(h,points,world,t,aspect){
  const p=world||points,k=world?1:aspect
  const d=(a,b)=>Math.hypot(k*(p[a].x-p[b].x),p[a].y-p[b].y,k*((p[a].z||0)-(p[b].z||0)))
  const span=Math.max(.001,d(0,9),d(5,17))
  const fingers=[8,12].map((tip,j)=>({
    gap:d(4,tip)/span,reach:d(0,tip)/span,curl:h.curls[j+1],
    x:1-points[tip].x,y:points[tip].y
  }))
  const pinch={x:1-(points[4].x+points[8].x)/2,y:(points[4].y+points[8].y)/2}
  return {t,side:h.side,x:h.x,y:h.y,open:h.id===-2,fingers,pinch,
    fox:!!h.fox,cross:!!h.cross,width:h.width||0,span:h.span||0}
}

function contacts(state,h,s,events){
  const [index,middle]=s.fingers
  const folded=h.id===3&&index.curl>.77&&middle.curl>.77
  const closed=folded&&Math.min(index.gap,middle.gap)>.105
  h.pinched=!closed&&!h.thumb&&!h.fox&&!h.pinky&&!h.call&&index.gap<(state.pinched?.39:.26)&&index.gap<middle.gap+.05
  h.pinchFinger=h.pinched?1:middle.gap<.23?2:0
  if(h.pinched){h.aimX=s.pinch.x;h.aimY=s.pinch.y;s.open=false}
  state.pinched=h.pinched
  if(state.armed||h.thumb||closed||h.fox||h.pinky||h.call||h.claw){state.pressed=[];return}
  // A thumb moving away from a stationary finger is a release, not a flick.
  // Allow a couple of samples between breaking contact and full extension.
  for(const [j,f] of s.fingers.entries()){
    // Looser than before so a quick, casual flick registers at 30 fps; the OK
    // sign (ice) is excluded so opening it never throws a fireball.
    if(state.releasing===j){
      if(f.gap>.39||f.gap<.12)state.releasing=null
      if(f.gap>=.12)continue
    }
    const old=state.pressed[j],last=state.history.at(-1)
    const prev=last?.fingers[j],dt=(s.t-last?.t)*.001
    // Separation alone also responds to a moving thumb. Require outward
    // wrist-relative travel from the same fingertip on the same frame.
    const spike=dt>0&&dt<=.09&&f.gap>.21&&f.gap-prev.gap>Math.max(.105,5*dt)&&
      f.reach-prev.reach>Math.max(.045,2.4*dt)
    if(f.gap<.28&&!(spike&&old&&s.t-old.t<=260)){
      state.pressed[j]={...f,t:s.t,ok:h.id===1||!!(old?.ok&&s.t-old.t<=260)}
      continue
    }
    if(old?.ok&&f.gap>.39)state.pressed[j]=null
    if(!old||old.ok||h.id===1||s.t-old.t>260)continue
    if(spike||(f.gap>=.4&&f.curl<=.5&&(f.reach-old.reach>.13||old.curl-f.curl>.16))){
      events.push({...event(0,'cast',h,f),finger:j+1,flick:true})
      state.releasing=f.gap<.4?j:null
      state.pressed=[]
      state.palmAt=-Infinity
      break
    }
  }
}

// A confirmed open hand grants one attempt. Charging and drawing consume
// that attempt immediately. Release edges cannot become the next opener.
function combos(state,h,s,events,fists,locked){
  const {t}=s,i=state.armed
  const finish=action=>{
    events.push(event(i,action,h))
    state.armed=0
    state.pressed=[]
    state.candidate=null
    state.palmAt=-Infinity
    state.openSince=null
    state.waitClosed=s.open
    h.combo=null
  }
  const fist=h.id===3&&!h.thumb&&!h.pinched
  if(i){
    const age=t-state.armedAt
    h.combo={i,progress:unit(age/(i===21?3000:i===10||i===14?2000:2500)),armed:true}
    if(age>8000&&i!==21)return finish('cancel')
    // Sword: draw with the raised index fingertip, fold it down to slash.
    if(i===11){
      const tip=s.fingers[0]
      if(fist||h.curls[1]>.55)return finish(state.drawn?'end':'cancel')
      if(s.open)return finish('cancel')
      if(h.id===0){
        state.drawn ||= Math.hypot(tip.x-state.origin.x,tip.y-state.origin.y)>.018
        events.push(event(i,'move',h,tip))
        state.seen=t
      }else if(t-state.seen>400)return finish('cancel')
      return
    }
    if(i===21){
      if(h.id===3||t-state.seen>600)return finish('cancel')
      if(s.open)return finish('end')
      if(h.thumb)state.seen=t
      return
    }
    if(i===12){
      if(fist)return finish('end')
      if(h.pinky)state.seen=t
      if(s.open||t-state.seen>350)return finish('cancel')
      return
    }
    if(i===13){
      if(s.open||age>2500)return finish('cancel')
      if(s.width<Math.min(.48,state.width*.65))return finish('end')
      return
    }
    // Spear: squeeze the raised fingers shut to throw; an open palm calls it off.
    if(i===6){
      if(fist)return finish('end')
      if(s.open)return finish('cancel')
    }
    if(i===10&&fists>1)return finish('cancel')
    const holding=({6:h.spear,7:h.together,9:h.call,10:fist,14:h.cross})[i]
    if(holding)state.seen=t
    if(t-state.seen>350)return finish('cancel')
    if(holding&&i===14&&state.history.some(old=>old.t>=state.armedAt&&t-old.t<=260&&old.span>0&&s.span>old.span*1.23))return finish('end')
    if(s.open)return finish(i===14?'cancel':'end')
    return
  }
  if(!s.open){state.openSince=null;state.waitClosed=false}
  if(locked||state.waitClosed)return
  if(s.open){
    state.openSince??=t
    if(t-state.openSince>=30*sensitivityScale())state.palmAt=t
    state.candidate=null
  }
  if(t-state.palmAt>2000){state.candidate=null;return}
  h.combo={ready:true}
  const next=s.open?0:h.thumb?21:h.fox?13:h.call?9:h.pinky?12:h.id===0?11:h.spear?6:h.together?7:fist&&fists===1?10:0
  if(next!==state.candidate){state.candidate=next;state.since=t}
  if(!next)return
  const delay=({10:300,13:240,14:180,11:50,12:60})[next]||150
  h.combo={i:next,progress:unit((t-state.since)/delay)}
  if(t-state.since<delay)return
  Object.assign(state,{armed:next,armedAt:t,seen:t,drawn:false,origin:next===11?s.fingers[0]:s.pinch,width:s.width,palmAt:-Infinity,pressed:[]})
  events.push(event(next,next===11?'start':'arm',h,next===11?s.fingers[0]:h))
}

// Project both displacements onto the old line between the palms. A fast
// swipe past one stationary hand cannot stand in for a clap.
function clap({h:a,state:left,s:{t}},{h:b,state:right},aspect){
  const dx=(b.x-a.x)*aspect,dy=b.y-a.y
  const touch=Math.max(.06,.42*(a.span+b.span))
  if(Math.hypot(dx,dy)>touch)return false
  return left.history.some(p=>{
    if(!p.open||t-p.t>200)return false
    const q=right.history.find(s=>s.t===p.t&&s.open)
    if(!q)return false
    const u=(q.x-p.x)*aspect,v=q.y-p.y,d=Math.hypot(u,v)
    if(d<touch*1.4)return false
    const approach=((a.x-p.x)*aspect*u+(a.y-p.y)*v)/d
    const opposite=((q.x-b.x)*aspect*u+(q.y-b.y)*v)/d
    return Math.min(approach,opposite)>.035&&approach+opposite>Math.max(.13,(t-p.t)*.0013)
  })
}

export function pushed(history,s){
  if(!s.open||s.span<.09)return false
  for(let j=history.length-1;j>=0;j--){
    const p=history[j],dt=s.t-p.t
    if(!p.open||dt>260)break
    if(dt>=70&&p.span>.055&&s.span>p.span*1.26&&Math.hypot(s.x-p.x,s.y-p.y)<.15)return true
  }
  return false
}
export function createMotionTracker(enabled=()=>false){
  let pairAt=-Infinity,candidate=0,since=0,release=false
  const states=new Map()
  let lockUntil=-Infinity,pylon=null,resetPalms=false
  return (hands,points,world,t,aspect)=>{
    const events=[]
    for(const [side,state] of states){
      const last=state.history.at(-1)
      if(state.armed===21&&t-last.t<=600)continue
      if(t-last.t<=250&&hands.some(h=>h.side===side))continue
      if(state.armed)events.push(event(state.armed,'cancel',last))
      states.delete(side)
      pairAt=-Infinity;candidate=0
    }
    // Reserve both hands through the release edge. Open palms must return
    // to neutral before they can prime a meteor, clap or another combo.
    const both=hands.length===2&&hands.every(h=>h.pinky)
    if(resetPalms){
      resetPalms=hands.some(h=>h.id===-2)
      if(resetPalms){for(const h of hands)h.pylon=true;return events}
    }
    if(pylon||both&&t>=lockUntil&&![...states.values()].some(s=>s.armed&&s.armed!==12)){
      const mid={side:0,x:.5,y:.5}
      if(hands.length===2){
        mid.x=(hands[0].x+hands[1].x)/2
        mid.y=(hands[0].y+hands[1].y)/2
      }
      if(!pylon){
        for(const state of states.values())if(state.armed)events.push(event(state.armed,'cancel',state.history.at(-1)))
        states.clear()
        pairAt=-Infinity;candidate=0;release=false
        pylon={start:t,last:t,seen:t}
        events.push(event(2,'arm',mid))
      }
      if(both)pylon.seen=t
      const lost=hands.length!==2||t-pylon.last>250||t-pylon.start>=8000
      const open=hands.length===2&&hands.every(h=>h.id===-2)
      const expired=t-pylon.seen>600
      for(const h of hands){
        h.pylon=true
        h.combo={i:2,armed:true,progress:unit((t-pylon.start)/2500)}
      }
      pylon.last=t
      if(lost||open||expired){
        events.push(event(2,!lost&&open&&!expired?'end':'cancel',mid))
        pylon=null;resetPalms=open;lockUntil=t+420
        for(const h of hands)h.combo=null
      }
      return events
    }
    const fists=hands.filter(h=>h.id===3).length
    const fist=hands.find(h=>h.id===3),other=hands.find(h=>h!==fist)
    if(hands.length===2&&hands.every(h=>h.id===-2)&&Math.abs(hands[0].x-hands[1].x)>.34){
      if(t>=lockUntil&&hands.every(h=>t-states.get(h.side)?.palmAt<250))pairAt=t
      release=false
    }
    const form=other?.pose==='1110'?2:other?.id
    const pair=fist&&other&&form>=0&&form<=2?15+form+(fist.side===1?3:0):0
    const fusion=pair&&enabled(pair)&&t-pairAt<=2000&&t>=lockUntil?pair:0
    if(candidate!==fusion){candidate=fusion;since=t}
    if(!pair)release=false
    const frames=hands.map((h,i)=>{
      if(!states.has(h.side))states.set(h.side,{
        history:[],pressed:[],palmAt:-Infinity,
      })
      const state=states.get(h.side)
      const s=sample(h,points[i],world?.[i],t,aspect)
      contacts(state,h,s,events)
      if(hands.length===1&&!state.armed&&t>=(state.shoveUntil||0)&&pushed(state.history,s)){
        events.push(event(-3,'cast',h))
        state.shoveUntil=t+700
      }
      if(!fusion&&!release)combos(state,h,s,events,fists,t<lockUntil)
      else if(state.armed){
        events.push(event(state.armed,'cancel',h))
        state.armed=0
      }
      return {h,state,s}
    })
    if(fusion||release){
      for(const h of hands)h.fusing=true
      if(fusion)other.combo={i:fusion,progress:unit((t-since)/200)}
      if(fusion&&t-since>=200){
        events.push(event(fusion,'cast',other))
        pairAt=-Infinity;release=true
      }
    }
    const [a,b]=frames
    if(a?.s.open&&b?.s.open&&frames.every(f=>t-f.state.palmAt<=2000)&&t>=lockUntil&&clap(a,b,aspect)){
      events.push(event(8,'cast',{side:0,x:(a.h.x+b.h.x)/2,y:(a.h.y+b.h.y)/2}))
    }
    if(events.some(e=>e.i>=6&&['end','cast'].includes(e.action))){
      pairAt=-Infinity
      lockUntil=t+420
      for(const {state,h,s} of frames){
        if(state.armed)events.push(event(state.armed,'cancel',h))
        Object.assign(state,{armed:0,palmAt:-Infinity,waitClosed:s.open,openSince:null,candidate:null,pressed:[]})
        h.combo=null
      }
    }
    for(const {state,s} of frames){
      state.history.push(s)
      while(state.history.length>1&&s.t-state.history[0].t>260)state.history.shift()
    }
    return events
  }
}
