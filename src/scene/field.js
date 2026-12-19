import {laneX} from '../enemies/road.js'
// Stable scenery from a fixed seed.
let seed=123
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
const trees=[],stones=[]
for(const side of [-1,1]){
  for(let i=0;i<85;i++){
    const d=rand()*67
    trees.push([side*(7+d*.21+rand()*26),-d,2+rand()*7])
  }
  for(let i=0;i<100;i++){
    const d=rand()*48
    stones.push([side*(2.9+d*.215+rand()*6),-d,.12+rand()*.55])
  }
}
export function field({face,solid,box},t,glow){
  for(let i=-4;i<74;i+=2){
    const w=2.45+i*.21
    for(const side of [-1,1]){
      face([[side*w,0,-i],[side*95,0,-i],[side*95,0,-i-2],[side*(w+.42),0,-i-2]],'#315253')
    }
    face([[-w,0,-i],[w,0,-i],[w+.42,0,-i-2],[-w-.42,0,-i-2]],'#426449')
    if(i===26||i===28)face([[-32,0,-i],[32,0,-i],[32,0,-i-2],[-32,0,-i-2]],'#439baa')
    for(const lane of [-1,0,1]){
      const x=laneX(lane,i),u=laneX(lane,i+2)
      face([[x-2,.05,-i],[x+2,.05,-i],[u+2,.05,-i-2],[u-2,.05,-i-2]],i===26||i===28?'#bc905a':'#896559')
    }
    for(let j=0;j<3;j++){
      const x=Math.sin(i*46+j*5)*w*.85
      solid(x,.01,-i-1,.22+j*.08,.025,'#a37b68',5,.24,.18)
    }
  }
  for(const [x,z,h] of trees){
    box(x,0,z,h*.09,h*.38,h*.09,'#382c38')
    solid(x,h*.16,z,h*.34,h*.68,'#163440',5,0)
    solid(x,h*.41,z,h*.27,h*.65,'#215053',5,0)
  }
  for(const [x,z,r] of stones)solid(x,0,z,r,r*.71,'#556372',5,r*.57)
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const x=side*(4.4+i*1.56),z=-i*7-2
      box(x,0,z,.28,2.1,.28,'#40293a')
      solid(x,1.9,z,.28,.4,'#b58350',6,.46)
      solid(x,2.3,z,.34,.9+.2*Math.sin(t*13+i),'#ff9438',5,0)
      solid(x,2.3,z+.18,.21,.59,'#fff58a',5,0)
      glow(x,2.6,z,'#ff8326',2.3)
      if(i%2===1){
        box(x+side*1.8,0,z,.16,5,.16,'#8d6442')
        box(x+side*1.8,4.7,z,1.9,.13,.13,'#edb453')
        const a=x+side*1.8
        face([[a-.79,4.7,z],[a+.79,4.7,z],[a+.79,2.5,z+.14],[a,1.85,z+.24],[a-.79,2.5,z+.14]],'#b42546')
        face([[a,4.4,z+.3],[a+.38,3.6,z+.3],[a,2.72,z+.3],[a-.38,3.6,z+.3]],'#ffc563')
      }
    }
  }
}
