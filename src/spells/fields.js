export const towerCapacity=640
export const gravityRadius=(g,q)=>(4+10*q+.85*Math.max(0,(g.p.gravity||1)-1))*(g.mods?.special12?1.5:1)

// A pair per row. Keep the discharge origins and the visible terminals together.
export function pylons(q,visit){
  for(let row=0;row<4;row++){
    const rise=Math.min(1,Math.max(0,(q-row*.24)*5))
    if(row&&!rise)break
    const y=(5+5*q+row*1.4)*(row?rise:.5+.5*rise)
    const x=7+row*3,z=-15-row*9
    visit(x,y,z,row)
  }
}
