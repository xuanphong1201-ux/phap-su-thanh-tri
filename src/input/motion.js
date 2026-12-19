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
  return {t,side:h.side,x:h.x,y:h.y,wrist:points[0].y,open:h.id===-2,gun:h.gun,fingers,pinch,
    fox:!!h.fox,cross:!!h.cross,width:h.width||0,span:h.span||0,jaw:h.jaw||0}
}

function contacts(state,h,s,events){
  const [index,middle]=s.fingers
  // Hysteresis keeps one continuous drag through natural fingertip jitter.
  // A primed sword accepts a looser pinch so the slash starts reliably.
  const grip=state.armed===11?.32:.23
  h.pinched=state.pinched ? index.gap<.42 :
    index.gap<grip&&index.gap<middle.gap+.06&&!h.raised
  h.pinchFinger=h.pinched?1:middle.gap<.23&&!h.raised?2:0
  if(h.pinched){
    h.aimX=s.pinch.x;h.aimY=s.pinch.y
    events.push(event(9,state.pinched?'move':'start',h,s.pinch))
    if(state.armed===11)state.armed=0
  }else if(state.pinched){
    events.push(event(9,'end',h,state.history.at(-1).pinch))
  }
  state.pinched=h.pinched

  // A thumb moving away from a stationary finger is a release, not a flick.
  // Allow a couple of samples between breaking contact and full extension.
  for(const [j,f] of s.fingers.entries()){
    if(f.gap<.23){
      state.pressed[j]={...f,t:s.t}
      continue
    }
    const old=state.pressed[j]
    if(!old||s.t-old.t>150||f.gap<.48||f.curl>.38)continue
    if(f.reach-old.reach>.2||old.curl-f.curl>.23){
      events.push({...event(5,'cast',h,f),finger:j+1})
      state.pressed=[]
      state.palmAt=-Infinity
      break
    }
  }
}

function combos(state,h,s,events,fists=1){
  const {t}=s
  const cancel=()=>{
    events.push(event(state.armed,'cancel',h))
    state.armed=0
  }
  const arm=i=>{
    if(state.armed)cancel()
    state.armed=i
    state.armedAt=t
    state.drawing=false
    state.palmAt=-Infinity
    events.push(event(i,'arm',h))
  }
  if(state.armed===10){
    // Thunder: the fist holds the bolt; opening the hand (or slamming the
    // fist down) hurls it onto the aim point.
    const extended=h.curls.slice(1).filter(c=>c<.45).length
    const slam=state.history.some(old=>{
      const ms=t-old.t,dy=s.wrist-old.wrist
      return old.t>=state.armedAt&&ms<=200&&dy>.13&&dy>ms*.001&&dy>Math.abs(s.x-old.x)
    })
    if(extended>=3||slam){
      events.push(event(10,'end',h))
      state.armed=0
      state.fistAt=null
      state.pressed=[]
      state.palmAt=-Infinity
      return
    }
    if(t-state.armedAt>8000)cancel()
    return
  }
  if(state.armed===12){
    const slam=state.history.some(old=>{
      const ms=t-old.t,dy=s.wrist-old.wrist
      return old.t>=state.armedAt&&ms<=200&&dy>.13&&dy>ms*.001&&dy>Math.abs(s.x-old.x)
    })
    if(slam){
      events.push(event(12,'end',h))
      state.armed=0
      state.pressed=[]
      return
    }
    if(t-state.armedAt>3000)cancel()
    else return
  }
  if(state.armed===11&&!h.pinched){
    // Kiếm Ảnh: the raised index fingertip is the brush. Folding the finger
    // (or making a fist) releases the slash along the drawn path.
    const tip=s.fingers[0]
    if(h.curls[1]>.55||h.id===3){
      if(state.drawing)events.push(event(11,'end',h,tip))
      else events.push(event(11,'cancel',h))
      state.armed=0;state.drawing=false;state.palmAt=-Infinity
      return
    }
    if(s.open||t-state.armedAt>3500){
      if(state.drawing)events.push(event(11,'end',h,tip));else cancel()
      state.armed=0;state.drawing=false
      return
    }
    events.push(event(11,state.drawing?'move':'start',h,tip))
    state.drawing=true
    return
  }
  if(state.armed===14){
    // Push the crossed fingers toward the camera: the hand grows quickly.
    const push=state.history.some(old=>old.t>=state.armedAt&&t-old.t<=260&&old.span>0&&s.span/old.span>1.22)
    if(push){
      events.push(event(14,'end',h))
      state.armed=0
      return
    }
    if(t-state.armedAt>5000)cancel()
    return
  }
  // Wolf jaw: snap the thumb away from and back onto the middle finger.
  if(s.fox||state.jawOpenAt){
    if(s.jaw>.6)state.jawOpenAt=t
    else if(state.jawOpenAt&&s.jaw<.4&&t-state.jawOpenAt<450){
      events.push(event(13,'bite',h))
      state.jawOpenAt=0
    }else if(t-state.jawOpenAt>450)state.jawOpenAt=0
  }
  // Wolf summon: palm -> fox sign held 0.3 s -> turn the hand into profile.
  if(state.wolf){
    if(s.width<Math.min(.45,state.wolf.width*.62)){
      events.push(event(13,'cast',h))
      state.wolf=null
      state.palmAt=-Infinity
      return
    }
    if(t-state.wolf.at>2500)state.wolf=null
  }else if(s.fox&&t-state.palmAt<=1800){
    state.foxAt??=t
    if(t-state.foxAt>=300)state.wolf={at:t,width:s.width}
  }else state.foxAt=null
  if(s.cross&&t-state.palmAt<=1800){
    state.crossAt??=t
    if(t-state.crossAt>=300){state.crossAt=null;arm(14);return}
  }else state.crossAt=null
  // A single fist held still grabs lightning. Two fists are the shield.
  if(h.id===3&&fists===1&&!state.armed){
    state.fistAt??=t
    if(t-state.fistAt>=300){state.fistAt=null;arm(10);return}
  }else state.fistAt=null
  if(s.open)state.palmAt=t
  else if(t-state.palmAt<=2000){
    if(h.pinky)arm(12)
    else if(h.id===0&&!h.pinched)arm(11)
  }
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

export function createMotionTracker(){
  const states=new Map()
  let clapUntil=-Infinity
  return (hands,points,world,t,aspect)=>{
    const events=[]
    for(const [side,state] of states){
      const last=state.history.at(-1)
      if(t-last.t<=250&&hands.some(h=>h.side===side))continue
      if(state.pinched)events.push(event(9,'cancel',last))
      if(state.armed)events.push(event(state.armed,'cancel',last))
      states.delete(side)
    }
    const fists=hands.filter(h=>h.id===3).length
    const frames=hands.map((h,i)=>{
      if(!states.has(h.side))states.set(h.side,{
        history:[],pressed:[],palmAt:-Infinity,swipeAt:-Infinity,recoilAt:-Infinity
      })
      const state=states.get(h.side)
      const s=sample(h,points[i],world?.[i],t,aspect)
      contacts(state,h,s,events)
      combos(state,h,s,events,fists)
      if(h.gun&&t-state.recoilAt>250&&state.history.some(old=>{
        const up=old.wrist-s.wrist,ms=t-old.t
        return old.gun&&ms<=170&&up>.06&&up>ms*.00072&&up>Math.abs(s.x-old.x)
      })){
        events.push(event(6,'cast',h,s.fingers[0]))
        state.recoilAt=t
      }
      return {h,state,s}
    })
    const [a,b]=frames
    if(a?.s.open&&b?.s.open){
      // Reserve two open palms for clap / held meteor. This also suppresses
      // two simultaneous wind blades on the approach to contact.
      if(t>clapUntil&&clap(a,b,aspect)){
        const point={side:0,x:(a.h.x+b.h.x)/2,y:(a.h.y+b.h.y)/2}
        events.push(event(8,'cast',point))
        clapUntil=t+420
      }
    }else if(t>clapUntil){
      for(const {h,state,s} of frames){
        if(!s.open||t-state.swipeAt<300)continue
        const start=state.history.find(old=>{
          const dx=Math.abs(s.x-old.x),ms=t-old.t
          return old.open&&ms<=180&&dx>.16&&dx>ms*.001&&dx>Math.abs(s.y-old.y)*1.6
        })
        if(start){
          events.push({...event(7,'cast',h),direction:Math.sign(s.x-start.x)})
          state.swipeAt=t
        }
      }
    }
    for(const {state,s} of frames){
      state.history.push(s)
      if(state.history.length>10)state.history.shift()
    }
    return events
  }
}
