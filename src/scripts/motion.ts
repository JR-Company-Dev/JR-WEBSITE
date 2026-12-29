const root=document.documentElement
const system=matchMedia('(prefers-reduced-motion: reduce)')
const toggle=document.querySelector<HTMLButtonElement>('#motion')!
let paused=false
try {paused=localStorage.getItem('jr-motion')==='reduce'} catch {}
let observer:IntersectionObserver|undefined
function syncMotion(){
  const reduced=system.matches || paused
  root.dataset.motion=reduced?'reduce':'full'
  toggle.setAttribute('aria-pressed',String(reduced))
  toggle.disabled=system.matches
  toggle.querySelector('[data-system]')!.toggleAttribute('hidden',!system.matches)
  observer?.disconnect()
  document.querySelectorAll('.jr-enter').forEach(el=>el.classList.remove('jr-enter'))
  if(!reduced && 'IntersectionObserver' in window){
    observer=new IntersectionObserver(entries=>{
      let delay=0
      for(const entry of entries){
        if(!entry.isIntersecting)continue
        const element=entry.target as HTMLElement
        observer?.unobserve(element)
        if(entry.boundingClientRect.top<70 || element.matches(':focus-within'))continue
        element.style.setProperty('--delay',Math.min(180,delay)+'ms')
        element.classList.add('jr-enter')
        delay+=60
      }
    },{rootMargin:'0px 0px -3% 0px'})
    document.querySelectorAll('#services h3,.editorialLink h2,#philosophy h2,#philosophy p,.tags,#about h2,#contact .card-info,.steps>div,.stories article').forEach(el=>observer!.observe(el))
  }
  document.dispatchEvent(new Event('jr-motion'))
}
toggle.onclick=()=>{
  const top=toggle.getBoundingClientRect().top
  paused=!paused
  try {localStorage.setItem('jr-motion',paused?'reduce':'full')} catch {}
  syncMotion()
  window.scrollBy(0,toggle.getBoundingClientRect().top-top)
}
system.addEventListener('change',syncMotion)
syncMotion()

// Track the visible chapter without rewriting browser history.
const links=[...document.querySelectorAll<HTMLAnchorElement>('#links a')]
const home=!!document.querySelector('#home')
const sections=links.map(link=>document.getElementById(link.dataset.chapter||link.hash.slice(1)))
function activeChapter(){
  let current=-1
  if(home){
    const line=innerHeight*.38+40
    sections.forEach((section,i)=>{
      if(!section)return
      const box=section.getBoundingClientRect()
      const end=section.id==='pillars'?document.getElementById('philosophy')!.getBoundingClientRect().bottom:box.bottom
      if(box.top<=line && line<end)current=i
    })
    if(scrollY+innerHeight>=root.scrollHeight-2){
     const last=document.querySelector('main>section:last-of-type')
     if(last)current=sections.findIndex(s=>s===last||(last.id==='philosophy'&&s?.id==='pillars'))
    }
  }else{
    current=links.findIndex(link=>!link.hash && link.pathname===location.pathname)
    if(location.pathname.includes('/services/'))current=links.findIndex(l=>l.hash==='#services')
    const section=document.querySelector<HTMLElement>('.work[data-section]')?.dataset.section
    if(section){
     const referrer=new URL(document.referrer||location.href)
     const fromArchive=referrer.origin===location.origin&&referrer.pathname==='/vorschau/archive/'
     current=links.findIndex(l=>section==='collection'&&!fromArchive?l.hash==='#collection':l.pathname==='/vorschau/'+(section==='experimental'?'experimental':'archive')+'/')
    }
  }
  links.forEach((link,i)=>{
    if(i===current)link.setAttribute('aria-current',home?'location':'page')
    else link.removeAttribute('aria-current')
  })
}
let frame=0
function requestChapter(){
  if(!frame)frame=requestAnimationFrame(()=>{frame=0;activeChapter()})
}
if(home)window.addEventListener('scroll',requestChapter,{passive:true})
window.addEventListener('resize',requestChapter)
document.addEventListener('jr-language',requestChapter)
window.addEventListener('pageshow',event=>{
 if(event.persisted){
  try{paused=localStorage.getItem('jr-motion')==='reduce'}catch{}
  syncMotion()
 }
 requestChapter()
})
requestChapter()
