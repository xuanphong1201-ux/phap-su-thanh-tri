import {$,modal} from './hud.js'
import {tower,purchase,towerCosts} from '../state/progress.js'
import {spells} from '../spells/book.js'
export function refresh(){
  const m=tower()
  $('tower').textContent='Tháp Pháp Sư · ★ '+m.stars
  $('modeInfo').textContent=({
    daily:'Quái chạy nhanh gấp đôi · Chung đề theo ngày UTC · Không dùng thưởng Tháp',
    endless:'Điểm cao trên máy · '+(m.scores.join(' · ')||'Chưa có điểm'),
    rush:'Liên tiếp đấu trùm · Chọn thẻ sau mỗi trận'
  })[$('mode').value]||'Giữ cổng · Mỗi 5 đợt có trùm'
}
export function showTower(close){
  const m=tower()
  modal('Tháp Pháp Sư','<p>★ '+m.stars+' Sao Pháp Sư · Áp dụng từ ván mới trừ thử thách ngày. Mỗi đợt qua và mỗi thành tựu mới tặng 1 sao.</p><div class="grid tower"></div>',[['Quay lại',close]])
  function option(id,name,value){
    const b=document.createElement('button'),cost=towerCosts[id]
    const owned=value?m[id]===value:m[id]
    b.textContent=name+(owned?' ✓':m[id]?' · Chọn':' · ★ '+cost)
    b.disabled=!!owned||!m[id]&&cost>m.stars
    b.onclick=()=>{purchase(id,value);refresh();showTower(close)}
    document.querySelector('#modal .tower').append(b)
  }
  option('gold','Vốn liếng · 100 vàng')
  option('mana','Bể sâu · +5% ma lực')
  option('choice','Thêm một thẻ để chọn')
  for(const s of spells)if(s.unlock&&!s.pair)option('spell','Khởi đầu · '+s.name,s.unlock)
}
