import {pylons} from './fields.js'

// Emit the same tapered steel lattice and ceramic terminals in both renderers.
export function towerField(){
  let q=0,fade=0,linger=0
  function draw(g,dt,time,line,spark){
    const active=g.channel?.i===2
    if(active){q=g.channel.charge;fade=Math.min(1,g.channel.age*5);linger=.24}
    else if(linger>0)linger-=dt
    else fade=Math.max(0,fade-dt*1.6)
    if(!fade)return
    const detail=g.detail??1
    pylons(q,(x,height,z)=>{
      const top=height*fade
      const steel=0x344466,edge=0x7893ae
      for(const side of [-1,1]){
        const cx=side*x
        const floors=detail<.54?3:5
        for(let k=0;k<floors;k++){
          const t=k/floors,u=(k+1)/floors
          const w=1.1-.83*t,v=1.1-.83*u
          const y=top*t,h=top*u
          for(const s of [-1,1]){
            line(cx+s*w,y,z,cx+s*v,h,z,.13,steel)
            line(cx+s*w,y,z,cx-s*v,h,z,.065,edge)
            if(detail>=.54){
              line(cx+s*w,y,z,cx,h,z+v,.075,steel)
              line(cx,y,z+w,cx+s*v,h,z,.065,edge)
            }
          }
          line(cx-v,h,z,cx+v,h,z,.095,steel)
        }
        for(const level of [.73,.92]){
          const y=top*level
          line(cx-1.6,y,z,cx+1.6,y,z,.17,steel)
          for(const s of [-1,1]){
            const tip=cx+1.43*s
            line(cx,y-top*.13,z,tip,y,z,.09,edge)
            for(let k=0;k<4;k++){
              const h=y-(k+1)*.14*fade
              line(tip-.15,h,z,tip+.15,h,z,.09,0x7bdafa)
            }
          }
        }
        if(active&&top>1)spark(cx,top,z,q)
      }
      if(!active||top<1)return
      const n=Math.ceil(10+14*detail)
      let y=top
      for(let k=1;k<=n;k++){
        const h=k===n?top:top+(.14+.36*q)*Math.sin(k*23+Math.floor(time*26)*1.7)
        line(x*(2*(k-1)/n-1),y,z,x*(2*k/n-1),h,z,.035+.06*q,0xbcfaff,true)
        y=h
      }
    })
  }
  return {draw,clear(){fade=0}}
}
