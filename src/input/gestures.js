import {createContinuity} from './continuity.js'
import {sensitivityScale} from './sensitivity.js'
import {OneEuro} from './euro.js'
import {raised} from '../state/rules.js'
import {createMotionTracker} from './motion.js'

const clamp = (n, lo=0, hi=1) => Math.max(lo,Math.min(n,hi))
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,(a.z||0)-(b.z||0))

// Anatomical flexion is zero for a straight joint. Use MediaPipe's metric
// coordinates when available, so depth and camera aspect don't distort angles.
function bend(a,b,c){
  const ab=dist(a,b), bc=dist(b,c)
  if(!(ab*bc>1e-10))return 0
  return Math.acos(clamp((dist(a,c)**2-ab*ab-bc*bc)/(2*ab*bc),-1,1))
}

// Per-player calibration: the raw curl each finger shows when fully open and
// when fully closed. Curls are rescaled to that range, so a hand that cannot
// straighten or fold completely still reads as open / closed.
const CALIB='thanh-tri-calib'
let calibration=null
try{calibration=JSON.parse(globalThis.localStorage?.getItem(CALIB)||'null')}catch{}
export function getCalibration(){return calibration}
export function setCalibration(c){
  calibration=c
  try{c?localStorage.setItem(CALIB,JSON.stringify(c)):localStorage.removeItem(CALIB)}catch{}
}
function calibrate(raw){
  if(!calibration)return raw
  return raw.map((c,i)=>{
    const lo=calibration.open[i],hi=calibration.closed[i]
    if(!(hi-lo>.15))return c
    // Map the player's own open..closed span onto the default .05...92 band.
    return clamp(.05+(c-lo)/(hi-lo)*.87)
  })
}

// Thumb, index, middle, ring and little finger, independently in [0,1].
export function fingerCurls(points){
  return [1,5,9,13,17].map(i=>{
    const base=bend(points[0],points[i],points[i+1])
    const middle=bend(points[i],points[i+1],points[i+2])
    const tip=bend(points[i+1],points[i+2],points[i+3])
    const flexion=Math.max(0,base-.22)+middle+tip
    return clamp((flexion-.12)/(i===1?1.65:3.35))
  })
}

// Index and middle extended but crossed: tips swap sides relative to knuckles.
export function crossed(p){
  const axis=['x','y','z']
  const dot=axis.reduce((v,k)=>v+((p[5][k]||0)-(p[9][k]||0))*((p[8][k]||0)-(p[12][k]||0)),0)
  const scale=dist(p[5],p[9])
  return dot<-.12*scale*scale&&dist(p[8],p[12])<1.7*scale
}
// Shadow-puppet wolf: index and pinky up (ears), middle and ring on the thumb (snout).
export function foxSign(p,curls){
  const span=Math.max(1e-6,dist(p[0],p[9]))
  return curls[1]<.45&&curls[4]<.5&&dist(p[4],p[12])<.42*span&&dist(p[4],p[16])<.5*span
}
// Hysteresis: a finger becomes extended below .38 curl but, once extended,
// stays so until .5. Fingers hovering near the threshold no longer flicker.
function pattern(points,curls,before=''){
  return [8,12,16,20].map((tip,i)=>
    curls[i+1]<(before[i]==='1'?.5:.38) && dist(points[tip],points[0])>(before[i]==='1'?1.03:1.09)*dist(points[tip-2],points[0]))
    .map(Number).join('')
}
// An open palm casts nothing by itself: it is the opening move of every combo
// (and two palms together are the meteor seal).
export const PALM=-2
export function thumbsUp(p,curls){
  const span=Math.max(.001,dist(p[0],p[9]))
  return curls[0]<.52&&curls.slice(1).every(c=>c>.48)&&
    p[2].y-p[4].y>.29*span&&p[5].y-p[4].y>.18*span&&dist(p[4],p[8])>.42*span
}
export function classify(points,curls=fingerCurls(points),pose=pattern(points,curls)){
  // Ice is the "OK sign": thumb and index tips touch, the other three stand up.
  // A plain V is no basic spell any more; after a palm it charges the spear.
  const ok=dist(points[4],points[8])<.35*dist(points[0],points[9])
  if((pose==='0111'||pose==='1111')&&ok)return 1
  switch(pose){
    case '1000': return 0
    case '1100': return -1
    case '1110': return -1
    case '1111': return dist(points[4],points[5])>.34*dist(points[0],points[9])&&!(curls[0]>.68)?PALM:-1
    case '0000': return thumbsUp(points,curls)?-1:curls.slice(1).every(c=>c>.48)&&curls.slice(1).reduce((a,b)=>a+b)>2.58?3:-1
    default: return -1
  }
}

// Handedness labels already name the player's own hand (verified in play).
// Mirror x exactly once here. Only the small preview uses a CSS reflection.
function measure(points,world,label,aspect,poses,time){
  const guess=label?.categoryName==='Left'?-1:label?.categoryName==='Right'?1:(1-(points[0].x+points[9].x)/2)<.5?-1:1
  // The worker normally supplies metric landmarks. Without them use
  // image-height units on all three axes, including the width-scaled depth.
  const p=world||points.map(({x,y,z})=>({x:x*aspect,y,z:(z||0)*aspect}))
  const raw=fingerCurls(p),curls=calibrate(raw)
  const prev=poses?.get(guess),dt=time-prev?.time
  const current=pattern(p,curls,prev?.current)
  let pose=current
  // Vote only on the discrete pattern. Fingertip motion bypasses the vote
  // even when the wrist is stationary. Never feed votes back into hysteresis.
  if(dt>0&&dt<90&&prev.current===prev.older&&current!==prev.current){
    const limit=Math.max(.002,dist(p[0],p[9]))*dt*.0015*sensitivityScale()
    if([0,4,8,12,16,20].every(i=>dist(p[i],prev.p[i])<limit)&&
       Math.hypot(aspect*(points[0].x-prev.w.x),points[0].y-prev.w.y)<dt*.00045*sensitivityScale())
      pose=prev.current
  }
  poses?.set(guess,{current,older:dt>0&&dt<90?prev.current:null,time,p,w:points[0]})
  const id=classify(p,curls,pose)
  const wrist=points[0], middle=points[9]
  const x=1-(wrist.x+middle.x)/2, y=(wrist.y+middle.y)/2
  const side=label?.categoryName==='Left'?-1:label?.categoryName==='Right'?1:x<.5?-1:1
  const dx=(middle.x-wrist.x)*aspect, dy=wrist.y-middle.y
  const roll=clamp(Math.atan2(dx,dy),-1.15,1.15)
  const fan=[5,9,13,17].map(i=>clamp(Math.atan2(
    (points[i+1].x-points[i].x)*aspect,points[i].y-points[i+1].y)-roll,-.42,.42))
  const slope=(a,b)=>clamp(Math.atan2((b.z||0)-(a.z||0),Math.hypot(b.x-a.x,b.y-a.y)),-.6,.6)
  const span=Math.hypot(dx,dy)
  const thumbOut=curls[0]<.55&&dist(p[4],p[17])>1.08*dist(p[5],p[17])
  const call=pose==='0001'&&thumbOut
  const thumb=pose==='0000'&&thumbsUp(p,curls)
  const claw=!thumb&&curls.slice(1).every(c=>c>.28&&c<.76)&&id!==3
  // Compare fingertip separation to this hand's knuckles, independent of camera roll.
  const gaps=Math.max(dist(p[8],p[12]),dist(p[12],p[16]))
  const together=pose==='1110'&&gaps<Math.max(.255*dist(p[0],p[9]),1.15*dist(p[5],p[9]))
  const pinky=pose==='0001'&&!thumbOut
  const fox=foxSign(p,curls)
  const cross=pose==='1100'&&crossed(p)
  // Spear: index and middle raised side by side (a V after the opening palm).
  const spear=pose==='1100'&&!cross
  // Palm width over palm length: ~.8 facing the camera, much less in profile.
  const width=Math.hypot((points[5].x-points[17].x)*aspect,points[5].y-points[17].y)/Math.max(1e-6,span)
  const aimX=id===0?1-points[8].x:id===1?1-points[12].x:x
  const aimY=id===0?points[8].y:id===1?points[12].y:y
  // Midpoint of the index and middle fingertips, mirrored like x.
  const tip={x:1-(points[8].x+points[12].x)/2,y:(points[8].y+points[12].y)/2}
  return {tip,x,y,side,id,curls,roll,fan,pitch:slope(p[9],p[0]),yaw:slope(p[5],p[17]),
    span,aimX,aimY,thumb,call,claw,spear,together,pinky,fox,cross,width,raw,pose,confidence:label?.score||0}
}

export function interpret(landmarks,handedness=[],world=[],preferred=1,aspect=4/3,poses=null,time=0){
  const hands=landmarks.map((points,i)=>measure(points,world[i],handedness[i]?.[0],aspect,poses,time))
  const [a,b]=hands
  if(b){
    // Occasional duplicate labels must never drive the same rig twice.
    if(a.side===b.side){
      if(a.confidence===b.confidence){
        a.side=a.x<b.x?-1:1
        b.side=-a.side
      }else{
        const uncertain=a.confidence<b.confidence?a:b
        uncertain.side*=-1
      }
    }
    if(a.id===3 && b.id===3){
      return {hands,id:3,side:0,x:clamp((a.x+b.x)/2),y:clamp((a.y+b.y)/2)}
    }
    if(a.id===PALM && b.id===PALM && dist(a,b)<.30){
      return {hands,id:4,side:0,x:clamp((a.x+b.x)/2),y:clamp((a.y+b.y)/2)}
    }
  }
  const hand=hands.find(h=>h.side===preferred&&h.id>=0) || hands.find(h=>h.id>=0) || a
  return {hands,id:hand?.id??-1,side:hand?.side??0,x:clamp(hand?.aimX??.5),y:clamp(hand?.aimY??.5)}
}

// Only advance a hold on a fresh camera sample. A frozen frame or switching
// hands must never finish another hand's charge.
// Landmarks jitter by a few pixels each frame, which shook the in-game hands
// and the aim. Gesture logic reads the raw sample first (so flicks and swipes
// stay crisp); afterwards the values used for display and aiming are smoothed
// with a speed-adaptive filter: heavy when still, light when moving fast.
const smoothKeys=['x','y','roll','pitch','yaw']
// Reach: a comfortable movement in front of the camera should sweep the whole
// screen, as in a seated play position. Positions are scaled around the
// centre of the frame (slightly above it, where a raised hand rests).
const REACH='thanh-tri-reach'
let reach=1.6
try{const v=+globalThis.localStorage?.getItem(REACH);if(v>=1&&v<=3)reach=v}catch{}
export function getReach(){return reach}
export function setReach(v){reach=clamp(v,1,3);try{localStorage.setItem(REACH,String(reach))}catch{}}
const stretchX=x=>clamp(.5+(x-.5)*reach)
const stretchY=y=>clamp(.5+(y-.45)*reach)
function smoothHands(memory,hands,time){
  for(const h of hands){
    let bank=memory.get(h.side)
    if(!bank){
      bank={}
      for(const key of smoothKeys)bank[key]=new OneEuro(1.45,key==='x'||key==='y'?28:5)
      for(const key of ['curls','fan'])bank[key]=h[key].map(()=>new OneEuro(2,6))
      bank.u=new OneEuro();bank.v=new OneEuro()
      memory.set(h.side,bank)
    }
    for(const key of smoothKeys)h[key]=bank[key].next(h[key],time)
    // A new aiming finger is a new location, not a fast sweep from the palm.
    if(h.id===0||h.id===1){
      if(bank.anchor!==h.id){
        bank.ax=new OneEuro()
        bank.ay=new OneEuro()
      }
      h.aimX=bank.ax.next(h.aimX,time)
      h.aimY=bank.ay.next(h.aimY,time)
    }else{
      h.aimX=h.x;h.aimY=h.y
    }
    bank.anchor=h.id
    h.aimTip={x:bank.u.next(h.tip.x,time),y:bank.v.next(h.tip.y,time)}
    h.gestureCurls=h.curls
    for(const key of ['curls','fan'])h[key]=h[key].map((v,i)=>bank[key][i].next(v,time))
  }
}

export function createGestureTracker(enabled){
  const continuity=createContinuity()
  let palms=null,previous=interpret([]),since=0,last=-Infinity
  let latest=previous,sampleTime=-Infinity
  const motion=createMotionTracker(enabled),smoothed=new Map(),poses=new Map()
  return ({landmarks,handedness,worldLandmarks,time,aspect=4/3})=>{
    if(time<=sampleTime)return {...latest,events:[]}
    sampleTime=time
    if(time-last>250)poses.clear()
    const frame=continuity(landmarks,handedness,time)
    const sign=interpret(landmarks,frame.handedness,worldLandmarks,previous.side||1,aspect,poses,time)
    sign.time=time
    // Bridge a brief dropout for display and aiming only. Keep the real
    // timestamps, votes and motion history untouched until reacquisition.
    if(frame.missing.size&&time-last<=100){
      const hands=previous.hands.map(h=>{
        const points=frame.missing.get(h.side)||landmarks[sign.hands.findIndex(p=>p.side===h.side)]
        if(!points)return h
        const x=1-(points[0].x+points[9].x)/2,y=(points[0].y+points[9].y)/2
        const dx=(x-h.rawX)*reach,dy=(y-h.rawY)*reach
        return {...h,x:clamp(h.x+dx),y:clamp(h.y+dy),aimX:clamp(h.aimX+dx),aimY:clamp(h.aimY+dy)}
      })
      const chosen=hands.find(h=>h.side===previous.side)
      latest={...previous,hands,predicted:true,events:[],raised:false,
        x:chosen?.aimX??previous.x,y:chosen?.aimY??previous.y}
      if(!previous.side&&hands.length===2){
        latest.x=(hands[0].x+hands[1].x)/2
        latest.y=(hands[0].y+hands[1].y)/2
      }
      return latest
    }
    sign.events=motion(sign.hands,landmarks,worldLandmarks,time,aspect)
    if(sign.hands.some(h=>h.fusing||h.pylon))sign.id=-1
    const high=!sign.hands.some(h=>h.pylon)&&raised(sign.hands)
    if(!high||time-last>250)palms=null
    if(high){
      palms??=time
      sign.raised=time-palms>=500
    }
    sign.combo=sign.hands.find(h=>h.combo?.i)?.combo||sign.hands.find(h=>h.combo)?.combo
    // Gesture logic above used raw frame coordinates; from here on positions
    // drive the screen, so apply reach to hands and to event cursors alike.
    for(const h of sign.hands){h.rawX=h.x;h.rawY=h.y;h.x=stretchX(h.x);h.y=stretchY(h.y);h.aimX=stretchX(h.aimX);h.aimY=stretchY(h.aimY)}
    for(const e of sign.events){if(e.x!==undefined){e.x=stretchX(e.x);e.y=stretchY(e.y)}}
    sign.x=stretchX(sign.x);sign.y=stretchY(sign.y)
    smoothHands(smoothed,sign.hands,time)
    const chosen=sign.hands.find(h=>h.side===sign.side)
    if(chosen&&sign.side!==0){sign.x=clamp(chosen.aimX);sign.y=clamp(chosen.aimY)}

    if(!sign.side&&sign.hands.length===2){
      const [a,b]=sign.hands
      sign.x=(a.x+b.x)*.5;sign.y=(a.y+b.y)*.5
    }
    if(sign.id!==previous.id || sign.side!==previous.side || time-last>250 ||
      chosen?.pinched||previous.hands.some(h=>h.side===sign.side&&h.pinched))since=time
    last=time
    previous={...sign,progress:sign.id<0?0:clamp((time-since)/(200*sensitivityScale()))}
    latest=previous
    return latest
  }
}

export function drawLandmarks(ctx,hands,connections){
  const W=ctx.canvas?.width||320,H=ctx.canvas?.height||240
  ctx.clearRect(0,0,W,H)
  ctx.strokeStyle='#6affea';ctx.lineWidth=2
  ctx.fillStyle='#ffe699'
  for(const hand of hands){
    ctx.beginPath()
    for(const {start,end} of connections){
      ctx.moveTo(hand[start].x*W,hand[start].y*H)
      ctx.lineTo(hand[end].x*W,hand[end].y*H)
    }
    ctx.stroke()
    for(const p of hand){ctx.beginPath();ctx.arc(p.x*W,p.y*H,Math.max(2,W/110),0,7);ctx.fill()}
  }
}

export async function webcam(signal){
  const video=document.querySelector('video')
  const canvas=/** @type {HTMLCanvasElement} */(document.querySelector('#preview canvas'))
  const ctx=canvas.getContext('2d')
  let track=createGestureTracker(i=>read.enabled?.(i)),ignorePending=false
  const idle={...interpret([]),progress:0,events:[]}
  let stream,worker,connections,error
  let lastVideo=-1,sent=-Infinity,received=-Infinity,busy=false,sign=idle,started
  const metrics={bitmap:0,inference:0,classify:0,render:0}
  let callback,latest=-Infinity,dispatch,stamp=1,capture,sourceTime,small=false
  const native=typeof video.requestVideoFrameCallback==='function'
  function frame(now,meta){
    if(signal.aborted||error)return
    callback=video.requestVideoFrameCallback(frame)
    if(meta.mediaTime===lastVideo)return
    lastVideo=meta.mediaTime
    latest=meta.presentationTime??now
    capture=meta.captureTime??latest
    pump()
  }
  function pump(){
    if(busy||latest<=sent||signal.aborted||error||video.readyState<2)return
    busy=true
    sent=latest
    stamp=Math.max(stamp+1,Math.round(sent))
    sourceTime=capture??sent
    dispatch=performance.now()
    const w=video.videoWidth||640,h=video.videoHeight||480
    const scale=Math.min(1,(small?640:800)/w)
    createImageBitmap(video,{resizeWidth:Math.round(w*scale),resizeHeight:Math.round(h*scale),resizeQuality:'low'}).then(bitmap=>{
      if(signal.aborted){bitmap.close();return}
      metrics.bitmap=performance.now()-dispatch
      try{worker.postMessage({bitmap,time:stamp},[bitmap])}
      catch(err){bitmap.close();throw err}
    }).catch(err=>{error=err})
  }
  let stopped=false
  function stop(){
    stopped=true
    if(callback!==undefined)video.cancelVideoFrameCallback?.(callback)
    stream?.getTracks().forEach(track=>track.stop())
    worker?.terminate()
    if(video.srcObject===stream)video.srcObject=null
  }
  signal.addEventListener('abort',stop,{once:true})
  async function openCamera(){
    const camera=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:1280},height:{ideal:720},frameRate:{ideal:60},facingMode:'user'},audio:false})
    // Permission can arrive after cancellation or a worker startup failure.
    if(stopped){camera.getTracks().forEach(t=>t.stop());return}
    stream=camera
    video.srcObject=stream
    await video.play()
    canvas.height=Math.round(320*(video.videoHeight||480)/(video.videoWidth||640))
    signal.throwIfAborted()
  }
  async function openTracker(){
    // Classic worker because the WebAssembly loader uses importScripts.
    worker=new Worker(new URL('./tracker.js',import.meta.url))
    await new Promise((resolve,reject)=>{
      signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
      function fail(){error=new Error('Không thể nhận diện bàn tay');reject(error)}
      worker.onerror=event=>{event.preventDefault();fail()}
      worker.onmessage=({data})=>{
        if(data.error){fail();return}
        if(data.connections){connections=data.connections;resolve();return}
        busy=false
        const start=performance.now()
        metrics.inference=data.inference||0
        metrics.source=sourceTime
        if(metrics.inference>24)small=true
        else if(metrics.inference<14)small=false
        pump()
        if(ignorePending){ignorePending=false;return}
        received=data.time
        const pending=sign.events
        sign=track(data)
        if(pending.length)sign={...sign,events:pending.concat(sign.events).slice(-32)}
        metrics.classify=performance.now()-start
        read.latest=data
        drawLandmarks(ctx,data.landmarks,connections)
      }
    })
  }
  try{
    signal.throwIfAborted()
    await Promise.all([openCamera(),openTracker()])
    signal.throwIfAborted()
  }catch(err){stop();throw err}

  // One transferable frame in flight at a time. Slow inference drops video
  // frames, never queues work on the render thread or stalls the game loop.
  function read(now){
    started??=now
    if(error)throw error
    if(!stream.active||stream.getVideoTracks()[0].readyState==='ended')throw new Error('Camera đã tắt')
    if(!native&&video.currentTime!==lastVideo){
      lastVideo=video.currentTime;latest=now;pump()
    }
    if(now-Math.max(sent,started)>3500)throw new Error('Camera không phản hồi')
    if(now-received>600){
      if(received===-Infinity)return idle
      // Expire motion state even if the final camera frame was already empty.
      sign=track({time:now,landmarks:[]})
      received=-Infinity
    }
    const sample=sign
    // Rendering can outpace inference. Deliver motion edges only once.
    if(sign.events.length)sign={...sign,events:[]}
    return sample
  }
  // A short readout of what the tracker sees, shown under the camera preview.
  read.status=()=>{
    if(now0()-received>600)return 'Không thấy tay'
    const hands=sign.hands||[]
    if(!hands.length)return 'Không thấy tay'
    return hands.map(h=>(h.side>0?'Phải':'Trái')+' '+h.curls.slice(1).map(c=>c<.38?'┃':'·').join('')+(h.curls[0]<.55?' ✋':'')).join('  ')
  }
  const now0=()=>performance.now()
  read.connections=()=>connections
  read.video=video
  read.metrics=metrics
  if(native)callback=video.requestVideoFrameCallback(frame)
  read.reset=()=>{
    ignorePending=busy
    track=createGestureTracker(i=>read.enabled?.(i))
    sign=idle;received=-Infinity;started=undefined
  }
  return read
}

