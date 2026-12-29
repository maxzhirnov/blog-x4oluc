'use strict'
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const ru=document.documentElement.lang==='ru'
const calm=matchMedia('(prefers-reduced-motion: reduce)')
if($('.badge')){
 const block=$('.suspension'),tag=$('.pendulum'),card=$('.badge'),flip=$('.flip'),band=$('#band'),clasp=$('.clasp')
 let w,h,len,claspOffset,rest=-.063,angle=rest,speed=0,stretch=0,velocity=0,last=0,anim=0,grab=null,flipped=false
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
 const pull=$('.pull'),hint=pull.querySelector('span'),stage=$('.hanging')
 const launch=window.makeConfetti($('.confetti'),calm)
 let ready=false,labelTimer
 const setReady=value=>{
  if(ready===value)return
  ready=value
  pull.classList.toggle('ready',ready)
  hint.textContent=ready?(ru?'Отпускай!':'Let go!'):(ru?'Потяни вниз':'Pull down')
 }
 function fire(pressed){
  if(grab)return
  clearTimeout(labelTimer)
  const effect=launch(card.getBoundingClientRect())
  pull.classList.add('done')
  hint.textContent=ru?'Та-дам!':'Ta-da!'
  $('#confetti-status').textContent=effect[ru?'ru':'en']
  if(pressed&&!calm.matches){velocity=355;release()}
  labelTimer=setTimeout(restoreHint,1650)
 }
 function restoreHint(){
  clearTimeout(labelTimer)
  pull.classList.remove('done')
  hint.textContent=ru?'Потяни вниз':'Pull down'
  $('#confetti-status').textContent=''
 }
 pull.onclick=()=>fire(true)
 function measure(){
   w=block.getBoundingClientRect().width
   h=parseFloat(getComputedStyle(tag).top)
   claspOffset=-clasp.offsetTop
   len=h+tag.offsetHeight*.46
   draw()
 }
 function draw(){
  const cx=w/2,dx=angle-rest,tilt=rest-dx
  const x=Math.sin(dx)*h*.86,y=h*(Math.cos(dx)-1)+stretch
  stage.style.setProperty('--shift',Math.max(0,stretch-6).toFixed(1)+'px')
  tag.style.transform='translate3d('+x+'px,'+y+'px,0) rotate('+tilt+'rad)'

  // Отражение следует за движением бейджа без отдельного цикла анимации.
  if(!calm.matches){
    card.style.setProperty('--glide',(-dx*26-stretch*.07).toFixed(1)+'%')
    card.style.setProperty('--tilt',(-dx).toFixed(3))
  }

  // Вектор от точки подвеса бейджа вверх вдоль повёрнутого зажима.
  // Кривая входит по оси зажима и продолжается под металлом ещё на 6 px.
  const ux=Math.sin(tilt),uy=-Math.cos(tilt)
  const a=cx+x+claspOffset*ux,b=h+y+claspOffset*uy
  const handle=.34*((cx-5-a)*ux+(-32-b)*uy)
  band.setAttribute('d',`M ${cx-5} -32 C ${cx+6+x*.12} ${b*.26} ${a+handle*ux} ${b+handle*uy} ${a} ${b} l ${-6*ux} ${-6*uy}`)
 }
 function step(now){
  const dt=clamp((now-last)/1000,0,.026)
  last=now;anim=0
  if(grab)return
  if(calm.matches){angle=rest;stretch=0;speed=0;velocity=0;draw();return}
  speed+=(-Math.sin(angle-rest)*53-speed*5.15)*dt
  angle+=speed*dt
  velocity+=(-stretch*142-velocity*12)*dt
  stretch+=velocity*dt
  draw()
  if(Math.abs(speed)+Math.abs(angle-rest)+Math.abs(velocity)+Math.abs(stretch)>.002)anim=requestAnimationFrame(step)
 }
 function release(){
  if(!anim){last=performance.now();anim=requestAnimationFrame(step)}
 }
 function turn(){
  flipped=!flipped
  tag.classList.toggle('flipped',flipped)
  flip.setAttribute('aria-pressed',String(flipped))
  flip.querySelector('span').textContent=flipped?(ru?'Назад':'Flip back'):(ru?'Перевернуть':'Flip it')
  $('.front').inert=flipped
  $('.reverse').inert=!flipped
  speed+=flipped?-.8:.8
  release()
 }
 flip.onclick=turn
 const copy=$('.copy-email')
 if(copy&&navigator.clipboard?.writeText){
  const address=$('.email-row a'),status=$('.email-row [role=status]')
  let reset
  copy.hidden=false
  copy.onclick=async()=>{
   try{
    await navigator.clipboard.writeText(address.textContent)
    copy.classList.add('copied')
    status.textContent=ru?'Адрес скопирован':'Email address copied'
   }catch{
    window.getSelection()?.selectAllChildren(address)
    copy.classList.remove('copied')
    status.textContent=ru?'Адрес выделен. Скопируй его вручную.':'Address selected. Copy it manually.'
   }
   clearTimeout(reset)
   reset=setTimeout(()=>{copy.classList.remove('copied');status.textContent=''},1800)
  }
 }
 card.onpointerdown=e=>{
  if(e.target.closest('a,button')||e.button!==0||!e.isPrimary||grab)return
  restoreHint()
  setReady(false)
  const threshold=clamp(tag.offsetHeight*.24,46,74)
  grab={id:e.pointerId,threshold,x:e.clientX,y:e.clientY,a:angle,s:stretch,t:performance.now(),moved:false}
  tag.classList.add('grabbing')
  card.setPointerCapture(e.pointerId)
  speed=velocity=0
 }
 card.onpointermove=e=>{
  if(!grab||e.pointerId!==grab.id)return
  const now=performance.now(),dt=Math.max(10,now-grab.t)/1000
  const dx=e.clientX-grab.x,dy=e.clientY-grab.y
  grab.moved||=Math.abs(dx)+Math.abs(dy)>5
  const charge=clamp(dy/grab.threshold,0,1)
  const active=dy>=grab.threshold*(ready ? .8 : 1)&&Math.abs(dx)<dy*1.35
  stage.style.setProperty('--charge',Math.abs(dx)<dy*1.35?charge:0)
  setReady(active)
  const target=rest+clamp(grab.a-rest+dx/len,-.76,.76)
  const d=clamp(grab.s+dy*.43,-h*.31,96)
  speed=clamp(.65*speed+.35*(target-angle)/dt,-2.5,2.5)
  velocity=clamp((d-stretch)/dt,-210,210)
  angle=target;stretch=d;grab.t=now;draw()
 }
 card.onlostpointercapture=card.onpointercancel=card.onpointerup=e=>{
   if(!grab||e.pointerId!==grab.id)return
   const click=e.type==='pointerup'&&!grab.moved
   const pop=ready&&e.type==='pointerup'
   setReady(false)
   stage.style.removeProperty('--charge')
   if(performance.now()-grab.t>105)speed=velocity=0
   grab=null
   tag.classList.remove('grabbing')
   if(pop)fire(false)
   if(click)turn()
   else release()
 }
 new ResizeObserver(measure).observe(block)
 measure()
 if(!calm.matches){speed=.55;release()}
}
