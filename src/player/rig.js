import {T,V,PI,TAU,sin,cos,clamp,mix,group,add,limitHighlights} from '../scene/common.js'

// The mirrored hands share geometry and materials, with an independent set of bones for each pose.
const handAssets = (() => {
  let n = 2039;
  const noise = () => (n = 16807 * n % 2147483647) / 2147483647;
  function surface(woven) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const g = canvas.getContext('2d'), im = g.createImageData(256,256);
    for (let y=0;y<256;y++) for (let x=0;x<256;x++) {
      const k = (y*256+x)*4;
      const grain = 2*noise()-1;
      const pores = sin(x*.49+sin(y*.52))*sin(y*.87+cos(x*.2));
      // Alternating over-under twill with fine stray fibres.
      const fibre = sin(x*PI/3.2+.5*sin(y*.48))**2, weft = cos(y*PI/4+.3*cos(x*.2))**2;
      const v = woven ? 171+56*(((x+y)>>2)&1?fibre:weft)+grain*29+pores*13
                      : 216+grain*24+pores*20+13*sin(x*.06+sin(y*.04))*cos(y*.115);
      im.data[k] = im.data[k+1] = im.data[k+2] = v;
      im.data[k+3] = 255;
    }
    g.putImageData(im,0,0);
    if (!woven) {
      // Short, irregular scuffs on the hide.
      for (let i=0;i<540;i++) {
        const x=noise()*256, y=noise()*256;
        g.strokeStyle=i%3?'#fff7d641':'#392c251a';
        g.lineWidth=.25+.8*noise();
        g.beginPath();g.moveTo(x,y);
        g.quadraticCurveTo(x+3,y+1,x+noise()*12,y+noise()*7-5);g.stroke();
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  const leather = surface(false), weave = surface(true);
  const pbr = props=>new T.MeshStandardMaterial({vertexColors:true,...props});
  const materials = {
    skin: new T.MeshPhysicalMaterial({vertexColors:true,roughness:.61,sheen:.34,
      sheenColor:0xeb886c,sheenRoughness:.64,emissive:0x381006,emissiveIntensity:.22,
      bumpMap:leather,bumpScale:.00032}),
    nail: new T.MeshPhysicalMaterial({vertexColors:true,roughness:.39,clearcoat:.22,clearcoatRoughness:.44}),
    hide: pbr({map:leather,bumpMap:leather,bumpScale:.0012,roughness:.61}),
    wool: new T.MeshPhysicalMaterial({vertexColors:true,map:weave,bumpMap:weave,bumpScale:.0017,
      roughness:.94,sheen:.28,sheenColor:0x967698,sheenRoughness:.91}),
    gilt: pbr({roughness:.36,metalness:.72}),
    thread: pbr({roughness:.6,metalness:.39}),
    opal: pbr({roughness:.19,metalness:.25,flatShading:true,emissive:0x10b8bb,emissiveIntensity:1.35})
  };
  for(const material of Object.values(materials))material.onBeforeCompile=limitHighlights;
  return {materials,geometry:new Map()};
})();

export function makeHand(handCamera,s) {
  const root=group(handCamera), wrist=group(root);
  wrist.scale.x=s;
  const bones=[], fingers=[];
  function bone(parent,x=0,y=0,z=0) {
    const b=add(parent,new T.Bone(),x*.001,y*.001,z*.001);
    bones.push(b);
    return b;
  }
  const palm=bone(wrist), focus=group(palm);
  const digits=[[-68,88,-6,157,20.6],[-21,101,-4,172,21.5],[26,95,-6,157,19.9],[68,75,-11,121,17.4]];
  for (const [x,y,z,len] of digits) {
    const base=bone(palm,x,y,z),tip=bone(base,0,len*.51),end=group(tip,0,len*.00049,0);
    fingers.push({base,tip,end});
  }
  const thumb=bone(palm,-79,-34,-9), thumbTip=bone(thumb,0,67);
  // A separate forearm keeps the sleeve attached when the wrist moves across the frame.
  const forearm=bone(palm,0,-275), armIndex=bones.indexOf(forearm);
  const {materials,geometry}=handAssets;
  if (!geometry.size) {
    const pools = {}, pigment=new T.Color();
    // Each surface contributes to a material batch. Coordinates are in thousandths of a scene unit.
    function patch(key,cols,rows,vertex,closed=true) {
      const p=pools[key]??={pos:[],uv:[],col:[],joints:[],weights:[],index:[],seams:[]};
      const first=p.pos.length/3;
      for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++) {
        const u=i/cols, v=j/rows, k=first+j*(cols+1)+i;
        const [x,y,z,c,value=1,uvX=u,uvY=v,a=0,b=0,w=0]=vertex(u,v,j);
        p.pos.push(x*.001,y*.001,z*.001);p.uv.push(uvX,uvY);
        pigment.setHex(c).multiplyScalar(value);
        p.col.push(pigment.r,pigment.g,pigment.b);
        p.joints.push(a,b,0,0);p.weights.push(1-w,w,0,0);
        if(i<cols&&j<rows) p.index.push(k,k+1,k+cols+1,k+1,k+cols+2,k+cols+1);
        if(!i&&closed)p.seams.push([k,k+cols]);
      }
    }
    const ease=(a,b,y)=>{const t=clamp((y-a)/(b-a));return t*t*(3-2*t)};
    const round=(n,e=.8)=>Math.sign(n)*Math.abs(n)**e;
    // Soft pleats below a stiff, slightly oval embroidered cuff.
    const folds=[[-4800,185],[-680,159],[-475,152],[-389,147],[-359,145],[-334,148],[-315,153],
      [-291,151],[-283,146],[-274,134],[-269,131],[-262,138],[-248,147],[-234,146],
      [-221,141],[-215,132],[-210,126],[-205,124],[-195,127],[-186,127],[-173,125],
      [-152,121],[-130,117],[-109,113],[-100,112],[-94,110],[-91,106],[-91,99],
      [-95,83],[-103,73],[-139,60]];
    patch('wool',64,folds.length-1,(u,v,j)=>{
      const a=u*TAU,[y,r]=folds[j], deep=1-ease(-252,-208,y);
      const fluting=deep*(5*sin(7*a+.009*y)+3*cos(12*a-.017*y)+4*cos(4*a+.01*y));
      const radius=r+fluting;
      const c=j>26?0x241a30:y<-205?0x523766:0x47235c;
      return [radius*sin(a),y+deep*14*cos(3*a+.01*y),radius*.86*cos(a),c,
        (.85+.12*cos(5*a)+fluting*.026)*(r<138&&deep>.5?.62:1),u*4,y/183,0,armIndex,1-ease(-475,-275,y)];
    });
    // Raised alternating gold and bronze threads, stitched over and under at the crossings.
    for(const [y,h,r] of [[-195,4.1,128],[-184,1.9,127.5],[-115,1.9,115],[-102,4.2,113]]) {
      patch('thread',88,8,(u,v)=>{
        const a=u*TAU, b=v*TAU, R=r+h*cos(b);
        return [R*sin(a),y+1.1*h*sin(b),R*.86*cos(a),h>2?0xe0b366:0xb28240,.88+.13*cos(a*34)];
      });
    }
    for(const side of [-1,1]) for(const offset of [-1,1]){
      patch('thread',144,5,(u,v)=>{
        const a=u*TAU, b=v*TAU, phase=a*9;
        const y=-149+side*23*sin(phase)+offset*4+2*sin(b);
        const r=121.7-.182*(y+150)+1.8*cos(b)+side*1.15*cos(phase);
        return [r*sin(a),y,r*.86*cos(a),offset>0?0xffd88c:0xc28643,.88+.16*sin(phase*6)];
      });
    }
    // Leaf-shaped stitches in the spaces between the two braids.
    for(let k=0;k<18;k++) patch('thread',6,5,(u,v)=>{
      const d=sin(PI*v), a=(k+.5)*TAU/18+.047*sin(TAU*u)*d;
      const y=-161+24*v, r=122-.182*(y+150)+2.2*d*cos(TAU*u);
      return [r*sin(a),y,r*.86*cos(a),0xe0af61];
    });
    // Fitted hide. The knuckle line falls away on the little finger side.
    const glove=[[-173,60,42],[-129,68,47],[-112,71,48],[-91,72,49],[-80,72,48],
      [-70,75,49],[-64,77,48],[-55,75,46],[-49,76,47],[-41,82,48],[-27,88,48],
      [-12,91,46],[9,94,44],[26,96,42],[48,97,40],[66,97,38],[79,96,36],
      [89,94,33],[98,90,24],[106,83,15],[109,64,8],[108,1,1]];
    patch('hide',56,glove.length-1,(u,v,j)=>{
      const a=u*TAU,[h,rx,rz]=glove[j],x=rx*round(sin(a),.76);
      const y=h-ease(35,98,h)*(.116*x+.00282*x*x);
      let z=rz*round(cos(a),.76)-3;
      const ridge=ease(0,68,y)*cos(TAU*(x+21)/46)*ease(8,23,z);
      z+=ridge*3;
      const tint=.86+ridge*.18+.075*cos(a*11+y*.035);
      return [x,y,z,j<3?0x342123:0x60413a,tint,3*u,y/155];
    });
    // Wrist strap with rolled, worn edges.
    const strap=[[-92,0],[-91,6],[-88,9],[-85,9],[-84,7],[-82,7],[-64,8],
                 [-60,9],[-59,11],[-56,11],[-54,8],[-53,3],[-54,-1]];
    patch('hide',48,strap.length-1,(u,v,j)=>{
      const a=TAU*u,[y,d]=strap[j];
      return [(76+d)*round(sin(a),.76),y-4*sin(a),(48+d)*round(cos(a),.76)-3,
        d>8?0x9c6541:0x392220,.96,3*u,y/155];
    });
    for(let k=-3;k<=3;k++) patch('gilt',10,6,(u,v)=>{
      const angle=k*.411, a=angle+.061*sin(TAU*u)*sin(PI*v), r=4*cos(TAU*u)*sin(PI*v);
      return [(85+r)*round(sin(a),.76),-78-4*sin(a)+10*v,(56.5+r)*round(cos(a),.76)-3,0xba8b54];
    });
    // A raised seam and hand stitching above each metacarpal.
    for(const [x0,y0] of digits){
      const line=t=>{
        const x=x0*(.68+.33*t), y=mix(-52,y0-26,t);
        const rx=mix(80,97,ease(-55,28,y)), rz=48-ease(-32,68,y)*10;
        const z=rz*(1-Math.abs(x/rx)**2.63)**.38-3+ease(0,68,y)*3;
        return [x,y,z];
      };
      patch('hide',12,16,(u,v)=>{
        const [x,y,z]=line(v), d=.1+sin(v*PI*.88);
        return [x+6*d*sin(TAU*u),y,z+2.1*d*cos(TAU*u),0x6c4a37,1,u*.2,v];
      });
      for(let i=0;i<9;i++)patch('thread',4,2,(u,v)=>{
        const t=(i+.21+v*.52)/9,[x,y,z]=line(t);
        return [x+sin(TAU*u),y,z+1.8*sin(t*PI*.88)+cos(TAU*u),0xb68a5c,.72];
      });
    }
    // Ring coordinates are attached to actual phalanges. The first and last loops blend
    // over the knuckle so the silhouettes stay continuous from an open palm to a fist.
    for(let i=0;i<5;i++) {
      const isThumb=i===4;
      const [x,y,z,len,r]=isThumb?[-79,-34,-9,137,27]:digits[i];
      const joint=isThumb?67:len*.51;
      const j0=1+i*2,j1=j0+1;
      const skinWeights=h=>h<joint*.5?[0,j0,ease(-20,21,h)]:[j0,j1,ease(joint-r,joint+r,h)];
      const profile=[
        [3,.98],[joint*.32,1.01],[joint*.47,1.0],[joint*.68,.93],[joint-r*.73,.93],
        [joint-r*.33,.98],[joint,1.01],[joint+r*.33,.99],[joint+r*.7,.93],
        [joint+(len-joint)*.31,.88],[joint+(len-joint)*.49,.835],
        [joint+(len-joint)*.55,.86],[joint+(len-joint)*.6,.86],[Math.max(len-r*1.08,joint+(len-joint)*.66),.799],
        [len-r*.61,.79],[len-r*.31,.72],[len,.59],[len+r*.14,.42],[len+r*.22,.22],[len+r*.25,.02]
      ];
      // The thumb and little finger have shorter distal segments.
      profile.sort((a,b)=>a[0]-b[0]);
      patch('skin',20,profile.length-1,(u,v,j)=>{
        const a=TAU*u,[h,rad]=profile[j], pad=ease(joint,len,h), rr=r*rad;
        const dx=rr*round(sin(a),.94), dz=rr*round(cos(a),.91)*(1+.05*pad)-r*.12*pad;
        const near=Math.abs(h-joint)/r;
        const c=near<.55||h>len-r*.6?0xc78369:0xd69a7a;
        const occlusion=.72+.28*ease(27,51,h);
        return [x+dx,y+h,z+dz,c,occlusion*(.97+.05*cos(a)+.035*sin(2*a)),u,h/95,...skinWeights(h)];
      });
      // Nail plate, with a curved cuticle and a narrow ivory free edge.
      const nail=[[-1.11,.09,.73,0xbe8069],[-1.01,.41,.75,0xe1a388],[-.85,.56,.76,0xe9b095],
        [-.61,.59,.758,0xeab59f],[-.27,.57,.708,0xe2ae96],[-.1,.54,.669,0xe3b09a],
        [-.057,.53,.642,0xf5d3ba],[.037,.46,.57,0xf2ceac],[.094,.13,.54,0xe7c4ab]];
      patch('nail',12,nail.length-1,(u,v,j)=>{
        const [dy,w,d,c]=nail[j], a=TAU*u,twist=isThumb?-.42:0;
        const X=w*sin(a), Z=d-.36*X*X+.051*cos(a);
        return [x+r*(X*cos(twist)+Z*sin(twist)),y+len+r*dy,z+r*(Z*cos(twist)-X*sin(twist)),
          c,1,u,v,j1];
      });
      // The two tiny dorsal folds catch grazing light when a finger curls.
      for(const offset of [-.115,.11])patch('skin',12,3,(u,v)=>{
        const a=(u-.5)*1.86, h=joint+r*(offset+.046*cos(a*4)+.084*v);
        const R=r*(1.012+.009*sin(PI*v));
        return [x+R*round(sin(a),.94),y+h,z+R*round(cos(a),.91),0xbb735e,.95,u,v,...skinWeights(h)];
      },false);
      const stop=isThumb?39:i===0?28:joint*.57;
      const collar=[[-41,.81],[-28,1.05],[-14,1.18],[0,1.18],[8,1.16],
        [stop-12,1.105],[stop-9,1.13],[stop-6,1.16],[stop-4,1.18],[stop-1,1.15],[stop,1.11],[stop-.5,.95]];
      patch('hide',22,collar.length-1,(u,v,j)=>{
        const a=TAU*u,[h,radius]=collar[j];
        const R=r*radius;
        const dz=R*cos(a)*(1+.23*(1-ease(-17,18,h)));
        return [x+R*sin(a),y+h,z+dz,j===9?0x956849:j>9?0x352122:0x654132,
          .86+.19*cos(a)+.11*sin(8*a),u,h/138,...skinWeights(h)];
      });
      if (i===0) {
        const band=[[25,19],[25,23],[26,24.5],[28,24.5],[30,23],[35,23],[37,24.2],[39,24],[40,22],[40,19]];
        patch('gilt',32,band.length-1,(u,v,j)=>{
          const [h,R]=band[j];
          return [x+sin(TAU*u)*R,y+h,z+cos(TAU*u)*R,j===4||j===5?0xb07b39:0xecc37a,1,u,v,j0];
        });
        for(const gem of [false,true]) {
          const levels=gem?[[28,11],[32,12],[37,7],[38,.1]]:[[18,9],[21,15],[24,17],[28,17],[31,15],[30,12]];
          patch(gem?'opal':'gilt',gem?8:16,levels.length-1,(u,v,j)=>{
            const [H,R]=levels[j],angle=u*TAU+PI/8;
            return [x-sin(angle)*R,y+32+cos(angle)*R*.85,z+H,
              gem?j===3?0xdcffff:0x67dadb:j===4?0xf3ce8c:0xbe8848,.85+.14*cos(angle*3),u,v,j0];
          });
        }
      }
    }
    for(const [name,p] of Object.entries(pools)){
      const g=new T.BufferGeometry();
      for(const [attribute,data,size] of [['position',p.pos,3],['uv',p.uv,2],['color',p.col,3],['skinWeight',p.weights,4]])
        g.setAttribute(attribute,new T.Float32BufferAttribute(data,size));
      g.setAttribute('skinIndex',new T.Uint16BufferAttribute(p.joints,4));
      g.setIndex(p.index);g.computeVertexNormals();
      const normals=g.getAttribute('normal'),n=V(),m=V();
      for(const [a,b] of p.seams) {
        n.fromBufferAttribute(normals,a).add(m.fromBufferAttribute(normals,b)).normalize();
        normals.setXYZ(a,n.x,n.y,n.z);normals.setXYZ(b,n.x,n.y,n.z);
      }
      geometry.set(name,g);
    }
  }
  wrist.updateWorldMatrix(true,true);
  const rig=new T.Skeleton(bones);
  for(const [name,geo] of geometry) {
    const part=new T.SkinnedMesh(geo,materials[name]);
    part.bind(rig,wrist.matrixWorld);
    part.frustumCulled=false;
    wrist.add(part);
  }
  return {root,wrist,forearm,fingers,thumb,thumbTip,focus,s};
}
