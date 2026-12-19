export function drawEnemy(r,e,t){
  const {x,z,size:k,type}=e,boss=e.boss,orc=['orc','guard','troll'].includes(type)
  const skin=e.slow>0?'#70deff':e.color,armor=boss?'#432446':orc?'#493e58':'#622f37'
  const bob=Math.abs(Math.sin(e.phase))*.09+(e.lift||0)
  function cube(u,v,d,w,h,l,color){
    r.box(x+u*k,(v+bob)*k,z+d*k,w*k,h*k,l*k,e.flash>0?'#fff8eb':color)
  }
  r.solid(x,.04,z,.69*k,.016,'#442f37',7,.69*k,.46*k)
  if(type==='bat'||type==='monarch'){
    const y=(e.altitude||0)+k
    r.solid(x,y-.45*k,z,.5*k,.95*k,skin,8,.42*k)
    for(const side of [-1,1]){
      r.face([[x,y,z],[x+side*2*k,y+Math.sin(t*14)*k,z],[x+side*.74*k,y-.6*k,z]],'#80276a')
      r.solid(x+side*.19*k,y+.18*k,z+.41*k,.086*k,.14*k,'#ffdd5a')
    }
    if(boss)r.solid(x,y+.5*k,z,.36*k,.3*k,'#ffbf32',6,.55*k)
    return
  }
  if(type==='guard'&&e.ward)cube(0,.31,.51,1.1,1.28,.15,'#447798')
  if(type==='bomb')r.solid(x,.55,z+.47,.43,.68,'#2a2026',8,.34)
  if(type==='shaman')r.solid(x,1.65*k,z,.58*k,.8*k,'#178059',8,0)
  if(type==='troll')cube(.87,.74,.38,.55,.78,.5,'#494452')
  for(const side of [-1,1]){
    cube(.18*side,0,side*Math.sin(e.phase)*.16,.24,.52,.29,'#35293b')
    cube(.46*side,.52,0,.23,.58,.31,skin)
    if(orc||boss)cube(.5*side,.94,0,.4,.32,.65,armor)
    cube(.39*side,1.32,0,.29,.21,.17,skin)
    if(boss||orc)r.solid(x+side*.35*k,1.6*k,z,.16*k,.56*k,'#ffcc70',4,0)
  }
  cube(0,.4,0,.76,.74,.51,armor)
  cube(0,.57,0,.8,.12,.56,'#e5a447')
  cube(0,1.09,0,.74,.6,.64,skin)
  for(const side of [-1,1])cube(.17*side,1.36,.334,.15,.09,.04,'#ffef74')
  if(type==='archer'){
    r.solid(x,1.58*k,z,.66*k,.58*k,'#482450',5,0)
    cube(.66,.63,.3,.08,1,.09,'#ffbd56')
    cube(.66,1,.4,.1,.1,.7,'#eceadd')
  }
  if(boss){
    cube(0,1.63,0,.83,.18,.78,'#ffb433')
    if(e.special<1.5)r.solid(x,4.8,z,.4+.14*Math.sin(t*19),1,'#ff692e',6,0)
  }
}
