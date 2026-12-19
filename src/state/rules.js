export const rarity=['Thường','Hiếm','Huyền thoại']
export const perks=[
 ['split',2,'fire','Tam hỏa','Hỏa cầu tách thêm hai quả gây 55% sát thương.'],
 ['shatter',1,'ice','Đá bào','Quái chết khi lạnh gây 55 sát thương trong 5 m.'],
 ['chain',1,'zap','Câu điện','Sét liên hoàn lan thêm 2 mục tiêu.'],
 ['refund',0,'mana','Hoàn vốn','10% cơ hội hoàn ma lực vừa dùng.'],
 ['magnet',0,'coin','Nam châm','Tự hút đồ sau 1 giây, tiền nhặt gấp đôi.'],
 ['crit',1,'sword','Trúng chỗ hiểm','15% cơ hội gây gấp đôi sát thương.'],
 ['burn',2,'meteor','Bếp than','Hỏa cầu để lại lửa 3 giây, mỗi nửa giây gây 16 sát thương.'],
 ['thorn',0,'gate','Cổng nhím','Phản 48 sát thương khi bị đánh gần.'],
 ['time',1,'gravity','Giờ hấp hối','Khi trùm còn 25% máu, làm chậm thời gian 3 giây một lần mỗi đợt.'],
 ['force',0,'fist','Tay to','+10% sát thương mỗi tầng.',true],
 ['regen',0,'mana','Suối nguồn','+2 ma lực mỗi giây mỗi tầng.',true],
 ['tax',0,'coin','Thu phí','+3 vàng mỗi mạng mỗi tầng.',true],
 ['leech',1,'wolf','Hút hồn','Mỗi mạng hồi 4 ma lực.'],
 ['heal',1,'gate','Thợ hồ','Mỗi mạng sửa 2 máu cổng.'],
 ['armor',1,'gate','Bê tông','Giảm 25% sát thương lên cổng.'],
 ['rage',1,'fire','Nóng tính','Nhân đôi nộ nhận từ mỗi mạng.'],
 ['guard',0,'fist','Khiên lì','Hộ thuẫn kéo dài thêm 1 giây.'],
 ['ice',1,'ice','Tủ đông','Băng tiễn đóng băng 1,6 giây.'],
 ['fan',0,'ice','Quạt trần','Băng tiễn bắn thêm 2 mũi.'],
 ['hunter',1,'chicken','Chuyên trị trùm','+40% sát thương lên trùm.'],
 ['flick',0,'flick','Ngón tay vàng','Đạn Búng gây gấp đôi sát thương.'],
 ['rock',1,'meteor','Đá tảng','Tăng bán kính Thiên thạch lên 14 m.'],
 ['last',2,'gate','Cửa sau','Một lần trong ván, cổng vỡ hồi lại 40% máu.'],
 ['pierce',1,'spear','Xuyên giáp','Đòn trực diện bỏ qua khiên quái.'],
 ['cheap',0,'mana','Thắt lưng','Giảm 20% ma lực tiêu hao, làm tròn lên.']
].map(([id,tier,icon,name,hint,stack=false])=>({id,tier,icon,name,hint,stack}))

export function offer(owned,random=Math.random){
  const pool=perks.filter(p=>p.stack||!owned[p.id])
  const cards=[]
  while(cards.length<3){
    const roll=random(),tier=roll<.07?2:roll<.35?1:0
    const choices=pool.filter(p=>p.tier===tier)
    const from=choices.length?choices:pool
    const card=from[Math.floor(random()*from.length)]
    cards.push(card)
    pool.splice(pool.indexOf(card),1)
  }
  return cards
}
export const events={
  blood:['Trăng Máu','Quái nhanh hơn 30% · Vàng hạ quái ×2'],
  rain:['Mưa Vàng','Tiền rơi như mưa · Hạ quái trong 5 giây để nhận thêm 15 vàng'],
  fog:['Sương Mù','Quái chỉ lộ diện khi đến gần sông'],
  giant:['Quái Khổng Lồ','Một tên ăn nhầm bột nở · Máu và vàng ×4'],
  storm:['Bão Sét','Sét đánh cả quái lẫn cổng · Canh khiên!']
}
export function selectEvent(wave,random=Math.random){
  if(wave<3||random()>=.35)return null
  const ids=Object.keys(events)
  return ids[Math.floor(random()*ids.length)]
}
export const combos={steam:'Hơi Nước Nổ',shock:'Điện Giật Tập Thể',crush:'Ép Thành Bánh',wind:'Gió Thổi Lửa Bùng'}
export function reaction(i,e,map=0){
  if(i===4&&e.gravity>0)return 'crush'
  if((i===2||i===10)&&(e.frozen>0||(!map&&e.z>=-30&&e.z<=-26)))return 'shock'
  if([0,4,6].includes(i)){
    if(e.frozen>0)return 'steam'
    if(e.wind>0)return 'wind'
  }
}
export const multiplier=n=>Math.min(3,1+Math.floor(n/3)*.5)
export function streak(run,now){
  run.chain=now-run.last<=2?run.chain+1:1
  run.last=now
  run.best=Math.max(run.best,run.chain)
  return multiplier(run.chain)
}
export function newRun(){
  return {kills:0,damage:0,gold:0,best:0,chain:0,last:-Infinity,clock:0,casts:[],taken:0}
}
export function raised(hands){
  return hands.length===2&&hands.every(h=>h.id===-2&&h.y<.43&&!h.pinched)&&Math.abs(hands[0].x-hands[1].x)>.34
}
