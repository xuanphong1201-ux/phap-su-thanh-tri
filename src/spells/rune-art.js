// Original seals shared by the 3D textures and the offline canvas renderer.
// Paint in a 512-unit square. The hollow variant leaves the palm/target clear.
const turn=Math.PI*2
export function paintSeal(ctx,size,index,color='#fff',hollow=false){
  ctx.save()
  ctx.scale(size/512,size/512)
  ctx.translate(256,256)
  ctx.lineCap='round'
  ctx.lineJoin='round'
  ctx.strokeStyle=ctx.fillStyle=color
  const points=[7,4,6,5,8][index]
  function arc(radius,width,start=0,end=turn,y=0){
    ctx.beginPath()
    ctx.lineWidth=width
    ctx.arc(0,y,radius,start,end)
    ctx.stroke()
  }
  function line(width,...xy){
    ctx.lineWidth=width
    ctx.beginPath()
    ctx.moveTo(xy[0],xy[1])
    for(let k=2;k<xy.length;k+=2)ctx.lineTo(xy[k],xy[k+1])
    ctx.stroke()
  }
  function repeat(count,draw){
    ctx.save()
    for(let k=0;k<count;k++){
      draw(k)
      ctx.rotate(turn/count)
    }
    ctx.restore()
  }
  arc(235,5)
  arc(225,2)
  arc(177,4)
  repeat(points,k=>{
    arc(244,4,.05,turn/points-.05)
    line(4,0,-251,7,-239,0,-227,-7,-239,0,-251)
  })
  // Radial script built from stems, split crowns, hooks and crossbars.
  repeat(points*4,k=>{
    const bits=(k*13+index*7+k*k*3)%31
    line(4,0,-188,0,-214)
    if(bits&1)line(3,-9,-213,0,-203,9,-213)
    else line(3,-9,-204,0,-214,9,-204)
    if(bits&2)line(3,-8,-198,8,-202)
    if(bits&4)line(3,0,-198,9,-190)
    if(bits&8)line(3,0,-197,-8,-188,-8,-194)
    if(bits&16)arc(2,3,0,turn,-184)
  })
  if(hollow){
    repeat(4,()=>line(5,-16,-171,0,-148,16,-171))
  }else{
    arc(165,2)
    arc(47,4)
    arc(35,2)
    repeat(points,()=>{
      const a=turn*Math.max(1,Math.floor((points-1)/2))/points
      line(3,0,-154,154*Math.sin(a),-154*Math.cos(a))
      if(index%2===0){
        arc(51,2,0,turn,-97)
        line(2,0,-140,0,-55)
      }else{
        line(4,0,-147,24,-97,0,-55,-24,-97,0,-147)
      }
      arc(12,4,0,turn,-154)
      arc(3,5,0,turn,-154)
    })
  }
  ctx.restore()
}
