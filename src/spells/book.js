export const spells=[
  {name:'Hỏa cầu',cost:8,cd:.46,light:0xff7519,core:0xffed87,color:'#ff9556',icon:'fire',hint:'Chỉ ngón trỏ, hoặc búng ngón (ép trỏ/giữa vào ngón cái rồi bật ra) · Tự tìm mục tiêu'},
  {name:'Băng tiễn',cost:19,cd:1.6,light:0x38ccff,core:0xdbffff,color:'#77e0ff',icon:'ice',unlock:'ice',hint:'Dấu OK (đầu ngón cái chạm đầu ngón trỏ, 3 ngón còn lại duỗi) · Năm mũi băng làm chậm'},
  {name:'Lôi Trụ',cost:28,cd:3.3,light:0xffcd11,core:0xfffee2,color:'#ca9bff',icon:'zap',unlock:'bolt',charge:2.5,hint:'Cả hai tay chỉ duỗi ngón út, giữ tối đa 2,5 giây để dựng trụ điện → xòe cả hai bàn tay để phóng sét. Gồng lâu tăng số tia, phạm vi và sát thương.'},
  {name:'Hộ thuẫn',cost:0,cd:5,light:0xdf69ff,core:0xffe8ff,color:'#d3a2fc',icon:'fist',hint:'Nắm CẢ HAI tay (một nắm tay là bước của combo) · Hồi 36 ma lực, chặn sát thương trong 2 giây'},
  {name:'Thiên thạch',cost:65,cd:18,light:0xff451c,core:0xffc63c,color:'#ffcf61',icon:'meteor',unlock:'meteor',hint:'Xòe hai bàn tay đưa lại gần nhau và GIỮ để gồng (vòng phép mở trên trời, gồng càng lâu càng mạnh, tối đa 3 giây phủ cả bản đồ) → gập một bàn tay lại để thả thiên thạch.',charge:3},
  {name:'Đạn Búng',cost:2,cd:.25,light:0x42ffd3,core:0xd9fffa,color:'#67ffde',icon:'flick',
    hint:'Búng tay · Chạm đầu ngón trỏ hoặc ngón giữa vào ngón cái rồi bật thẳng thật nhanh để bắn đạn.'},
  {name:'Thương Lửa Thần',cost:30,cd:5,light:0xff5012,core:0xfff3ad,color:'#ff8852',icon:'spear',unlock:'spear',
    hint:'Xòe 5 ngón → giơ ngón trỏ và ngón giữa, giữ để gồng → gập lại (nắm tay) để phóng. Xòe lại để hủy. Thương xuyên quái và nổ cuối đường.',price:90,upgrade:'Tăng sát thương xuyên và bán kính nổ',charge:2.5},
  {name:'Bão Băng',cost:44,cd:9,light:0x39caff,core:0xedffff,color:'#84eeff',icon:'storm',unlock:'storm',
    hint:'Xòe → giơ sát nhau ba ngón trỏ, giữa, áp út → giữ rồi xòe. Bão gây sát thương liên tục, tích đầy sẽ đóng băng quái.',price:125,upgrade:'Bão rộng hơn và gây thêm sát thương',charge:2.5},
  {name:'Sóng Âm',cost:34,cd:12,light:0xffb62e,core:0xfff4bb,color:'#ffd279',icon:'echo',unlock:'echo',
    hint:'Xòe hai tay rồi vỗ · Đưa nhanh hai lòng bàn tay vào nhau đến khi chạm. Sóng âm làm choáng quái quanh điểm ngắm.',
    price:105,upgrade:'Tăng bán kính và thời gian choáng'},
  {name:'Thánh Quang',cost:48,cd:8,light:0xffcc39,core:0xffffed,color:'#ffe17c',icon:'beam',unlock:'beam',
    hint:'Xòe → chỉ duỗi ngón cái và út như gọi điện → giữ rồi xòe. Di tay để quét tia sáng qua địch.',price:145,upgrade:'Tăng bề rộng và sức mạnh tia sáng',charge:2.5},
  {name:'Thiên Lôi',cost:42,cd:6,light:0x438dff,core:0xeafaff,color:'#8ecbff',icon:'thunder',unlock:'thunder',
    hint:'Xòe → nắm tay, giữ 0,3 giây để nắm sét: vòng phép hiện ở chỗ ngắm và đi theo tay. Giữ càng lâu sét càng mạnh (tối đa 2 giây), rồi xòe tay ra để giáng sét xuống vòng phép.',
    price:150,upgrade:'Tăng sát thương và bán kính sét đánh'},
  {name:'Kiếm Ảnh',cost:32,cd:4.5,light:0x36cdff,core:0xebfffc,color:'#91f7ff',icon:'sword',unlock:'sword',
    hint:'Xòe 5 ngón → giơ ngón trỏ (thời gian ngừng) → di đầu ngón trỏ vẽ đường kiếm → gập ngón trỏ để phóng kiếm khí bay thẳng, xuyên mọi quái theo hình nét vẽ. Nét dài chém rộng và mạnh hơn. Xòe lại để hủy.',
    price:135,upgrade:'Tăng sát thương và độ rộng đường chém'},
  {name:'Trọng Lực',cost:55,cd:10,light:0x9233ff,core:0xf6dcff,color:'#cf93ff',icon:'gravity',unlock:'gravity',
    charge:2.5,hint:'Xòe một bàn tay → chỉ duỗi ngón út, giữ tối đa 2,5 giây để nâng và làm chậm quái → nắm kín để đập xuống. Gồng lâu tăng sát thương, bán kính và vết nứt.',
    price:185,upgrade:'Tăng bán kính, sát thương và thời gian nứt đất'},
  {name:'Sói Hồn',cost:38,cd:14,light:0x7fd8ff,core:0xf2fbff,color:'#9fe3ff',icon:'wolf',unlock:'wolf',
    hint:'Xòe năm ngón. Trong 2 giây làm dấu đầu sói: ngón trỏ và ngón út dựng lên làm tai, ngón giữa và áp út chạm ngón cái làm mõm. Giữ 0,3 giây rồi xoay ngang bàn tay: một cái đầu sói khổng lồ lao ra từ bên hông chiến trường, đớp chỗ ngắm và lôi cả đám quái đi mất. Trùm chỉ bị cắn mất máu.',
    price:160,upgrade:'Miệng đớp rộng hơn, cắn đau hơn; cấp 3 có thêm đầu sói từ phía bên kia'},
  {name:'Hỗn Nguyên Cầu',cost:70,cd:16,light:0xc77dff,core:0xfff4ff,color:'#d9a8ff',icon:'fusion',unlock:'fusion',
    hint:'Hai tay cùng giơ ngón trỏ và ngón giữa, chạm đầu ngón vào nhau và GIỮ để gồng (lửa và băng hợp nhất) → gập một trong hai tay để bắn. Gồng đầy quét gần hết bản đồ.',
    price:240,upgrade:'Tăng độ rộng, sát thương và tốc độ tích'}
]

export const maxRank=4

export const fusions=[
  [0,2,'Lôi Hỏa Long','Z',0xff5722,'Rồng sét đốt cả đường'],
  [1,12,'Băng Sơn Giáng','X',0x71eaff,'Núi băng đè bẹp và đóng băng'],
  [6,9,'Thần Thương Ánh Sáng','C',0xffd649,'Chùm thương xuyên giáp'],
  [13,1,'Sói Băng','V',0x449fff,'Đàn sói cắn và đóng băng'],
  [4,12,'Vẫn Tinh Trọng Áp','B',0x974fff,'Hút quái vào tâm rồi nghiền nát'],
  [8,10,'Trống Trời','N',0xdb93ff,'Sóng sét làm choáng diện rộng']
].map(([a,b,name,key,light,effect],j)=>{
  const pose=['trỏ','dấu OK','ba ngón tách'][j%3]
  const hint='Xòe hai tay cách xa nhau → nắm tay '+(j<3?'trái':'phải')+', tay kia giơ '+pose+' trong 0,2 giây. '+effect+'.'
  const spell={name,key,light,color:'#'+light.toString(16).padStart(6,'0'),core:0xfffaff,icon:spells[b].icon,hint,cost:48,cd:9,unlock:'merge'+j,pair:[a,b]}
  spells.push(spell)
  return spell
})
// Append after the six saved fusion ids (15–20).
spells.push({name:'Hố Đen',cost:85,cd:24,charge:3,light:0x983eff,core:0xfffaff,color:'#d6a9ff',
  icon:'hole',unlock:'blackHole',price:260,upgrade:'Tăng sát thương và bán kính hút',
  hint:'Xòe 5 ngón → cuộn bốn ngón, chỉ giơ ngón cái lên và giữ tối đa 3 giây → xòe đủ 5 ngón để phát nổ. Nắm kín hoặc mất tay quá 0,6 giây để hủy.'})
export const training=spells.filter(s=>s.price).map(s=>[s.unlock,s.name,s.upgrade,s.price])
export const consumed=(p,i)=>!p.practice&&fusions.some(s=>p[s.unlock]&&s.pair.includes(i))
export const rankOf=(p,i)=>consumed(p,i)?0:spells[i].unlock?p[spells[i].unlock]||0:p['rank'+i]||1
