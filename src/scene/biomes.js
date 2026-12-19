import {mapOf} from '../state/maps.js'
import {laneX,fork} from '../enemies/road.js'

// Shared static instance list. Each row is shape, colour, centre, dimensions and tilt.
export function landscape(id){
  const m=mapOf(id),rows=[]
  let seed=901+id
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const put=(...args)=>rows.push(args)
  const desert=id===1,snow=id===2,marsh=id===3,lava=id===4
  for(let d=5;d<78;d++){
    put(0,m.soil,0,-.35,-d,134,.6,1.04)
    for(const l of m.lanes){
      const x=laneX(l,d)
      put(0,m.road,x,-.09,-d,marsh?2.5:3.65,.19,1.06)
      for(const s of [-1,1]){
        const u=x+s*(1.1+rand()*1.3)
        put(1,rand()>.5?m.soil:m.wall,u,.025,-d+rand(),.12+rand()*.42,.08+rand()*.16,.32)
      }
    }
    if(lava||marsh)for(const s of [-1,1]){
      const x=s*(fork(d)+5+1.4*Math.sin(d*.29))
      put(lava?3:0,lava?'#ff4810':'#46828a',x,-.03,-d,4,.06,1.1)
      if(lava)put(3,'#ffb019',x+Math.sin(d),.01,-d,.86,.05,1.12)
    }
  }
  if(snow)put(1,'#8dd5fc',0,-.06,-27.5,7,.34,19)
  for(const side of [-1,1]){
    for(let j=0;j<38;j++){
      const d=10+rand()*53,x=side*(fork(d)+10+rand()*27)
      const h=(desert?4:snow?18:marsh?7:12)*(.4+rand())
      put(desert?1:2,j%2?m.wall:m.soil,x,0,-d,desert?22:13,h*2,16)
      if(snow)put(2,'#f6fcff',x,h*.72,-d,4,h*.6,5)
      if(lava)put(4,'#fa4922',x,h*.82,-d,2.6,h*.42,3)
    }
    for(let j=0;j<56;j++){
      const d=10+rand()*48,x=side*(fork(d)+3+rand()*9),h=.9+rand()*3
      const part=(k,c,u,v,w,a,l=w,r=0)=>put(k,c,x+u*h,v*h,-d,w*h,a*h,l*h,r)
      if(snow){
        part(0,'#614432',0,.32,.12,.64)
        for(let n=0;n<3;n++){
          part(2,'#205450',0,.57+n*.31,.95-.19*n,.85)
          part(2,'#f4fdff',0,.69+n*.31,.78-.17*n,.68)
        }
      }else if(desert){
        part(1,'#447e4e',0,.47,.24,1.1)
        for(const s of [-1,1]){
          part(1,'#60914d',s*.14,.39+s*.12,.42,.16,.15)
          part(1,'#60914d',s*.29,.53+s*.12,.14,.38)
        }
        part(1,'#e54c38',0,1,.15,.15)
      }else if(marsh){
        part(1,'#b6aaa1',0,.23,.17,.58)
        part(5,j%2?'#48edcb':'#d579ff',0,.51,.72,.33)
        for(const s of [-1,1])part(1,'#25173e',s*.11,.49,.065,.1,.065)
        if(j%3===0)part(0,'#352c39',1,1,.24,2,.23,.21)
      }else{
        part(2,'#211e32',0,.4,.56,1,.6,.3)
        part(4,'#ff590b',.14,.28,.11,.72,.18,.24)
      }
    }
    const x=side*(2.8+id*.2)
    put(0,m.wall,x,2,-5.6,1.5,6,1.6)
    put(0,m.road,x,5,-5.6,1.8,.22,1.9)
    put(2,m.wall,x,5.6,-5.6,1.7,1.1,1.7)
    put(5,m.sky,x,6.2,-5.6,.32,.47,.32)
  }
  for(let j=-7;j<=7;j++){
    put(0,m.wall,j*.65,3.35,-1.85,.64,1.2,.85)
    if(j%2)put(0,snow?m.soil:m.wall,j*.65,4.13,-1.85,.63,.44,.9)
  }
  return rows
}

export function atmosphere(g,t,put){
  const id=g.map
  if(!id)return
  if(g.thaw>0)put(1,'#163953',0,.07,-27.5,7,.22,19)
  const n=g.sand>0?130:id===2?140:65
  for(let j=0;j<n;j++){
    const z=-5-(j*17.71%39),x=(j*37.13+t*(id===1?12:1))%40-20
    const y=(j*9.71+t*1.7)%13
    if(id===2)put(1,'#ffffff',x,13-y,z,.065,.065,.065)
    if(id===1)put(3,'#ffbd62',x,y,z,g.sand>0?.9:.19,.026,.03)
    if(id===3)put(3,'#caff56',x,2+Math.sin(j+t),z,.068,.068,.068)
    if(id===4)put(3,'#ff6814',x,y,z,.055,.16,.055)
  }
}
