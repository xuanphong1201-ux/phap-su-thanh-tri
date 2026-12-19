// Distances are positive along the road. World z runs toward the camera.
const {sin}=Math
const clamp=x=>Math.max(0,Math.min(1,x))
export const gate=9.3, spawn=46
export const pace=(spawn-gate)/43
export const bend=d=>.55*sin(.29*d)
export const fork=d=>1.6+clamp((d-gate)/(spawn-gate))*13+.68*sin((d-gate)*.22)
export const widthAt=d=>fork(d)+3
export const laneX=(lane,d)=>bend(d)+lane*fork(d)
export const roadDistance=(x,d)=>Math.min(...[-1,0,1].map(lane=>Math.abs(x-laneX(lane,d))))

// Compress, hold flat, then overshoot slightly as a survivor springs back.
export function flatten(left){
  if(left>.2)return .91*clamp((.85-left)/.09)
  return .91*Math.cos((1-left/.2)*Math.PI*.8)*left/.2
}
