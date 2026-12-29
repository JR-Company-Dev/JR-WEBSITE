import {openContent,localPhoto,type Content} from './content'
import {offerings} from '../data/sections'
import {setupPosts,coverUses} from './posts'
import {samples,projects,projectUrl,services} from '../data/portfolio'
import {media,setupMedia,importFiles} from './media'
type Pose=number[]
type Points=[number,number,number,number]
type Track={curve:number,keys:Record<number,Pose>,points?:Points}
type Layer=Track & {kind:'title'|'text'|'asset',text:string[],art:number,coverSlug?:string,mobile?:Track}
type Project={content?:Content,title:string[],category:string,year:string,ready:boolean,targets:string[],example?:number,sourceSlug?:string}
type Scene={duration?:number,project?:Project,palette:number,layers:Layer[]}
const get=<T extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as T
const select=(id:string)=>get<HTMLSelectElement>(id)
const board=get('board'), bin=get('bin'), seek=get<HTMLInputElement>('seek'), copy=get<HTMLTextAreaElement>('copy')
const fields=Array.from(document.querySelectorAll<HTMLInputElement>('[data-index]'))
const palette=[['#002EFF','#FAFAFA','#F7DC00'],['#FAFAFA','#000','#000'],['#000','#FAFAFA','#FAFAFA'],['#F7DC00','#002EFF','#002EFF'],['#A7002A','#FAFAFA','#FAFAFA']]
const layer=(kind:Layer['kind'],text:string[],x:number,y:number,art=-1):Layer=>({kind,text,art,curve:1,keys:{0:[x,y,100,0,100]}})
function initial(p?:Project):Scene{
 const example=p?.example===undefined?undefined:samples[p.example]
 const name=p?[p.title[0],p.title[1]||p.title[0]]:['Josua Rahn','Josua Rahn']
 const layers=[layer('title',name,31,45)]
 const record=projects.find(r=>r.slug===p?.sourceSlug)
 if(record){
  layers[0].keys[0]=[50,record.poster?17:45,Math.min(96,1480/record.name.length),0,100]
  if(record.poster){
   const image=layer('asset',[],50,61)
   image.coverSlug=record.slug
   image.keys[0][2]=185
   layers.unshift(image)
  }
 }
 if(example||!p){
  const asset=layer('asset',[],78,50,example?.illustration??3)
  asset.keys[100]=[74,44,114,14,100]
  layers.push(layer('text',example?[...example.media]:['Motion- und Produktdesigner','Motion & Product Designer'],31,61),asset)
 }
 return {project:p,palette:!p?0:p.example===0?2:1,layers}
}
const key='jr-controll-draft-v3'
let migrated=false,canSave=true
let scenes:Scene[]=[initial(),...samples.map((sample,i)=>initial({
 title:[...sample.title],category:sample.service,year:String(sample.year),
 ready:true,targets:[...(sample.featured?['collection']:[]),'archive','experimental',
  ...offerings.filter(o=>o.title===sample.service).map(o=>o.slug)],example:i
}))]
try{
 const currentVersion=localStorage.getItem(key)
 const saved=JSON.parse(currentVersion||localStorage.getItem('jr-controll-draft-v2')||'null')
 migrated=!!currentVersion
 if(Array.isArray(saved)&&saved.length&&saved.every((s,i)=>s.layers?.length&&(!i||s.project))){
  // Retain explicit choices from the two-list editor. Only seed new
  // destinations for the three original samples shown by the frontend.
  for(const s of saved.slice(1)){
   const p=s.project
   if(Array.isArray(p.targets))continue
   const seed=Number.isInteger(p.example)?scenes[p.example+1]?.project:undefined
   p.targets=[...(p.collection?['collection']:[]),...(p.archive?['archive']:[]),
    ...(seed?.targets??[]).filter(t=>t!=='collection'&&t!=='archive')]
   delete p.collection
   delete p.archive
  }
  scenes=saved
 }
 else if(!saved){
  const old=JSON.parse(localStorage.getItem('jr-controll-draft-v1')||'null')
  if(Array.isArray(old)&&old.length===3&&old.every(s=>s.layers?.length)){
   old.forEach((s:Scene,i:number)=>{
    const title=s.layers.find(l=>l.kind==='title')
    if(i&&title)scenes[i].project!.title=[...title.text]
    Object.assign(scenes[i],{palette:s.palette,layers:s.layers})
   })
  }
 }
 else canSave=false
}catch{canSave=false}
if(!migrated){
 const imports=projects.map(p=>initial({
  sourceSlug:p.slug,title:[...p.title],category:p.service,year:'',ready:true,
  targets:[...(p.featured?['collection']:[]),'archive',...offerings.filter(o=>p.categories.includes(o.title)).map(o=>o.slug)]
 }))
 // Keep existing local edits. New installations start with the live portfolio.
 let prior=scenes.slice(1)
 try{
  if(!localStorage.getItem('jr-controll-draft-v1')&&!localStorage.getItem('jr-controll-draft-v2'))prior=[]
 }catch{}
 scenes=[scenes[0],...imports,...prior]
}
let moduleId=0,active=scenes[0].layers.length-1,phone=false,motion=false,preview=false,time=0,frame=0
const scene=()=>scenes[moduleId]
const current=()=>scene().layers[active]
const lang=()=>select('lang').selectedIndex
const label=(l:Layer)=>l.coverSlug?'Titelbild':l.kind==='asset'?(['ALVE','Siegelring','Ornament','JR-Logo'][l.art]||media.get(l.art)?.name||'Medium'):l.text[lang()]||'Text'
const undo:string[]=[],redo:string[]=[]
function snapshot(){return JSON.stringify({scenes,moduleId,active,time,phone})}
function remember(){
 undo.push(snapshot())
 if(undo.length>60)undo.shift()
 redo.length=0
}
function status(text:string){get('status').textContent=text;if(get<HTMLDialogElement>('projects').open)get('projectNote').textContent=text}
function save(){
 try{
  if(!canSave)throw Error()
  localStorage.setItem(key,JSON.stringify(scenes))
  status('Lokal gespeichert')
 }catch{status(canSave?'Lokaler Speicher nicht verfügbar oder voll':'Vorhandener Entwurf nicht lesbar · Speichern gesperrt')}
 get('undo').disabled=!undo.length;get('redo').disabled=!redo.length
}
function restore(from:string[],to:string[]){
 const raw=from.pop()
 if(!raw)return
 stop();to.push(snapshot())
 const s=JSON.parse(raw)
 phone=s.phone
 get('phone').setAttribute('aria-pressed',String(phone))
 get('desktop').setAttribute('aria-pressed',String(!phone))
 scenes=s.scenes;active=s.active;moduleId=s.moduleId;time=motion?s.time:0
 render();save()
}
get('undo').onclick=()=>restore(undo,redo)
get('redo').onclick=()=>restore(redo,undo)
const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(v,max))
function track(l=current()):Track{return phone && l.mobile ? l.mobile : l}
function writable(l=current()):Track{
 if(!phone)return l
 return l.mobile ??= structuredClone({keys:l.keys,curve:l.curve,points:l.points})
}
const presets:Points[]=[[1/3,1/3,2/3,2/3],[1/3,0,2/3,1],[1/3,0,2/3,1/3],[1/3,2/3,2/3,1]]
function points(t=track()):Points{return presets[t.curve]??t.points??presets[1]}
function cubic(t:number,a:number,b:number){
 const u=1-t
 return 3*u*u*t*a+3*u*t*t*b+t*t*t
}
function ease(t:number,anim:Track){
 if(anim.curve<4)return [t,t*t*(3-2*t),t*t,1-(1-t)**2][anim.curve]
 const [x1,y1,x2,y2]=points(anim)
 // Find the parameter at the requested time before sampling progress.
 let lo=0,hi=1
 for(let i=0;i<22;i++){
  const mid=(lo+hi)/2
  if(cubic(mid,x1,x2)<t)lo=mid
  else hi=mid
 }
 return cubic((lo+hi)/2,y1,y2)
}
// Earlier drafts have five coordinates. Expand only in memory while reading.
const expandPose=(p:Pose)=>[...p,...Array(Math.max(0,8-p.length)).fill(0)]
function pose(layer:Layer):Pose{
 const l=track(layer)
 const keys=Object.keys(l.keys).map(Number).sort((a,b)=>a-b)
 const end=keys.find(k=>k>=time)
 if(end===undefined)return expandPose(l.keys[keys[keys.length-1]])
 if(end===time)return expandPose(l.keys[end])
 const start=keys[keys.indexOf(end)-1],t=ease((time-start)/(end-start),l)
 const last=expandPose(l.keys[end])
 return expandPose(l.keys[start]).map((v,i)=>v+(last[i]-v)*t)
}
function fit(){
 const box=board.parentElement!
 const available=box.clientWidth-40,height=box.clientHeight-40
 const ratio=phone?390/844:1.6
 const width=Math.min(available,height*ratio)
 board.style.perspective=width*1.2+'px'
 board.style.width=width+'px';board.style.height=width/ratio+'px'
 get('size').textContent=phone?'390 × 844':'1440 × 900'
}
new ResizeObserver(fit).observe(board.parentElement!)
function paint(){
 scene().layers.forEach((l,i)=>{
  const el=board.children[i] as HTMLElement
  const [x,y,size,angle,alpha,rx,ry,z]=pose(l)
  Object.assign(el.style,{left:x+'%',top:y+'%',transform:'translate(-50%,-50%) translateZ('+z+'cqw) rotateX('+rx+'deg) rotateY('+ry+'deg) rotate('+angle+'deg) scale('+size/100+')',opacity:String(alpha/100)})
  el.classList.toggle('active',i===active&&!frame)
 })
 pose(current()).forEach((value,i)=>fields[i].value=String(Math.round(value*10)/10))
 seek.value=String(time);get('time').textContent=time+' %'
 get('prevKey').disabled=neighboring(-1)===undefined
 get('nextKey').disabled=neighboring(1)===undefined
 get('key').disabled=!!track().keys[time]
 get('unkey').disabled=!time||!track().keys[time]
 get('poseInfo').textContent=motion?(track().keys[time]?'Keyframe bei '+time+' %':'Änderungen setzen einen Keyframe.'):'Ausgangsposition bei 0 %'
}
function neighboring(direction:number){
 const times=Object.keys(track().keys).map(Number).sort((a,b)=>direction*(a-b))
 return times.find(t=>direction*(t-time)>0)
}
for(const [id,direction] of [['prevKey',-1],['nextKey',1]] as const)get(id).onclick=()=>{
 stop();time=neighboring(direction)??time;paint()
}
function timeline(){
 const keys=get('keys')
 keys.replaceChildren()
 Object.keys(track().keys).forEach(t=>{
  const b=document.createElement('button');b.textContent='◆';b.style.left=t+'%';b.title=t+' %';b.setAttribute('aria-label','Keyframe '+t+' %')
  b.onclick=()=>{stop();time=Number(t);paint()}
  keys.append(b)
 })
 drawCurve()
 mobileInfo()
}
function mobileInfo(){
 get('mobileInfo').hidden=!phone
 get('inherit').textContent=current().mobile?'Eigene mobile Keyframes und Kurve.':'Folgt Desktop bis zur ersten Änderung an Bewegung oder Position.'
 get('reset').textContent=phone?'Beide Ansichten zurücksetzen':'Abschnitt zurücksetzen'
 get('linkLayout').disabled=!current().mobile
}
get('linkLayout').onclick=()=>edit(()=>{delete current().mobile})
const handles=Array.from(document.querySelectorAll<SVGGElement>('[data-handle]'))
const coords=Array.from(document.querySelectorAll<HTMLInputElement>('[data-point]'))
function drawCurve(){
 select('curve').selectedIndex=track().curve
 const p=points()
 const xy=(i:number)=>[16+168*p[i],114-98*p[i+1]].join(' ')
 get('graph').setAttribute('d','M16 114 C'+xy(0)+' '+xy(2)+' 184 16')
 get('guides').setAttribute('d','M16 114 L'+xy(0)+' M184 16 L'+xy(2))
 handles.forEach((h,i)=>h.setAttribute('transform','translate('+xy(2*i)+')'))
 coords.forEach((f,i)=>f.value=String(Math.round(p[i]*1000)/10))
}
function custom(p:Points){
 const t=writable()
 t.points=p;t.curve=4
}
coords.forEach((field,i)=>field.onchange=()=>{
 const v=field.valueAsNumber
 if(!Number.isFinite(v)){drawCurve();return}
 edit(()=>{const p:Points=[...points()];p[i]=clamp(v/100,0,1);custom(p)})
})
handles.forEach((h,i)=>h.onpointerdown=e=>{
 if(e.button!==0||preview)return
 e.preventDefault();stop();paint()
 const inverse=h.ownerSVGElement!.getScreenCTM()!.inverse()
 let changed=false
 h.setPointerCapture(e.pointerId)
 h.onpointermove=ev=>{
  if(ev.pointerId!==e.pointerId)return
  if(!changed){remember();changed=true}
  const pos=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(inverse)
  const p:Points=[...points()]
  p[i*2]=clamp((pos.x-16)/168,0,1)
  p[i*2+1]=clamp((114-pos.y)/98,0,1)
  custom(p);drawCurve();paint();mobileInfo()
 }
 h.onlostpointercapture=()=>{h.onpointermove=null;if(changed)save()}
})
function inspector(){
 const l=current()
 get('textField').hidden=l.kind==='asset'
 copy.value=l.text[lang()]||''
 get('lower').disabled=active===0
 get('raise').disabled=active===scene().layers.length-1
 get('remove').disabled=scene().layers.length===1
 const list=get('layers')
 list.replaceChildren()
 scene().layers.forEach((layer,i)=>{
  const b=document.createElement('button')
  b.textContent=(layer.kind==='asset'?'◇  ':'T  ')+label(layer)
  b.setAttribute('aria-pressed',String(i===active))
  b.onclick=()=>{stop();active=i;inspector()}
  list.prepend(b)
 })
 timeline();paint()
}
function render(){
 updateModules()
 get<HTMLInputElement>('duration').value=String(scene().duration??4)
 select('palette').selectedIndex=scene().palette
 const [bg,ink,accent]=palette[scene().palette]
 board.style.background=bg;board.style.color=ink
 board.replaceChildren()
 scene().layers.forEach((l,i)=>{
  const el=document.createElement('div')
  el.className='layer '+l.kind
  if(l.kind!=='asset')el.textContent=label(l)
  else if(l.coverSlug){
   const poster=projects.find(r=>r.slug===l.coverSlug)?.poster
   if(poster){const img=new Image();img.src=poster;el.append(img)}
  }
  else if(l.art<4){
   const svg=bin.querySelector('[data-art="'+l.art+'"] svg')!.cloneNode(true) as SVGElement
   for(const node of svg.querySelectorAll('[id]')){
    const id=node.id;node.id='scene-'+i+'-'+id
    for(const shape of svg.querySelectorAll('[fill],[stroke]'))for(const prop of ['fill','stroke']){
     if(shape.getAttribute(prop)==='url(#'+id+')')shape.setAttribute(prop,'url(#'+node.id+')')
    }
   }
   if(l.art===3)el.style.color=accent
   el.append(svg)
  }else if(!media.has(l.art)){
   el.textContent='Medium fehlt'
  }else{
   const item=media.get(l.art)!
   const node=item.video?document.createElement('video'):new Image()
   if(node instanceof HTMLVideoElement){node.controls=preview;node.playsInline=true;node.preload='metadata'}
   node.onerror=()=>status('Dateiformat nicht unterstützt')
   node.src=item.url;el.append(node)
  }
  el.onpointerdown=e=>{
   if(preview||e.button!==0)return
   stop();active=i;inspector()
   const start=pose(l),rect=board.getBoundingClientRect()
   let changed=false
   el.setPointerCapture(e.pointerId)
   el.onpointermove=ev=>{
    if(ev.pointerId!==e.pointerId)return
    const dx=ev.clientX-e.clientX,dy=ev.clientY-e.clientY
    if(!changed&&Math.hypot(dx,dy)<2)return
    if(!changed){remember();changed=true}
    const p:Pose=[...start]
    p[0]=clamp(start[0]+100*dx/rect.width,0,100)
    p[1]=clamp(start[1]+100*dy/rect.height,0,100)
    writable(l).keys[time]=p;paint()
   }
   el.onlostpointercapture=()=>{el.onpointermove=null;if(changed){timeline();save()}}
  }
  board.append(el)
 })
 inspector();fit()
}
function edit(fn:()=>void){stop();remember();fn();render();save()}
function insert(l:Layer){
 if(scene().layers.length>=32){status('Maximal 32 Ebenen');return}
 edit(()=>{active=scene().layers.push(l)-1})
}
get('duplicate').onclick=()=>{
 const clone=structuredClone(current())
 if(clone.kind==='title')clone.kind='text'
 for(const t of [clone,clone.mobile])if(t)for(const p of Object.values(t.keys)){
  p[0]+=p[0]>95?-4:4;p[1]+=p[1]>95?-4:4
 }
 insert(clone)
}
get('duration').onchange=()=>{
 const value=get<HTMLInputElement>('duration').valueAsNumber
 if(!Number.isFinite(value)){render();return}
 edit(()=>scene().duration=clamp(value,.5,60))
}
board.parentElement!.addEventListener('wheel',e=>{
 if(!preview||!motion||e.ctrlKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return
 const delta=Math.sign(e.deltaY)*Math.max(1,Math.round(Math.abs(e.deltaY)*(e.deltaMode===0?.1:1)))
 const next=clamp(time+delta,0,100)
 if(next===time)return
 e.preventDefault();stop();time=next;paint()
},{passive:false})
get('add').onclick=()=>insert(layer('text',['Neuer Text','New text'],50,75))
get('remove').onclick=()=>edit(()=>{scene().layers.splice(active,1);active=Math.max(0,active-1)})
function move(by:number){edit(()=>{const list=scene().layers;const l=list.splice(active,1)[0];active+=by;list.splice(active,0,l)})}
get('raise').onclick=()=>move(1);get('lower').onclick=()=>move(-1)
get('reset').onclick=()=>edit(()=>{scenes[moduleId]=initial(scene().project);active=scene().layers.length-1;time=0})
select('module').onchange=()=>{stop();moduleId=select('module').selectedIndex;active=scene().layers.length-1;time=0;render()}
select('lang').onchange=render
select('palette').onchange=()=>edit(()=>scene().palette=select('palette').selectedIndex)
let typing=false
copy.onfocus=()=>{stop();typing=false}
copy.oninput=()=>{
 if(!typing){remember();typing=true}
 current().text[lang()]=copy.value
 const project=scene().project
 if(current().kind==='title'&&project){
  project.title[lang()]=copy.value
  current().text[1]=project.title[1]||project.title[0]
  if(!project.title[0].trim())project.ready=false
  updateModules()
 }
 board.children[active].textContent=label(current())
 get('layers').querySelector('[aria-pressed=true]')!.textContent='T  '+label(current())
 save()
}
fields.forEach((f,i)=>f.onchange=()=>{
 const value=f.valueAsNumber
 if(!Number.isFinite(value)){paint();return}
 edit(()=>{const p=pose(current());p[i]=clamp(value,Number(f.min),Number(f.max));writable().keys[time]=p})
})
function assetButton(b:HTMLButtonElement,id:number){
 b.draggable=true
 b.ondragstart=e=>e.dataTransfer?.setData('application/x-jr-art',String(id))
 b.onclick=()=>insert(layer('asset',[],50,50,id))
}
board.ondragover=e=>e.preventDefault()
board.ondrop=e=>{
 e.preventDefault()
 if(preview)return
 const data=e.dataTransfer
 if(!data)return
 const raw=data.getData('application/x-jr-art')
 if(!raw){importFiles(data.files);return}
 const id=Number(raw)
 if(!Number.isInteger(id)||id<0||!media.has(id))return
 const rect=board.getBoundingClientRect()
 insert(layer('asset',[],100*(e.clientX-rect.x)/rect.width,100*(e.clientY-rect.y)/rect.height,id))
}
function stop(){cancelAnimationFrame(frame);frame=0;get('play').textContent='▶ Start'}
get('play').onclick=()=>{
 if(frame){stop();paint();return}
 if(time===100)time=0
 const interval=(scene().duration??4)*10
 const start=performance.now()-time*interval
 get('play').textContent='Ⅱ Pause'
 function tick(now:number){
  time=clamp(Math.round((now-start)/interval),0,100)
  if(time===100)stop()
  else frame=requestAnimationFrame(tick)
  paint()
 }
 frame=requestAnimationFrame(tick)
}
seek.oninput=()=>{stop();time=Number(seek.value);paint()}
get('key').onclick=()=>edit(()=>writable().keys[time]=pose(current()))
get('unkey').onclick=()=>edit(()=>delete writable().keys[time])
select('curve').onchange=()=>edit(()=>{
 const value=select('curve').selectedIndex
 const t=writable()
 if(value===4&&!t.points)t.points=[...points(t)]
 t.curve=value
})
function pair(first:string,second:string,change:(value:boolean)=>void){
 for(const id of [first,second])get(id).onclick=()=>{
  get(first).setAttribute('aria-pressed',String(id===first))
  get(second).setAttribute('aria-pressed',String(id===second))
  change(id===second)
 }
}
pair('standard','motion',value=>{
 stop();motion=value;time=0
 get('timeline').hidden=get('animation').hidden=!motion
 get('hint').textContent=motion?'Scrollvorschau · 0–100 %':'Ebene auswählen und verschieben'
 paint()
})
pair('desktop','phone',value=>{stop();phone=value;inspector();fit()})
try{document.documentElement.classList.toggle('light',localStorage.getItem('jr-controll-theme')==='light')}catch{}
get('layoutLab').addEventListener('click',stop)
get('theme').onclick=()=>{
 const light=document.documentElement.classList.toggle('light')
 try{localStorage.setItem('jr-controll-theme',light?'light':'dark')}catch{}
}
get('preview').onclick=()=>{
 preview=!preview
 document.body.classList.toggle('preview',preview)
 get('preview').textContent=preview?'Bearbeiten':'Vorschau'
 for(const id of ['key','unkey','undo','redo'])get(id).hidden=preview
 render()
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&preview&&!document.querySelector('dialog[open]'))get('preview').click()
 if(document.querySelector('dialog[open]')||preview||e.target instanceof HTMLSelectElement||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='d'){e.preventDefault();get('duplicate').click()}
 if(e.target===document.body&&motion&&e.key===' '){e.preventDefault();get('play').click()}
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();get(e.shiftKey?'redo':'undo').click()}
})
get('undo').disabled=get('redo').disabled=true
const main=get('board').closest('main')!
main.inert=true
setupPosts(stop)
setupMedia({
 bind:assetButton,stop,
 forget:id=>{
  for(const stack of [undo,redo]){
   for(let i=stack.length-1;i>=0;i--){
    const previous:Scene[]=JSON.parse(stack[i]).scenes
    if(previous.some(s=>localPhoto(s.project,id)||s.layers.some(l=>l.art===id)))stack.splice(i,1)
   }
  }
  get('undo').disabled=!undo.length;get('redo').disabled=!redo.length
 },
 place:id=>insert(layer('asset',[],50,50,id)),
 uses:id=>scenes.flatMap((s,i)=>localPhoto(s.project,id)||s.layers.some(l=>l.art===id)?[select('module').options[i].text]:[]).concat(coverUses(id))
}).finally(()=>{main.inert=false;render();if(!canSave)status('Vorhandener Entwurf nicht lesbar · Speichern gesperrt')})

// The hero always stays at index zero. Project metadata travels with the scene.
const manager=get<HTMLDialogElement>('projects')
const search=get<HTMLInputElement>('projectSearch'),group=select('group')
const inputField=(id:string)=>get<HTMLInputElement>(id)
let chosen=1
const titleOf=(p:Project)=>p.title[lang()]||p.title[0]||p.title[1]||'Ohne Titel'
function updateModules(){
 const menu=select('module')
 menu.replaceChildren(new Option('Startseite · Hero'),...scenes.slice(1).map(s=>new Option(titleOf(s.project!))))
 menu.selectedIndex=moduleId
}
select('category').replaceChildren(...[...services,'Fotografie','Experimental','Persönliches Projekt'].map(s=>new Option(s)))
const targets=Array.from(manager.querySelectorAll<HTMLInputElement>('input[data-target]'))
const canSort=()=>group.value==='all'&&!search.value.trim()
function matches(p:Project){
 const query=search.value.trim().toLowerCase(),filter=group.value
 if(![...p.title,p.category].join(' ').toLowerCase().includes(query))return false
 if(filter==='draft')return !p.ready
 if(filter!=='all')return p.ready&&p.targets.includes(filter)
 return true
}
function showProjects(){
 const list=get('projectList')
 const ids:number[]=[]
 const oldButtons=Array.from(list.querySelectorAll('button'))
 if(!oldButtons.length)list.replaceChildren()
 scenes.forEach(({project:p},i)=>{
  if(!p||!matches(p))return
  ids.push(i)
  const button=oldButtons[ids.length-1]??document.createElement('button'),number=document.createElement('span'),detail=document.createElement('small')
  number.textContent=String(i).padStart(2,'0')
  detail.textContent=[p.category,p.year,p.example!==undefined?'Studie':'',p.ready?'Bereit':'Entwurf'].filter(Boolean).join(' · ')
  const destinations=document.createElement('small')
  destinations.textContent='↗ '+(targets.filter(t=>p.targets.includes(t.id)).map(t=>t.dataset.target).join(' · ')||'Kein Ziel')
  button.replaceChildren(number,titleOf(p),detail,destinations)
  button.dataset.project=String(i)
  button.onclick=()=>{chosen=i;showProjects()}
  if(!button.parentNode)list.append(button)
 })
 oldButtons.slice(ids.length).forEach(b=>b.remove())
 if(!ids.includes(chosen))chosen=ids[0]??0
 for(const button of list.querySelectorAll('button'))button.setAttribute('aria-pressed',String(Number(button.dataset.project)===chosen))
 get('projectNote').textContent=ids.length+' von '+(scenes.length-1)+' Projekten · Lokal'
 get('projectDetails').hidden=!chosen
 if(!chosen){list.textContent='Keine Projekte in dieser Ansicht.';return}
 const p=scenes[chosen].project!
 const imported=projects.find(item=>item.slug===p.sourceSlug)
 get('sourceProject').hidden=!imported
 if(imported){
  get<HTMLAnchorElement>('sourceProject').href=projectUrl(imported.slug)
  get('sourceProject').textContent=imported.vimeo?'Originaltext und Vimeo ↗':'Projektseite ↗'
 }
 inputField('nameDE').value=p.title[0]
 inputField('nameEN').value=p.title[1]
 inputField('projectYear').value=p.year
 select('category').value=p.category
 select('stage').selectedIndex=Number(p.ready)
 for(const t of targets)t.checked=p.targets.includes(t.id)
 get('earlier').disabled=!canSort()||chosen===1
 get('later').disabled=!canSort()||chosen===scenes.length-1
 get('deleteProject').textContent='Entfernen'
}
function clearFilters(){search.value='';group.value='all'}
get('manage').onclick=()=>{
 stop();clearFilters();chosen=moduleId||1;showProjects();manager.showModal()
}
get('closeProjects').onclick=()=>manager.close()
group.onchange=search.oninput=showProjects
function changeProject(fn:()=>void){
 edit(()=>{fn();showProjects()})
 get('projectList').querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
}
get('editContent').onclick=()=>{
 const project=scenes[chosen].project!
 openContent(project,value=>{
  if(!canSave)return false
  const working=scenes.map((s,i)=>i===chosen?{...s,project:{...project,content:value}}:s)
  try{localStorage.setItem(key,JSON.stringify(working))}catch{return false}
  changeProject(()=>project.content=value)
  return true
 })
}
get('createProject').onclick=()=>{
 clearFilters()
 changeProject(()=>{
  chosen=scenes.length
  scenes.push(initial({title:['',''],category:services[0],year:'',ready:false,targets:['archive']}))
 })
 inputField('nameDE').focus()
}
function reorder(delta:number){
 if(!canSort()||chosen+delta<1||chosen+delta>=scenes.length)return
 changeProject(()=>{
  const opened=scene()
  const [s]=scenes.splice(chosen,1)
  chosen+=delta;scenes.splice(chosen,0,s)
  moduleId=scenes.indexOf(opened)
 })
}
get('earlier').onclick=()=>reorder(-1)
get('later').onclick=()=>reorder(1)
get('openProject').onclick=()=>{
 moduleId=chosen;active=scene().layers.length-1;time=0;manager.close();render()
}
get('deleteProject').onclick=()=>{
 if(get('deleteProject').textContent==='Entfernen'){
  get('deleteProject').textContent='Wirklich entfernen?'
  get('projectNote').textContent='Entfernt dieses Projekt samt Ebenen. Die Mediendateien bleiben erhalten.'
  return
 }
 changeProject(()=>{
  scenes.splice(chosen,1)
  if(moduleId===chosen){moduleId=0;active=scene().layers.length-1;time=0}
  else if(moduleId>chosen)moduleId--
  chosen=Math.min(chosen,scenes.length-1)
 })
}
for(const id of ['nameDE','nameEN','category','projectYear',...targets.map(t=>t.id),'stage']){
 const field=get<HTMLInputElement|HTMLSelectElement>(id)
 field.onchange=()=>{
  const p=scenes[chosen].project!
  const year=inputField('projectYear').value.trim()
  if(year&&!/^\d{4}$/.test(year)){
   inputField('projectYear').value=p.year
   get('projectNote').textContent='Bitte ein vierstelliges Jahr eingeben.'
   return
  }
  changeProject(()=>{
   p.title=[inputField('nameDE').value.trim(),inputField('nameEN').value.trim()]
   p.category=select('category').value;p.year=year
   p.targets=targets.filter(t=>t.checked).map(t=>t.id)
   p.ready=select('stage').selectedIndex===1&&!!p.title[0]&&p.targets.length>0
   if(!matches(p))clearFilters()
   const heading=scenes[chosen].layers.find(l=>l.kind==='title')
   if(heading)heading.text=[p.title[0],p.title[1]||p.title[0]]
  })
  if(id==='stage'&&!p.ready&&(!p.title[0]||!p.targets.length))get('projectNote').textContent='Für „Bereit“ einen deutschen Titel und mindestens ein Ziel wählen.'
 }
}
