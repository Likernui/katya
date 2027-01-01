// Each leg shares a start and end landmark across the two orientations.
// Intermediate coordinates follow the centre of the painted trail.
const valleyViews={
  wide:{
    width:1672,height:941,
    labels:[[450,181],[1000,346],[1410,159]],
    buildings:[[455,320,109,96],[1000,555,170,134],[1450,220,170,125]],
    legs:[
      [[254,817],[319,818],[377,799],[419,762],[430,713],[414,669],[382,621],[354,581],[300,562],[265,534],[258,507],[281,483],[354,461],[414,444],[446,418]],
      [[446,418],[414,444],[354,461],[281,483],[258,507],[265,534],[300,562],[354,581],[465,577],[524,589],[575,608],[637,622],[725,655],[788,689],[850,718],[914,721],[1001,698]],
      [[1001,698],[1100,723],[1192,717],[1287,680],[1361,634],[1410,586],[1402,547],[1353,506],[1327,468],[1328,432],[1355,401],[1406,377],[1451,355]]
    ]
  },
  tall:{
    width:941,height:1672,
    labels:[[708,942],[227,468],[682,194]],
    buildings:[[719,1109,139,112],[198,680,159,153],[717,204,165,146]],
    legs:[
      [[249,1585],[305,1559],[319,1524],[315,1475],[345,1437],[414,1406],[518,1391],[640,1376],[705,1357],[744,1320],[754,1270],[738,1228],[713,1197]],
      [[713,1197],[617,1170],[531,1140],[426,1117],[384,1083],[357,1015],[315,988],[252,968],[203,956],[171,925],[168,886],[191,845]],
      [[191,845],[293,839],[361,819],[393,795],[391,743],[417,709],[478,690],[548,654],[575,621],[557,588],[484,554],[376,535],[292,516],[248,482],[250,443],[288,411],[364,386],[448,378],[602,387],[676,378],[713,349]]
    ]
  }
}
let valleyPosition
function walkValley(auto=false){
  const area=$('#valley'),trail=$('#trail'),c=trail.getContext('2d')
  const walker=$('#walker'),pen=walker.getContext('2d'),guide=$('#guide')
  const buddy=$('#buddy'),petPen=buddy.getContext('2d'),flies=$('#flies')
  let direction=1,steps=0,petSteps=0,petFace=1,petX,petY
  flies.replaceChildren()
  if(gifts.length>=2)for(let i=0;i<(gifts.length===3?46:17);i++){
    const fly=document.createElement('span')
    fly.style.cssText='left:'+seed(i)*99+'%;top:'+seed(i+100)*99+'%;animation-delay:-'+seed(i+90)*6+'s'
    flies.append(fly)
  }
  const limit=Math.min(3,gifts.length+1)
  valleyPosition??=gifts.length
  let view,paths,bg,frame,last=performance.now(),face=1,target=valleyPosition,enter=false,alive=true,notice
  const life=valleyLife(),controls=petButtons(area)
  controls.hidden=true
  let idle=0
  attentionUntil=0
  if(auto){direction=-1;target=0}
  const portrait=matchMedia('(orientation:portrait)')
  const hint=()=>auto?story.wait:gifts.length===3?'Можно зайти домой':portrait.matches?'Коснись питомца или уровня':'Выбери уровень, иди стрелками или погладь питомца'
  function inform(message){
    clearTimeout(notice)
    guide.textContent=message
    notice=setTimeout(()=>guide.textContent=hint(),2200)
  }
  function travel(to,open){
    if(panel.open||auto||inTransit)return
    controls.hidden=true;attentionUntil=0
    if(to>limit){tone(190);inform('Сначала пройди «'+story.levels[limit-1]+'»');return}
    target=Math.max(0,to)
    enter=open&&(target>0||gifts.length===3)
    if(enter)inform(target===0?'Домой':story.levels[target-1])
  }
  const markers=$('#markers')
  markers.replaceChildren()
  if(!auto){phoneBooth(markers);plantRoses(markers,inform)}
  markers.hidden=$('#leave').hidden=$('#bag').hidden=auto
  if(gifts.length===3)button('Домой',()=>travel(0,true),'cottagePin',markers)
  buddy.onclick=()=>{
    if(auto||inTransit||panel.open)return
    idle=0;controls.hidden=false;interactPet()
  }
  const pins=story.levels.map((title,i)=>{
    const state=i>gifts.length?'locked':i===gifts.length?'current':'done'
    const pin=button(title,()=>travel(i+1,true),'pin '+state,markers)
    const num=document.createElement('b')
    num.textContent=state==='done'?'✓':i+1
    pin.prepend(num)
    if(state==='locked')pin.append(icon('lock',18))
    pin.ariaLabel=title+({locked:' — закрыто',current:' — играть',done:' — пройдено'})[state]
    return pin
  })
  // Interpolate by distance so bends don't change the walking speed.
  function point(pos){
    const index=Math.min(2,Math.floor(pos)),{points,lengths,total}=paths[index]
    const distance=(pos-index)*total
    let j=1
    while(j<lengths.length-1&&lengths[j]<distance)j++
    const f=(distance-lengths[j-1])/(lengths[j]-lengths[j-1])
    return points[j].map((v,k)=>points[j-1][k]*(1-f)+v*f)
  }
  // Paint terrain in the same four-pixel tiles as the meadow.
  function drawApproach(){
    const route=view.legs[0].slice(0,8)
    const noise=(x,y)=>{
      const v=Math.sin(x*31.73+y*74.39)*43758.5453
      return v-Math.floor(v)
    }
    const distance=(x,y)=>{
      let best=Infinity
      for(let i=1;i<route.length;i++){
        const [ax,ay]=route[i-1],dx=route[i][0]-ax,dy=route[i][1]-ay
        const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)))
        best=Math.min(best,Math.hypot(x-ax-t*dx,y-ay-t*dy))
      }
      return best
    }
    for(let y=576;y<860;y+=4)for(let x=252;x<480;x+=4){
      const n=noise(x,y)
      const width=30+2*Math.cos(x*.06)-Math.max(0,387-x)*(y>740?.105:0)
      const edge=distance(x+2,y+2)-width+(n-.5)*5
      // Let both ends merge into the existing sand, with a wider fork.
      const fork=Math.max(0,625-y)*.34
      const rim=edge-fork
      if(rim>6)continue
      const join=y<596||x<326
      const fleck=noise(Math.floor(x/12),y)
      if(join&&(rim>-5||y<588||x<290))continue
      if(y>748&&x<380&&y<808-Math.max(0,x-324)*.68)continue
      if(rim>2){
        if(n<.46)continue
        c.fillStyle=n>.76?'#b4ce3e':'#8aae26'
      }else if(rim>-2)c.fillStyle=n>.6?'#ebaf62':'#eec071'
      else if(rim>-6)c.fillStyle=n>.45?'#ffcd83':'#ffd691'
      else c.fillStyle=fleck<.06?'#ffc078':fleck>.94?'#ffe5ab':n>.53?'#ffda98':'#ffda94'
      c.fillRect(x,y,4,4)
    }
  }
  function draw(){
    c.drawImage(bg,0,0,view.width,view.height)
    if(view===valleyViews.wide)drawApproach()
    mapLighting(c,view,gifts.length,view===valleyViews.tall)
    // Only the next destination needs a trail of markers.
    const leg=paths[gifts.length]
    if(!leg)return
    const n=Math.round(leg.total/58)
    for(let j=1;j<n;j++){
      const [x,y]=point(gifts.length+j/n)
      const left=Math.round(x)-7,top=Math.round(y)-7
      for(let k=0;k<5;k++){
        const inset=Math.abs(2-k)*3
        c.fillStyle='#b35c43'
        c.fillRect(left+inset,top+k*3,15-2*inset,3)
        if(k>0&&k<4){
          c.fillStyle=k===1?'#fff5cd':'#ff8191'
          c.fillRect(left+inset+3,top+k*3,9-2*inset,3)
        }
      }
    }
  }
  function layout(){
    const name=portrait.matches?'tall':'wide'
    view=valleyViews[name]
    petX=petY=undefined
    paths=view.legs.map(points=>{
      const lengths=[0]
      for(let j=1;j<points.length;j++){
        lengths.push(lengths[j-1]+Math.hypot(points[j][0]-points[j-1][0],points[j][1]-points[j-1][1]))
      }
      return {points,lengths,total:lengths.at(-1)}
    })
    trail.width=view.width;trail.height=view.height
    bg=$('#'+name+'Map')
    if(bg.complete&&bg.naturalWidth)draw()
    else bg.onload=()=>{if(alive&&bg.complete)draw()}
    positionWalker()
    pins.forEach((pin,i)=>{
      const [x,y]=view.labels[i]
      const margin=pin.offsetWidth/2+8
      pin.style.left=Math.max(margin,Math.min(area.clientWidth-margin,area.clientWidth*x/view.width))+'px'
      pin.style.top=y/view.height*100+'%'
    })
    guide.textContent=hint()
  }
  function select(e){
    if(auto||inTransit)return
    const bounds=trail.getBoundingClientRect()
    const x=(e.clientX-bounds.left)*view.width/bounds.width,y=(e.clientY-bounds.top)*view.height/bounds.height
    if(gifts.length===3&&(portrait.matches?x<235&&y>1350:x<245&&y>585))return travel(0,true)
    const building=view.buildings.findIndex(([cx,cy,w,h])=>Math.abs(cx-x)<w&&Math.abs(cy-y)<h)
    if(building!==-1)return travel(building+1,true)
    let nearest=Infinity,to=0
    for(let j=0;j<=300;j++){
      const [px,py]=point(j/100)
      const dist=Math.hypot(px-x,py-y)
      if(dist<nearest){nearest=dist;to=j/100}
    }
    if(view===valleyViews.wide&&limit===1&&to>1&&paths[1].total*(to-1)<=paths[1].lengths[7]){
      to=1-(to-1)*paths[1].total/paths[0].total
    }
    if(nearest>100)return inform('Выбери тропинку или здание')
    const door=Math.round(to)
    if(Math.abs(to-door)<.075)return travel(door,true)
    travel(to,false)
  }
  function navigate(e){
    if(auto||inTransit||panel.open||e.altKey||e.ctrlKey||e.metaKey)return
    const dir={ArrowUp:1,ArrowRight:1,KeyD:1,KeyW:1,ArrowDown:-1,ArrowLeft:-1,KeyA:-1,KeyS:-1}[e.code]
    if(dir){
      e.preventDefault()
      if(!e.repeat)travel(dir>0?Math.floor(valleyPosition)+1:Math.ceil(valleyPosition)-1,true)
    }else if(e.key==='Escape')home()
    else if((e.key==='Enter'||e.code==='Space')&&document.activeElement===document.body){
      e.preventDefault();travel(Math.min(limit,Math.floor(valleyPosition)+1),true)
    }
  }
  function positionWalker(){
    const [x,y]=point(valleyPosition)
    walker.style.left=x/view.width*100+'%'
    walker.style.top=y/view.height*100+'%'
  }
  function animate(now){
    const dt=Math.max(0,Math.min(.055,(now-last)/1000));last=now
    const delta=target-valleyPosition
    const moving=delta!==0&&!panel.open
    if(moving){
      const leg=Math.max(0,Math.min(2,delta>0?Math.floor(valleyPosition):Math.ceil(valleyPosition)-1))
      direction=Math.sign(delta)
      const remaining=Math.abs(delta)*paths[leg].total
      const step=dt*Math.min(550,Math.max(100,Math.sqrt(remaining*4200)))/paths[leg].total
      const old=point(valleyPosition)
      const next=Math.abs(delta)<=step?target:valleyPosition+Math.sign(delta)*step
      if(view===valleyViews.wide&&leg===0&&delta>0&&target>1&&valleyPosition<paths[0].lengths[7]/paths[0].total&&next>=paths[0].lengths[7]/paths[0].total){
        valleyPosition=1+paths[1].lengths[7]/paths[1].total
      }else if(view===valleyViews.wide&&leg===1&&target===0&&valleyPosition>1+paths[1].lengths[7]/paths[1].total&&next<=1+paths[1].lengths[7]/paths[1].total){
        valleyPosition=paths[0].lengths[7]/paths[0].total
      }else valleyPosition=next
      const [nextX,nextY]=point(valleyPosition)
      const dx=nextX-old[0]
      steps+=Math.hypot(dx,nextY-old[1])/32
      if(Math.abs(dx)>.01)face=Math.sign(dx)
    }
    positionWalker()
    const [kx,ky]=point(valleyPosition)
    // Keep a constant gap through turns and let the companion finish its last steps.
    const leg=Math.min(2,Math.floor(valleyPosition))
    const offset=81/paths[leg].total
    idle=moving?0:idle+dt
    const active=attentionUntil>now
    if(now>attentionUntil+2300)controls.hidden=true
    const pose=idle%19
    const kneel=!moving&&(active||pose>7&&pose<9.3)
    const dest=Math.max(0,Math.min(limit,valleyPosition+(auto?1:-1)*direction*offset))
    let [px,py]=point(dest)
    const close=Math.max(0,1-Math.hypot(px-kx,py-ky)/78)
    px-=close*68;py+=close*17
    if(kneel||idle>7){
      const side=(petX??px)<kx?-1:1
      px=kx+side*walker.offsetWidth*.65*view.width/area.clientWidth
      py=ky+9
    }
    petX??=px;petY??=py
    const dx=px-petX,dy=py-petY
    const distance=Math.hypot(dx,dy)
    const fraction=Math.min(1,dt*13,dt*850/Math.max(1,distance))
    petX+=dx*fraction;petY+=dy*fraction
    if(Math.abs(dx)>3)petFace=Math.sign(dx)
    petSteps+=distance*fraction/42
    buddy.style.left=petX/view.width*100+'%'
    buddy.style.top=petY/view.height*100+'%'
    petPen.clearRect(0,0,160,160)
    life(view,now,kx,ky,petX,petY,distance>5||moving)
    if(distance>5||moving)petStride(petPen,80,132,158,petSteps,petFace)
    else if(kneel||idle>10){
      quietPose(petPen,80,132,158,animalPose()+(kneel?2:idle>11.2?1:0),petX>kx?1:-1)
      if(active&&feeding)drawTreat(petPen,petX>kx?37:123,136,66)
    }else petFrame(petPen,80,132,158,idlePet(now/1000),petX>kx?-1:1)
    pen.clearRect(0,0,180,180)
    pen.fillStyle='#622e394f'
    pen.beginPath();pen.ellipse(90,171,47,8,0,0,Math.PI*2);pen.fill()
    if(kneel)quietPose(pen,90,175,162,2,petX>kx?1:-1)
    else if(pose>3&&pose<4.2||pose>5&&pose<6.4)quietPose(pen,90,175,162,pose<5?0:1,face)
    else drawKatya(pen,90,175,162,face,moving?Math.floor(steps)%8:-1)
    if((auto||enter)&&target===0&&valleyPosition===0&&!panel.open){
      travelFade(area,portrait.matches?19:13,portrait.matches?92:84,enterRoom)
      return
    }
    if(enter&&target===valleyPosition&&!panel.open){
      enter=false;tone(880);intro(target-1)
    }
    frame=requestAnimationFrame(animate)
  }
  $('#leave').onclick=home
  trail.onclick=select
  window.addEventListener('keydown',navigate)
  window.addEventListener('resize',layout)
  layout()
  frame=requestAnimationFrame(animate)
  return ()=>{
    alive=false;clearTimeout(notice);cancelAnimationFrame(frame)
    window.removeEventListener('keydown',navigate)
    window.removeEventListener('resize',layout)
    trail.onclick=buddy.onclick=null
    controls.remove()
    markers.hidden=$('#leave').hidden=$('#bag').hidden=false
  }
}

// A bit per flower keeps the bouquet independent of level and reward progress.
function roseMask(){return Number(playerStore.katyaRoses)&7}
function plantRoses(markers,inform){
  const positions=[[34,76,52,84],[66,51,13,16],[91,56,89,34]]
  positions.forEach(([x,y,u,v],i)=>{
    const bit=1<<i
    if(roseMask()&bit)return
    const flower=button('',()=>{
      if(inTransit||panel.open||flower.disabled)return
      const mask=roseMask()|bit
      playerStore.katyaRoses=mask
      const count=positions.filter((_,k)=>mask&(1<<k)).length
      flower.disabled=true
      tone([660,784,1047][count-1],.45)
      inform(count===3?'Букет собран! Он ждёт тебя дома':'Белые розы для дома · '+count+' из 3')
      if(reducedMotion()){flower.remove();return}
      const a=flower.getBoundingClientRect(),b=$('#walker').getBoundingClientRect()
      const dx=b.left+b.width/2-a.left-a.width/2,dy=b.top+b.height/2-a.top-a.height/2
      flower.animate([{transform:'scale(1)'},{transform:'translate('+dx*.45+'px,'+(dy*.45-60)+'px) scale(1.3)'},{transform:'translate('+dx+'px,'+dy+'px) scale(.25)',opacity:0}],{duration:650,easing:'ease-in'}).onfinish=()=>flower.remove()
    },'wildRose',markers)
    flower.style.cssText='--x:'+x+'%;--y:'+y+'%;--u:'+u+'%;--v:'+v+'%;--delay:-'+i*.67+'s'
    flower.ariaLabel='Сорвать белую розу '+(i+1)
    flower.append(icon('rose',54))
  })
}
