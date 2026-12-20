export function displaySettings(resolution,aa,step,dpr){
  const tier=({high:0,medium:2,low:4})[resolution]??step
  return {ratio:Math.min(dpr||1,2)*[1,.9,.8,.7,.6][tier],
    aa:aa||(tier>=2?'fxaa':'smaa')}
}

// Sample wall time before hit-stop and spell slow motion. Require five
// healthy windows before increasing resolution to avoid repeated resizes.
export function qualityScaler(){
  let level=0,total=0,count=0,healthy=0,slow=0
  return ms=>{
    if(!(ms>0)||ms>250)return level
    total+=ms;count++
    if(total>=1600){
      const mean=total/count
      healthy=mean<1000/59?healthy+1:0
      slow=mean>23?slow+1:0
      if(slow>=2&&level<4){level++;slow=0}
      else if(healthy>=5&&level>0){level--;healthy=0}
      total=count=0
    }
    return level
  }
}
