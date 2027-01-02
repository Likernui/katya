'use strict'
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
function reveal(el){
  if(!reducedMotion())el.animate([{filter:'brightness(.28)'},{filter:'brightness(1)'}],{duration:420,easing:'ease-out'})
}
let inTransit=false
function travelFade(el,x,y,done){
  if(inTransit)return
  if(reducedMotion()){done();return}
  inTransit=true
  const curtain=$('#curtain')
  curtain.hidden=false
  const zoom=el.animate([{transform:'scale(1)'},{transform:'scale(1.7)'}],{duration:530,easing:'ease-in',fill:'forwards'})
  el.style.transformOrigin=x+'% '+y+'%'
  curtain.animate([{opacity:0},{opacity:1}],{duration:480,fill:'forwards'})
  setTimeout(()=>{
    zoom.cancel()
    inTransit=false
    done()
    curtain.animate([{opacity:1},{opacity:0}],{duration:380,fill:'forwards'}).onfinish=()=>{
      if(!inTransit)curtain.hidden=true
    }
  },490)
}
function quietPose(c,x,y,size,pose,dir=1){
  const frames=[
    [78,8,270,462,243,453],[480,8,268,462,633,453],[890,55,329,415,1027,453],
    [94,523,237,287,214,800],[464,595,302,210,617,790],[906,518,250,284,1021,792],
    [79,895,252,297,199,1174],[435,985,337,208,604,1176],[905,898,280,288,1041,1175]
  ]
  const [sx,sy,sw,sh,ax,ay]=frames[pose]
  const scale=size/(pose<3?439:360)
  c.save();c.translate(x,y);c.scale(dir*scale,scale)
  c.imageSmoothingQuality='high'
  spriteFrame(c,$('#idle'),sx,sy,sw,sh,sx-ax,sy-ay,sw,sh)
  c.restore()
}
const animalPose=()=>companion==='dog'?6:3
let attentionUntil=0,feeding=false
function petSound(){
  if(!sound||document.hidden||!window.AudioContext)return
  audio??=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  const cat=companion==='cat',base=audio.currentTime
  for(let n=0;n<(cat?1:2);n++){
    const start=base+n*.23, duration=cat?1.12:.17
    const osc=audio.createOscillator(),gain=audio.createGain()
    osc.type=cat?'triangle':'sine'
    osc.frequency.setValueAtTime(cat?90:340+n*32,start)
    osc.frequency.exponentialRampToValueAtTime(cat?65:155,start+duration)
    gain.gain.setValueAtTime(.0001,start)
    gain.gain.linearRampToValueAtTime(.068,start+.035)
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
    if(cat){
      const pulse=audio.createOscillator(),depth=audio.createGain()
      pulse.frequency.value=24;depth.gain.value=.028
      pulse.connect(depth);depth.connect(gain.gain);pulse.start(start);pulse.stop(start+.96)
    }
    osc.connect(gain);gain.connect(audio.destination);osc.start(start);osc.stop(start+duration)
  }
}
function interactPet(feed=false){
  if(inTransit||panel.open)return
  feeding=feed;attentionUntil=performance.now()+2400
  petSound()
  const pet=$('#buddy')
  const bounds=pet.getBoundingClientRect()
  for(let j=0;j<3;j++){
    const heart=icon('heart',18+j*3)
    heart.className='petLove'
    heart.style.left=(bounds.left+bounds.width/2-9)+'px'
    heart.style.top=(bounds.top+bounds.height*.15)+'px'
    document.body.append(heart)
    heart.animate([{opacity:1},{opacity:0,transform:'translate('+(j-1)*32+'px,-63px)'}],{duration:1050,delay:j*140,fill:'both'}).onfinish=()=>heart.remove()
  }
}
function petButtons(parent){
  const controls=document.createElement('div')
  controls.className='petControls'
  button('Погладить',()=>interactPet(),'touchPet',controls)
  button('Угостить',()=>interactPet(true),'feedPet',controls)
  parent.append(controls)
  return controls
}
function drawTreat(c,x,y,size){
  const r=size/14
  c.save();c.translate(x,y);c.scale(r,r)
  c.fillStyle='#653249';c.fillRect(-6,-4,12,4)
  c.fillStyle='#fa708c';c.fillRect(-5,-3,10,2)
  c.fillStyle='#edb158'
  for(let j=-4;j<5;j+=2)c.fillRect(j,-5-Math.abs(j%3)*.5,2,2)
  c.restore()
}
function roomPet(c,t){
  c.clearRect(0,0,290,240)
  const left=(attentionUntil-t)/1000
  if(left>0){
    quietPose(c,140,214,272,animalPose()+2,-1)

  }else if(left>-.95)quietPose(c,140,214,272,animalPose(),-1)
  else{
    quietPose(c,144,214,288,animalPose()+1,-1)
    c.fillStyle='#fff9dc';c.font='19px pix'
    for(let i=0;i<2;i++){
      const progress=(t*.00052+i*.5)%1
      c.globalAlpha=Math.sin(progress*Math.PI)
      c.fillText('z',218+progress*28,95-progress*72)
    }
    c.globalAlpha=1
  }
}
function personalLetter(){
  popup('Катя',()=>panel.close())
  const text=line(story.letter,'div')
  text.className='personalLetter'
  text.tabIndex=0
  button('В домик',()=>panel.close(),'letterDone')
  panel.scrollTop=0
  playerStore.katyaLetterSeen='1'
}
function enterRoom(){
  if(gifts.length<3)return
  stop();panel.close();attentionUntil=-2000
  $('#home').hidden=$('#valley').hidden=$('#play').hidden=$('#petals').hidden=true
  const room=$('#room'),scene=$('#interior')
  room.hidden=false
  valleyPosition=0
  $('#bag').textContent='☰';$('#bag').ariaLabel='Карта';$('#bag').onclick=map
  const snow=$('#snow')
  if(!snow.childElementCount)for(let i=0;i<73;i++){
    const dot=document.createElement('span')
    dot.style.cssText='left:'+seed(i)*96+'%;animation-duration:'+(3+seed(i+43)*5)+'s;animation-delay:-'+seed(i+72)*9+'s'
    snow.append(dot)
  }
  roomSecrets()
  for(const id of ['#cakeNote','#letter']){
    const trigger=$(id)
    trigger.hidden=!story.letter
    trigger.onclick=story.letter?personalLetter:null
    trigger.ariaLabel='Прочитать письмо'
  }
  $('#letter').textContent='Письмо'
  $('#hugFrame').onclick=()=>{
    popup('Встреча на закате',()=>panel.close())
    const image=document.createElement('canvas')
    image.width=302;image.height=311
    image.getContext('2d').drawImage($('#meeting'),782,943,302,311,0,0,302,311)
    image.className='framedHug';panel.append(image)
  }
  const sleeper=$('#sleeper')
  const effects=roomEffects(sleeper)
  const care=roomCare(sleeper)
  const c=sleeper.getContext('2d')

  function centre(){
    // Keep the ball and the whole TV in the initial portrait view.
    scene.scrollLeft=Math.max(0,($('#lounge').offsetWidth-scene.clientWidth)*2/3)
    care.position()
  }
  centre();window.addEventListener('resize',centre)
  let frame
  function loop(t){if(!effects.draw(c,t))care.draw(c,t);frame=requestAnimationFrame(loop)}
  loop(performance.now())
  reveal(room)
  if(story.letter&&!playerStore.katyaLetterSeen)personalLetter()
  const escape=e=>{if(!panel.open&&e.key==='Escape'&&!care.close())map()}
  window.addEventListener('keydown',escape)
  stop=()=>{
    cancelAnimationFrame(frame);care.destroy();effects.destroy();room.hidden=true
    window.removeEventListener('resize',centre);window.removeEventListener('keydown',escape)
  }
}
function ending(){
  stop();panel.close()
  $('#valley').hidden=$('#home').hidden=$('#play').hidden=$('#petals').hidden=true
  current=-1
  const end=$('#ending'),words=$('#lastWords')
  end.hidden=false;words.textContent='Конец'
  $('#bag').hidden=true
  reveal(end)
  let frame,startedAt=performance.now()
  const canvas=$('#call'),c=canvas.getContext('2d')
  function run(now){
    const t=(now-startedAt)/1000
    c.clearRect(0,0,450,180)
    if(t>1.8){
      words.textContent=t<3.6?'Подожди-ка…':story.wait
      const x=520-295*smooth((t-1.8)/1.42)
      if(t<3.22)petStride(c,x,165,143,t*12,-1)
      else petFrame(c,225,165,155,t>3.6?3:2)
    }
    if(t>5.5)return follow()
    frame=requestAnimationFrame(run)
  }
  const follow=()=>{
    valleyPosition=3;map(true)
  }
  end.onclick=follow
  stop=()=>{cancelAnimationFrame(frame);end.hidden=true;end.onclick=null;$('#bag').hidden=false}
  frame=requestAnimationFrame(run)
}
function paw(c,x,y,angle,size){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
  c.fillStyle='#885135'
  for(const [u,v,r] of [[0,2,3],[-4,-1,1.5],[-1,-3,1.5],[2,-3,1.5],[4,0,1.5]]){
    c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fill()
  }
  c.restore()
}
function butterfly(c,x,y,t,n){
  const flap=1+Math.abs(Math.sin(t*9+n))*5
  c.fillStyle=n%2?'#ff88cb':'#ffce46'
  for(const d of [-1,1]){
    c.fillRect(x+d,y-6,d*flap,6);c.fillRect(x+d,y,d*flap*.7,4)
  }
  c.fillStyle='#59254b';c.fillRect(x-1,y-3,2,7)
}
function valleyLife(){
  const canvas=$('#life'),c=canvas.getContext('2d')
  let tracks=[],lastX,lastY,last=0,scatter=[]
  return (view,now,kx,ky,px,py,moving)=>{
    if(reducedMotion()||now-last<32)return
    last=now
    const t=now/1000,tall=view===valleyViews.tall
    if(lastX===undefined||canvas.width!==view.width){
      canvas.width=view.width;canvas.height=view.height
      tracks=[];lastX=px;lastY=py
    }
    c.clearRect(0,0,view.width,view.height)
    if(moving&&Math.hypot(px-lastX,py-lastY)>32){
      tracks.push([lastX,lastY,Math.atan2(py-lastY,px-lastX)+Math.PI/2,t])
      lastX=px;lastY=py
    }
    tracks=tracks.filter(tr=>t-tr[3]<2.1)
    for(const [x,y,a,born] of tracks){
      c.globalAlpha=.52*(1-(t-born)/2.1);paw(c,x,y,a,1.7)
    }
    c.globalAlpha=1
    const falls=tall?[[635,686,65,112]]:[[868,128,58,118],[863,316,41,48]]
    for(const [x,y,w,h] of falls){
      for(let j=0;j<20;j++){
        const f=(t*1.25+seed(j))%1
        c.fillStyle='#cbffff90'
        c.fillRect(x+seed(j+14)*w-f*(tall?28:20),y+h*f,3,14)
        c.fillRect(x+seed(j+16)*w-(tall?27:18),y+h-17*Math.sin(f*3.14),5,4)
      }
    }
    for(let i=0;i<34;i++){
      const n=(seed(i+43)+t*.085)%1
      const x=tall?650-325*n+61*Math.sin(n*5):795+48*Math.cos(n*5)
      const y=tall?786+191*n:390+n*219
      if(tall?y>937:y>564)continue
      c.fillStyle='#dafffc98';c.fillRect(x+seed(i)*49,y,12,3)
    }
    const spots=tall?[[474,1408],[682,1180],[391,1050],[196,836],[553,595],[326,408],[665,385]]:[[292,803],[334,550],[432,413],[797,675],[1052,691],[1353,477],[1446,339]]
    spots.forEach(([x,y],i)=>{
      if(Math.hypot(kx-x,ky-y)<115&&t-(scatter[i]??-10)>4)scatter[i]=t
      const flight=Math.max(0,1-Math.abs(t-(scatter[i]??-10)-1.4)/1.4)
      for(let j=0;j<2;j++){
        const bx=x+Math.sin(t*1.4+i+j)*44+(j?1:-1)*flight*86
        const by=y-25+Math.cos(t*2+j)*18-flight*119
        c.save();c.translate(bx,by);c.scale(2,2)
        butterfly(c,0,0,t+j,i+j);c.restore()
      }
    })
  }
}
function garden(cam,floor,t,heroX){
  for(let i=0;i<18;i++){
    const x=i*113-cam
    if(x<-50||x>viewW+50)continue
    const away=Math.max(0,1-Math.abs(x-heroX)/92)
    butterfly(ctx,x+Math.sin(t*1.4+i)*14,floor-22-47*away+Math.sin(t*2+i)*6,t,i)
  }
}

// A tiny law office shared by the valley, the trail and the cottage.
function pixelProp(rows){
  const palette={x:'#371e36',b:'#853943',r:'#d93c41',p:'#ff8360',y:'#ffcb47',w:'#fff4ca',a:'#99e6dc',t:'#26899a',d:'#194365',c:'#b86b47',g:'#704034'}
  const canvas=document.createElement('canvas')
  canvas.width=Math.max(...rows.map(row=>row.length));canvas.height=rows.length
  const c=canvas.getContext('2d')
  rows.forEach((row,y)=>[...row].forEach((key,x)=>{
    if(palette[key]){c.fillStyle=palette[key];c.fillRect(x,y,1,1)}
  }))
  return canvas
}
function lawyer(who){
  const portrait=document.createElement('span')
  portrait.className='lawyer '+who
  portrait.setAttribute('role','img')
  portrait.ariaLabel=who==='kim'?'Ким Векслер':'Сол Гудман'
  return portrait
}
function lawSign(){
  const sign=document.createElement('span')
  sign.className='lawSign'
  sign.innerHTML='<small>Better Call</small><b>Saul!</b>'
  return sign
}
function phoneBooth(parent){
  const booth=button('',()=>{
    const close=()=>panel.close()
    popup('Алло, Катя?',close)
    panel.append(lawyer('saul'),lawSign())
    line('Катя, это Сол Гудман. Помнишь тот пенёк? Он подал на тебя в суд. Спокойно, у нас есть свидетель.')
    button('Приговор?',()=>{
      popup('Ким Векслер',close)
      panel.append(lawyer('kim'))
      line('Катя оправдана. По словам свидетеля, пенёк сам бросился под ноги. Джимми, где ты нашёл говорящую белку?')
      button('К карте',close,'primary')
    },'primary')
  },'booth',parent)
  booth.ariaLabel='Позвонить адвокату'
  booth.append(pixelProp([
    '....xxxxxx....','..xxprrrrbxx..','.xprrrrrrrrbx.',
    'xrrrrrrrrrrrbx','xryyyyyyyyyybx','xrywwxxxxwwybx','xrywxwxxwxwybx','xryyyyyyyyyybx',
    'xrrrrrrrrrrrbx','xbxxxxxxxxxxbx','xrxaaaxaataxbx','xrxwaaxaattxbx',
    'xrxaaaxattdxbx','xrxxxxxxxxxxbx','xrxaatxattdxbx','xrxattxttdwxbx',
    'xrxttdxttddxyx','xrxxxxxxxxxxyx','xrxttdxtdddxbx','xrxtddxtdddxbx',
    'xrxdddxddddxbx','xrxxxxxxxxxxbx','xrrrrrrrrrrrbx','xbrrrrrrrrrbbx','xxxxxxxxxxxxxx'
  ]))
}
function stumpAd(){
  const ad=line('','div')
  ad.className='stumpAd'
  ad.append(lawyer('saul'),'Пенёк виноват. Сол Гудман это докажет!')
}
function tvCommercial(){
  channelMusic('saul')
  const close=()=>panel.close()
  popup('Канал 505',close)
  const tuner=button('',blueChannel,'tuner')
  tuner.ariaLabel='Переключить на канал 99,1'
  tuner.append(blueCrystal(),'99,1 ▸')
  const screen=line('','div')
  screen.className='commercial'
  const stage=document.createElement('div')
  stage.className='adStage'
  const host=lawyer('saul')
  const prop=document.createElement('span')
  prop.className='adProp'
  stage.append(host,prop)
  screen.append(stage)
  tuneScreen(screen)
  const copy=document.createElement('div')
  screen.append(copy)
  const slogan=document.createElement('strong')
  copy.append(lawSign(),slogan)
  const spots=['Пенёк подставил ножку?','Свидетель — твой питомец!','Лучше звоните Солу!']
  let i=0
  function cut(){
    slogan.textContent=spots[i]
    prop.replaceChildren()
    if(i===0)prop.append(icon('stump',48))
    if(i===1)prop.append(petIcon(companion,1))
    if(reducedMotion())return
    const frames=['translateY(14px) scale(.8)','translateY(-3px) scale(1.05)','none']
    slogan.animate(frames.map(transform=>({transform})),330)
    prop.animate([{transform:'scale(0) rotate(-35deg)'},{transform:'scale(1.2) rotate(9deg)'},{transform:'none'}],{duration:380,delay:260,fill:'backwards'})
    if(i===2)copy.firstChild.animate([{transform:'rotate(-5deg)'},{transform:'rotate(4deg) scale(1.14)'},{transform:'rotate(-5deg)'}],430)
  }
  cut()
  line('Сол Гудман • Альбукерке, Нью-Мексико')
  button('Выключить',close,'primary')
  function next(){
    if(!panel.open||!screen.isConnected)return
    i=(i+1)%spots.length
    cut()
    setTimeout(next,2200)
  }
  setTimeout(next,2200)
}
function inspectCup(){
  popup('Надпись на кружке',()=>panel.close())
  const keepsake=line('','div')
  keepsake.className='keepsake'
  const cup=line('World’s\n2nd Best\nLawyer','div')
  cup.className='lawCup'
  keepsake.append(lawyer('kim'),cup)
  line('На донышке мелким почерком выведено «Джимми, ты знаешь, кто на первом месте. Ким Векслер».')
}
// 96 × 136 pixel sprite. The live screen sits over the inset in the wooden case.
function tvConsole(){
  const canvas=document.createElement('canvas')
  canvas.width=96;canvas.height=136
  canvas.setAttribute('aria-hidden','true')
  const c=canvas.getContext('2d')
  const ink='#210e1c',dark='#40141b',wood='#833020',rim='#d8622c',light='#ffa84c',gold='#ffd16a'
  function rect(x,y,w,h,color){
    c.fillStyle=color
    c.fillRect(x,y,w,h)
  }
  function bevel(x,y,w,h,color){
    rect(x+2,y,w-4,h,color)
    rect(x+1,y+1,w-2,h-2,color)
    rect(x,y+2,w,h-4,color)
  }
  function walnut(x,y,w,h){
    const g=c.createLinearGradient(x,y,x+w,y)
    g.addColorStop(0,'#5d201c');g.addColorStop(.42,'#903122');g.addColorStop(1,'#b64721')
    rect(x,y,w,h,g)
    for(let i=0;i<h*2;i++){
      const len=2+i%8
      rect(x+(17*i+3*i*i)%(w-len),y+(i*7+Math.floor(i/4))%h,len,1,i%3?'#3e071826':'#ffb55433')
    }
    rect(x,y,w,1,rim);rect(x+w-1,y,1,h,rim)
    rect(x,y+h-1,w,1,dark)
  }
  // Contact shadows, turned feet and lower trim.
  for(let i=0;i<8;i++)rect(i*2,121+i,96-i*4,15-2*i,'#1b06152b')
  for(const x of [9,76]){
    bevel(x,116,11,15,ink)
    walnut(x+2,119,7,10)
    rect(x+3,122,5,5,dark);rect(x+5,122,2,4,wood)
    rect(x+1,120,9,1,rim);rect(x+2,127,7,1,rim)
  }
  rect(6,87,84,31,ink)
  walnut(8,89,80,26)
  rect(6,115,84,4,dark);rect(6,115,84,1,rim)
  rect(7,118,82,2,ink)
  // Recessed drawer with brass pull.
  rect(11,92,34,21,dark);walnut(12,93,32,19)
  rect(14,95,28,14,dark);walnut(15,96,26,12)
  rect(22,102,12,4,dark);rect(22,101,12,3,ink)
  rect(23,102,10,1,light)
  for(const x of [20,32]){
    bevel(x,99,4,5,dark);rect(x+1,99,3,3,'#b45115')
    rect(x+1,99,2,2,gold);rect(x+2,99,1,1,'#fffada')
  }
  // Video shelf.
  rect(47,92,38,21,ink);rect(48,112,37,1,rim)
  for(const [x,y,tint] of [[51,106,'#bf4044'],[53,100,'#347289']]){
    rect(x,y,27,6,'#31202a');rect(x,y,27,1,'#755057')
    rect(x+2,y+2,4,3,tint);rect(x+7,y+2,15,3,'#ffdea3')
    rect(x+9,y+3,7,1,'#9b6150');rect(x+24,y+2,1,3,'#916354')
  }
  // Tabletop seen slightly from above.
  for(let i=0;i<9;i++){
    rect(10-i,77+i,76+i*2,2,ink)
    rect(12-i,77+i,72+i*2,1,i%3===0?rim:wood)
  }
  rect(2,85,92,7,ink);walnut(3,86,90,4)
  rect(3,85,90,1,light);rect(70,85,21,1,gold)
  rect(12,79,72,4,dark)
  for(const x of [16,70]){rect(x,77,10,6,ink);rect(x+2,79,6,2,wood)}
  // Telescoping aerials.
  for(const dir of [-1,1]){
    for(let i=0;i<23;i++){
      const x=47+dir*i
      rect(x,24-i,3,3,ink)
    }
    for(let i=0;i<23;i++){
      rect(48+dir*i,25-i,1,1,'#eda766')
    }
    bevel(46+dir*22,1,5,5,ink);rect(47+dir*22,2,2,2,gold)
  }
  bevel(39,21,18,8,ink);rect(43,22,10,1,rim)
  // CRT, bezel, tuning dials and speaker grille.
  bevel(12,25,72,54,ink)
  bevel(13,26,70,51,wood)
  walnut(14,27,68,49)
  rect(16,26,64,1,light);rect(65,26,14,1,gold)
  rect(82,29,1,44,rim)
  bevel(15,29,52,45,ink)
  bevel(16,30,50,43,'#553033')
  rect(69,29,11,45,ink);rect(70,30,9,43,dark)
  for(const y of [31,43]){
    bevel(70,y,9,10,ink);bevel(70,y,9,8,'#be6c36')
    rect(72,y,5,1,gold);bevel(71,y+1,7,6,'#47242b')
    for(let i=0;i<4;i++)rect(72+i,y+(y===31?5-i:2+i),2,1,'#ffe197')
  }
  rect(73,55,3,2,'#ff641c');rect(74,55,1,1,'#fffbb0')
  for(let y=60;y<72;y+=2){
    rect(71,y,7,1,ink);rect(71,y+1,7,1,'#a04726')
  }
  return canvas
}
function roomSecrets(){
  const tv=$('#television')
  const mini=lawSign()
  mini.append(lawyer('saul'),blueCrystal())
  tv.replaceChildren(tvConsole(),mini)
  tv.onclick=tvCommercial
  $('#coffee').onclick=inspectCup
}

function blueCrystal(){
  const crystal=pixelProp([
    '.......xx.......',
    '......xwax......',
    '.....xwwaax.....',
    '....xwwwatx..xx.',
    'xx..xwaattx.xwax',
    'xwx.xwaattxxwatx',
    'xwaxxaatttxwaatx',
    '.xwaxaatdtxaatdx',
    '.xwaaxatddxattx.',
    '..xaatxtdxattdx.',
    '..xtttxtdxatdx..',
    '...xdtddddddx...',
    '....xxxxxxxx....'
  ])
  crystal.className='blueCrystal'
  return crystal
}
// Channel 99.1 — animated on a 480 x 270 stage, in seconds.
function blueChannel(){
  popup('Канал 99,1',()=>panel.close())
  const tv=line('','div')
  tv.className='blueTV'
  const screen=document.createElement('canvas')
  screen.width=480;screen.height=270
  screen.ariaLabel='Майк везёт Джесси и Уолтера в пустыню Нью-Мексико.'
  const stage=document.createElement('div')
  stage.className='tvFilm'
  stage.append(screen)
  const speaker=document.createElement('strong'),speech=document.createElement('div')
  speech.className='tvCaption'
  speech.setAttribute('aria-live','polite')
  const progress=document.createElement('progress')
  progress.max=16.3;progress.ariaLabel='Время просмотра'
  tv.append(stage,progress,speaker,speech)
  const controls=line('','div')
  controls.className='tvControls'
  const play=button('Пауза',toggle,'primary',controls)
  button('Канал 505',()=>{finish();tvCommercial()},'',controls)
  const captions=[
    [0,'НЬЮ-МЕКСИКО','В 30 милях от Альбукерке'],
    [4.08,'Майк Эрмантраут','Дальше пешком.'],
    [5.9,'',''],
    [12.88,'Уолтер Уайт',''],
    [13.8,'Уолтер Уайт','Say my name.'],
    [16.1,'Уолтер Уайт','Say my name.']
  ]
  const render=desertFilm(screen)
  const still=reducedMotion()
  let t=0,last=0,frame=0,paused=still,previous=-1,closed=false
  channelMusic('breaking-bad',paused)
  function finish(){
    if(closed)return
    closed=true;cancelAnimationFrame(frame)
    if(tvTrack?.id==='breaking-bad')channelMusic(null)
    panel.removeEventListener('close',finish)
    document.removeEventListener('visibilitychange',visibility)
  }
  function visibility(){last=0}
  function paint(){
    const n=captions.findLastIndex(row=>row[0]<=t)
    if(n!==previous){
      previous=n
      speaker.textContent=captions[n][1]
      speech.textContent=captions[n][2]
    }
    progress.value=t
    render(t)
    play.textContent=t>=16.3?'Ещё раз':paused?'Смотреть':'Пауза'
  }
  function animate(now){
    if(!panel.open||!tv.isConnected)return finish()
    if(!last)last=now
    if(now-last>=1000/30){
      t=Math.min(16.3,t+Math.min(.1,(now-last)/1000))
      last=now;paint()
      if(t>=16.3&&tvTrack){tvPaused=true;music()}
    }
    if(t<16.3)frame=requestAnimationFrame(animate)
  }
  function toggle(){
    if(t>=16.3){t=0;paused=false;channelMusic('breaking-bad')}
    else{
      paused=!paused
      if(tvTrack){tvPaused=paused;music()}
    }
    cancelAnimationFrame(frame);last=0;paint()
    if(!paused)frame=requestAnimationFrame(animate)
  }
  document.addEventListener('visibilitychange',visibility)
  panel.addEventListener('close',finish)
  play.disabled=true
  play.textContent='Загрузка…'
  Promise.all([loadPicture($('#yard-west')),loadPicture($('#desert'))]).then(()=>{
    if(closed||!tv.isConnected)return
    play.disabled=false
    t=still?.9:0
    paint();tuneScreen(stage)
    if(!paused)frame=requestAnimationFrame(animate)
  }).catch(()=>{
    if(closed||!tv.isConnected)return
    finish();play.disabled=false;play.textContent='Повторить';play.onclick=blueChannel
    speech.textContent='Не удалось загрузить сцену'
  })
}

// The TV uses the same three heads as the courtyard. All joint positions
// are in actor-local units with the origin at the belt buckle.
function desertFilm(canvas){
  const c=canvas.getContext('2d')
  const sheet=$('#yard-west'),panorama=$('#desert')
  const ink='#1c1020',gold='#ffd483',tan='#c47544',sand='#e9a95c'
  const {sin,cos,PI:pi}=Math
  let t
  const ramp=(a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a)))
  function ease(a,b){const u=ramp(a,b);return u*u*(3-2*u)}
  function at(x,y,k,angle,fn){
    c.save();c.translate(x,y);c.rotate(angle);c.scale(k,k);fn();c.restore()
  }
  function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function poly(color,...xy){
    c.beginPath();c.moveTo(...xy.slice(0,2))
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.closePath();c.fillStyle=color;c.fill()
  }
  function line(color,w,...xy){
    c.lineJoin='round';c.lineCap='round';c.strokeStyle=color;c.lineWidth=w
    c.beginPath();c.moveTo(...xy.slice(0,2))
    for(let i=2;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1])
    c.stroke()
  }
  function oval(color,x,y,w,h){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*pi);c.fill()
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color);g.addColorStop(1,'#ffb04000')
    box(g,x-r,y-r,2*r,2*r)
  }
  function landscape(distance,road=true){
    c.imageSmoothingEnabled=true
    // Separate road, near scrub and distant mesas for the tracking shot.
    const w=panorama.naturalWidth,h=panorama.naturalHeight
    const sx=(f)=>((distance*f)%480+480)%480
    c.drawImage(panorama,w*(.235+.000026*distance),0,w*.765-w*.000026*distance,h*.64,0,0,480,172)
    for(const [top,bottom,rate] of [[.64,.79,.24],[.79,1,1]]){
      const offset=sx(rate)
      for(const x of [-offset,480-offset])
        c.drawImage(panorama,0,h*top,w,h*(bottom-top),x,Math.floor(top*268),481,Math.ceil((bottom-top)*268)+3)
    }
    if(!road){
      c.drawImage(panorama,0,h*.748,w,h*.038,0,210,480,60)
      box('#ab582e55',0,210,480,60)
      for(let i=0;i<120;i++)box('#582d29a6',seed(i)*480,210+seed(i+132)*60,2+seed(i+5)*9,1.5)
    }else{
      for(let i=0;i<5;i++)box('#ffde985e',i*150-distance%150,251,61,3)
    }
    c.imageSmoothingEnabled=false
  }
  const coats=[
    ['#30202b','#4a383a','#665046','#977159','#e2a56d'],
    ['#302034','#4a354e','#614861','#866980','#dc9680'],
    ['#1b1524','#2e2333','#403143','#63495a','#c07d6b']
  ]
  const pants=[['#64392e','#a66942','#df9e60'],['#292237','#464360','#776c87'],['#221929','#40303b','#5e4952']]
  // Match each head to the base of its neck, not the tip of its chin.
  // Lower mask edges follow the jaw line; collars stay attached to the torso.
  const heads=[
    [594,150,.52,[515,10,676,10,676,84,653,95,638,118,630,126,629,140,624,151,616,154,600,154,589,144,577,140,566,130,563,116,540,110,515,80]],
    [172,559,.49,[107,425,247,425,245,519,225,539,223,553,214,561,190,561,169,553,156,543,139,539,122,526]],
    [151,961,.55,[95,839,226,839,224,920,197,942,196,958,190,965,169,965,153,957,138,947,133,935,114,931,96,916]],
    [187,156,.52,[117,8,280,8,280,84,254,102,243,125,236,133,231,154,224,162,200,163,188,153,173,146,163,134,160,119,143,118,117,81]],
    [989,145,.51,[908,5,1074,5,1074,73,1047,79,1040,107,1040,137,1033,145,1003,146,981,141,970,129,951,116,910,96]],
    [616,584,.49,[555,442,700,442,699,558,678,582,664,586,642,583,620,573,609,562,591,557,572,541,562,519,561,499]],
    [610,1001,.53,[570,872,698,872,697,982,658,1010,635,1010,617,1000,603,992,594,977,575,965]]
  ]
  function neckline(id,flip,tilt){
    const jesse=id===1,mike=id===2
    const base=jesse?-46:-49
    const jacket=coats[id]
    c.save()
    if(flip)c.scale(-1,1)
    // Raised back of the jacket, behind the shaded neck and the lower jaw.
    poly(ink,-27,-51,-20,-63,-14,-69,11,-66,22,-58,27,-47,13,-44,8,-51,-9,-51,-14,-43)
    poly(jacket[2],-24,-52,-18,-63,-11,-67,12,-63,22,-53,8,-51,-11,-48)
    poly(ink,-13,-74,10,-75,10,base-3,3,base+3,-6,base+1,-13,base-6)
    poly(mike?'#b8624a':'#c96d4a',-11,-72,8,-71,8,base-4,2,base+1,-6,base-1,-11,base-7)
    poly(mike?'#dd9567':'#f3a268',-10,-65,-6,-64,-3,base-4,3,base,-4,base-1,-10,base-6)
    // Jaw casts a diagonal shadow that follows the turn of the head.
    poly('#72333a',-11,-72,10,-71,10,base-3,4,base-2,0,-55+tilt*7,-8,-60+tilt*5,-11,-65)
    poly('#492233',-11,-69,11,-69,10,-54,2,-56,-8,-62)
    if(jesse){
      line(ink,6,-14,-55,-10,-48,-4,-44,4,-43,12,-49,14,-54)
      line('#c57a2f',5,-14,-54,-9,-47,-3,-44,5,-44,12,-49,14,-54)
      line('#ffd766',2,-12,-50,-6,-45,3,-44,9,-47)
    }else{
      const cloth=mike?['#403341','#796b77','#aba0a1']:['#33311d','#64602f','#9a9350']
      for(let j=0;j<2;j++){
        c.save();if(j)c.scale(-1,1)
        poly(ink,0,-48,11,-58,14,-52,10,-40,4,-45,1,-42)
        poly(cloth[1],2,-48,11,-56,12,-51,9,-44,6,-47)
        line(cloth[2],1.3,3,-48,10,-53,10,-50)
        line(cloth[0],1.4,6,-43,7,-10)
        c.restore()
      }
      poly(cloth[1],-7,-42,-1,-47,6,-42,7,-38,-7,-38)
      line(cloth[0],1.2,-4,-43,-4,-10)
      line(ink,1.3,1,-46,1,-7)
      for(let j=0;j<4;j++)box(cloth[2],2,-41+10*j,1.6,1.6)
    }
    for(const s of [-1,1]){
      c.save();c.scale(s,1)
      if(jesse){
        line(ink,10,21,-49,22,-56,16,-61,13,-54,9,-42)
        line(jacket[2],7,21,-49,22,-56,16,-61,13,-54,9,-42)
        line(jacket[3],2,23,-54,17,-59,13,-51)
        line('#f8dfaf',1.5,10,-41,11,-30)
      }else{
        poly(ink,12,-66,20,-60,24,-48,17,-49,12,-33,8,-43)
        poly(jacket[2],14,-63,19,-58,22,-51,16,-52,12,-40,11,-46)
        line(jacket[3],1.8,15,-62,21,-51,16,-53,12,-42)
        line(jacket[4],1,16,-60,19,-55)
      }
      c.restore()
    }
    c.restore()
  }
  function head(id,pose,tilt,voice,flip){

    const frame=id===0?(pose===1?3:pose===2?4:0):pose===1?id+4:id
    const [ox,oy,k,clip]=heads[frame]
    at(0,id===1?-55:-57,1,tilt,()=>{
      if(flip)c.scale(-1,1)
      c.scale(k,k);c.translate(-ox,-oy)
      const xs=clip.filter((_,i)=>!(i%2)),ys=clip.filter((_,i)=>i%2)
      const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y
      c.beginPath();c.moveTo(clip[0],clip[1])
      for(let i=2;i<clip.length;i+=2)c.lineTo(clip[i],clip[i+1])
      c.closePath();c.clip()
      c.drawImage(sheet,x,y,w,h,x,y,w,h)
      if(frame===2&&t>4.18&&t<5.32){
        const open=Math.max(0,sin((t-4.18)*17))
        oval('#38202a',181,945,9,1+open*3)
        box('#d28c73',176,946+open*3,11,1.8)
      }
      if(frame===0){
        if(voice>0){
          oval('#271521',616,136,9,voice*5)
          box('#ce8168',609,135+voice*4,13,2)
          if(voice>.55)box('#e9c399',610,133,12,2)
        }
        if(t>12.85&&t<12.97){
          for(const ex of [588,623])line('#4a2632',4,ex,103,ex+13,104)
        }
        const glint=ramp(13.13,13.64)
        if(glint>0&&glint<1){
          const xx=585+glint*62
          line('#fff0b889',4,xx,95,xx-6,109)
        }
      }
    })
  }
  function limb(colors,width,x,y,u,v,a,b){
    const [dark,mid,bright,rim]=colors
    line(ink,width+3,x,y,u,v,a,b)
    line(dark,width,x,y,u,v,a,b)
    line(mid,width*.77,x-1,y-1,u-2,v-1,a-1,b-1)
    line(bright,width*.32,x-3,y-3,u-4,v-3,a-3,b-3)
    line(rim||bright,1.5,x-6,y-3,u-7,v-2)
    line(dark,2,u-5,v+2,u+2,v-2)
  }
  function hand(x,y,side){
    at(x,y,1,0,()=>{
      c.scale(side,1)
      poly(ink,-8,-4,-4,-9,4,-9,10,-3,8,7,3,10,-6,7)
      poly('#bb5f47',-6,-4,-3,-7,4,-6,8,-2,6,6,2,7,-5,4)
      box('#f3a965',-4,-6,9,9)
      box('#ffce8b',-5,-5,4,6)
      for(let n=0;n<3;n++)box('#874038',n*3-2,2,1.4,4)
      line('#f4975e',4,-6,1,-1,-3,2,-2)
    })
  }
  function actor(id,x,y,k,o={}){
    const {walk=0,phase=0,face=1,lean=0,tilt=0,pose=0,voice=0,tip=0,seat=0,drive=0}=o
    const coat=coats[id],leg=pants[id],bob=walk*4*Math.abs(sin(phase))+.7*sin(3*t+id)
    const hip=y-k*(76+bob-35*seat)
    at(x,hip,k,0,()=>{
      if(!drive){
        for(const s of [-1,1]){
          const stride=s*sin(phase)*walk
          const lift=Math.max(0,s*cos(phase))*walk
          let ankle=s*14+stride*12+seat*24
          let foot=68+bob-lift*17-seat*35
          if(o.feet){
            const planted=o.feet(s)
            ankle=(planted.x-x)/k
            foot=(planted.y-hip)/k-8
          }
          limb(leg,20,s*10,0,s*13+stride*4+lift*13+seat*35,34-seat*30,ankle,foot)
          at(ankle,foot,1,-.28*lift,()=>{
            c.scale(s,1)
            poly(ink,-10,-3,7,-4,20,2,20,10,-11,10)
            box(id===1?'#cec2b2':'#4c2929',-8,0,24,7)
            box(id===1?'#ffeed0':'#98634a',-8,4,25,2)
          })
        }
      }
      at(0,0,1,lean,()=>{
        poly(ink,-28,-55,-12,-67,12,-67,28,-55,23,9,-23,9)
        box(id===1?'#e4a126':id===0?'#687031':'#6d6467',-15,-59,30,58)
        if(id===1){
          for(const s of [-1,1])line('#ffd482',1.8,s*10,-46,s*11,-29)
          poly('#6a3933',-10,-33,0,-29,11,-35,7,-21,-8,-21)
          box('#ffdb65',-4,-29,8,4)
        }else for(let j=0;j<4;j++)box('#2c1d26',1,-46+j*11,2,3)
        box(ink,-17,-3,34,8);box('#c89962',-5,-2,11,6);box(ink,-3,-1,7,3)
        for(const s of [-1,1]){
          c.save();c.scale(s,1)
          poly(coat[0],12,-61,27,-54,23,7,10,7,8,-39)
          poly(coat[2],13,-52,23,-50,20,-8,13,-4)
          poly(coat[3],12,-63,21,-45,15,-46,10,-33,6,-51)
          line(coat[4],1.6,10,-60,19,-47)
          line(coat[1],3,14,-16,21,-21)
          line(ink,1,13,-13,22,-18)
          line(coat[3],2,10,-4,20,-7)
          line(coat[0],2,13,-28,20,-32)
          line(coat[0],1,13,-25,19,-28)
          c.restore()
        }
        neckline(id,face<0,tilt)
        head(id,pose,tilt,voice,face<0)
        for(const s of [-1,1]){
          const swing=s*sin(phase)*walk
          let ex=s*(31+3*walk),ey=-25+6*swing,hx=s*(27+2*walk)-15*swing,hy=0-18*Math.abs(swing)
          if(seat){ex+=12;ey-=6;hx+=30;hy-=12}
          if(drive){
            const a=s*1.14+.26*sin(t*4)
            ex=s*41;ey=-22;hx=sin(a)*35;hy=-21-cos(a)*35
          }
          if(s===-1&&tip>0){
            // Two joint arm, with a pause as the hand meets the hat brim.
            const rise=sin(tip*pi)
            ex-=20*rise+16*tip;ey-=50*tip
            hx-=21*rise+1*tip;hy-=98*tip
          }
          limb(coat,16,s*23,-48,ex,ey,hx,hy)
          hand(hx,hy,s)
        }
      })
    })
  }
  function dust(x,y,size,phase){
    for(let i=0;i<60;i++){
      const u=(phase*.85+seed(i+8))%1
      const r=seed(i+4)
      c.globalAlpha=(1-u)*.28
      oval(i%3?'#ffc069':'#bf6032',x-u*size*(.6+r),y-size*(u*r*.32+.03*sin(i)),size*(.04+u*.16),size*(.01+.085*u))
    }
    c.globalAlpha=1
  }
  function wheel(x,y,roll){
    at(x,y,1,roll,()=>{
      for(const [color,r] of [[ink,25],['#312631',22],['#0c0b10',19],['#b28a66',14],['#47404a',12]]){
        oval(color,0,0,r,r)
      }
      for(let j=0;j<8;j++){
        c.rotate(pi/4);box('#b2a292',-1,4,3,7);box('#473744',-3,20,5,2)
      }
      oval('#d1b188',0,0,5,5)
    })
  }
  // Passenger side. Door pivots about the front hinge, with a lowered window.
  function sedan(x,y,k,travel,door,braking,passenger){
    at(x,y,k,0,()=>{
      oval('#1d0f18b0',-12,-1,167,10)
      wheel(-103,-24,travel/25);wheel(104,-24,travel/25)
      const bounce=braking?0:1.4*sin(travel*.059)
      at(0,bounce,1,braking?.012*sin(t*16)*(1-ease(7.7,8.2)):0,()=>{
        poly(ink,-158,-23,-156,-67,-101,-71,-66,-104,24,-104,77,-73,155,-64,162,-26,132,-20,127,-41,113,-51,98,-51,85,-45,74,-22,-73,-20,-78,-44,-104,-53,-126,-43,-133,-20)
        poly('#5a4a46',-152,-38,-152,-62,-98,-68,-63,-100,24,-100,74,-70,153,-61,155,-37,134,-32,122,-52,101,-56,78,-46,72,-30,-70,-30,-78,-49,-105,-57,-131,-45,-135,-33)
        poly('#161727',-96,-69,-59,-97,22,-97,67,-69)
        poly('#846359',-84,-73,-55,-94,-21,-94,-22,-73)
        poly('#76564b',-16,-73,-15,-94,18,-94,55,-73)
        for(const [px,py] of [[-50,-82],[12,-81]]){
          if(t>10||(!passenger&&px>0))continue
          oval(ink,px,py,8,10);oval(ink,px-2,py+13,13,9)
        }
        if(passenger)box(ink,-1,-89,26,3)
        line('#f4bb72',2,-153,-65,-100,-69,-64,-102,21,-102,73,-71,153,-63)
        line('#c18556',2,-149,-58,150,-57)
        line(ink,3,-73,-37,70,-37)
        line('#99857a',2,-74,-33,71,-33)
        box(ink,-67,-65,15,4);box('#ddd0aa',-66,-65,12,2)
        box('#302534',-94,-62,3,12)
        box('#302534',-93,-61,11,8)
        line('#f1a665',1,-93,-60,-84,-60)
        poly('#774c41',70,-68,112,-63,150,-61,75,-61)
        poly('#ffdf9a4f',-55,-94,-41,-94,-56,-73,-71,-73)
        poly('#ffdf9a4f',4,-94,17,-94,3,-73,-10,-73)
        box('#d7ba88',140,-60,17,11);box('#fff7b5',147,-59,9,7)
        box(braking?'#ff4024':'#9d2533',-155,-61,9,15)
        if(braking)glow(-154,-55,31,'#ff4014af')
        glow(155,-56,25,'#ffc05685')
        for(const xx of [-159,135])box('#a2998a',xx,-34,27,6)
        if(door>0)box('#241723',-18,-71,87,42)
        const w=87*cos(door*1.35)
        const edge=69-w,dy=door*24
        poly(ink,69,-70,edge,-70+dy,edge,-25+dy,69,-26)
        poly('#58474b',66,-67,edge+3,-67+dy,edge+3,-30+dy,66,-30)
        line('#f7bb74',2,edge,-68+dy,69,-68)
        line('#a89881',2,edge,-34+dy,69,-34)
        box(ink,edge+5,-62+dy,Math.min(w*.5,12),4)
      })
    })
  }
  function roadside(d){
    for(let i=0;i<6;i++){
      const x=490+i*250-(d*.53)%1500
      box('#4d3030',x,51,5,155);box('#dda566',x+4,52,1,131)
      box('#482b2b',x-24,67,53,4)
      for(const y of [65,71]){
        c.strokeStyle='#422627';c.lineWidth=1;c.beginPath();c.moveTo(x,y)
        c.quadraticCurveTo(x-125,y+39,x-250,y);c.stroke()
      }
    }
  }
  function cabin(){
    const sway=sin(t*12)
    landscape(t*164)
    at(0,sway,1,0,()=>{
      box(ink,0,0,480,23)
      box('#5a3730',0,19,480,3)
      for(const x of [98,379]){
        oval('#271926',x,152,77,104)
        box('#44313a',x-52,65,108,130)
      }
      const turn=ease(3.76,4.4)-ease(5.1,5.6)
      const jx=227+turn*22
      actor(1,jx,312+sway,1.25,{face:t<4.2?-1:1,pose:turn>.5?1:0,lean:.1*turn,tilt:.14*turn,drive:0})
      actor(0,97,380,1.64,{pose:t<4.9?1:0,tilt:-.14*ease(4.5,5.2)})
      actor(2,376,375,1.72,{face:-1,pose:t<4.15?1:0,drive:1,tilt:.08*sin(4*t)})
      // The visible upper arc of the wheel passes under both thumbs.
      const wx=376,wy=375-1.72*97
      c.strokeStyle='#161119';c.lineWidth=12;c.beginPath();c.arc(wx,wy,60,pi,2*pi);c.stroke()
      for(const s of [-1,1]){
        const a=s*1.14+.26*sin(t*4)
        at(wx+sin(a)*60,wy-cos(a)*60,1.74,0,()=>hand(0,0,s))
      }
      poly('#191624',0,207,480,210,480,280,0,280)
      poly('#493534',0,218,480,218,480,260,0,255)
      line('#f6b971',3,0,222,480,222)
      for(const s of [-1,1])line(ink,8,240+s*159,221,240+s*4,208)
      line(ink,7,240,0,240,31);box(ink,192,21,96,23);box('#76513d',196,25,87,14)
      line('#b5926d',2,197,26,280,26)
      const x=600-((t-3.4)*420)%860
      poly('#00081957',x,22,x+48,22,x-66,217,x-119,217)
      poly('#ffcb6e28',0,45,380,0,411,0,0,70)
    })
  }
  function walk(id,x,y,k,start,end){
    const u=ease(start,end),phase=pi*4*u
    const dx=id===1?-31:48,px=x+u*dx,py=y+u*32
    function feet(s){
      // Each foot holds its ground until its own swing starts.
      const offset=s>0?0:1
      const step=4*u
      const a=2*Math.floor((step-offset)/2)+offset
      const v=Math.min(1,step-a),lift=sin(pi*v)
      const w=Math.min(4,Math.max(0,a+1))/4
      const h=Math.min(4,Math.max(0,a-1))/4
      const p=h+(w-h)*v*v*(3-2*v)
      return {x:x+dx*p+s*14*k*(.82+.18*p),y:y+32*p-13*lift*k}
    }
    oval('#34122488',px-14,py,44*k,7*k)
    actor(id,px,py,k*(.82+.18*u),{feet,walk:sin(u*pi),phase,lean:.05*sin(phase),pose:id===0&&u<.6?1:0,face:id===1?-1:1,tilt:-.11*sin(u*pi)})
  }
  function say(){
    // Open vowels separated by closures for the two M sounds.
    let open=0
    for(const [a,b] of [[13.84,14.18],[14.41,14.67],[14.87,15.38]]){
      const f=ramp(a,b)
      open=Math.max(open,sin(f*pi))
    }
    return open
  }
  return time=>{
    t=time
    c.save()
    if(t<3.5){
      const d=t*305
      landscape(d);roadside(d)
      const x=-130+333*ease(-.25,2.1)+85*ease(1.95,3.8)
      const k=.74+.25*ease(0,3.5)
      sedan(x,232,k,d,0,false,true)
      dust(x-104*k,226,88,t)
      for(let j=0;j<6;j++){
        const sx=580+j*149-d*1.5%894
        for(let i=-3;i<=3;i++)line('#2a1c24',4,sx,275,sx+i*6,258+8*sin(i*7+j))
      }
    }else if(t<5.9){
      cabin()
    }else if(t<10.15){
      const u=ramp(5.9,7.88),d=1-(1-u)**2
      const x=-148+383*d,k=1.16
      const door=ease(8,8.45)-ease(9.63,10.05)
      landscape(900+66*d)
      sedan(x,221,k,950+d*336,door,t<8.19,t<8.46)
      if(t<8.83)dust(x-113,214,105*(1-ease(7.75,8.83)),t)
      if(t>8.38){
        const rise=ease(8.38,9.24)
        const step=ease(9.16,10.12)
        const px=x+18+step*26,py=222+rise*15+step*16
        oval('#120d1a96',px,py,47,6)
        c.save()
        c.beginPath();c.rect(0,0,480,216+51*rise);c.clip()
        actor(0,px,py,.66+.35*rise,{seat:1-rise,pose:rise<.7?1:0,tilt:-.09,lean:.32*(1-rise),phase:step*2*pi,walk:sin(step*pi)})
        c.restore()
      }
    }else if(t<12.88){
      landscape(690,false)
      sedan(93,187,.68,0,0,false,false)
      walk(2,60,177,.79,10.2,12.38)
      walk(1,391,179,.78,10.55,12.72)
      walk(0,183,213,1.05,10.15,12.65)
    }else{
      landscape(960,false)
      const tip=ease(12.88,13.4)-ease(13.69,14.14)
      const focus=ease(12.9,15.85)
      actor(2,37,262,.9,{face:1,tilt:.08})
      actor(1,435,266,.94,{face:-1,tilt:-.12})
      actor(0,219,12+215*(2.14+.62*focus),2.14+.62*focus,{pose:t<13.36?1:0,tilt:.03-.12*ease(13.29,13.84),tip,voice:say()})
    }
    const grain=c.createLinearGradient(0,0,0,270)
    grain.addColorStop(0,'#000d212a');grain.addColorStop(.6,'#ffbc490d');grain.addColorStop(1,'#29132f59')
    box(grain,0,0,480,270)
    c.globalAlpha=Math.max(1-ease(0,.39),ease(15.66,16.25)*.35)
    box('#0e0c11',0,0,480,270)
    c.restore()
  }
}


// A brief burst of interference on power-up and channel changes.
function tuneScreen(screen){
  if(reducedMotion())return
  const noise=document.createElement('canvas')
  noise.width=112;noise.height=72;noise.className='tvNoise'
  screen.prepend(noise)
  const c=noise.getContext('2d')
  const start=performance.now()
  function tune(now){
    const t=(now-start)/320
    if(t>=1||!screen.isConnected||!panel.open){noise.remove();return}
    const pixels=c.createImageData(112,72)
    for(let i=0;i<pixels.data.length;i+=4){
      const v=Math.floor(Math.random()*163)
      pixels.data[i]=v;pixels.data[i+1]=v+17;pixels.data[i+2]=v+22;pixels.data[i+3]=255
    }
    c.putImageData(pixels,0,0)
    c.fillStyle='#cfffffa8';c.fillRect(0,t*72,112,3)
    noise.style.opacity=.85*(1-t)
    requestAnimationFrame(tune)
  }
  requestAnimationFrame(tune)
}

function roomCare(sleeper){
  const cat=companion==='cat'
  const treats=[
    [cat?'Рыбка':'Косточка',pixelProp(cat?[
      '.....xxxx....','x..xxwaatx...','axxaaawatxx..','taxatttwatdx.',
      'axxttttddxx..','x..xxdddx....','.....xxx.....'
    ]:[
      '.xx......xx.','xwwx....xwwx','xwwxxxxxxwwx','.xwwwwwwwwx.',
      'xwwyyyyyywwx','xwwxxxxxxwwx','.xx......xx.'
    ])],
    ['Курочка',pixelProp([
      '......xxxx..','.....xpyyyx.','....xpcyyycx','....xccccccx',
      '...xgcccccgx','..xwxgggggx.','xxwwxxxxx...','xwwx........','.xwx........','..xx........'
    ])],
    ['Корм',pixelProp([
      '....xxxx....','..xxcyccxx..','.xcyccycccx.','xxxxxxxxxxxx',
      'xppppppppppx','.xrrrwwrrrx.','.xbbrwwrbbx.','..xxxxxxxx..'
    ])]
  ]
  const controls=document.createElement('div')
  controls.className='petControls'
  $('#roomBar').append(controls)
  button('Погладить',()=>open(false),'touchPet',controls)
  button('Угостить',()=>open(true),'feedPet',controls)
  const room=$('#room'),lounge=$('#lounge'),scene=$('#interior')
  const hint=document.createElement('div'),tray=document.createElement('div')
  hint.className='careHint';hint.role='status'
  tray.className='snacks'
  room.append(hint,tray)
  let active=false,selected,meal,drag,stroke,points=0,joy=0,lastSound=-2000
  treats.forEach(addFood)
  const change=button('',()=>open(!room.classList.contains('serving')),'switchCare',tray)
  button('Готово',close,'finishCare',tray)
  sleeper.tabIndex=0
  sleeper.setAttribute('role','button')
  sleeper.ariaLabel='Погладить или дать выбранное угощение'
  sleeper.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();if(!e.repeat)selected==null?rub(.5):eat(selected)}
  }
  const inside=(el,x,y)=>{
    const b=el.getBoundingClientRect()
    return x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom
  }
  function respond(full=false){
    const t=performance.now()
    attentionUntil=t+2700
    if(t-lastSound>1050){petSound();lastSound=t}
    if(full){joy=t+1500;points=0}
    const box=sleeper.getBoundingClientRect()
    for(let i=0;i<(full?5:1);i++){
      const heart=icon('heart',full?23:16)
      heart.className='careHeart'
      heart.style.left=box.left+box.width*.5-10+'px'
      heart.style.top=box.top+box.height*.22+'px'
      room.append(heart)
      const dx=full?(i-2)*24:0
      heart.animate([{opacity:1},{opacity:0,transform:'translate('+dx+'px,-48px)'}],{duration:reducedMotion()?180:850,delay:i*65,fill:'both'}).onfinish=()=>heart.remove()
    }
  }
  function rub(amount){
    if(meal||performance.now()<joy)return
    const before=Math.floor(points)
    points+=amount
    attentionUntil=performance.now()+2400
    if(Math.floor(points)!==before||amount===.5)respond(points>=3)
  }
  function bind(el){
    el.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||meal||drag)return
      el.setPointerCapture(e.pointerId)
      stroke={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false}
    }
    el.onpointermove=e=>{
      if(stroke?.id!==e.pointerId)return
      const d=Math.hypot(e.clientX-stroke.x,e.clientY-stroke.y)
      stroke.x=e.clientX;stroke.y=e.clientY
      if(!inside(el,e.clientX,e.clientY)||d<1)return
      stroke.moved=true
      if(selected==null)rub(Math.min(.5,d/(el.clientWidth*.68)))
    }
    el.onpointerup=e=>{
      if(stroke?.id!==e.pointerId)return
      const tap=!stroke.moved
      stroke=null
      if(!inside(el,e.clientX,e.clientY))return
      if(selected!=null)eat(selected)
      else if(tap)rub(.5)
    }
    el.onpointercancel=el.onlostpointercapture=()=>{stroke=null}
  }
  bind(sleeper)
  function choose(i){
    selected=selected===i?null:i
    Array.from(tray.querySelectorAll('.snack')).forEach((el,k)=>el.setAttribute('aria-pressed',String(selected===k)))
  }
  function eat(i){
    if(meal)return
    meal={pic:treats[i][1],start:performance.now()}
    choose(null)
    attentionUntil=meal.start+3500
  }
  function clearDrag(){drag?.pic.remove();drag=null;sleeper.classList.remove('ready')}
  function addFood([name,pic],i){
    const food=button(name,()=>{},'snack',tray)
    food.prepend(pic)
    food.onclick=e=>{if(!e.detail&&!meal)choose(i)}
    food.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||meal||stroke||drag)return
      food.setPointerCapture(e.pointerId)
      const ghost=document.createElement('canvas')
      ghost.width=pic.width;ghost.height=pic.height
      ghost.getContext('2d').drawImage(pic,0,0)
      ghost.className='snackGhost';ghost.hidden=true
      room.append(ghost)
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,pic:ghost}
    }
    food.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return
      if(drag.pic.hidden&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return
      drag.pic.hidden=false
      drag.pic.style.left=e.clientX+'px'
      drag.pic.style.top=e.clientY+'px'
      sleeper.classList.toggle('ready',inside(sleeper,e.clientX,e.clientY))
    }
    food.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return
      if(inside(sleeper,e.clientX,e.clientY))eat(i)
      else if(drag.pic.hidden)choose(i)
      clearDrag()
    }
    food.onlostpointercapture=food.onpointercancel=()=>{clearDrag()}
  }
  function position(){
    if(!active)return
    // Keep the rug under the pet, even if the room was scrolled sideways.
    const zoom=2.1
    const centre=(sleeper.offsetLeft+sleeper.offsetWidth/2)*zoom
    const x=scene.scrollLeft+Math.min(0,scene.clientWidth/2-centre)
    lounge.style.transform='translateX('+x+'px) scale('+zoom+')'
  }
  function close(){
    if(!active)return false
    active=false;clearDrag();stroke=null;choose(null)
    room.classList.remove('caring','serving')
    lounge.style.transform=''
    lounge.querySelectorAll('button').forEach(el=>el.inert=false)
    return true
  }
  function open(feed){
    active=true
    choose(null)
    room.classList.add('caring')
    room.classList.toggle('serving',feed)
    lounge.querySelectorAll('button').forEach(el=>el.inert=true)
    change.textContent=feed?'Погладить':'Угостить'
    position()
    attentionUntil=performance.now()+800
  }
  const heart=icon('heart',28)
  function draw(c,t){
    if(meal&&t-meal.start>=1150){meal=null;respond(true)}
    if(active){
      const msg=meal?'Хрум-хрум…':t<joy?(cat?'Мур-р-р!':'Гав! Ещё!'):selected!=null?'Теперь коснись питомца':room.classList.contains('serving')?'Перетащи угощение к мордочке':'Проведи по шёрстке туда и обратно'
      if(hint.textContent!==msg)hint.textContent=msg
    }
    c.clearRect(0,0,290,240)
    const age=meal?t-meal.start:0
    const happy=t<joy
    if(meal||happy||stroke||t<attentionUntil){
      const bob=reducedMotion()?0:meal?Math.abs(Math.sin(age*.008))*12:happy?-Math.abs(Math.sin((joy-t)*.007))*13:0
      quietPose(c,140,222+bob,257,animalPose()+2,-1)
      if(meal){
        const scale=1-Math.floor(age/385)*.25
        const reach=Math.min(1,age/280)
        c.imageSmoothingEnabled=false
        c.drawImage(meal.pic,233-58*reach-32*scale,164-59*reach-24*scale+bob,66*scale,49*scale)
        c.imageSmoothingEnabled=true
      }
    }else if(active)petFrame(c,145,222,286,idlePet(t/1000))
    else{roomPet(c,t);return}
    if(!meal&&(points>0||happy||stroke)){
      for(let i=0;i<3;i++){
        c.globalAlpha=happy||points>=i+1?1:.3
        c.drawImage(heart,6,40+i*36)
      }
      c.globalAlpha=1
    }
  }
  return {draw,close,position,destroy(){
    close();clearDrag();controls.remove();tray.remove();hint.remove()
    sleeper.onkeydown=null
    sleeper.onpointerdown=sleeper.onpointermove=sleeper.onpointerup=sleeper.onlostpointercapture=sleeper.onpointercancel=null
  }}
}

function roomEffects(pet){
  const lounge=$('#lounge'),room=$('#room'),scene=$('#interior')
  const cast=courtyardCast()
  const sky=button('',()=>lookOutside(cast),'sky',lounge)
  sky.ariaLabel='Посмотреть во двор'
  const vase=button('',()=>{
    for(const [i,rose] of [...vase.children].entries()){
      if(!reducedMotion())rose.animate([{rotate:'0deg'},{rotate:'-19deg'},{rotate:'13deg'},{rotate:'0deg'}],{duration:580,delay:i*65})
    }
    const tip=document.createElement('span')
    tip.className='bouquetTip'
    const n=vase.childElementCount
    tip.textContent=['На карте спрятаны три белые розы','На карте осталось две розы','На карте осталась одна роза','Все три розы дома!'][n]
    room.querySelector('.bouquetTip')?.remove()
    room.append(tip)
    setTimeout(()=>tip.remove(),2200)
  },'roseVase',lounge)
  vase.ariaLabel='Проверить букет'
  for(let i=0;i<3;i++)if(roseMask()&(1<<i)){
    const rose=icon('rose',54)
    rose.style.cssText='left:'+[5,54,30][i]+'%;top:'+[20,18,4][i]+'%;transform:rotate('+[-23,20,0][i]+'deg)'
    vase.append(rose)
  }

  const ball=button('',()=>{},'toyBall',lounge)
  ball.ariaLabel='Бросить мячик питомцу'
  ball.append(pixelProp(['...xxxx...','..xpyyrx..','.xpwwyyrx.','xprwwryyrx','xprrrryyrx','xyyrrryyrx','xryyyyyrbx','.xbrrrbbx.','..xbbbbx..','...xxxx...']))
  let play=null,press=null
  function toss(distance){
    if(play||room.classList.contains('caring')||panel.open||document.querySelector('.snackGhost'))return
    const w=lounge.clientWidth,h=lounge.clientHeight
    const from=pet.offsetLeft+pet.offsetWidth/2
    const start=ball.offsetLeft+ball.offsetWidth/2
    const end=Math.min(w*.71,scene.scrollLeft+scene.clientWidth-w*.06,from+Math.max(w*.19,distance))
    if(end<=from)return
    play={start,from,end,h,w,t:performance.now()}
    tone(523,.16)
    room.classList.add('fetching')
    ball.disabled=true
    pet.inert=true
  }
  ball.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    ball.setPointerCapture(e.pointerId)
    press=e.clientX
  }
  ball.onpointerup=e=>{
    if(press==null)return
    const delta=Math.abs(e.clientX-press)
    press=null
    toss(delta>10?delta*1.6:lounge.clientWidth*.44)
  }
  ball.onpointercancel=()=>{press=null}
  ball.onclick=e=>{if(!e.detail)toss(lounge.clientWidth*.44)}
  function reset(){
    play=null;ball.disabled=false;pet.inert=false
    room.classList.remove('fetching')
    pet.style.transform=ball.style.transform=''
  }
  function draw(c,t){
    cast.draw(t)
    if(!play)return false
    const {from,end,start,h,w}=play
    const age=(t-play.t)/1000
    if(w!==lounge.clientWidth||room.classList.contains('caring')||age>=2.55||reducedMotion()){
      reset();attentionUntil=t+1900
      if(!panel.open)petSound()
      return false
    }
    const returning=age>1.43
    const target=end-w*.047
    const run=returning?1-smooth((age-1.53)/.82):smooth((age-.2)/1.06)
    const x=from+(target-from)*run
    const bounce=Math.min(1,age/.94)
    const catchUp=smooth((age-1.12)/.22)
    const turn=smooth((age-1.34)/.19)
    const bx=age<1.34?start+(end-start)*(1-(1-bounce)**2):x+w*.047*(1-2*turn)
    const lift=Math.abs(Math.sin(bounce*3*Math.PI))*(1-bounce)*h*.24+h*(catchUp*.089+Math.sin(turn*Math.PI)*.018)
    ball.style.transform='translate('+(bx-start)+'px,'+(-lift)+'px) rotate('+Math.round(720*bounce)+'deg)'
    pet.style.transform='translate('+(x-from)+'px,'+(run*h*.035)+'px)'
    c.clearRect(0,0,290,240)
    if(age<.2||age>2.35||age>=1.26&&age<=1.53)petFrame(c,145,222,286,2)
    else petStride(c,145,222,285,run*13,returning?-1:1)
    return true
  }
  return {draw,destroy(){reset();cast.destroy();ball.remove();vase.remove();sky.remove();room.querySelector('.bouquetTip')?.remove()}}
}


// Both views use the same exterior. Moving closer reveals the sides of the yard.
function lookOutside(cast){
  const view=document.createElement('dialog')
  view.className='yardView'
  view.ariaLabel='За окном'
  document.body.append(view)
  const pane=document.createElement('div')
  pane.className='yardPane'
  const yard=document.createElement('div')
  yard.className='yard'
  yard.role='group'
  yard.ariaLabel='Джимми говорит по телефону, Ким фотографирует. С ними у ёлки Уолтер, Джесси, Майк, Гус, Чак, Говард, Лало, Начо и Гектор.'
  pane.append(yard)
  cast.mount(yard,true)
  view.append(pane)
  const back=button('‹ В домик',()=>view.close(),'indoor',view)
  back.autofocus=true;view.prepend(back)
  const snow=document.createElement('div')
  snow.className='yardSnow'
  pane.append(snow)
  if(!reducedMotion()){
    for(let i=0;i<80;i++){
      const dot=document.createElement('span')
      dot.style.cssText='left:'+seed(i)*100+'%;width:'+(2+i%4)+'px;animation-duration:'+(7+seed(i+2)*12)+'s;animation-delay:-'+seed(i+77)*20+'s'
      snow.append(dot)
    }
    const bulbs=[[768,68],[747,171],[820,221],[737,275],[805,298],[678,325],[856,325],[516,218],[1096,225],[58,414],[1490,432],[104,894],[1419,892]]
    bulbs.forEach(([x,y],i)=>{
      const glow=document.createElement('span')
      glow.style.cssText='left:'+x/15.36+'%;top:'+y/10.24+'%;animation-delay:-'+seed(i)*3+'s'
      yard.append(glow)
    })
    pane.animate([{opacity:.3,transform:'scale(.94)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
  }
  const bell=document.createElement('button')
  bell.className='hectorBell'
  bell.ariaLabel='Позвонить в колокольчик Гектора'
  yard.append(bell)
  function ring(){
    cast.ring()
    tone(1175,.85);tone(2356,.34);tone(3490,.15)
    if(!reducedMotion())bell.animate([{opacity:1,scale:'.45'},{opacity:0,scale:'1.4'}],500)
  }
  bell.onclick=e=>{if(e.detail===0)ring()}
  let position=.5,drag
  function move(x){
    position=Math.max(0,Math.min(1,x))
    yard.style.left=(pane.clientWidth-yard.offsetWidth)*position+'px'
  }
  const resize=()=>move(position)
  pane.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return
    pane.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,at:position,bell:e.target===bell}
  }
  pane.onpointermove=e=>{
    const range=yard.offsetWidth-pane.clientWidth
    if(drag&&range>0)move(drag.at+(drag.x-e.clientX)/range)
  }
  pane.onpointerup=e=>{
    if(drag?.bell&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)ring()
    drag=null
  }
  pane.onlostpointercapture=()=>{drag=null}
  view.onkeydown=e=>{
    e.stopPropagation()
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();move(position+(e.key==='ArrowRight'?.09:-.09))
    }
  }
  view.onclose=()=>{cast.mount($('#snow'),false);window.removeEventListener('resize',resize);view.remove()}
  view.showModal()
  resize()
  window.addEventListener('resize',resize)
  back.focus({preventScroll:true})
}

// Each row has its own foot pivots so changes of pose don't move the actor.
function courtyardCast(){
  const canvas=document.createElement('canvas')
  canvas.className='yardCast'
  const c=canvas.getContext('2d')
  const sources=['law','west','parkas','north','coats'].map(id=>$('#yard-'+id))
  const cast=[
    // Sheet, top, baseline, source pivots, position, height, cycle, start phase
    [3,0,391,[208,626,1044],201,464,171,6700,.22], // Chuck
    [4,513,1011,[293,743,1225],455,420,201,5300,.34], // Howard
    [2,0,412,[220,609,1019],1020,435,206,6200,.55], // Gus
    [2,418,836,[250,653,1062],1334,478,222,4390,.16], // Lalo
    [2,844,1247,[199,602,1016],780,564,177,4900,.4], // Nacho
    [1,417,809,[178,559,941],433,652,228,4230,.13], // Jesse
    [1,832,1245,[142,524,969],145,759,244,3260,.66], // Mike
    [3,845,1246,[205,623,1041],1284,818,244,8400,.15], // Hector
    [0,515,1014,[284,764,1244],952,896,304,5120,.26], // Kim
    [4,0,502,[287,735,1215],646,920,318,3720,.31], // Jimmy
    [1,0,397,[187,592,997],355,952,295,5750,.62] // Walter
  ]
  let last=-Infinity,ding=-Infinity
  function mount(el,large){
    el.prepend(canvas)
    canvas.width=large?1536:480;canvas.height=canvas.width*2/3
    c.scale(canvas.width/1536,canvas.width/1536)
    c.imageSmoothingQuality='high'
    last=-Infinity
    draw(performance.now())
  }
  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  function draw(t){
    if(t-last<(canvas.width===480?160:38))return
    last=t
    c.clearRect(0,0,1536,1024)
    const still=reducedMotion()
    cast.forEach(([sheet,top,feet,anchors,x,y,h,period,offset],id)=>{
      const img=sources[sheet]
      if(!img.naturalWidth)return
      const phase=still?offset:(t/period+offset)%1
      let f=phase<.26?0:phase<.39?1:phase<.65?2:phase<.77?1:0
      if(id===5)f=phase<.35?0:phase<.46?1:phase<.86?2:0
      if(id===7){
        const age=t-ding
        f=age<130?1:age<480?2:phase>.9?1:0
      }
      const unit=(feet-top)/h
      const left=sheet===4?[110,555,1045][f]:sheet===0?[100,600,1080][f]:sheet===1?[0,395,807][f]:418*f
      const right=sheet===4?[555,1045,1450][f]:sheet===0?[550,1010,1510][f]:sheet===1?[395,807,1254][f]:418*(f+1)
      // Clip Jesse's released snowball; its flight is rendered below.
      const w=(id===5&&f===2?1155:right)-left
      c.fillStyle='#40286f42'
      c.beginPath();c.ellipse(x,y-2,h*(id===7||id===0?.45:.31),h*.062,0,0,Math.PI*2);c.fill()
      c.drawImage(img,left,top,w,feet-top,x+(left-anchors[f])/unit,y-h,w/unit,h)
      if(still)return
      if(id===5&&f===2){
        const u=(phase-.46)*period/800
        if(u<=1){
          const bx=x+122+161*u,by=y-145+114*u-390*u*(1-u)
          dot(bx,by,11,'#8294c0');dot(bx,by-3,10,'#fff')
        }else if(u<1.38){
          const k=(u-1)*2.65
          for(let j=0;j<12;j++)dot(x+283+(seed(j)-.5)*110*k,y-31-150*seed(j+7)*k*(1-k),4*(1-k),'white')
        }
      }
      if(id===8&&phase>.415&&phase<.453){
        const flash=c.createRadialGradient(x-48,y-239,1,x-48,y-239,71)
        flash.addColorStop(0,'#fff');flash.addColorStop(1,'#c9ffff00')
        dot(x-48,y-239,71,flash)
      }
      if(id===3||id===1&&f===2){
        for(let j=0;j<6;j++){
          const a=(t/1700+j/6)%1
          dot(x+(id===3?-74:15)+Math.sin(a*7)*7,y-(id===3?91:157)-a*48,3+6*a,'rgba(255,251,238,'+(.43*(1-a))+')')
        }
      }
      if(id===6&&f===2){
        const k=(phase-.39)/.26
        for(let j=0;j<16;j++)dot(x+110+k*seed(j)*92,y-86+86*k*k-86*k*(1-k)*seed(j),3,'#f9fcff')
      }
    })
  }
  mount($('#snow'),false)
  return {mount,draw,ring(){ding=performance.now()},destroy(){canvas.remove()}}
}
