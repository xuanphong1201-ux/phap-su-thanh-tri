// Match both detections together before updating the per-side pose histories.
// A noisy handedness label should cost less than jumping to a distant wrist.
export function createContinuity(){
  const tracks=new Map()
  return (points,labels,time)=>{
    for(const [side,h] of tracks)if(time-h.time>100)tracks.delete(side)
    function offset(h){
      const dt=time-h.time
      const scale=Math.min(dt,.08/(Math.hypot(h.vx,h.vy)||1e-6))
      return {x:h.vx*scale,y:h.vy*scale}
    }
    function cost(i,side){
      const wrist=points[i][0],label=labels?.[i]?.[0]
      const guess=label?.categoryName==='Left'?-1:label?.categoryName==='Right'?1:wrist.x>.5?-1:1
      const h=tracks.get(side)
      let distance=.19
      if(h){
        const d=offset(h),p=h.points[0]
        distance=Math.hypot(wrist.x-p.x-d.x,wrist.y-p.y-d.y)
        // A single fast swipe cannot create a second hand.
        if(points.length===1&&tracks.size===1&&(!label||side===guess))return 0
      }
      return distance+(side===guess?0:label?.score*.09||.015)
    }
    const score=side=>cost(0,side)+(points[1]?cost(1,-side):0)
    const first=points.length&&score(-1)<score(1)?-1:1
    if(points.length===1&&tracks.size===1&&!tracks.has(first))tracks.clear()
    const handedness=points.map((p,i)=>{
      const side=i?-first:first,h=tracks.get(side)
      const velocity=k=>h?(p[0][k]-h.points[0][k])/(time-h.time):0
      tracks.set(side,{points:p,time,misses:0,vx:velocity('x'),vy:velocity('y')})
      return [{...labels?.[i]?.[0],categoryName:side===1?'Right':'Left'}]
    })
    const missing=new Map()
    for(const [side,h] of tracks){
      if(h.time===time)continue
      if(++h.misses>2){tracks.delete(side);continue}
      // Translate the skeleton rigidly so extrapolation cannot bend fingers.
      const d=offset(h)
      missing.set(side,h.points.map(p=>({...p,x:p.x+d.x,y:p.y+d.y})))
    }
    return {handedness,missing}
  }
}
