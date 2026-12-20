// Sample wall time before hit-stop and spell slow motion. Require five
// healthy windows before increasing resolution to avoid repeated resizes.
export function qualityScaler(){
  let level=0,total=0,count=0,healthy=0
  return ms=>{
    if(!(ms>0)||ms>250)return level
    total+=ms;count++
    if(total>=1600){
      const mean=total/count
      healthy=mean<1000/59?healthy+1:0
      if(mean>20&&level<4)level++
      else if(healthy>=5&&level>0){level--;healthy=0}
      total=count=0
    }
    return level
  }
}
