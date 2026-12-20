// Outer light, hot core. The six instant fusions use the same renderer.
export const palettes={
  2:[0xffcd11,0xfffee2],11:[0x36cdff,0xebfffc],
  4:[0xff431b,0xffcf9a],6:[0xff631e,0xffdb89],7:[0x25cfff,0xcbffff],
  9:[0xffb935,0xfffbdc],10:[0x367aff,0xe0faff],12:[0xa13fff,0xffcaff],
  14:[0xff509b,0x9eeaff],15:[0xff3216,0xffda83],16:[0x32dfff,0xe4ffff],
  17:[0xffc552,0xfffdec],18:[0x349dff,0x9fffff],19:[0x843aff,0xff96e9],
  21:[0x983eff,0xfffaff],20:[0x695aff,0xe6faff]
}
const unit=x=>Math.max(0,Math.min(1,x))
function smooth(t){
  t=unit(t)
  return t*t*(3-2*t)
}
// Mirror the sword's path power without touching the channel or its stroke.
export function runeCharge(c){
  if(c.i!==11||c.stage!=='drawing')return unit(c.charge||0)
  const points=c.stroke
  let length=0
  for(let j=1;j<points.length;j++){
    length+=Math.hypot(points[j].x-points[j-1].x,points[j].y-points[j-1].y)
  }
  return unit(length*9/(globalThis.innerHeight||720)/12)
}
export const isCharging=c=>c&&(c.i===11?c.stage==='drawing':!!palettes[c.i]&&(c.i<15||c.i===21))
export const runeLimit=(detail=1)=>detail>=.75?5:detail>=.54?4:3
export const runeCount=(q,detail)=>Math.min(runeLimit(detail),1+Math.floor(unit(q)*100/23))
export const barrel=i=>i===6||i===9||i===11||i===14
export const runeSpin=(k,t)=>(k%2?-1:1)*t*(.7+.18*k)+k*1.31
export const runeColor=(i,k)=>palettes[i][i===14?k%2:0]
export const runePulse=(c,q=runeCharge(c))=>q>=1?1+.14*Math.sin(c.age*10):1
// All render passes share the same birth time, even for a fast sword stroke.
const births=new WeakMap()
export function runeFlash(c,k){
  let times=births.get(c)
  if(!times)births.set(c,times=[])
  times[k]??=c.age
  return unit(1-(c.age-times[k])/.18)**2
}
export const handRune=i=>[0,1,5,6,9,14,15,17].includes(i)
// Follow the game's sunset by default. Allow a visual override without
// changing weather, time of day, or any of their gameplay bonuses.
export function duskGrade(){
  const mode=new URLSearchParams(globalThis.location?.search).get('dusk')
  return day=>mode==='1'||(mode!=='0'&&day===2)
}
export const meteorProgress=p=>unit(p.age/(23/32))

// The top seal stays just below the upper edge of the game's pitched lens,
// including during the wave intro zoom. This is visual space only.
export function crownHeight(z,fov){
  return 5.65-z*Math.tan(Math.atan(.69*Math.tan(fov*Math.PI/360))-.178)
}
export function meteorPosition(p,fov,out){
  if(p.pulled){out.x=p.x;out.y=p.y;out.z=p.z;return out}
  const t=meteorProgress(p)
  out.x=p.point.x
  out.y=crownHeight(p.point.z,fov)*(1-t*t)
  out.z=p.point.z
  return out
}

// Index zero is nearest the ground. Each tier reaches the same crown.
export const descent=[1,.81,.59,.32,0]
export function layerOpacity(k,q,detail){
  return k<runeCount(q,detail)?1:0
}
export const skyDepth=(k,detail)=>descent[Math.round(k*4/(runeLimit(detail)-1))]

function rotation(){
  const angles=descent.map((_,k)=>k*1.31)
  return (dt,q,detail)=>{
    let direction=1
    for(let k=0;k<angles.length;k++){
      if(!layerOpacity(k,q,detail))continue
      angles[k]+=direction*dt*(.37+k*.16)
      direction=-direction
    }
    return angles
  }
}

// One held spell, one falling meteor and one fusion can overlap. Inputs are
// read only. Preserve the last aim briefly when a channel ends or is cancelled.
export function runeSequence(){
  const castSpin=rotation(),meteorSpin=rotation()
  let held=null,fade=0,x,z
  function update(g,dt,draw){
    const c=g.channel
    const detail=g.detail??1
    const meteor=g.shots?.find(p=>p.i===4&&p.point)
    if((c?.i===4||c?.i===10)&&g.aim){
      held=c
      fade=smooth(c.age/.18)
      x=g.aim.x;z=g.aim.z
    }else if(held){
      fade=held.i===4&&meteor?0:Math.max(0,fade-dt/.36)
      if(!fade)held=null
    }
    if(held){
      const q=runeCharge(held)
      draw(held.i,x,z,q,fade,(held.i===4?meteorSpin:castSpin)(dt,q,detail),held)
    }
    if(meteor){
      const t=meteorProgress(meteor),q=meteor.charge||0
      draw(4,meteor.point.x,meteor.point.z,q,1-smooth((t-.12)/.79),meteorSpin(dt,q,detail),null)
    }
  }
  return {update,clear(){held=null;fade=0}}
}
