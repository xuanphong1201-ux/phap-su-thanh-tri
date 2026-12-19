// Distances are positive along the road. World z runs toward the camera.
const {sin}=Math
const clamp=x=>Math.max(0,Math.min(1,x))
export const bend=d=>.36*sin(.41*d)+clamp((d-17)/19)*sin(d*.226)*4;
export const widthAt=d=>5.34-.067*Math.min(d,37)+.29*sin(d*.77);
export const gate=9.3, spawn=36
export const pace=(spawn-gate)/43
export const laneX=(lane,d)=>bend(d)+lane*(widthAt(d)-.7)

// Compress, hold flat, then overshoot slightly as a survivor springs back.
export function flatten(left){
  if(left>.2)return .91*clamp((.85-left)/.09)
  return .91*Math.cos((1-left/.2)*Math.PI*.8)*left/.2
}
