// Measure dwell on distinct camera samples. A held pose must not buy twice
// when a shop rebuilds its buttons or a draft opens another draft.
export function picker(){
  let current,side,since,last=-Infinity,locked=false,anchor
  return (hand,target,reroll,time)=>{
    const point=hand?.id===0&&!hand.pinched
    const fist=hand?.id===3&&!hand.pinched&&reroll
    const next=fist||point&&target||null
    if(time-last>250||side!==hand?.side){current=null;locked=false}
    last=time;side=hand?.side
    if(locked){
      if(!hand||(!hand.pinched&&!point&&!fist)||point&&Math.hypot(hand.aimX-anchor.x,hand.aimY-anchor.y)>.065)locked=false
      else return {}
    }
    const pinch=hand?.pinched&&current&&time-since>=60
    if(!pinch&&next!==current){current=next;since=time}
    if(!current)return {}
    const fill=Math.min(1,(time-since)/(fist?850:600))
    if(!pinch&&fill<1)return {hover:current,fill}
    const pick=current
    current=null;locked=true;anchor={x:hand.aimX,y:hand.aimY}
    return {pick,fill:1}
  }
}

export function handUI(){
  const choose=picker(),dot=document.getElementById('handDot')
  let highlighted
  return (sign,g,container)=>{
    highlighted?.classList.remove('handFocus')
    highlighted=null
    const h=sign?.hands.find(p=>p.side===sign.side)||sign?.hands[0]
    dot.hidden=!h
    if(!h){choose(null,null,null,0);return}
    const x=h.aimX*innerWidth,y=h.aimY*innerHeight
    dot.style.left=x+'px';dot.style.top=y+'px'
    const root=container||document.getElementById(g.mode==='place'?'placements':document.getElementById('modal').hidden?'menu':'modal')
    const el=document.elementFromPoint(x,y)?.closest('button,select')
    const button=el&&root.contains(el)&&!el.disabled?el:null
    if(g.mode==='play'&&!button&&!h.pinched){dot.hidden=true;choose(h,null,null,sign.time);return false}
    const roll=g.mode==='draft'&&document.querySelector('#modal article > button.primary:enabled')
    const {hover,pick,fill}=choose(h,button,roll,sign.time)
    dot.style.setProperty('--fill',(fill||0)*100+'%')
    if(hover){highlighted=hover;hover.classList.add('handFocus')}
    if(g.mode!=='play'&&!button&&h.id===0)root.scrollTop+=y<48?-9:y>innerHeight-48?9:0
    if(g.mode==='place')g.placeFill=fill||0
    if(!pick||!root.contains(pick)||pick.disabled)return !!hover
    dot.hidden=true
    if(pick.tagName==='SELECT'){
      pick.selectedIndex=(pick.selectedIndex+1)%pick.options.length
      pick.onchange()
    }else pick.click()
    return true
  }
}
