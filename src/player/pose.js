// Screen-space keyframes shared by both renderers. Camera landmarks can replace
// the wrist transform while keeping the same finger contact and release cues.
const saturate=t=>Math.max(0,Math.min(1,t))
function ease(t){
  const u=saturate(t)
  return u*u*(3-2*u)
}
const open=[0,.02,.02,.02,.04],fist=[1,1,1,1,1],pinky=[1,1,1,1,0]
const pinch=[.55,.84,.34,.42,.51],index=[.66,0,1,1,1],gun=[0,0,1,1,1]
const fox=[.62,0,.8,.78,0],cross=[.9,0,.04,1,1]

export function poseGesture(action,s=1){
  if(!action||action.i<5)return null
  const {i,stage,age:t=0,cursor,finger=1,direction=-s}=action
  if(i!==8&&(action.side||1)!==s)return null
  const pose=(curls,x,y,roll=.32,pitch=.1,yaw=.42)=>({
    curls,x:.5+s*x,y,roll:s*roll,pitch,yaw:s*yaw,pinch:false,finger
  })
  if(i===5&&t<.23){
    const contact=t<.038
    const kick=Math.sin(Math.PI*saturate((t-.03)/.13))
    const curls=[.4,.76,.8,.94,1]
    curls[finger]=contact?.88:-.14*kick
    return {...pose(curls,.305,.68-.014*kick,.42,.12+.11*kick,.65),pinch:contact}
  }
  if(i===6&&t<.58){
    const lift=ease(t/.08)*(1-ease((t-.09)/.32))
    return pose(gun,.254,.632-.099*lift,1.15-.53*lift,-.46+.11*lift,2.32)
  }
  if(i===7&&t<.5){
    const sweep=direction*s*(ease(t/.24)-.5)
    return pose(open,.159+.364*sweep,.58-.068*Math.sin(Math.PI*saturate(t/.24)),
      .33-.84*sweep,-.32,.57+1.12*sweep)
  }
  if(i===8&&t<.49){
    const contact=ease(t/.095)*(1-ease((t-.152)/.29))
    return pose(open,.254-.227*contact,.625-.038*contact,.29*(1-contact),-.22,.51+.99*contact)
  }
  if(i===9&&stage==='holding'||i===11&&stage==='drawing'){
    const p=pose(pinch,.23,.62,.53,.18,.98)
    if(cursor){
      p.x=cursor.x/(globalThis.innerWidth||1280)+s*.09
      p.y=cursor.y/(globalThis.innerHeight||720)+.04
    }
    p.pinch=true
    return p
  }
  if(i===9&&t<.32)return pose(open,.24,.53+.14*ease(t/.32),.46,-.66,.78)
  if(i===10&&stage==='holding'){
    const raise=ease(t/.25)
    return pose(fist,.277,.645-.41*raise,.39+.21*raise,.26,.58)
  }
  if(i===13&&t<.9){
    // Wolf head: ears up, snout on the thumb, then the wrist turns into profile.
    const turn=ease((t-.3)/.35)
    return {...pose(fox,.25,.58,.25+.5*turn,.1,.4+1.25*turn),pinch:true,finger:2}
  }
  if(i===14&&stage==='holding'){
    const shake=.004*Math.sin(t*60)*Math.min(1,t)
    return pose(cross,.24+shake,.6,.2,.05,.35)
  }
  if(i===14&&t<.5){
    const push=ease(t/.12)*(1-ease((t-.2)/.3))
    return pose(cross,.24-.08*push,.6-.06*push,.2,.05-.6*push,.35)
  }
  if(i===11&&stage==='armed')return pose(t<.17?open:index,.246,.56,.39,.15,.38)
  if(i===11&&t<.38)return pose(open,.135+.16*ease(t/.38),.68,1.18,-.51,.48)
  if(i===12&&stage==='armed')return pose(t<.19?open:pinky,.243,.486,.12,.02,.31)
  if((i===10||i===12)&&t<.56){
    const slam=ease(t/.145)
    const rebound=ease((t-.16)/.21)
    const y=i===10?.235:.486
    return pose(i===10?fist:pinky,.258-.096*slam+.076*rebound,
      y+(.806-y)*slam-.095*rebound,.5+.42*slam,.27-1.36*slam+.66*rebound,.49)
  }
  return null
}
