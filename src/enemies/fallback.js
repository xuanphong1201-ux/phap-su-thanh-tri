export function drawEnemy(r,e,t){
  const {x,z,size:k,type}=e,boss=type==='boss',orc=type==='orc'
  const skin=e.slow>0?'#70deff':e.color,armor=boss?'#432446':orc?'#493e58':'#622f37'
  const bob=Math.abs(Math.sin(e.phase))*.09
  function cube(u,v,d,w,h,l,color){
    r.box(x+u*k,(v+bob)*k,z+d*k,w*k,h*k,l*k,e.flash>0?'#fff8eb':color)
  }
  r.solid(x,.04,z,.69*k,.016,'#442f37',7,.69*k,.46*k)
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
