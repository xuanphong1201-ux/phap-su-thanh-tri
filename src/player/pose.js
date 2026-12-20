// Screen-space keyframes shared by both renderers. Camera landmarks can replace
// the wrist transform while keeping the same finger contact and release cues.
const saturate=t=>Math.max(0,Math.min(1,t))
function ease(t){
  const u=saturate(t)
  return u*u*(3-2*u)
}
const open=[0,.02,.02,.02,.04],fist=[1,1,1,1,1],pinky=[1,1,1,1,0]
const pinch=[.55,.84,.34,.42,.51]
const fox=[.62,0,.8,.78,0],cross=[.9,0,.04,1,1]

export function poseGesture(action,s=1){
  if(!action||action.i<5&&action.i!==2&&!(action.i===4&&action.stage))return null
  const {i,stage,age:t=0,cursor,finger=1}=action
  if(i!==2&&i!==8&&i!==4&&!(i===14&&!action.side)&&(i<15||i===21)&&(action.side||1)!==s)return null
  const pose=(curls,x,y,roll=.32,pitch=.1,yaw=.42)=>({
    curls,x:.5+s*x,y,roll:s*roll,pitch,yaw:s*yaw,pinch:false,finger
  })
  if(i===2){
    const q=action.charge||0
    if(stage)return pose(pinky,.24+.004*q*Math.sin(t*64),.59-.13*q,.12,.04,.23)
    return pose(open,.25+.08*ease(t/.22),.47+.19*ease(t/.28),.24,-.32,.28)
  }
  if(i===12&&stage)return pose(pinky,.24,.59-.17*(action.charge||0),.12,.02,.31)
  if(i===4){
    // Both palms pressed close and raised; they tremble harder as it charges.
    const q=action.charge||0,shake=.006*q*Math.sin(t*70+s)
    return pose(open,.1-.03*q+shake,.5-.12*q,.05,.25+.1*q,.2)
  }
  if(i===22&&t<.7){
    const rise=ease(t/.26)*(1-ease((t-.41)/.29))
    return pose(t<.34?open:fist,.28,.67-.37*rise,.16,.18,.27)
  }
  if((i===23||i===24)&&s===1&&t<.62){
    const reach=ease(t/.23)*(1-ease((t-.31)/.31))
    return pose(t<.21?[.82,0,1,1,1]:t<.39?pinch:i===23?fist:open,.29-.14*reach,.67-.16*reach,.31,-.42*reach,.38)
  }
  if(i===21){
    if(stage)return pose([0,1,1,1,1],.25,.59-.09*(action.charge||0),-.97,.08,.24)
    if(t<.52)return pose(open,.22,.5+.18*ease(t/.52),.16,-.48,.24)
  }
  if(i===25&&t<.5){
    const reach=ease(t/.11)*(1-ease((t-.16)/.34))
    return pose(open,.28-.16*reach,.66-.18*reach,.15,.2-.75*reach,.2)
  }
  if(i>=15&&i<=20&&t<.68){
    const folded=s===(i<18?-1:1)
    const fingers=[1,0,i%3>=1?0:1,i%3===2?0:1,1]
    const thrust=ease(t/.19)*(1-ease((t-.34)/.34))
    return pose(t<.08?open:folded?fist:fingers,.27-.11*thrust,.62-.15*thrust,.13,.24-.47*thrust,.17)
  }
  if(i===5&&t<.23){
    const contact=t<.038
    const kick=Math.sin(Math.PI*saturate((t-.03)/.13))
    const curls=[.4,.76,.8,.94,1]
    curls[finger]=contact?.88:-.14*kick
    return {...pose(curls,.305,.68-.014*kick,.42,.12+.11*kick,.65),pinch:contact}
  }
  if((stage&&stage!=='drawing'||i===13)&&t<.13)return pose(open,.25,.6)
  const forms={6:[.8,0,0,1,1],7:[.9,0,0,0,1],9:[0,1,1,1,0]}
  if(forms[i]){
    if(stage)return pose(forms[i],.22,.58,.12,.06,.22)
    if(t<.48)return pose(i===6?fist:open,.2,.5+.15*ease(t/.48),.24,-.75,.25)
  }
  if(i===8&&t<.49){
    const contact=ease(t/.095)*(1-ease((t-.152)/.29))
    return pose(open,.254-.227*contact,.625-.038*contact,.29*(1-contact),-.22,.51+.99*contact)
  }
  if(i===11&&stage==='drawing'){
    const p=pose([1,0,1,1,1],.23,.62,.1,.05,.25)
    if(cursor){
      p.x=cursor.x/(globalThis.innerWidth||1280)+s*.09
      p.y=cursor.y/(globalThis.innerHeight||720)+.04
    }
    p.pointing=true
    return p
  }
  if(i===10&&stage==='holding'){
    const raise=ease(t/.25)
    return pose(fist,.277,.645-.41*raise,.39+.21*raise,.26,.58)
  }
  if(i===13&&(stage||t<.65)){
    // Wolf head: ears up, snout on the thumb, then the wrist turns into profile.
    const turn=stage?0:ease((t-.3)/.35)
    return {...pose(fox,.25,.58,.25+.5*turn,.1,.4+1.25*turn),pinch:true,finger:2}
  }
  if(i===14&&!action.side){
    // Two-hand version: both hands raise index+middle, fingertips touching.
    const q=action.charge||0,shake=.005*q*Math.sin(t*70+s)
    const vee=[.8,0,0,1,1]
    if(stage!=='holding')return pose(t<.25?fist:vee,.12,.55,.1,.05,.3)
    return pose(vee,.1-.02*q+shake,.55-.06*q,.35,.1,.3)
  }
  if(i===14&&stage==='holding'){
    const shake=.004*Math.sin(t*60)*Math.min(1,t)
    return pose(cross,.24+shake,.6,.2,.05,.35)
  }
  if(i===14&&t<.5){
    const push=ease(t/.12)*(1-ease((t-.2)/.3))
    return pose(cross,.24-.08*push,.6-.06*push,.2,.05-.6*push,.35)
  }
  if(i===11&&stage==='armed')return pose(open,.246,.56,.39,.15,.38)
  if(i===11&&t<.4)return pose(fist,.24-.12*ease(t/.18),.63-.1*ease(t/.18),.25,-.62,.25)
  if((i===10||i===12)&&t<.56){
    const slam=ease(t/.145)
    const rebound=ease((t-.16)/.21)
    const y=i===10?.235:.486
    return pose(i===10?open:fist,.258-.096*slam+.076*rebound,
      y+(.806-y)*slam-.095*rebound,.5+.42*slam,.27-1.36*slam+.66*rebound,.49)
  }
  return null
}
