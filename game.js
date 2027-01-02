'use strict'
const $=s=>document.querySelector(s), panel=$('#panel'), world=$('#world'), ctx=world.getContext('2d'), board=$('#board'),keys=$('#keys')
const colors={x:'#4e2739',r:'#ff4662',p:'#ff93b4',w:'#fffdf0',o:'#ed8744',y:'#ffda5e',g:'#60bb52',d:'#337044',b:'#5284cb',h:'#91472e',a:'#ffcc9e',k:'#492639',l:'#bd6a40'}
const shapes={
  heart:'.xxx.xxx./xrwwxrrrx/xrwrrrrrx/xrrrrrrrx/.xrrrrrx./..xrrrx../...xrx.../....x....',
  gift:'..xx.xx../.xprxrpx./..xxrxx../xxxxxxxxx/xppwypppx/xxxxxxxxx/.xrryrrx./.xpryrrx./.xxxxxxx.',
  sound:'....x..x./...xx...x/..xwx.x.x/xxwwx..xx/xwwwx..xx/xxwwx..xx/..xwx.x.x/...xx...x/....x..x.',
  mute:'....x..../...xx..../..xwx..../xxwwx.x.x/xwwwx..x./xxwwx.x.x/..xwx..../...xx..../....x....',
  tulip:'.x..x..x./.xrxpxrx./.xpwprrx./.xprrrrx./..xxxxx../.d..d..d./.dg.d.gd./..dgdgd../...ddd...',
  cat:'x.......x/xx.....xx/xpxxxxxpx/xooooooox/xoxowoxox/xowwpwwox/.xwwwwwx./..xxxxx..',
  dog:'..xxxxx../.xowwwox./xhowwwohx/xhxwwwxhx/xhwwxwwhx/.xwwpwwx./..xxxxx..',
  rose:'...xxx.../.xxwwwxx./.xwppwwx./.xwpwwpx./.xwwpwwx./..xxxxx../.dd.d.dg./..dgdgd../....d....',
  lock:'..xxxxx../..xwwwx../..x...x../.xxxxxxx./.xyyyyox./.xyxxyox./.xyyxyox./.xxxxxxx.',
  stump:'..xxxxxx../.xoyyyyox./.xlhllhhx./.xlhllhhx./.xhhlhlhx./xxhlhhlhxx/xhhhhlhhhx/xxxxxxxxxx',

}
function sprite(c,name,x,y,size){
  const grid=shapes[name].split('/'), n=Math.max(grid.length,grid[0].length)
  grid.forEach((row,j)=>[...row].forEach((ch,i)=>{
    if(!colors[ch])return
    c.fillStyle=colors[ch]
    const pos=a=>Math.round(a*size/n)
    c.fillRect(Math.round(x)+pos(i),Math.round(y)+pos(j),pos(i+1)-pos(i)+(c===ctx ? .45 : 0),pos(j+1)-pos(j)+(c===ctx ? .45 : 0))
  }))
}
function icon(name,size=30){
  const el=document.createElement('canvas')
  el.width=el.height=size
  sprite(el.getContext('2d'),name,0,0,size)
  return el
}
let audio, sound=playerStore.sound!=='off', melody, beat=0
function tone(f=660,d=.12){
  if(!sound||!window.AudioContext||document.hidden)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  const osc=audio.createOscillator(),gain=audio.createGain()
  osc.type='triangle';osc.frequency.value=f
  osc.connect(gain);gain.connect(audio.destination)
  gain.gain.value=.035;gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+d)
  osc.start();osc.stop(audio.currentTime+d)
}
const track=$('#music')
let musicOn=playerStore.music!=='off',started=false
let tvTrack=null,tvPaused=false
function channelMusic(id,paused=false){
  if(tvTrack)tvTrack.pause()
  tvTrack=id?document.getElementById(id):null
  tvPaused=paused
  if(tvTrack)tvTrack.currentTime=0
  music()
}
panel.addEventListener('close',()=>{
  if(!panel.open&&tvTrack)channelMusic(null)
})
function music(){
  $('#track').setAttribute('aria-pressed',String(musicOn))
  const active=tvTrack||track
  if(tvTrack)track.pause()
  if(musicOn&&started&&!document.hidden&&!(tvTrack&&tvPaused)){
    active.play().catch(err=>{
      if(active===tvTrack&&err.name!=='AbortError')channelMusic(null)
    })
  }else active.pause()
}
$('#track').onclick=()=>{
  musicOn=!musicOn;started=true
  playerStore.music=musicOn?'on':'off';music()
}
document.addEventListener('visibilitychange',music)
music()
const showSound=()=>$('#sound').replaceChildren(icon(sound?'sound':'mute',27))
showSound()
$('#sound').onclick=()=>{sound=!sound;playerStore.sound=sound?'on':'off';showSound();tone()}
for(let i=0;i<20;i++){
  const p=document.createElement('i')
  p.style.cssText='left:'+(Math.random()*110-15)+'%;animation-duration:'+(6+Math.random()*9)+'s;animation-delay:-'+Math.random()*14+'s'
  $('#petals').append(p)
}
let gifts=[], demo=true, current=-1,stop=()=>{},busy=false
function button(label,fn,cls='',parent=panel){
  const el=document.createElement('button')
  el.textContent=label;el.className=cls;el.onclick=()=>{tone();fn()}
  parent.append(el)
  return el
}
function line(text,tag='p'){
  const el=document.createElement(tag);el.textContent=text;panel.append(el);return el
}
function popup(title,close,pic){
  panel.replaceChildren()
  if(close)button('×',close,'close').ariaLabel='Закрыть'
  if(pic)panel.append(icon(pic,54))
  line(title,'h2')
  if(!panel.open)panel.showModal()
  panel.scrollTop=0
  panel.oncancel=e=>{e.preventDefault();close?.()}
}
function home(){
  stop();current=-1;panel.close();$('#valley').hidden=true
  $('#play').hidden=true;$('#home').hidden=false;$('#petals').hidden=false
  $('#bag').replaceChildren(icon('gift',29))
  $('#bag').ariaLabel='Подарки'
  $('#bag').onclick=()=>inventory(home)
  $('#start').textContent=gifts.length?'Продолжить':story.start
}
const items=['cat','tulip','heart']
function map(auto=false){
  const returning=current>=0
  stop()
  panel.close()
  current=-1
  $('#home').hidden=$('#petals').hidden=$('#play').hidden=true
  $('#valley').hidden=false
  $('#bag').replaceChildren(icon('gift',29))
  $('#bag').ariaLabel='Подарки'
  $('#bag').onclick=()=>inventory(map)
  stop=walkValley(auto===true)
  reveal($('#valley'))
  if(returning&&!reducedMotion())$('#valley').animate([{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:500,easing:'ease-out'})
}
function inventory(back){
  popup('Твои подарки',back,'gift')
  button('Выбрать спутника',()=>choosePet(()=>inventory(back),back),'row').prepend(icon(companion))
  if(gifts.length===3)button('В домик',enterRoom,'row').prepend(icon('tulip'))
  if(gifts.length===3)button('Прочитать письмо',love,'row').prepend(icon('heart'))
  if(gifts.length===3)button("Повторить встречу",replayMeeting,"row").prepend(icon("rose"))
  story.gifts.forEach((name,i)=>{
    const row=button(i<gifts.length?name:'Пройди уровень '+(i+1),()=>reward(i,false),'row')
    row.disabled=i>=gifts.length;row.prepend(icon(row.disabled?'lock':'gift'))
  })
}
function intro(i){
  popup(story.levels[i],map,items[i]);line(story.hints[i])
  button('Играть',async()=>{
    if(i===2&&!$('#meeting').naturalWidth){
      popup('Загружаю встречу…')
      try{await loadPicture($('#meeting'))}
      catch{popup('Встреча не загрузилась',map);button('Повторить',()=>intro(i));return}
    }
    panel.close()
    const view=valleyViews[matchMedia('(orientation:portrait)').matches?'tall':'wide']
    const [x,y]=view.buildings[i]
    travelFade($('#valley'),100*x/view.width,100*y/view.height,()=>launch(i))
  },'primary')
}
function launch(i){
  stop();$('#valley').hidden=true;panel.close();current=i
  $('#home').hidden=$('#petals').hidden=true;$('#play').hidden=false
  $('#bag').textContent='☰';$('#bag').ariaLabel='Карта';$('#bag').onclick=map
  keys.replaceChildren();board.hidden=i!==1
  stop=i===1?match():platform(i===2)
}
async function sync(level){
  if(!story.rewards&&location.hash.startsWith('#gift=')){
    const payload=location.hash.slice(6).replaceAll('-','+').replaceAll('_','/')
    const prizes=atob(payload).split('.')
    if(prizes.length!==2||!prizes.every(code=>/^[A-Z0-9]{4}(-[A-Z0-9]{4}){3}$/.test(code)))throw Error('Ссылка неполная')
    story.rewards=[...prizes,'Подарок лично в руки']
    story.gifts=['WB на 1 000 ₽','WB на 2 000 ₽','Главный подарок']
  }
  const saved=Number(playerStore.katyaDone)
  const previous=Number.isInteger(saved)&&saved>=0&&saved<=3?saved:0
  const done=level===previous+1&&previous<3?level:previous
  playerStore.katyaDone=done
  gifts=story.rewards?story.rewards.slice(0,done):story.gifts.slice(0,done).map((_,i)=>'Демо-подарок №'+(i+1))
}
async function win(){
  if(busy)return
  busy=true;stop()
  const i=current
  popup('Сохраняю…')
  try{
    await sync(i+1)
    if(!gifts[i])throw Error()
    ;[523,659,784,1047].forEach((f,j)=>setTimeout(()=>tone(f,.45),j*130))
    giftBox(i)
  }catch{popup('Нет связи');line('Победа за тобой! Проверь интернет и повтори сохранение.');button('Повторить',win)}
  finally{busy=false}
}
function reward(i,fresh){
  popup(story.gifts[i],fresh&&i===2?()=>love(true):map,'gift')
  if(fresh)unbox()
  const personal=story.rewards&&i===2
  if(personal)line(gifts[i])
  else line(gifts[i],'code')
  if(!personal&&(!demo||story.rewards)){
    const copy=button('Скопировать код',async()=>{
      try{await navigator.clipboard.writeText(gifts[i]);copy.textContent='Скопировано!'}
      catch{copy.textContent='Выдели код вручную'}
    })
  }
  line('')
  button(fresh&&i===2?'Письмо':fresh?'К карте':'К подаркам',fresh?(i===2?()=>love(true):map):()=>inventory(map),'primary')
}
function love(fresh=false){
  popup('Для тебя, Катя',fresh?ending:map,'heart');line(story.final)
  button(fresh?'Дальше':'Повторить финал',ending,'primary')
  if(!fresh)button('К подаркам',()=>inventory(map))
}
const mapImage=()=>matchMedia('(orientation:portrait)').matches?'tallMap':'wideMap'
async function loadPicture(img){
  for(let attempt=0;attempt<3;attempt++){
    if(img.complete&&img.naturalWidth)return
    if(!img.hasAttribute('src')||img.complete||attempt)img.src=img.dataset.later||img.src
    try{
      await Promise.race([img.decode(),new Promise((_,reject)=>
        AbortSignal.timeout(45000).addEventListener('abort',()=>reject(Error('timeout')),{once:true}))])
      return
    }catch(error){
      if(attempt===2)throw error
      await new Promise(resolve=>setTimeout(resolve,700))
    }
  }
}
let prepared
async function prepareMap(){
  await loadPicture($('#pets'))
  const first=mapImage()
  const ids=[first,'idle','katya','motion','actors']
  for(let i=0;i<ids.length;i+=2){
    await Promise.all(ids.slice(i,i+2).map(id=>loadPicture($('#'+id))))
  }
  loadPicture($('#meeting')).catch(()=>{})
  const other=first==='wideMap'?'tallMap':'wideMap'
  loadPicture($('#'+other)).catch(()=>{})
  for(const img of document.querySelectorAll('#room img[data-later],img[id^="yard-"][data-later]')){
    img.fetchPriority='low'
    loadPicture(img).catch(()=>{})
  }
  return true
}
async function firstMap(){
  popup('Загружаю карту…')
  const status=line('Готовлю приключение…')
  const progress=setInterval(()=>{
    const images=['pets',mapImage(),'idle','katya','motion','actors']
    status.textContent='Загружено '+images.filter(id=>$('#'+id).naturalWidth).length+' из '+images.length
  },500)
  const ok=await prepared
  clearInterval(progress)
  if(ok){$('#bag').disabled=false;map()}
  else{
    popup('Карта не загрузилась',home)
    button('Повторить',()=>{prepared=prepareMap().catch(()=>false);firstMap()},'primary')
  }
}
async function init(){
  document.documentElement.classList.add('loaded')
  $('#start').disabled=$('#bag').disabled=true
  try{
    $('#start').textContent='Загрузка…'
    await sync()
    prepared=prepareMap().catch(()=>false)
    $('#start').disabled=false
    prepared.then(ok=>{$('#bag').disabled=!ok})
    home()
  }catch(e){
    popup('Игра недоступна')
    line(e.message.startsWith('Открой')?e.message:'Проверь подключение к интернету.')
    button('Повторить',()=>{panel.close();init()})
  }
}
$('#start').onclick=()=>{started=true;tone();music();if(playerStore.companion)firstMap();else choosePet(home,firstMap)}
init()
// Keep simulation units independent from the display backing pixels.
let viewW=0,viewH=0
function cameraTransform(){
  ctx.setTransform(world.width/viewW,0,0,world.height/viewH,0,0)
}
function viewport(w,h){
  const ratio=Math.min(devicePixelRatio||1,Math.sqrt(4500000/(innerWidth*innerHeight)))
  const width=Math.round(innerWidth*ratio),height=Math.round(innerHeight*ratio)
  if(world.width!==width||world.height!==height){world.width=width;world.height=height}
  viewW=w;viewH=h
  cameraTransform()
}
function rect(x,y,w,h,color){
  ctx.fillStyle=color;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))
}
function landscape(offset,dusk,t=0){
  const w=viewW,h=viewH,floor=Math.floor(h*.75)
  const sky=ctx.createLinearGradient(0,0,0,floor)
  sky.addColorStop(0,dusk?'#8261bf':'#52bcff')
  sky.addColorStop(1,dusk?'#ffc38b':'#cffaff')
  rect(0,0,w,h,sky)
  const sun=Math.floor(w*.74)
  for(let y=-23;y<=23;y+=2){
    const dx=Math.round(Math.sqrt(529-y*y))
    rect(sun-dx,floor*.46+y,dx*2,3,'#fffaaf')
  }
  for(let i=-1;i<w/140+2;i++){
    const x=i*140-offset*.09%140,y=floor*(.21+Math.abs(i%3)*.125)
    const col=dusk?'#ffcad1':'#fffdf4'
    rect(x,y,82,6,col);rect(x+12,y-8,57,9,col);rect(x+23,y-16,25,10,col)
  }
  if(dusk)for(let i=0;i<32;i++){
    const x=(i*127+32)%w,y=(i*37+9)%(floor*.5)
    rect(x,y,2,2,'#fff2bb')
    if(i%4===0){rect(x-2,y,6,1,'#fff2bb');rect(x,y-2,1,6,'#fff2bb')}
  }
  const layers=dusk?['#c984aa','#966593','#693f77']:['#8ac3df','#65bfa0','#389576']
  layers.forEach((c,j)=>{
    for(let x=0;x<w;x+=4){
      const t=x+offset*(.13+.18*j)+j*63
      const y=floor*(.65+.13*j)+Math.sin(t/43)*13+Math.sin(t/17)*6
      rect(x,y,5,h,c)
    }
  })
  for(let i=-2;i<w/130+2;i++){
    const x=i*130-(offset*.72)%130
    rect(x,floor-65,10,65,'#784043')
    for(let k=0;k<6;k++){
      rect(x-4*k,floor-33-k*4,7,5,'#784043')
      rect(x+4*k,floor-42-k*4,6,5,'#784043')
    }
    const n=i+Math.floor(offset*.72/130)
    ctx.save();ctx.translate(Math.sin(t*1.6+n)*2,0)
    for(let j=0;j<4;j++){
      const c=['#b13f69','#ed7194','#ff9db7','#ffc9ca'][j]
      rect(x-30+j*5,floor-65-j*10,70-j*10,23,c)
      rect(x-20+j*4,floor-72-j*10,50-j*8,9,c)
      for(let k=0;k<14;k++){
        const sx=x-34+j*6+(k*17)%(73-j*11),sy=floor-52-j*10+Math.sin(k*17)*11
        rect(sx,sy,7,6,c)
        if(k%2===0)rect(sx+1,sy,4,3,'#ffdde0')
      }
    }
    if(n%3===1){
      const y=floor-109-Math.max(0,Math.sin(t*3+n)-.8)*14
      rect(x,y,11,7,'#493156');rect(x+6,y-5,7,8,'#493156')
      rect(x+10,y-4,2,2,'#fff');rect(x+13,y-2,3,2,'#ffb247')
      rect(x+1,y+1,6,4,'#8596da');rect(x-4,y-1,5,3,'#493156')
    }
    ctx.restore()
  }
  for(let i=0;i<w/23+2;i++){
    const x=i*23-(offset*.82)%23
    rect(x-12,floor-12,31,13,'#41864e')
    rect(x-6,floor-18,18,8,'#55ab5a')
    rect(x+1,floor-16,6,3,'#94d566')
  }
  rect(0,floor,w,h,'#b56350');rect(0,floor,w,14,'#5b943c');rect(0,floor,w,8,'#a6db4e')
  for(let i=-1;i<w/24+2;i++){
    const x=24*i-offset%24
    rect(x,floor+8,12,10,'#5b943c');rect(x+5,floor+2,6,3,'#daef68')
    for(let j=0;j<(h-floor)/20;j++)rect(x+j%2*12,floor+23+j*20,13,7,'#d98559')
  }
  for(let n=Math.floor(offset/55);n<(offset+w)/55+1;n++){
    ctx.save();ctx.translate(n*55-offset+7,floor)
    ctx.rotate(.14*Math.sin(t*2+n*.6));sprite(ctx,n%2?'rose':'tulip',-7,-13,14);ctx.restore()
  }
}
// Source rectangle, horizontal pivot at the hips, and clearance of the shoes.
const strideFrames=[
  [70,9,260,321,138,0], [418,9,250,321,134,0],
  [765,9,255,318,144,2], [1120,9,302,292,152,29],
  [64,367,255,328,136,0], [417,367,248,328,135,0],
  [765,367,259,326,145,2], [1122,367,296,310,149,18],
  [57,721,274,350,145,0], [409,715,284,294,146,0],
  [760,730,277,343,151,0], [1127,769,275,296,125,0]
]
function drawKatya(c,x,y,height,face,frame){
  const idle=frame===-1
  const [sx,sy,sw,sh,pivot,lift]=idle?[137,14,258,454,156,0]:strideFrames[frame]
  const scale=height/(idle?452:322)
  c.save()
  c.translate(x,y)
  c.scale(face,1)
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  spriteFrame(c,idle?$('#actors'):$('#katya'),sx,sy,sw,sh,-pivot*scale,-(sh+lift)*scale+1,sw*scale,sh*scale)
  c.restore()
}
function person(x,y,moving,air,boy=false,face=1,stride=0,velocity=0,landed=1){
  const height=Math.min(78,Math.round(viewH*.225))
  if(boy){
    const scale=height/452
    ctx.imageSmoothingQuality='high'
    spriteFrame(ctx,$('#actors'),1154,518,242,470,x-113*scale,y-470*scale+1,242*scale,470*scale)
    return
  }
  let frame=moving?Math.floor(stride)%8:-1
  if(air)frame=velocity>102?8:velocity>-96?9:10
  else if(landed<.085)frame=11
  drawKatya(ctx,x,y,height,face,frame)
}
function landingDust(px,py,age){
  if(age<0||age>.23)return
  ctx.save()
  ctx.globalAlpha=.72*(1-age/.23)
  for(const sign of [-1,1])for(let i=0;i<3;i++){
    const t=age/.23
    rect(px+sign*(6+(16+4*i)*t),py-3-(5+i*3)*4*t*(1-t),4-i,3-i/2,'#ffecb4')
  }
  ctx.restore()
}
const obstacles=[285,510,696,974,1150,1405,1590,1810,2055,2230,2470,2650,2900,3078,3290]
const terrain=['low','low','high','pair','low','high','pair','high','low','pair','high','pair','high','high','pair']
// Centre, height, width, horizontal travel, angular speed and starting phase.
const platforms=[
  [194,42,80,0,0,0], [382,52,66,0,0,0], [490,99,54,34,1.9,0],
  [714,51,58,43,2.1,1], [909,55,60,0,0,0], [1027,108,48,42,2.3,2],
  [1254,60,46,54,2.45,0]
]
function drawPlatform(pad,cam,floor,time){
  const {center,height,width,travel,base}=pad
  const top=floor-height,left=center-cam-width/2
  if(travel)for(let k=-travel;k<=travel;k+=8)rect(base+k-cam,top+6,3,3,'#ffecb7')
  rect(left,top,width,13,'#783f54')
  rect(left,top,width,6,travel?'#ffb656':'#a8dd60')
  if(travel){
    rect(left+3,top+1,width-6,2,'#fff0aa')
    for(let k=6;k<width-4;k+=9)rect(left+k,top+8,4,3,'#ca895f')
  }
  if(!pad.picked)sprite(ctx,'tulip',center-11-cam,top-29+Math.sin(time*5)*3,22)
}
function platform(final){
  const held=new Set()
  const pads=platforms.map(([base,height,width,travel,speed,phase])=>({
    base,height,width,travel,speed,phase,center:base+travel*Math.sin(phase),picked:false
  }))
  let misses=0,lastAd=-2
  let riding=null
  let face=1,grace=0,buffer=0
  let x=52,y=0,v=0,ground=true,count=0,time=0,frame,last=performance.now(),paused=false,alive=true,meet=0
  const wish=createWish()
  let resting=0,petX=8,petY=0,petFace=1,petSteps=0,steps=0
  let landedAt=-1,footX=0,footY=0
  const trail=[]
  const goal=5
  function jump(){
    if(paused||meet)return
    if(ground||grace>0){ground=false;riding=null;grace=buffer=0;v=315;tone(720,.21)}
    else buffer=.115
  }
  function down(e){
    if(['ArrowRight','ArrowLeft','ArrowUp','Space','KeyA','KeyD','KeyW'].includes(e.code)){
      e.preventDefault();held.add(e.code)
      if(!e.repeat&&['Space','ArrowUp','KeyW'].includes(e.code))jump()
    }
  }
  const up=e=>held.delete(e.code),clear=()=>held.clear()
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',clear)
  if(final){
    for(const [label,k] of [['◀','ArrowLeft'],['▶','ArrowRight'],['▲','Space']]){
      const btn=button(label,()=>{},'',keys)
      btn.onpointerdown=e=>{
        btn.setPointerCapture(e.pointerId);btn.classList.add('held')
        held.add(k);if(k==='Space')jump()
      }
      btn.onlostpointercapture=()=>{held.delete(k);btn.classList.remove('held')}
    }
  }
  world.onpointerdown=()=>meet?wish.blow():jump()
  function tick(now){
    if(!alive)return
    const dt=Math.min(.032,(now-last)/1000);last=now
    const scale=Math.min(innerWidth/300,innerHeight/(final?360:225),Math.max(innerWidth/620,innerHeight/500))
    const w=Math.round(innerWidth/scale),h=Math.round(innerHeight/scale),floor=Math.floor(h*.75)
    viewport(w,h)
    time+=dt
    if(final)for(const pad of pads){
      const next=pad.base+pad.travel*Math.sin(time*pad.speed+pad.phase)
      if(pad===riding)x+=next-pad.center
      pad.center=next
    }
    const right=held.has('ArrowRight')||held.has('KeyD'),left=held.has('ArrowLeft')||held.has('KeyA')
    const dx=final?(Number(right)-Number(left))*150:130+count*3
    if(dx&&!meet)face=Math.sign(dx)
    const oldX=x,wasGrounded=ground
    if(!meet)x=Math.min(final?1410:3500,Math.max(14,x+dx*dt))
    const prev=y
    v-=690*dt;y+=v*dt
    ground=false
    riding=null
    if(final&&v<=0)for(const pad of pads){
      if(Math.abs(x-pad.center)<=pad.width/2+4&&prev>=pad.height&&y<=pad.height){
        y=pad.height;ground=true;v=0;riding=pad
      }
    }
    if(y<=0){y=v=0;ground=true}
    if(ground&&!wasGrounded){
      landedAt=time;footX=x;footY=y;steps=1
    }else if(ground&&dx)steps+=Math.abs(x-oldX)/9.6
    grace=ground ? .08:Math.max(0,grace-dt)
    buffer=Math.max(0,buffer-dt)
    if(ground&&buffer>0)jump()
    const cam=Math.max(0,Math.min(x-w*(final ? .4 : .27),final?1510-w:Infinity))
    if(meet){
      const seconds=time-meet
      const delivery=wish.update(seconds)
      if(delivery>3.5)return win()
      drawMeeting(seconds,count===pads.length,w,h,floor,delivery,x,pads)
      frame=requestAnimationFrame(tick)
      return
    }
    landscape(cam,final,time)
    if(!reducedMotion())garden(cam,floor,time,x-cam)
    if(final){
      for(const pad of pads){
        drawPlatform(pad,cam,floor,time)
        if(!pad.picked&&Math.abs(x-pad.center)<22&&y>=pad.height-3&&y<=pad.height+27){
          pad.picked=true;count++;tone(1047,.3)
        }
      }
      person(1458-cam,floor,false,false,true)
      if(x>=1325&&count>=goal&&ground&&y===0){
        meet=time;face=1;keys.replaceChildren()
        if(count===pads.length)playerStore.fullBloom='yes'
        ;[392,494,587,784,988,1175,1568].forEach((note,i)=>setTimeout(()=>{if(alive)tone(note,1.15)},2400+i*560))
        ;[523,659,784,988].forEach((note,i)=>setTimeout(()=>{if(alive)tone(note,.65)},i*155))
      }
    }else{
      for(let i=count;i<obstacles.length;i++){
        const px=obstacles[i]
        if(px-cam>w+20||px<cam-20)continue
        const pair=terrain[i]==='pair',high=terrain[i]==='high'
        const radius=pair?34:high?23:18
        const size=high?50:28
        for(const shift of pair?[-15,15]:[0]){
          sprite(ctx,'stump',px+shift-size/2-cam,floor-size*.8,size)
        }
        if(Math.abs(x-px)<radius&&y<(high?40:20)){
          paused=true;tone(160,.35)
          const checkpoint=Math.floor(count/5)*5
          popup('Ой, пенёк!',map)
          misses++
          if(misses===2||(misses-lastAd>=3&&Math.random()<.25)){
            stumpAd();lastAd=misses
          }else petMood(false)
          line(pair?'Два пенька нужно перелететь одним прыжком.':high?'Постарайся оказаться над высоким пеньком в верхней точке прыжка.':'Следи за расстоянием между пеньками.')
          line('Пройдено '+count+' из 15. Повтор с '+(checkpoint+1)+'-го препятствия.')
          button('Ещё раз',()=>{
            count=checkpoint;x=obstacles[count]-185;trail.length=0;petX=x-48;petY=0;y=v=buffer=grace=0;ground=true
            paused=false;panel.close();last=performance.now();frame=requestAnimationFrame(tick)
          },'primary')
          return
        }
        if(x>px+radius&&count===i){count++;tone(988)}
      }
      if(count===obstacles.length)return win()
    }
    // Replay the same jump arc after a short delay, including the takeoff point.
    const size=Math.min(48,h*.15)
    trail.push({time,x,y,ground,v,dx})
    const behind=time-(final ? .22 : 48/dx)
    while(trail.length>1&&trail[1].time<=behind)trail.shift()
    const past=trail[0]
    const moving=!!past.dx||!past.ground
    let target=past.x
    if(!final&&behind<past.time)target=x-48
    if(final){
      // Stay on the roomier side of the landing, even if Katya turns.
      const gap=riding?Math.min(35,riding.width*.5+4):39
      let side=petX<x?-1:1
      if(riding&&Math.abs(x-riding.center)>5)side=x>riding.center?-1:1
      if(x<gap+size*.45)side=1
      if(ground&&(!dx||riding)&&Math.abs(target-x)<gap)target=x+side*gap
      target=Math.max(size*.45,Math.min(1410,target))
    }
    const old=petX
    petX=final?petX+(target-petX)*(1-Math.exp(-dt*17)):target
    petY=final?petY+(past.y-petY)*(1-Math.exp(-dt*23)):past.y
    if(Math.abs(petX-old)>.25)petFace=Math.sign(petX-old)
    petSteps+=Math.abs(petX-old)/10
    const screenX=Math.max(size*.42,petX-cam)
    resting=dx||!ground?0:resting+dt
    const pose=resting%19
    if(moving)petStride(ctx,screenX,floor-petY,size,petSteps,petFace,past.ground?0:Math.abs(past.v)<80?0:Math.sign(past.v))
    else if(resting>10||pose>7&&pose<9.3)quietPose(ctx,screenX,floor-petY,size,animalPose()+(pose>7&&pose<9.3?2:resting>11.2?1:0),petX>x?1:-1)
    else petFrame(ctx,screenX,floor-petY,size,idlePet(time),petX>x?-1:1)
    if(pose>3&&pose<4.2||pose>5&&pose<6.4||pose>7&&pose<9.3){
      quietPose(ctx,x-cam,floor-y,Math.min(78,Math.round(h*.225)),pose<5?0:pose<7?1:2,pose>7?(petX>x?1:-1):face)
    }else person(x-cam,floor-y,!!dx&&!meet,!ground,false,face,steps,v,time-landedAt)
    landingDust(footX-cam,floor-footY,time-landedAt)
    if(final){
      $('#hud').textContent=count>=goal?'✿ '+count+'  →':(x>1320?'← ':'')+'✿ '+count+' / '+goal
    }else $('#hud').textContent='♥ '+count+' / '+obstacles.length
    frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  return ()=>{
    alive=false;wish.close();cancelAnimationFrame(frame);world.onpointerdown=null;$('#hud').hidden=false
    window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',clear)
  }
}

const smooth=x=>{const f=Math.max(0,Math.min(1,x));return f*f*(3-2*f)}
const seed=n=>Math.abs(Math.sin(n*129.432+78.333)*679.32)%1
// Each block of the cake flies into place, then the candles light up.
const cake=[]
function icing(x,y,width,height,color){
  for(let i=0;i<width;i++)for(let j=0;j<height;j++)cake.push([x+i,y+j,color])
}
const cream='#fff8de',berry='#f44568',shade='#a33c66'
icing(-16,11,33,1,'#fff5ff')
icing(-14,12,29,1,'#b5baff')
icing(-11,13,23,1,'#7773cd')
icing(-13,0,27,11,shade)
icing(-12,1,25,9,'#ffb26c')
icing(-12,4,25,2,cream)
icing(-12,6,25,1,berry)
icing(-12,9,25,2,'#ff7995')
icing(-13,-1,27,3,'#ff9bb9')
icing(-12,-2,25,3,cream)
icing(-11,-3,23,1,'#ffdfd8')
for(let x=-12;x<=12;x+=4){
  icing(x-1,0,3,2,cream)
  icing(x,2,1,1,cream)
  icing(x,9,1,1,cream)
}
for(const x of [-10,-4,4,10]){
  icing(x-1,-5,3,3,berry)
  icing(x,-2,1,1,'#d72f59')
  icing(x-1,-5,1,1,'#ffb4c0')
  icing(x,-6,2,1,'#80d470')
}
for(const x of [-7,0,7]){
  icing(x-1,-8,2,6,'#8bdff4')
  for(let j=0;j<6;j++)icing(x-j%2,-8+j,1,1,cream)
}
function halo(x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,'transparent')
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r)
}
function starSky(t,w,h){
  const night=smooth((t-1.6)/2.5)
  if(!night)return
  ctx.save()
  ctx.globalAlpha=night
  const sky=ctx.createLinearGradient(0,0,0,h)
  sky.addColorStop(0,'#100e3c');sky.addColorStop(.31,'#362775')
  sky.addColorStop(.48,'#713c91ed');sky.addColorStop(.59,'#ef729d8c')
  sky.addColorStop(.71,'#341d7280');sky.addColorStop(1,'#130d46ca')
  rect(0,0,w,h,sky)
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<165;i++){
    const x=seed(i)*w,y=seed(i+230)*h*.59
    const glow=.5+.46*Math.cos(2.4*t+i)
    ctx.globalAlpha=night*glow
    rect(x,y,2,2,'#efe0ff')
    if(i%9===0){
      rect(x-2,y,6,1,'#ffbcca');rect(x,y-2,1,6,'#ffe8b6')
      halo(x,y,8,'#9762af')
    }
  }
  for(const start of [2.4,4.4,7.8]){
    const age=t-start
    if(age<0||age>1.3)continue
    for(let k=0;k<23;k++){
      const p=age-k*.011
      ctx.globalAlpha=(1-k/23)*smooth((1-p)*3)*smooth(p*5)
      rect(w*(.99-.85*p),h*(.025+p*.14),3,2,'#ffeec7')
    }
  }
  ctx.restore()
}
function birthdaySky(t,w,h,delivery){
  if(t<2.1)return
  const portrait=h>w
  const unit=Math.min(w/52,h/(portrait ? 106 : 118))
  const cx=Math.round(w/2),cy=Math.round(h*(portrait ? .31 : .25))
  ctx.save()
  ctx.globalAlpha=smooth(t-2.2)
  halo(cx,cy,unit*24,'#ed5f8c66')
  cake.forEach(([a,b,color],i)=>{
    const start=2.1+seed(i+70)*.85
    if(t<start)return
    const f=smooth((t-start)/1.55)
    const phase=i*2.39
    const x=cx+a*unit*f+(1-f)*Math.sin(phase+f*3)*w*.36
    const y=cy+b*unit*f+(1-f)*h*(.16+.13*Math.cos(phase))
    ctx.globalAlpha=smooth((t-start)*4)
    if(f<1){ctx.globalCompositeOperation='lighter';halo(x,y,5,'#98501c');ctx.globalCompositeOperation='source-over'}
    rect(x-unit/2,y,unit*(.26+.74*f),unit*(.26+.74*f),f<.85?'#ffde84':color)
  })
  ctx.globalAlpha=smooth((t-4.1)*3)
  for(const a of [-7,0,7]){
    const x=cx+(a-.5)*unit,y=cy-11*unit
    if(delivery>=0&&delivery>(a+7)*.023){
      const age=delivery-(a+7)*.023
      ctx.globalAlpha=Math.max(0,1-age)
      for(let j=0;j<4;j++)rect(x+Math.sin(j+age*7)*3,y-age*20-j*2,3,3,'#ffefe5')
      ctx.globalAlpha=1
      continue
    }
    const flicker=Math.sin(t*10+a)
    halo(x,y,unit*(7+flicker),'#ffa533cc')
    rect(x-unit,y-unit,unit*2,unit*3,'#ff9b38')
    rect(x-unit*.5,y-unit*(2+flicker*.5),unit,unit*3,'#ffdf54')
    rect(x-unit*.5,y,unit,unit*2,'#fff8c4')
  }
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  const fontSize=Math.floor(Math.min(w/10.7,h*(portrait ? .047 : .055)))
  ctx.font=fontSize+'px pix, sans-serif'
  ctx.shadowColor='#ff9551'
  for(const [text,sign,delay] of [['С днем',-1,3.8],['рождения!',1,4.35]]){
    const show=smooth((t-delay)/.8)
    const y=Math.round(cy+sign*(unit*16+fontSize*.8)+(1-show)*10)
    ctx.globalAlpha=show
    ctx.shadowBlur=0
    ctx.fillStyle='#753854'
    ctx.fillText(text,cx,y+3)
    ctx.shadowBlur=4*world.width/viewW
    ctx.fillStyle='#fff1bc'
    ctx.fillText(text,cx,y)
  }
  ctx.shadowBlur=0
  ctx.globalCompositeOperation='lighter'
  for(let i=0;i<34;i++){
    const x=seed(i+19)*w+8*Math.sin(t*1.6+i),y=h*(.92-(seed(i+102)+t*.1)% .43)
    ctx.globalAlpha=smooth(t-2.1)*(.5+.48*Math.sin(3*t+i))
    halo(x,y,9,'#ff8736');rect(x,y,2,2,'#fff692')
  }
  ctx.restore()
}
function replayMeeting(){
  stop();panel.close()
  $('#valley').hidden=$('#home').hidden=$('#petals').hidden=board.hidden=true
  $('#play').hidden=false;keys.replaceChildren()
  $('#bag').textContent='☰';$('#bag').ariaLabel='Карта';$('#bag').onclick=map
  const wish=createWish()
  world.onpointerdown=wish.blow
  let frame,t=0,last=performance.now()
  const tick=now=>{
    t+=Math.min(.055,(now-last)/1000);last=now
    const delivery=wish.update(t)
    if(delivery>=3.5){map();inventory(map);return}
    const scale=Math.min(innerWidth/300,innerHeight/360,Math.max(innerWidth/620,innerHeight/500))
    const w=Math.round(innerWidth/scale),h=Math.round(innerHeight/scale)
    viewport(w,h)
    drawMeeting(t,playerStore.fullBloom==='yes',w,h,Math.floor(h*.75),delivery)
    frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
  stop=()=>{wish.close();world.onpointerdown=null;cancelAnimationFrame(frame);$('#hud').hidden=false}
}
function unbox(){
  const gift=panel.querySelector('canvas')
  if(!gift)return
  gift.animate([{transform:'scale(.4) rotate(-18deg)'},{transform:'scale(1.32) rotate(8deg)',offset:.55},{transform:'none'}],{duration:540})
  for(let i=0;i<28;i++){
    const piece=document.createElement('span')
    piece.className='confetti'
    piece.style.background=['#f54878','#ffbc36','#46c58c','#a789fd'][i%4]
    panel.append(piece)
    const dx=Math.cos(i*2.4)*(80+seed(i)*126)
    piece.animate([{transform:'translate(0,0)'},{transform:'translate('+dx*.7+'px,-'+(24+seed(i+5)*46)+'px) rotate(210deg)',offset:.3},{transform:'translate('+dx+'px,195px) rotate(550deg)',opacity:0}],{duration:800+seed(i)*540}).onfinish=()=>piece.remove()
  }
  ;[659,784,1047,1319].forEach((f,i)=>setTimeout(()=>tone(f,.38),i*85))
}

// Approaching poses have separate foot pivots. Once their arms meet,
// draw both people together so the hands stay on the other person's back.
const approach=[
  [[74,12,242,300,211,301],[350,12,215,300,451,301]],
  [[701,12,233,300,844,301],[976,12,194,300,1073,301]],
  [[76,320,240,302,215,613],[343,320,205,302,451,613]],
  [[700,320,254,302,839,613],[960,320,218,302,1070,613]]
]
const embrace=[
  [140,628,336,311,335,929],
  [770,628,315,311,954,929],
  [150,943,317,311,332,1242],
  [782,943,306,311,949,1242]
]
function meetingPose(frame,x,floor,dy=0){
  const [sx,sy,sw,sh,anchor,feet]=frame
  const scale=78/290
  ctx.imageSmoothingQuality='high'
  ctx.drawImage($('#meeting'),sx,sy,sw,sh,x+(sx-anchor)*scale,floor+(sy-feet)*scale+dy,sw*scale,sh*scale)
}
function hug(t,centre,floor,startGap){
  const contact=1.48
  if(t<contact){
    const progress=smooth(t/contact)
    const gap=startGap+(22-startGap)*progress
    const frame=t<.18?1:t<.92?[0,1,0,1,0][Math.floor((t-.18)/.15)]:t<1.17?2:3
    const bounce=-1.35*Math.sin(progress*Math.PI*4)**2
    meetingPose(approach[frame][0],centre-gap,floor,bounce)
    meetingPose(approach[frame][1],centre+gap,floor,bounce)
    return
  }
  const elapsed=t-contact
  const frame=elapsed<.16?0:elapsed<.43?1:elapsed<1.22?2:3
  meetingPose(embrace[frame],centre,floor)
}
function drawMeeting(t,full,w,h,floor,delivery,startX=1325,pads=[]){
  const ease=smooth(t/1.62)
  const zoom=1+ease*Math.min(1.45,w/390,h/400)*(1-.53*smooth((t-2.25)/1.6))
  const mid=(1458+startX)/2
  const from=Math.max(0,Math.min(startX-w*.4,1510-w))
  const cam=from+(mid-w/2-from)*ease
  const centre=mid-cam
  const gap=(1458-startX)/2
  $('#hud').hidden=t>1.5
  $('#hud').textContent=story.meeting
  ctx.save()
  ctx.translate(w/2,h*.61)
  ctx.scale(zoom,zoom)
  ctx.translate(-w/2,-h*.61)
  landscape(cam,true)
  if(t<.85){
    ctx.save()
    ctx.globalAlpha=1-smooth(t/.85)
    for(const pad of pads)drawPlatform(pad,cam,floor,t)
    ctx.restore()
  }
  ctx.save()
  cameraTransform()
  starSky(t,w,h)
  if(full){
    for(let i=0;i<12;i++){
      const age=t-.7-i*.63
      if(age<0||age>1.15)continue
      const x=w*(i%2?.86:.14),y=h*(.36+.07*(i%3))
      ctx.globalAlpha=Math.min(1,(1.15-age)*2)
      for(let j=0;j<24;j++){
        const angle=j*Math.PI/12,r=(1-Math.exp(-age*3))*(j%2?44:65)
        rect(x+r*Math.sin(angle),y+r*Math.cos(angle)+age*age*22,4,4,['#ffeb8c','#ff87b1','#fff'][j%3])
      }
      ctx.globalAlpha=1
    }
  }
  birthdaySky(t,w,h,delivery)
  ctx.restore()
  hug(t,centre,floor,gap)
  if(delivery>=0){
    const progress=smooth((delivery-.42)/1.9)
    const px=centre-76-(1-progress)*(w/2+45)
    const hop=progress<1?Math.abs(Math.sin(delivery*11))*5:0
    drawPet(ctx,px,floor-hop,61,2)
    if(progress===1)sprite(ctx,'heart',px-6,floor-63+Math.sin(7*t)*2,14)
  }else if(t<1.6){
    petStride(ctx,centre-gap-39-w*smooth(t/1.6),floor,46,t*12,-1)
  }
  ctx.restore()

}
function runs(a){
  const hit=new Set()
  for(let i=0;i<36;i++)for(const d of [1,6]){
    if((d===1&&i%6>3)||i+d*2>=36)continue
    if(a[i]===a[i+d]&&a[i]===a[i+2*d])hit.add(i).add(i+d).add(i+2*d)
  }
  return hit
}
function swap(a,i,j){[a[i],a[j]]=[a[j],a[i]]}
function possible(a,flowersNeeded=0){
  let best,weight=0
  for(let i=0;i<36;i++)for(const j of [i+1,i+6]){
    if(j>=36||(j===i+1&&i%6===5))continue
    swap(a,i,j)
    const hit=runs(a)
    const flowers=[...hit].filter(k=>a[k]===0||a[k]===4).length
    const value=hit.size+Math.min(flowersNeeded,flowers)
    swap(a,i,j)
    if(value>weight){weight=value;best=[i,j]}
  }
  return best
}
function petMood(happy){
  const pic=petIcon(companion)
  pic.classList.add('petMood',happy?'happy':'sad')
  panel.append(pic)
  if(happy)pic.animate([{transform:'translateY(0)'},{transform:'translateY(-13px)'},{transform:'translateY(0)'}],{duration:380,iterations:2})
}
function match(){
  const kinds=['tulip','cat','dog','heart','rose','gift'],random=()=>Math.floor(Math.random()*6)
  let moves=15,a=[],score=0,flowers=0,selected=-1,locked=false,alive=true,press=-1
  const friend=boardCompanion()
  friend.pic.onclick=e=>{e.stopPropagation();friend.react('combo');petSound()}
  board.replaceChildren(friend.pic)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  async function exchange(i,j){
    const first=board.children[i],second=board.children[j]
    const dx=second.offsetLeft-first.offsetLeft,dy=second.offsetTop-first.offsetTop
    if(!reduced)for(const [el,sign] of [[first,1],[second,-1]]){
      el.animate([{transform:'none'},{transform:'translate('+dx*sign+'px,'+dy*sign+'px)'}],{duration:145,easing:'ease-in-out',fill:'forwards'})
    }
    await wait(150)
    if(alive){swap(a,i,j);draw()}
  }
  function shuffle(){
    a=[]
    for(let i=0;i<36;i++){
      do{a[i]=random()}while((i%6>1&&a[i]===a[i-1]&&a[i]===a[i-2])||(i>=12&&a[i]===a[i-6]&&a[i]===a[i-12]))
    }
    if(!possible(a))shuffle()
  }
  function draw(){
    while(board.firstChild!==friend.pic)board.firstChild.remove()
    a.forEach((n,i)=>{
      const el=document.createElement('button')
      el.dataset.i=i;el.ariaLabel=kinds[n]
      if(selected===i)el.className='sel'
      el.append(icon(kinds[n],54));board.insertBefore(el,friend.pic)
    })
    $('#hud').classList.add('matchHud')
    const counter=document.createElement('span')
    counter.textContent='Ходы '+moves
    if(moves<=3)counter.style.color='#bd254e'
    $('#hud').replaceChildren(counter,Math.min(score,48)+'/48 ',icon('tulip',16),' '+Math.min(flowers,12)+'/12')
  }
  let hint
  function suggest(){
    clearTimeout(hint)
    hint=setTimeout(()=>{
      if(!alive||locked||selected!==-1)return
      for(const index of possible(a,Math.max(0,12-flowers))||[])board.children[index].classList.add('hint')
    },4500)
  }
  suggest()
  const wait=ms=>new Promise(r=>setTimeout(r,ms))
  async function pick(j){
    if(locked||!alive||!Number.isInteger(j))return
    suggest()
    const i=selected
    if(i<0||Math.abs(i%6-j%6)+Math.abs(Math.floor(i/6)-Math.floor(j/6))!==1){
      selected=i===j?-1:j;friend.react(selected===-1?'idle':'look');draw();tone(490);return
    }
    selected=-1;locked=true;draw()
    await exchange(i,j);if(!alive)return
    let hit=runs(a)
    if(!hit.size){friend.react('miss');tone(180);await exchange(i,j);if(!alive)return}
    let chain=0
    if(hit.size)moves--
    while(hit.size){
      // A bonus requires four consecutive pieces, not two separate triples.
      const bonus=[...hit].some(k=>[1,6].some(d=>
        (d===1?k%6<=2:k<18)&&[1,2,3].every(n=>a[k]===a[k+d*n])))
      chain++
      friend.react(bonus?'bonus':chain>1?'combo':'match')
      if(bonus){moves++;tone(1175,.42)}
      hit.forEach(n=>board.children[n].classList.add('pop'))
      tone(800,.24);await wait(190);if(!alive)return
      score+=hit.size
      for(const index of hit)if(a[index]===0||a[index]===4)flowers++
      const falls=Array(36).fill(0)
      for(let col=0;col<6;col++){
        let write=30+col
        for(let k=write;k>=0;k-=6)if(!hit.has(k)){
          a[write]=a[k];falls[write]=(write-k)/6;write-=6
        }
        const fresh=(write-col)/6+1
        for(;write>=0;write-=6){a[write]=random();falls[write]=fresh}
      }
      draw()
      const duration=155+Math.max(...falls)*35
      if(!reduced)falls.forEach((rows,k)=>{
        if(!rows)return
        const rise=rows*(board.children[6].offsetTop-board.children[0].offsetTop)
        const el=board.children[k]
        const start=Math.min(rise,el.offsetTop)
        el.animate([{transform:'translateY(-'+start+'px)',opacity:rise>start?0:1},
          {transform:'translateY(0)',opacity:1,offset:.81},{transform:'translateY(-3px)',offset:.91},
          {transform:'none'}],{duration,easing:'ease-in'})
      })
      await wait(duration+40);if(!alive)return
      if(score>=48&&flowers>=12)return win()
      hit=runs(a)
    }
    if(moves===0){
      popup('Ходы закончились',map);petMood(false)
      line('Фишки '+Math.min(score,48)+'/48 · Цветы '+Math.min(flowers,12)+'/12')
      line('Ряд из четырёх и более фишек даёт дополнительный ход.')
      button('Ещё раз',()=>launch(1),'primary')
      return
    }
    if(!possible(a)){shuffle();draw()}
    locked=false; suggest()
  }
  board.onpointerdown=e=>{press=Number(e.target.dataset.i)}
  board.onpointerup=e=>{
    const j=Number(document.elementFromPoint(e.clientX,e.clientY)?.dataset.i)
    if(!locked&&Number.isInteger(press)&&Number.isInteger(j)){
      if(j!==press)selected=press
      pick(j)
    }
  }
  board.onclick=e=>{if(!e.detail)pick(Number(e.target.dataset.i))}
  function resize(){
    viewport(Math.round(360*innerWidth/innerHeight),360);landscape(0,false)
  }
  resize();window.addEventListener('resize',resize);shuffle();draw()
  return ()=>{alive=false;friend.stop();$('#hud').classList.remove('matchHud');clearTimeout(hint);window.removeEventListener('resize',resize);board.onpointerdown=board.onpointerup=board.onclick=null}
}
