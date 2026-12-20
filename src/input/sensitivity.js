const key='thanh-tri-sensitivity'
let value=50
try{
  const saved=globalThis.localStorage?.getItem(key)
  if(saved && +saved>=0 && +saved<=100)value=+saved
}catch{}

export function getSensitivity(){return value}
export function setSensitivity(n){
  if(!Number.isFinite(n))return
  value=Math.max(0,Math.min(100,n))
  try{localStorage.setItem(key,String(value))}catch{}
}

// Only adjust recognition. Spell-specific timers and pose geometry stay fixed.
export function sensitivityScale(){
  return 1+(50-value)*(value<50?.01:.004)
}
