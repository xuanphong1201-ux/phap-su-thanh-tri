// Outer light, hot core. The six instant fusions use the same renderer.
export const palettes={
  4:[0xff431b,0xffcf9a],6:[0xff631e,0xffdb89],7:[0x25cfff,0xcbffff],
  9:[0xffb935,0xfffbdc],10:[0x367aff,0xe0faff],12:[0xa13fff,0xffcaff],
  14:[0xff509b,0x9eeaff],15:[0xff3216,0xffda83],16:[0x32dfff,0xe4ffff],
  17:[0xffc552,0xfffdec],18:[0x349dff,0x9fffff],19:[0x843aff,0xff96e9],
  20:[0x695aff,0xe6faff]
}
const unit=x=>Math.max(0,Math.min(1,x))
function smooth(t){
  t=unit(t)
  return t*t*(3-2*t)
}
export const runeCharge=c=>c.i===12?unit(c.age/.7):unit(c.charge||0)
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
  const t=meteorProgress(p)
  out.x=p.point.x
  out.y=crownHeight(p.point.z,fov)*(1-t*t)
  out.z=p.point.z
  return out
}

// Keep the three anchor discs at fixed heights. Extra discs appear between
// them so charging or switching quality never shifts an existing layer.
export const descent=[0,.32,.59,.81,1]
export function layerOpacity(k,q,detail){
  if(k===1)return detail>=.54?smooth((q-.24)/.19):0
  if(k===3)return detail>=.75?smooth((q-.64)/.21):0
  return 1
}

// Alternate by visible order, even when a quality tier skips both infill
// discs. Integrating the angles avoids a pop when a new disc appears.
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
  const castSpin=rotation(),meteorSpin=rotation(),fusionSpin=rotation()
  let held=null,fade=0,x,z
  function update(g,dt,draw){
    const c=g.channel
    const detail=g.detail??1
    const meteor=g.shots?.find(p=>p.i===4&&p.point)
    if(c&&palettes[c.i]&&g.aim){
      held=c
      fade=smooth(c.age/.18)
      x=g.aim.x;z=g.aim.z
    }else if(held){
      fade=held.i===4&&meteor?0:Math.max(0,fade-dt/.36)
      if(!fade)held=null
    }
    if(held){
      const q=runeCharge(held)
      draw(held.i,x,z,q,fade,(held.i===4?meteorSpin:castSpin)(dt,q,detail))
    }
    if(meteor){
      const t=meteorProgress(meteor),q=meteor.charge||0
      draw(4,meteor.point.x,meteor.point.z,q,1-smooth((t-.12)/.79),meteorSpin(dt,q,detail))
    }
    const v=g.vision
    if(v&&palettes[v.i])draw(v.i,v.x,v.z,1,smooth(v.age/.12)*(1-smooth((v.age-.35)/.65)),fusionSpin(dt,1,detail))
  }
  return {update,clear(){held=null;fade=0}}
}
