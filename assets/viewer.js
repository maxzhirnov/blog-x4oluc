'use strict'
const viewer=document.getElementById('viewer')
const photos=Array.from(document.querySelectorAll('main a.photo'))
if(viewer?.showModal && photos.length){
  const image=viewer.querySelector('img')
  const origin=viewer.querySelector('#origin')
  let index=0, start
  viewer.querySelector('.vkeys').hidden=photos.length===1
  function show(next){
    index=(next+photos.length)%photos.length
    const link=photos[index], thumb=link.querySelector('img')
    image.alt=thumb.alt
    image.src=link.href
    viewer.querySelector('#counter').textContent=(index+1)+' / '+photos.length
    viewer.querySelector('#caption').textContent=link.closest('figure')?.querySelector('figcaption')?.textContent || thumb.alt
    origin.hidden=!link.dataset.post
    if(!origin.hidden){origin.href=link.dataset.post;origin.textContent=link.dataset.title+' →'}
  }
  photos.forEach((link,i)=>link.addEventListener('click',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return
    e.preventDefault()
    show(i)
    viewer.showModal()
    document.documentElement.classList.add('viewing')
  }))
  viewer.querySelector('.close').onclick=()=>viewer.close()
  viewer.onclick=e=>{if(e.target.classList.contains('viewer-in'))viewer.close()}
  viewer.addEventListener('close',()=>document.documentElement.classList.remove('viewing'))
  viewer.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>show(index+Number(b.dataset.step)))
  viewer.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      show(index+(e.key==='ArrowRight'?1:-1))
    }
  }
  image.onpointerdown=e=>{
    if(!e.isPrimary)return
    image.setPointerCapture(e.pointerId)
    start={x:e.clientX,y:e.clientY}
  }
  image.onpointercancel=()=>{start=null}
  image.onpointerup=e=>{
    if(!start||!e.isPrimary)return
    const dx=e.clientX-start.x,dy=e.clientY-start.y
    start=null
    if(Math.abs(dx)>40 && Math.abs(dx)>Math.abs(dy))show(index+(dx<0?1:-1))
  }
}
