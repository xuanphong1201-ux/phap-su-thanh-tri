import {laneX} from '../enemies/road.js'

export const maps=[
  {name:'Thung Lũng',lanes:[-1,1,0],hazard:'Đá lăn',tip:'Sét lan trên sông',sky:'#94cdec',soil:'#567a42',road:'#ab8259',wall:'#998e77',light:0xffffff,mist:0xd2e2ec,density:.0118,power:3.95},
  {name:'Sa Mạc Cát Vàng',lanes:[-.78,.78],hazard:'Cát lún',tip:'Bão cát làm chậm đoàn quân',sky:'#fbbe74',soil:'#dda356',road:'#ffce84',wall:'#b77346',light:0xffcf87,mist:0xffd293,density:.017,power:4.8,boss:'Bọ Cạp Pharaoh',body:'troll'},
  {name:'Núi Tuyết',lanes:[0,-.94,.94],hazard:'Tuyết lở',tip:'Băng mạnh hơn 50% trên hồ · Lửa phá băng',sky:'#95c7ef',soil:'#e6f5ff',road:'#9ebbd4',wall:'#596d89',light:0xbcdfff,mist:0xc4e3ff,density:.021,power:3.3,boss:'Chúa Tể Băng Nha',body:'troll'},
  {name:'Đầm Lầy Ma',lanes:[-1,.34,1,-.34],hazard:'Bào tử độc',tip:'Bùn níu chân quái trên hai lối giữa',sky:'#796297',soil:'#284d49',road:'#695644',wall:'#4f5253',light:0xb196e5,mist:0x607987,density:.03,power:2,boss:'Nữ Hoàng Cóc Ma',body:'monarch'},
  {name:'Núi Lửa',lanes:[-.96,.96,-.22],hazard:'Mạch dung nham',tip:'Quái kháng lửa · Phun trào ngẫu nhiên',sky:'#bc493b',soil:'#392e3c',road:'#715048',wall:'#43394d',light:0xff8060,mist:0x883f48,density:.019,power:3.1,boss:'Đại Đế Hỏa Diệm',body:'boss'}
]
export const mapOf=id=>maps[id]||maps[0]
export const unlocked=(id,bests=[],debug=false)=>!!maps[id]&&(debug||id===0||bests[id-1]>=10)
export const campaignMap=(start,wave,rotate)=>rotate?(start+Math.floor((wave-1)/10))%maps.length:start
export const lake=e=>Math.abs(e.lane)<.12&&e.z>=-36&&e.z<=-19&&!e.altitude
export const fire=i=>[0,4,6,15,17].includes(i)
export const terrainSpeed=(g,e)=>e.altitude?1:g.sand>0?.58:g.map===3&&Math.abs(e.lane)<.5?.62:1
export function initTerrain(g){
  const lanes=mapOf(g.map).lanes
  const lane=lanes[(g.wave-1)%lanes.length]
  g.hazard={x:laneX(lane,27),z:-27,lane}
  g.sand=0;g.eruption=5;g.thaw=0
}
export function atHazard(g){
  if(!g.hazard||!g.cursor||!g.fx?.project)return false
  const [x,y]=g.fx.project(g.hazard.x,1.5,g.hazard.z)
  return Math.hypot(x-g.cursor.x,y-g.cursor.y)<32
}
export function strikeLane(g,lane,hit){
  const m=mapOf(g.map)
  g.ui?.pop('banner',m.hazard+' · Lối '+(1+[...m.lanes].sort((a,b)=>a-b).indexOf(lane)))
  for(const e of g.enemies)if(Math.abs(e.lane-lane)<.12&&!e.altitude)hit(g,e,240+8*g.wave)
  for(let d=13;d<=43;d+=6)g.fx?.impact?.({i:[12,12,1,8,6][g.map||0],x:laneX(lane,d),z:-d,y:.6,radius:3})
}
export function terrainTick(g,dt,hit){
  if(g.map===1){
    g.sand=Math.max(0,g.sand-dt)
    if((g.eruption-=dt)<=0){g.sand=5;g.eruption=16;g.ui.pop('banner','Bão cát · Quái đi chậm')}
  }
  if(g.map===4&&(g.eruption-=dt)<=0){
    const lanes=maps[4].lanes
    strikeLane(g,lanes[Math.floor(g.random()*lanes.length)],hit)
    g.eruption=8
  }
  if(g.thaw>0){
    g.thaw-=dt
    for(const e of g.enemies)if(lake(e)&&!e.boss&&!e.machine)hit(g,e,e.max*2)
  }
}
