import {combos} from './rules.js'
export const medals=[
  ['first','Mở hàng','Hạ quái đầu tiên'],
  ['goblin','Khắc tinh yêu tinh','Hạ tổng cộng 100 yêu tinh xanh'],
  ['ten','Thập toàn','Đạt chuỗi 10 mạng'],
  ['thirty','Pháp sư thần sầu','Đạt chuỗi 30 mạng'],
  ['boss','Vặt lông','Hạ một trùm'],
  ['pure','Một chiêu là đủ','Hạ trùm chỉ bằng Hỏa cầu từ đầu đợt'],
  ['royal','Lật ngai','Hạ Nữ Hoàng Dơi'],
  ['all','Bậc thầy nguyên tố','Kích hoạt đủ bốn kết hợp nguyên tố'],
  ['mix','Đầu bếp','Kết hợp hai nguyên tố'],
  ['rage','Hết nhịn','Bật Cuồng Nộ'],
  ['chest','Mở két','Nhặt một rương'],
  ['aim','Nhanh tay','Chủ động nhặt một món đồ'],
  ['wealth','Đại gia','Kiếm 1.000 vàng trong một ván'],
  ['rare','Đỏ như son','Nhận bùa huyền thoại'],
  ['five','Thầy bùa','Nhận 5 bùa trong một ván'],
  ['giant','Hạ đo ván','Diệt quái khổng lồ'],
  ['clean','Sơn còn mới','Qua một đợt không mất máu cổng'],
  ['wave','Lão làng','Vượt qua đợt 10'],
  ['damage','Nặng tay','Gây 10.000 sát thương trong một ván']
]
const key='thanh-tri-medals'
export function journal(toast=()=>{}){
  let saved
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  const done=new Set(medals.map(([id])=>id).filter(id=>saved?.done?.includes?.(id)))
  const seen=new Set(Object.keys(combos).filter(id=>saved?.seen?.includes?.(id)))
  let count=Number.isSafeInteger(saved?.count)?saved.count:0
  function save(){
    try{localStorage.setItem(key,JSON.stringify({done:[...done],seen:[...seen],count}))}catch{}
  }
  function award(id){
    if(done.has(id))return
    done.add(id)
    save()
    toast(medals.find(m=>m[0]===id)[1])
  }
  return {done,award,get count(){return count},
    goblin(){
      if(count>=100)return
      if(++count===100)award('goblin')
      else save()
    },
    combo(id){
      if(seen.has(id))return
      seen.add(id)
      save()
      award('mix')
      if(seen.size===Object.keys(combos).length)award('all')
    }}
}
