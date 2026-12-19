export function castle({box,solid},t,glow){
  for(const side of [-1,1]){
    for(let i=0;i<9;i++){
      const x=side*(3.5+i*2)
      box(x,0,5.6,2,4.3,2.4,'#51516a')
      box(x,4.3,5.6,1.16,1,2.3,'#696981')
      box(x,5.3,5.6,1.32,.16,2.44,'#9890a1')
    }
    for(const [x,z,h] of [[side*8,-1,7],[side*18,-46,12],[side*23,-51,16]]){
      solid(x,0,z,2,h,'#626180',8)
      solid(x,h-.8,z,2,.7,'#a58063',8,2.4)
      solid(x,h,z,2.5,5,'#263456',8,0)
      solid(x,h+4.6,z,.23,1.2,'#ffd170',6,0)
      for(let i=-1;i<=1;i++)box(x+i*.89,h-3,z+(i?1.65:1.99),.26,1.26,.1,'#ffc257')
    }
    box(side*2.45,0,4.6,.45,4.9,.56,'#97624a')
    solid(side*2.45,4.9,4.6,.36,.66,'#ffc35a',5,0)
  }
  for(let j=-5;j<=5;j++)box(j*.41,0,4.7,.4,2.4,.35,j%2?'#794336':'#64362e')
  box(0,2.3,4.7,4.6,.21,.51,'#bf9259')
  // Mage's floating crystal above a brass staff
  const y=7.56+.07*Math.sin(t*2)
  solid(2.85,4,8.6,.11,3,'#874c31')
  solid(2.85,6.85,8.6,.16,.26,'#efaa51',7,.36)
  for(const side of [-1,1]){
    solid(2.85+side*.33,7,8.6,.115,.62,'#ffd07a',5,0)
  }
  solid(2.85,y,8.6,.26,.49,'#77ffff',5,0,.26,t)
  solid(2.85,y-.34,8.6,.015,.34,'#398bd9',5,.26,.015,t)
  glow(2.85,y,8.6,'#34bcff',.78)
}
