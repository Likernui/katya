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

  function centre(){scene.scrollLeft=Math.max(0,($('#lounge').offsetWidth-scene.clientWidth)/2);care.position()}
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
function roomSecrets(){
  const tv=$('#television')
  const mini=lawSign()
  mini.append(lawyer('saul'),blueCrystal())
  tv.replaceChildren(mini)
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
function blueChannel(){
  const close=()=>panel.close()
  popup('Канал 99,1',close)
  const tv=line('','div')
  tv.className='blueTV'
  const title=document.createElement('div')
  title.className='blueTitle'
  // Atomic numbers sit above the chemical symbols.
  title.innerHTML='<b><sup>35</sup>Br</b>eaking <b><sup>56</sup>Ba</b>d'
  const signal=document.createElement('canvas')
  signal.className='signal'
  signal.width=144;signal.height=48
  signal.style.cssText='display:block;image-rendering:pixelated;height:auto'
  signal.ariaLabel='Магнит притягивает связку ключей'
  const c=signal.getContext('2d')
  function magnet(t){
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
    c.clearRect(0,0,144,48)
    rect(2,39,140,2,'#56978b')
    rect(2,41,140,3,'#153e37')
    rect(8,12,10,23,'#9b273a')
    rect(11,9,24,9,'#e44546')
    rect(11,29,24,9,'#e44546')
    rect(9,13,6,20,'#e44546')
    for(const y of [9,29]){
      rect(33,y,10,9,'#91afb6')
      rect(33,y,10,5,'#e8ffff')
      rect(13,y+1,19,2,'#ff9870')
    }
    const pull=t*t*t
    const x=Math.round(115-70*pull), y=Math.round(29-10*pull)
    if(t>0){
      for(const r of [7,15,23]){
        c.strokeStyle='#8effea'
        c.beginPath();c.arc(43,23,r,-.65,.65);c.stroke()
      }
    }
    c.save();c.translate(x,y)
    rect(0,0,11,10,'#ffc450')
    rect(3,3,5,4,'#193d35')
    rect(10,3,15,4,'#ffda80')
    rect(21,6,4,4,'#ffbc45')
    rect(16,6,2,3,'#ffbc45')
    rect(2,0,8,2,'#fff6b8')
    c.restore()
    if(t===1)for(const y of [7,37]){
      rect(49,y,7,1,'#fff5b4');rect(52,y-3,1,7,'#fff5b4')
    }
  }
  tv.append(title,signal)
  tuneScreen(tv)
  const chat=[
    ['Майк Эрмантраут','Уолтер, где ключи от машины?'],
    ['Уолтер Уайт','Я их только что положил на стол.'],
    ['Джесси Пинкман','Да, сука! Магниты!'],
    ['Майк Эрмантраут','Выключай.']
  ]
  let turn=0
  const speaker=document.createElement('strong'),speech=document.createElement('div')
  tv.append(speaker,speech)
  const advance=button('Дальше',()=>{
    if(turn===chat.length-1)return tvCommercial()
    turn++;show()
  },'primary')
  function show(){
    if(turn===2&&!reducedMotion()){
      const start=performance.now()
      function pull(now){
        if(!panel.open||!signal.isConnected||turn!==2)return
        const t=Math.min(1,Math.max(0,(now-start)/650))
        magnet(t)
        if(t<1)requestAnimationFrame(pull)
        else tone(880,.08)
      }
      requestAnimationFrame(pull)
    }else magnet(turn>=2?1:0)
    const [name,words]=chat[turn]
    speaker.textContent=name
    const accent=['#7bf1ff','#ffd786','#b6fb88','#ffd786'][turn]
    tv.style.setProperty('--accent',accent)
    speech.replaceChildren()
    speech.ariaLabel=words
    words.split(' ').forEach((word,n)=>{
      const part=document.createElement('span')
      part.textContent=word+' '
      speech.append(part)
      if(!reducedMotion())part.animate([{opacity:0},{opacity:1}],{duration:95,delay:45*n,fill:'backwards'})
    })
    if(turn===chat.length-1)advance.textContent='Канал 505'
    if(!reducedMotion())speaker.animate([{transform:'translateX(-12px)',opacity:0},{transform:'none',opacity:1}],240)
  }
  show()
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
