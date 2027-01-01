'use strict'
const memoryStore={}
const playerStore=new Proxy(memoryStore,{
  get:(obj,key)=>{try{return localStorage.getItem('katya:'+key)??obj[key]}catch{return obj[key]}},
  set:(obj,key,value)=>{obj[key]=String(value);try{localStorage.setItem('katya:'+key,value)}catch{}return true}
})
let companion=playerStore.companion==='dog'?'dog':'cat'
function spriteFrame(ctx,img,sx,sy,sw,sh,...dest){
  const scale=img.naturalWidth<1000?.5:1
  ctx.drawImage(img,sx*scale,sy*scale,sw*scale,sh*scale,...dest)
}
function drawPet(c,x,y,size,pose=0,dir=1,kind=companion){
  c.save()
  c.translate(Math.round(x),Math.round(y))
  c.scale(dir,1)
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  spriteFrame(c,$('#pets'),pose*512,kind==='cat'?0:512,512,512,-size/2,-size*(pose===1?.76:.82),size,size)
  c.restore()
}
function petIcon(kind,pose=0){
  const pic=document.createElement('canvas')
  pic.width=pic.height=240
  pic.className='petPic'
  drawPet(pic.getContext('2d'),120,212,240,pose,1,kind)
  return pic
}
function choosePet(back,done){
  popup('Кто с тобой?',back)
  const choices=line('','div')
  choices.className='pets'
  for(const [type,name] of [['cat','Котёнок'],['dog','Щенок']]){
    const pick=button(name,()=>{
      companion=playerStore.companion=type
      done()
    },'pick',choices)
    const image=$('#pets')
    const showIcon=()=>{if(pick.isConnected)pick.prepend(petIcon(type))}
    if(image.naturalWidth&&image.complete)showIcon()
    else image.addEventListener('load',showIcon,{once:true})
  }
  line('Спутника можно поменять в меню подарков.')
}
function mapLighting(c,view,phase,tall){
  const w=view.width,h=view.height
  c.save()
  const wash=c.createLinearGradient(0,0,w*.5,h)
  const tones=[['#ffefb852','#ffb9ab17'],['#fff3940d','#68e4ff0a'],['#ff783b50','#77236289'],['#131452b8','#151640a6']][phase]
  wash.addColorStop(0,tones[0]);wash.addColorStop(1,tones[1])
  c.fillStyle=wash;c.fillRect(0,0,w,h)
  if(phase>=2){
    c.globalCompositeOperation='lighter'
    const lamps=tall?[[63,1507],[173,1501],[193,739],[723,280],[602,220],[840,220],[288,967],[651,1108],[785,1108]]:[[114,736],[211,733],[1001,595],[1450,270],[1325,207],[1570,207],[566,584],[702,619],[393,356],[508,356]]
    for(const [x,y] of lamps){
      const g=c.createRadialGradient(x,y,1,x,y,60)
      g.addColorStop(0,'#ffb235');g.addColorStop(.28,'#ee77206b');g.addColorStop(1,'#ff7b1300')
      c.fillStyle=g;c.fillRect(x-60,y-60,120,120)
      c.fillStyle='#ffdf77';c.fillRect(x-5,y-8,10,16)
    }
  }
  c.restore()
}
function giftBox(i){
  popup(i===2?'Главный подарок':'Уровень пройден!',null)
  if(i<2)petMood(true)
  const box=button('',()=>advance(),'parcel')
  box.innerHTML='<span class="base"></span><span class="paper l"></span><span class="paper r"></span><span class="cover"></span><span class="tie"><span></span></span>'
  const help=line('')
  const hints=['Потяни за ленту в сторону','Подними крышку','Раздвинь бумагу']
  let stage=0,drag=null,wait=false
  function prompt(){
    box.dataset.step=stage
    help.textContent=hints[stage]
    box.ariaLabel=hints[stage]
  }
  function advance(){
    if(wait||stage>=3)return
    wait=true;stage++;box.dataset.step=stage
    box.style.removeProperty('--drag')
    tone(400+stage*150,.32)
    setTimeout(()=>{
      if(!box.isConnected)return
      if(stage===3)return reward(i,true)
      prompt();wait=false
    },stage===3?520:360)
  }
  box.onpointerdown=e=>{
    if(wait)return
    box.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  }
  function distance(e){
    return stage===1?Math.max(0,drag.y-e.clientY):Math.abs(e.clientX-drag.x)
  }
  box.onpointermove=e=>{
    if(drag?.id===e.pointerId)box.style.setProperty('--drag',Math.min(distance(e),78)+'px')
  }
  box.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return
    const d=distance(e)
    const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<10
    drag=null;box.style.removeProperty('--drag')
    if(d>28||tap)advance()
  }
  box.onpointercancel=()=>{drag=null;box.style.removeProperty('--drag')}
  box.onclick=e=>{if(!e.detail)advance()}
  prompt()
  line('Можно просто нажимать на коробку.','small')
}
function createWish(){
  let blownAt=null,now=0,opened=false,closed=false,stream,context,frame,timer,attempt=0
  const area=$('#wish'),msg=$('#wishText'),mic=$('#mic'),tap=$('#extinguish')
  function release(){
    attempt++;clearTimeout(timer);cancelAnimationFrame(frame)
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
    if(context)context.close().catch(()=>{})
    context=null
    music()
  }
  function fallback(){
    release()
    mic.disabled=false
    msg.textContent='Можно задуть свечи касанием'
  }
  function blow(){
    if(closed||blownAt!==null||!opened)return
    blownAt=now;area.hidden=true;release();tone(784,.55)
  }
  async function listen(){
    const token=++attempt
    mic.disabled=true;msg.textContent='Разреши доступ к микрофону'
    timer=setTimeout(fallback,15000)
    try{
      context=new AudioContext()
      const resumed=context.resume().catch(()=>{})
      const input=await navigator.mediaDevices.getUserMedia({audio:{noiseSuppression:false,autoGainControl:false,echoCancellation:true}})
      if(token!==attempt){input.getTracks().forEach(t=>t.stop());return}
      stream=input;await resumed
      if(token!==attempt)return
      track.pause()
      const analyser=context.createAnalyser()
      analyser.fftSize=1024
      context.createMediaStreamSource(stream).connect(analyser)
      const buffer=new Float32Array(analyser.fftSize)
      msg.textContent='Подуй на свечи!'
      clearTimeout(timer);timer=setTimeout(fallback,10000)
      let since=0
      function measure(ms){
        if(token!==attempt)return
        analyser.getFloatTimeDomainData(buffer)
        let power=0
        for(const v of buffer)power+=v*v
        const level=Math.sqrt(power/buffer.length)
        if(level>.055){
          since ||= ms
          if(ms-since>230)return blow()
        }else since=0
        frame=requestAnimationFrame(measure)
      }
      frame=requestAnimationFrame(measure)
    }catch{if(token===attempt)fallback()}
  }
  function suspend(){if(document.hidden&&mic.disabled&&opened&&!closed&&blownAt===null)fallback()}
  function update(seconds){
    now=seconds
    if(!opened&&seconds>=5.45){
      opened=true;area.hidden=false
      msg.textContent='Загадай желание!'
      mic.hidden=!navigator.mediaDevices?.getUserMedia||!window.AudioContext
      mic.disabled=false;mic.onclick=listen;tap.onclick=blow
      document.addEventListener('visibilitychange',suspend)
      window.addEventListener('pagehide',release)
    }
    return blownAt===null?-1:seconds-blownAt
  }
  function close(){
    closed=true;area.hidden=true
    document.removeEventListener('visibilitychange',suspend)
    window.removeEventListener('pagehide',release)
    if(opened)release()
    tap.onclick=mic.onclick=null
  }
  return {update,close,blow}
}

// Each pose is registered at the supporting paws, not at the cell centre.
const petFrames=[
  [[176,283],[483,283],[795,283],[1104,283]],
  [[171,567],[488,566],[787,567],[1103,545]],
  [[169,895],[477,895],[787,895],[1101,895]],
  [[171,1187],[479,1187],[790,1195],[1101,1175]]
]
function petFrame(c,x,y,size,frame,dir=1,kind=companion){
  const row=(kind==='dog'?2:0)+(frame>=4?1:0)
  const column=frame%4
  const [pivot,feet]=petFrames[row][column]
  const sx=column*314,sy=[24,340,642,968][row]
  const scale=size/348
  c.save()
  c.translate(x,y)
  c.scale(dir*scale,scale)
  c.imageSmoothingEnabled=true
  c.imageSmoothingQuality='high'
  spriteFrame(c,$('#motion'),sx,sy,310,264,sx-pivot,sy-feet,310,264)
  c.restore()
}
function petStride(c,x,y,size,distance,dir,air=0){
  const frame=air>0?6:air<0?4:4+Math.floor(distance)%4
  const lift=air===0&&frame===7?size*.065:0
  petFrame(c,x,y-lift,size,frame,dir)
}
function idlePet(time){
  const t=time%6.8
  if(t>3.9&&t<4.8)return 2
  return (t>1.8&&t<1.96)||(t>5.85&&t<6.02)?1:0
}
function boardCompanion(){
  const pic=document.createElement('canvas')
  pic.id='boardPet';pic.width=pic.height=300
  const pen=pic.getContext('2d')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let event='idle',since=0,raf,previous=''
  function react(mood){
    event=mood;since=performance.now();previous=''
  }
  function tick(now){
    raf=requestAnimationFrame(tick)
    const age=(now-since)/1000
    const party=event==='combo'||event==='bonus'
    const cheer=party||event==='match'
    const duration=party?1.32:.83
    let frame=reduced?0:idlePet(now/1000)
    if(event==='look')frame=age<1.6?2:frame
    if(event==='miss'&&age<.65)frame=age<.28?1:2
    if(cheer&&age<duration)frame=age<.1?1:party&&age>.47&&age<.65?1:3
    const key=frame+':'+(cheer&&!reduced&&age<duration?Math.floor(age*30):'still')
    if(previous===key)return
    previous=key
    pen.clearRect(0,0,300,300)
    petFrame(pen,144,264,300,frame)
    if(cheer&&!reduced&&age<duration){
      const f=age/duration
      pen.globalAlpha=Math.min(1,f*9,(1-f)*5)
      sprite(pen,'heart',232,129-99*f,42)
      if(party){
        sprite(pen,'heart',25,115-86*f,30)
        for(let i=0;i<6;i++){
          const x=150+Math.cos(i*1.25)*134,y=130+Math.sin(i*1.25)*90
          const r=6+4*Math.sin(f*13+i)
          pen.fillStyle='#ffec8a';pen.fillRect(x-r,y-3,2*r,6);pen.fillRect(x-3,y-r,6,2*r)
        }
      }
      pen.globalAlpha=1
    }
  }
  tick(performance.now())
  return {pic,react,stop:()=>cancelAnimationFrame(raf)}
}
