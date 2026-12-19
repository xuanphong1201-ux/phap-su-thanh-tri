import {T, V, PI, TAU, Y, sin, cos, pow, sides, group, mesh, shape} from '../scene/common.js'

// Shared character meshes. Each profile describes height, half-width, depth,
// forward offset and local occlusion. Keep narrow details on the same few forms.
export const ironCrown = new T.MeshStandardMaterial({color:0x918e81,metalness:.74,roughness:.38,side:T.DoubleSide,vertexColors:true});
export function makeLinen() {
  const cloth=document.createElement('canvas'); cloth.width=768; cloth.height=192;
  const g=cloth.getContext('2d');
  g.fillStyle='#db7890'; g.fillRect(0,0,768,192);
  for(let j=0;j<5;j++) for(let i=0;i<17;i++){
    g.fillStyle='#ffeacc'; g.beginPath(); g.arc(45*i+(j%2)*22,20+j*39,9.25,0,TAU); g.fill();
  }
  for(let i=0;i<768;i+=3){g.fillStyle='#59273217';g.fillRect(i,0,1,192);g.fillRect(0,i,768,1)}
  for(const [x,y,r] of [[309,90,-.24],[453,124,.19]]){
    g.save();g.translate(x,y);g.rotate(r);
    g.fillStyle='#a55261'; g.fillRect(-35,-39,70,78);
    g.fillStyle='#faafa3'; g.fillRect(-34,-40,68,77);
    g.fillStyle='#78344852';
    for(let i=-30;i<34;i+=15){g.fillRect(i,-40,6,77);g.fillRect(-34,i,68,6)}
    g.strokeStyle='#582e24';g.lineWidth=3;g.setLineDash([7,5]);g.strokeRect(-30,-36,60,69);g.restore();
  }
  g.fillStyle='#eeb4b6'; g.fillRect(0,0,768,19);
  g.fillStyle='#963c55'; g.fillRect(0,14,768,4); g.fillRect(0,178,768,4);
  const map=new T.CanvasTexture(cloth); map.colorSpace=T.SRGBColorSpace;
  return new T.MeshStandardMaterial({map,roughness:.96,vertexColors:true});
}

export function makeFigure(kind,mendedLinen) {
  const model=new T.Group(), torso=group(model), legs=[], arms=[], eyes=[], ears=[];
  const boss=kind==='boss', orc=['orc','guard','troll'].includes(kind), goblin=['goblin','shaman','bomb'].includes(kind);
  const bone=0xe7d5a5, leather=0x553425, strap=0x36241d, bronze=0xc68c44;
  let head, wings, wattles, jaw, tails, rag, weapon;
  function surface(pos,indices,tones,uv) {
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(tones,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    return geometry;
  }
  function build(profile,n=12,detail) {
    const pos=[],indices=[],tones=[],uv=[];
    profile.forEach(([y,w,d=w,z=0,ao=1],j)=>{
      for(let i=0;i<=n;i++) {
        const u=i/n,a=(u-.5)*TAU,k=j*(n+1)+i;
        let px=w*sin(a),py=y,pz=z+d*cos(a),v=ao;
        if(detail) [px,py,pz,v]=detail(px,py,pz,v,j,i,a);
        pos.push(px,py,pz);tones.push(v,v,v);uv.push(u,j/(profile.length-1));
        if(i<n && j>0) indices.push(k-n-1,k-n,k, k-n,k+1,k);
      }
    });
    return surface(pos,indices,tones,uv);
  }
  function form(p,c,key,profile,x=0,y=0,z=0,n=14,detail) {
    return mesh(p,shape('actor/'+key,()=>build(profile,n,detail)),c,x,y,z);
  }
  function lump(p,c,x,y,z,w,h=w,d=w,roll=0) {
    const size=Math.max(w,h,d)>.145;
    const geo=shape('actor/round'+size,()=>{
      const n=size?9:6;
      return build(Array.from({length:n+1},(_,i)=>{
        const t=PI*i/n;
        return [-cos(t),sin(t),sin(t),0,.88-.12*cos(t)];
      }),size?14:8);
    });
    const m=mesh(p,geo,c,x,y,z);m.scale.set(w,h,d);m.rotation.z=roll;return m;
  }
  const profiles={
    rod:[[0,.01],[.004,.95],[.08,1],[.94,1],[1,.95],[1,0]],
    calf:[[-.09,0],[-.03,.62],[.08,.87],[.29,1],[.53,.92],[.88,.62],[1,.57],[1.05,0]],
    spindle:[[0,0],[.11,.69],[.32,1],[.63,.89],[.92,.55],[1,0]],
    horn:[[-.03,0],[0,.93],[.16,1],[.46,.82,.82,.24],[.75,.46,.46,.32],[1,0,0,.03]],
    tip:[[0,.95],[.34,.78],[.68,.44],[1,0]]
  };
  function link(p,c,a,b,w,type='calf',depth=1) {
    const axis=V(...b).sub(V(...a)), length=axis.length();
    const m=form(p,c,type,profiles[type],...a,type==='tip'?6:9);
    m.scale.set(w,length,w*depth);m.quaternion.setFromUnitVectors(Y,axis.normalize());return m;
  }
  function eye(p,x,y,z,r,iris,s,wide=1,shift=0) {
    const socket=group(p,x,y,z); socket.rotation.y=s*.37;
    socket.rotation.z=s*(goblin?.09:.19);
    lump(socket,0x38231a,0,-.09*r,-.24*r,r*1.21,r*(wide+.2),r*.65);
    const eye=group(socket);eyes.push(eye);
    lump(eye,boss?0xf4b035:0xeedebc,0,0,0,r,r*wide,r*.74);
    const u=r*(-.18*s+shift);
    lump(eye,iris,u,.07*r,.61*r,r*.53,r*.57,r*.19);
    lump(eye,0x140e0c,u,.07*r,.76*r,r*.28,r*.39,r*.09);
    lump(eye,0xfff8dc,u-.11*r,.26*r,.85*r,r*.105);
  }
  // Individual curved vanes share a raised quill, a tapered edge and a dark root.
  function plumage(p,c,a,b,width,normal=[0,0,1],curl=0) {
    const geometry=shape('actor/feather'+curl,()=>{
      const pos=[],index=[],tone=[],uv=[];
      const taper=[.25,.58,.87,1,.94,.72,.34,.045];
      for(let j=0;j<8;j++) for(let i=0;i<5;i++){
        const u=[-1,-.082,0,.082,1][i], v=j/7, k=j*5+i;
        const f=[.28,.47,.74,.89,.98,1,.91,.68][j]*[.66,.99,1.46,.93,.71][i];
        pos.push(u*taper[j]+curl*v*(1-v),v,(.23*(1-Math.abs(u))+(i===2?.07:0))*taper[j]-.25*v*v);
        tone.push(f,f,f);uv.push((u+1)*.5,v);
        if(j&&i<4) index.push(k-5,k-4,k,k-4,k+1,k);
      }
      return surface(pos,index,tone,uv);
    });
    geometry.userData.feather=true;
    const m=mesh(p,geometry,c,...a), tangent=V(...b).sub(V(...a)),length=tangent.length();
    tangent.normalize();
    const right=V().crossVectors(tangent,V(...normal)).normalize();
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right,tangent,V().crossVectors(right,tangent)));
    m.scale.set(width,length,width);return m;
  }
  const bat=kind==='bat'||kind==='monarch'
  let shield
  if(bat){
    const royal=kind==='monarch',fur=royal?0x713559:0x45394d
    lump(torso,fur,0,.79,0,.43,.54,.36)
    lump(torso,0xd8a995,0,.74,.24,.29,.39,.16)
    head=group(torso,0,1.24,.16)
    lump(head,fur,0,0,0,.49,.42,.41)
    lump(head,0xaf645e,0,-.12,.4,.16,.09,.1)
    wings=[]
    for(const s of sides){
      eye(head,s*.21,.05,.35,.137,0xffad31,s)
      lump(head,0x261835,s*.056,-.12,.49,.033)
      link(head,bone,[s*.12,-.18,.35],[s*.11,-.36,.4],.05,'tip')
      link(head,fur,[s*.3,.16,0],[s*.51,.78,-.02],.19,'horn')
      link(head,0xad646f,[s*.31,.2,.11],[s*.49,.67,.05],.116,'tip')
      const wing=group(torso,s*.31,1,0),tip=group(wing,s*.68,.23,0)
      wings.push({wing,tip})
      link(wing,fur,[0,0,0],[s*.68,.23,0],.07)
      for(let j=0;j<6;j++){
        const u=j/5
        plumage(tip,royal?0xbc4f7b:0x836191,[0,0,0],[s*(1.15-1.71*u),.2-1.15*Math.sqrt(u),-.12],.26)
        if(j%2===0)link(tip,fur,[0,0,.04],[s*(1.15-1.71*u),.2-1.15*Math.sqrt(u),-.08],.024,'tip')
      }
    }
    if(royal)for(let j=-2;j<=2;j++)link(head,bronze,[j*.105,.26,.13],[j*.15,.74-.09*Math.abs(j),.08],.09,'tip')
  }else if (boss) {
    const red=0xbe2921, scarlet=0xe03b24, ochre=0xc98938;
    const saddle=[0x9a401c,0x95351b,0xb9521c,0x853319,0xc86022];
    const hackle=[0xefaa45,0xc87023,0xe59131,0xffc566,0xd98426];
    const teal=[0x163539,0x254b49,0x14272f,0x193f3f,0x27333a];
    const pickTone=(a,i)=>a[i%a.length];
    for(const s of sides){
      const leg=group(model,.49*s,1.28,-.08), knee=group(leg,0,-.56,-.08);legs.push({leg,knee});
      link(leg,0x3c2e22,[0,.18,.1],[0,-.63,-.08],.29);
      for(let i=-2;i<=2;i++) plumage(leg,pickTone(teal,i+2),[i*.09,0,.25],[i*.093,-.56+.05*Math.abs(i),.14],.117);
      link(knee,0x99612b,[0,.07,0],[0,-.61,.31],.112,'rod');
      for(let j=0;j<8;j++){
        const t=j/8;
        lump(knee,j%2?0xc38a45:0xd2994c,0,-.025-t*.58,t*.31+.061,.104,.052,.077);
      }
      link(knee,bone,[0,-.29,.15],[s*.06,-.25,-.13],.058,'horn');
      for(const j of [-1,0,1]){
        const x=j*.36,z=j?.79:.98;
        link(knee,ochre,[0,-.59,.28],[x,-.65,z],.081);
        link(knee,0x574034,[x,-.645,z],[x*1.22,-.716,z+.135],.05,'horn');
      }
    }
    // The sickles sweep to one side behind the copper saddle.
    tails=group(torso,-.15,1.84,-.73);
    for(let i=0;i<11;i++){
      const a=i*.38;
      plumage(tails,pickTone(teal,i),[.16*sin(a),0,0],[-2.05+.51*sin(a),.85+.65*cos(a),-.85-.04*i],.23+.03*sin(a),[0,0,1],18);
    }
    lump(torso,0x322721,0,1.76,-.18,1.04,.99,1.31).rotation.x=.14;
    form(torso,0x9e451c,'throat',[[1.44,.81,.69,.25],[1.94,.91,.83,.22],[2.31,.88,.71,.29],[2.89,.57,.55,.47],[3.55,.39,.42,.6],[3.89,.01,.01,.6]],0,0,0,24);
    // Staggered rows follow the changing neck and breast radius.
    /** @type {[number, number, number, number, number[]][]} */
    const rows=[
      [.88,.46,.12,.79,teal],[1.09,.72,.15,1,teal],[1.32,.91,.19,1.05,teal],
      [1.57,1.01,.22,1.08,teal],[1.83,1.08,.24,1.05,saddle],
      [2.08,1.08,.28,.99,saddle],[2.31,.96,.34,.91,saddle],
      [2.53,.85,.39,.82,hackle],[2.76,.72,.45,.72,hackle],
      [3.02,.63,.49,.61,hackle],[3.24,.51,.56,.49,hackle]
    ];
    rows.forEach(([y,r,z,d,palette],j)=>{
      const n=j<7?17:15, back=rows[Math.min(rows.length-1,j+2)];
      for(let i=0;i<n;i++){
        const a=(i-(n-1)*.5+(j%2)*.46)*3.75/n,k=sin(i*36+j*13);
        const x=sin(a),f=cos(a);
        plumage(torso,pickTone(palette,i*2+j*3),
          [x*back[1]*.89,y+(j<6?.51:.66),back[2]+f*back[3]*.89],
          [x*(r+.055),y+.05*k,z+f*(d+.085)],r*(j<6?.206:.173),[x,0,f]);
      }
    });
    wings=[];
    for(const s of sides){
      const wing=group(torso,s*.83,2.35,.066), tip=group(wing,s*.63,-.025,-.09);
      wings.push({wing,tip});
      lump(wing,0x6e321c,s*.36,0,-.065,.63,.31,.38,.29*s);
      for(let i=0;i<14;i++){
        const u=i/13;
        plumage(tip,pickTone(teal,i),[s*(.37-.53*u),.095-u*.16,-.14+.26*u],
          [s*(1.45-1.36*u*u),.49-1.61*u,-.19+.3*u],.174,[0,0,1],s*1.6);
      }
      for(let j=0;j<3;j++) for(let i=0;i<11;i++){
        const u=i/10,k=1-j*.21;
        plumage(wing,pickTone(j===0?teal:j===1?saddle:hackle,i+2*j),
          [s*(.66-.56*u)*k,.24-.19*u,.175+.087*j],
          [s*(1.59-1.28*u)*k,.53-k*(1.38*u+.22)+.01*j,.19+.095*j],.167,[0,0,1],s*1.6);
      }
    }
    head=group(torso,0,3.64,.65);
    lump(head,0xd98935,0,-.016,-.052,.48,.49,.50);
    lump(head,red,0,.008,.211,.438,.405,.383);
    wattles=group(head,0,-.146,.48);
    for(const s of sides){
      lump(head,0x91241c,s*.31,.012,.304,.167,.263,.178);
      lump(head,0xe1b274,s*.443,-.105,.157,.063,.13,.13);
      eye(head,s*.262,.108,.468,.113,0xd97814,s,.92);
      link(head,scarlet,[s*.055,.135,.585],[s*.46,.315,.28],.085,'spindle');
      lump(wattles,s>0?red:scarlet,s*.115,-.217,.035,.143,.322,.137,s*.242);
      lump(head,0x76231b,s*.383,-.166,.29,.077,.151,.076,s*.24);
    }
    lump(head,0x492116,0,-.104,.659,.22,.064,.289);
    link(head,0xd08d37,[0,-.146,.476],[0,-.101,.959],.217,'tip',.47);
    const beak=form(head,0xefa837,'bill',[[0,.219,.128],[.167,.225,.16,.006],[.36,.142,.11,.054],[.485,.069,.062,.093],[.545,0,0,.21]],0,.023,.46);
    beak.rotation.x=PI/2;
    for(const s of sides) lump(head,0x84431b,s*.112,.14,.667,.036,.029,.054);
    const comb=group(head,-.127,.269,.018);comb.rotation.set(0,.68,.205);
    lump(comb,red,0,.176,-.046,.116,.277,.482);
    for(let j=0;j<5;j++){
      const z=.341-j*.19;
      link(comb,j%2?red:scarlet,[0,.04,z],[-.048*j,.493+.159*sin(j*.96),z-.171],.167,'horn',.84).scale.x=.082;
    }
    // Leaning iron coronet, with punched points and brass rivets.
    const crown=group(head,.195,.385,.069);crown.rotation.z=-.30;
    form(crown,ironCrown,'crown',[[0,.263],[.045,.255],[.17,.267],[.17,.286]],0,0,0,28,
      (x,y,z,f,j,i)=>[x,y+(j===3&&i%4===2?.186:0),z,f]);
    for(const y of [.004,.151])form(crown,bronze,'crownRim',[[0,.27],[.032,.27]],0,y,0,20);
    for(let i=0;i<7;i++) {
      const a=i*TAU/7;
      lump(crown,0xfaca70,.269*sin(a),.091,.269*cos(a),.029);
    }
  } else {
    const skin=goblin?0x8b9d69:orc?0x978262:0xc39473;
    const lit=goblin?0xa3b077:orc?0xab8f6e:0xd4a680;
    const shade=goblin?0x657953:orc?0x7a614b:0x855944;
    const crimson=0x7f2725, rust=0x983723;
    const hipY=orc?.81:goblin?.70:.91,hipX=orc?.241:goblin?.133:.118;
    for(const s of sides){
      const k=orc?1.7:goblin?.8:1;
      const leg=group(model,s*hipX,hipY,0), knee=group(leg,s*.055,-hipY*.455,.086);
      legs.push({leg,knee});
      link(leg,orc||goblin?skin:0x4c3932,[0,.084,0],[s*.055,-hipY*.459,.083],.114*k);
      lump(knee,orc||goblin?lit:leather,0,0,0,.088*k,.085*k,.089*k);
      const boot=group(knee,0,-hipY*.545,-.105);
      link(knee,orc||goblin?skin:strap,[0,-.015,-.014],[0,-hipY*.545+.07,-.092],.093*k);
      boot.rotation.y=s*.13;
      lump(boot,orc||goblin?skin:leather,0,.069,.064,.092*k,.076*k,.17*k);
      if(orc||goblin){
        for(let i=-1;i<=1;i++) lump(boot,lit,i*.052*k,.048,.196*k,.036*k,.041*k,.06*k);
        link(boot,leather,[0,.125,0],[0,.195,.024],.078*k,'rod');
      } else {
        link(boot,leather,[0,.094,0],[0,.34,.066],.099,'rod');
        link(boot,strap,[0,.295,.05],[0,.35,.07],.108,'rod');
      }
    }
    for(const s of sides){
      const arm=group(torso,s*(orc?.57:goblin?.241:.237),orc?1.594:goblin?1.223:1.427,.008);
      const k=orc?1.87:goblin?.755:1, elbow=group(arm,s*(orc?.23:.137),orc?-.411:-.324,-.064);
      const hand=group(elbow,s*.039,orc?-.268:-.304,orc?.325:.18);
      arms.push({arm,elbow,hand});
      const cloth=goblin||orc?skin:crimson;
      lump(arm,cloth,0,0,0,k*.129,k*.116,k*.139);
      link(arm,cloth,[0,0,0],elbow.position.toArray(),k*.112);
      lump(elbow,cloth,0,0,0,.079*k);
      link(elbow,cloth,[0,0,0],hand.position.toArray(),.103*k);
      if(!goblin||s>0){
        const a=hand.position.clone();
        link(elbow,leather,a.clone().multiplyScalar(goblin?.61:.21).toArray(),a.clone().multiplyScalar(.84).toArray(),k*.103,'rod');
        for(const t of [.38,.76])link(elbow,strap,a.clone().multiplyScalar(t).toArray(),a.clone().multiplyScalar(t+.105).toArray(),k*.109,'rod');
      }
      if(goblin){
        lump(hand,skin,0,-.011,0,.077,.094,.043);
        for(let i=-1;i<=1;i++){
          const tip=[i*.072,-.171+.017*i*i,.021];
          link(hand,skin,[i*.041,-.041,0],tip,.022);
          link(hand,bone,tip,[i*.064,tip[1]-.025,.051],.013,'tip');
        }
        link(hand,skin,[-s*.047,0,0],[-s*.114,-.077,.028],.024);
      }else {
        const glove=orc?skin:strap;
        lump(hand,glove,0,0,0,k*.091,k*.102,k*.082);
        for(let i=-1;i<=1;i++)lump(hand,glove,0,i*.054*k,.056*k,.078*k,.032*k,.036*k);
        lump(hand,orc?lit:leather,-s*.059*k,.021*k,.052*k,.04*k,.064*k,.044*k,.46*s);
      }
    }
    if(orc||goblin) {
      head=group(torso,0,goblin?1.475:2.036,goblin?.214:.259);
      for(const s of sides) {
        const ear=group(head,s*(goblin?.161:.288),goblin?.006:.065,-.01);ears.push(ear);
        ear.rotation.z=-s*(goblin?1.08:1.21);
        const e=form(ear,skin,'ear',[[-.055,.055,.029],[.021,.107,.054],[.121,.096,.04],[.231,.054,.031,-.025],[.343,.003,.003,-.048]],0,0,0,10);
        const patch=mesh(ear,e.geometry,goblin?0x9c7053:0x986350,0,.014,.028);
        patch.scale.set(.65,.743,.616);
        ear.scale.set(orc?1.1:1,orc?.81:1.07,1);
        if(s>0){
          const hoop=mesh(ear,shape('actor/hoop',()=>{
            const g=new T.TorusGeometry(.047,.009,5,13);
            g.setAttribute('color',new T.Float32BufferAttribute(new Array(g.attributes.position.count*3).fill(1),3));return g;
          }),bronze,.117,.07,.031);
          hoop.rotation.x=.42;
        }
      }
    }
    if(goblin){
      // Hunched rib cage and a threadbare scarf, above a torn hide kilt.
      form(torso,skin,'ribs',[[.638,.11,.101],[.758,.195,.133],[.863,.146,.098],[.997,.143,.129,.006],[1.144,.217,.159,.025],[1.217,.231,.145,.028],[1.273,.104,.095,.066]]);
      link(torso,shade,[0,1.192,.043],[0,1.455,.207],.11,'rod');
      for(const s of sides){
        lump(torso,lit,s*.104,1.141,.139,.102,.061,.046,-s*.17);
        for(let i=0;i<2;i++) lump(torso,skin,s*(.102-i*.009),1.065-i*.05,.115-i*.013,.072,.023,.026,-s*.42);
      }
      form(torso,0x60402b,'kilt',[[.558,.268,.21],[.703,.223,.164],[.819,.189,.139]],0,0,0,23,
        (x,y,z,v,j,i)=>[x,y-(j===0?.063*(1+sin(i*2.78)):0),z,v]);
      link(torso,strap,[0,.756,0],[0,.83,0],.217,'rod',.732);
      lump(torso,bronze,-.052,.788,.157,.045,.036,.012);
      lump(torso,rust,0,1.249,.093,.247,.093,.178,.067);
      lump(torso,0xb3532a,0,1.21,.124,.211,.046,.152,-.145);
      rag=group(torso,-.217,1.234,.037);
      lump(rag,rust,0,0,0,.071);
      plumage(rag,rust,[0,0,0],[-.371,-.072,-.294],.078,[0,0,1],-1.7);
      plumage(rag,0xaa4825,[0,.01,-.012],[-.219,.132,-.24],.058);
      form(head,skin,'goblin',[[-.215,.087,.078,.077],[-.142,.16,.133,.056],[-.056,.203,.172,.007],[.082,.221,.195],[.174,.191,.158,-.024],[.24,.111,.097,-.042],[.253,.002,.002,-.044]]);
      for (const s of sides){
        lump(head,lit,s*.141,-.044,.138,.073,.046,.051,s*.273);
        eye(head,s*.102,s>0?.049:.026,.159,s>0?.068:.081,0x986323,s,s>0?.97:1.06,s>0?.32:.15);
        link(head,shade,[s*.014,.082,.205],[s*.217,s>0?.161:.099,.072],.041,'spindle');
      }
      link(head,lit,[0,.101,.158],[.008,-.068,.325],.067);
      lump(head,skin,.009,-.061,.29,.061,.058,.05);
      for(const s of sides) lump(head,shade,.008+s*.042,-.08,.294,.021,.013,.021);
      jaw=group(head,0,-.135,.118);
      lump(jaw,skin,0,-.061,0,.138,.088,.108);
      lump(jaw,0x401e1c,0,.002,.067,.138,.064,.056,.042);
      lump(jaw,0xb96851,-.012,-.029,.104,.062,.022,.02);
      for(const [x,h,k] of [[-.093,.062,.028],[-.027,.052,-.012],[.013,.039,.01],[.084,.072,-.028]]){
        link(jaw,bone,[x,.046,.112],[x+k,.046-h,.119],.019,'tip');
      }
      link(jaw,bone,[.055,-.052,.098],[.077,.039,.112],.024,'horn');
      for(let i=-2;i<=2;i++) link(head,0x343424,[i*.031,.216,-.029],[i*.066+.062,.35-.021*i*i,-.148],.046,'tip');
    } else if(orc){
      form(torso,skin,'brute',[[.686,.357,.247],[.92,.494,.401],[1.126,.516,.442,.019],[1.326,.487,.38],[1.506,.604,.374],[1.655,.558,.312],[1.764,.303,.245],[1.941,.25,.26,.061]],0,0,0,20);
      lump(torso,lit,0,1.22,.221,.439,.306,.253);
      for(const s of sides){
        lump(torso,skin,s*.272,1.497,.272,.312,.156,.17,s*.143);
        lump(torso,shade,s*.33,1.72,-.026,.332,.094,.196,-s*.36);
      }
      lump(torso,shade,0,1.152,.468,.032,.021,.015);
      form(torso,mendedLinen,'pants',[[.559,.446,.283],[.618,.496,.323],[.69,.539,.376],[.773,.559,.416],[.884,.562,.441],[.953,.541,.446],[1.006,.53,.446],[1.031,.534,.437],[1.06,.51,.431]],0,0,.035,28,
        (x,y,z,v,j,i,a)=>[x,y+(j<3?.053*Math.cos(a*3):0),z,v]);
      for(const s of sides) link(torso,0xe9bfb0,[0,1.028,.489],[s*.056,.91,.477],.014,'rod');
      // Pig snout, bristled ridge, drooping jowls and chipped ivory.
      lump(head,skin,0,.014,-.022,.376,.372,.334);
      lump(head,shade,0,-.174,.153,.363,.218,.257);
      lump(head,0x451d1b,0,-.135,.321,.278,.077,.111);
      lump(head,lit,0,-.22,.282,.291,.12,.171);
      for(const s of sides){
        lump(head,lit,s*.223,-.062,.213,.14,.124,.136);
        eye(head,s*.16,.091,.307,.078,0xaa5922,s,.74);
        link(head,shade,[s*.027,.116,.359],[s*.339,.286,.144],.075,'spindle');
        lump(head,skin,s*.091,-.037,.324,.131,.115,.109);
        link(head,bone,[s*.203,-.226,.406],[s*.298,.05,.411],.063,'horn');
        link(head,bone,[s*.153,-.101,.405],[s*.128,-.167,.429],.027,'tip');
      }
      lump(head,0xaa735b,0,.006,.422,.161,.103,.086);
      for(const s of sides)lump(head,0x492d24,s*.066,.008,.494,.036,.052,.021,-s*.24);
      for(let i=0;i<7;i++) link(head,0x34241b,[sin(i*5)*.041,.289,.126-i*.054],[.032*sin(i),.495-i*.009,.061-i*.064],.077,'tip');
      for(let i=-1;i<=1;i++) link(head,0x47362a,[.052*i,-.28,.335],[.073*i,-.47+.053*i*i,.305],.066,'tip');
      weapon=group(arms[1].hand);
      weapon.rotation.set(-.083,.148,-.344);
      form(weapon,0x73492e,'club',[[-.351,.057],[-.329,.081],[-.244,.056],[.25,.072],[.45,.123],[.733,.165],[1.069,.225],[1.152,.166],[1.169,.003]],0,0,0,13,
        (x,y,z,v,j,i,a)=>[x+.036*y*y,y,z,v*(.8+.18*cos(a*6))]);
      for(const [y,r] of [[-.238,.071],[.161,.083],[.579,.154],[.954,.219]]){
        link(weapon,y>.2?0x514738:strap,[y*y*.03,y,0],[y*y*.03,y+.051,0],r,'rod');
      }
      link(weapon,0x946843,[.11,.749,0],[.342,.884,0],.07);
      for(let i=-2;i<=2;i++)link(weapon,i%2?0x966340:0x4c301c,[i*.051,.655,.143-.016*i*i],[i*.061+.034,1.118,.205-.019*i*i],.014,'spindle');
    } else {
      const wine=0x632425;
      form(torso,wine,'tabard',[[.707,.27,.222],[.84,.238,.191],[1.16,.164,.114],[1.456,.237,.159]]);
      form(torso,leather,'jerkin',[[.912,.224,.161],[1.104,.184,.14],[1.298,.221,.174],[1.425,.263,.179],[1.516,.103,.114]]);
      link(torso,strap,[0,.976,0],[0,1.067,0],.231,'rod',.777);
      lump(torso,bronze,0,1.024,.175,.055,.053,.017);
      for(const s of sides){
        lump(torso,0x78472b,s*.122,1.323,.119,.131,.127,.082,s*.183);
        lump(arms[s>0?1:0].arm,strap,0,.021,0,.147,.132,.148);
        lump(arms[s>0?1:0].arm,leather,0,.068,0,.157,.095,.157);
      }
      link(torso,strap,[-.234,1.446,.164],[.137,1.081,.208],.048,'rod',.54);
      for(let i=0;i<5;i++) lump(torso,bronze,i*.062-.159,1.371-i*.061,.202+.008*i,.011);
      const quiver=group(torso,-.16,1.257,-.216);quiver.rotation.z=.42;
      link(quiver,leather,[0,-.245,0],[0,.379,0],.097,'rod');
      link(quiver,bronze,[0,.352,0],[0,.381,0],.104,'rod');
      for(let j=-1;j<=1;j++){
        const x=j*.073,y=.683+.034*j;
        link(quiver,0x825733,[x*.74,.345,0],[x,y,0],.009,'rod');
        lump(quiver,bone,x,y-.057,0,.021,.078,.01,.11*j);
      }
      head=group(torso,0,1.714,.071);
      // Scalloped hood over a linen mask and folded mantle.
      form(head,crimson,'hood',[[-.219,.262,.231],[-.124,.213,.206],[.057,.195,.198],[.173,.17,.163,-.033],[.244,.098,.121,-.076],[.269,.006,.006,-.113]]);
      lump(head,wine,0,-.011,.109,.199,.213,.12);
      lump(head,0x281e1d,0,-.02,.139,.168,.187,.113);
      lump(head,skin,0,.006,.178,.139,.12,.084);
      for(const s of sides){
        eye(head,s*.059,.021,.257,.035,0x5f5938,s,.62);
        lump(head,strap,s*.061,.056,.262,.061,.013,.012,s*.216);
      }
      lump(head,0x46322c,0,-.074,.216,.15,.096,.082,-.13);
      lump(head,0x655040,0,-.082,.249,.141,.029,.064,.20);
      lump(head,crimson,0,-.201,.091,.254,.083,.203,.146);
      lump(head,wine,0,-.226,.062,.299,.068,.217,-.118);
      lump(head,bronze,.135,-.182,.264,.036,.037,.017);
      weapon=group(arms[1].hand);
      weapon.rotation.set(.19,-.38,-.07);
      for(const s of sides){
        let prev=[0,.075*s,0];
        for(const [x,y,r] of [[-.026,.23,.025],[-.112,.425,.022],[-.218,.57,.018],[-.246,.668,.014],[-.221,.753,.012]]){
          const next=[x,y*s,0];link(weapon,0xad7241,prev,next,r,'rod');prev=next;
        }
        link(weapon,bone,prev,[-.341,.077,0],.004,'rod');
        link(weapon,bronze,[0,s*.093,0],[0,s*.119,0],.031,'rod');
      }
      link(weapon,leather,[0,-.105,0],[0,.105,0],.028,'rod');
      link(weapon,0x977047,[-.354,.077,.015],[.428,.077,.015],.009,'rod');
      link(weapon,0xa4a6a3,[.396,.077,.015],[.535,.077,.015],.048,'tip',.28);
      lump(weapon,bone,-.263,.077,.015,.081,.024,.009);
    }
  }
  if(kind==='guard'){
    shield=group(torso,-.18,1.23,.65)
    lump(shield,bronze,0,0,0,.82,.96,.13)
    lump(shield,0x23436a,0,0,.07,.74,.88,.13)
    lump(shield,bronze,0,0,.2,.24,.24,.12)
    for(let k=0;k<12;k++)lump(shield,bone,.64*cos(k*PI/6),.77*sin(k*PI/6),.15,.046)
  }
  if(kind==='bomb'){
    lump(torso,0x24212b,0,.89,.35,.42)
    link(torso,bronze,[0,1.26,.4],[.29,1.47,.48],.044,'rod')
    lump(torso,0xff5911,.31,1.49,.48,.093)
    lump(torso,0xffcf43,0,.89,.76,.15,.15,.021)
  }
  if(kind==='shaman'){
    lump(head,0x20644b,0,.22,0,.46,.065,.43)
    link(head,0x338862,[0,.21,0],[.15,.92,-.12],.31,'horn')
    link(torso,leather,[.49,.11,.13],[.49,1.9,.13],.041,'rod')
    lump(torso,0x49ffc1,.49,1.96,.13,.15)
    for(const s of sides)link(head,bone,[s*.08,-.13,.21],[0,-.58,.31],.09,'tip')
  }
  if(kind==='troll'){
    for(const s of sides){
      lump(torso,0x466270,s*.61,1.65,0,.44,.32,.49)
      for(let k=0;k<3;k++)link(torso,bone,[s*(.55+k*.15),1.87,.09],[s*(.6+k*.23),2.32,.1],.11,'horn')
      link(head,bronze,[s*.25,.19,0],[s*.56,.91,.16],.14,'horn')
    }
    lump(weapon,0x535665,0,.91,0,.48,.43,.48)
  }
  function animate(time,speed=1,ward=2) {
    if(shield)shield.scale.setScalar(ward?1:.0001)
    const t=time*speed*(goblin?10.8:boss?4.4:orc?4.9:7.35), stride=sin(t), beat=cos(2*t);
    torso.rotation.set(.014*beat,-.118*stride,stride*(goblin?.066:.025));
    head.rotation.set(-.233+.038*beat,.094*sin(t*.5)+.102*stride,.043*cos(t));
    if(wattles){wattles.rotation.z=.235*sin(t*1.15);tails.rotation.z=.08*cos(t)}
    if(jaw){jaw.rotation.x=-.13+.191*sin(t*1.36);rag.rotation.z=.29*cos(1.5*t)}
    for(let i=0;i<2;i++){
      const s=i?1:-1, step=s*stride, {leg,knee}=legs[i]||{};
      if(!bat){
        leg.rotation.x=-step*(goblin?.76:boss?.39:.53)-.13;
      knee.rotation.x=.079+(goblin?.92:boss?.27:.54)*Math.max(0,s*cos(t)+.11);
      }
      if(wings){
        const {wing,tip}=wings[i];
        wing.rotation.z=s*(.49*sin(t*1.48)-.052);wing.rotation.y=.176*s*cos(t*1.48);
        tip.rotation.z=s*(.38*sin(t*1.48-.75)-.202);
      }else{
        const {arm,elbow,hand}=arms[i];
        if(ears[i])ears[i].rotation.x=.155*cos(t*1.5+s);
        if(goblin){
          arm.rotation.set(.933*step,.134*stride,s*(.615+.319*cos(2*t+1.16*s)+.57*step));
          elbow.rotation.set(-.52+.36*cos(t+s),0,s*(.56+.402*sin(t*1.2+s)));
          hand.rotation.z=s*(.215+.292*sin(t*2.25));
        }else{
          arm.rotation.x=i?-.221+.083*step:.50*step;
          arm.rotation.z=s*((!orc&&i?.139:.043)+.034*beat);
          elbow.rotation.x=i?-.21+.116*beat:-.24-.23*step;
          hand.rotation.x=i?.388+.084*stride:0;
        }
      }
    }
    const blink=pow(Math.max(0,cos(time*1.879+2.32)),240);
    for(const eye of eyes)eye.scale.y=1-.94*blink;
  }
  animate(.54);
  return {model,head,animate};
}
