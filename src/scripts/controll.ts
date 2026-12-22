export {}
type Pose=[number,number,number,number,number]
type Points=[number,number,number,number]
type Track={curve:number,keys:Record<number,Pose>,points?:Points}
type Layer=Track & {kind:'title'|'text'|'asset',text:string[],art:number,mobile?:Track}
type Scene={palette:number,layers:Layer[]}
const get=<T extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as T
const select=(id:string)=>get<HTMLSelectElement>(id)
const board=get('board'), bin=get('bin'), seek=get<HTMLInputElement>('seek'), copy=get<HTMLTextAreaElement>('copy')
const fields=Array.from(document.querySelectorAll<HTMLInputElement>('[data-index]'))
const palette=[['#002EFF','#FAFAFA','#F7DC00'],['#FAFAFA','#000','#000'],['#000','#FAFAFA','#FAFAFA'],['#F7DC00','#002EFF','#002EFF'],['#A7002A','#FAFAFA','#FAFAFA']]
const layer=(kind:Layer['kind'],text:string[],x:number,y:number,art=-1):Layer=>({kind,text,art,curve:1,keys:{0:[x,y,100,0,100]}})
function defaults(i:number):Scene{
 const name=[['Josua Rahn','Josua Rahn'],['ALVE','ALVE'],['Siegelring','Signet ring']][i]
 const desc=[['Motion- und Produktdesigner','Motion & Product Designer'],['Produktanimation','Product animation'],['Formstudie','Form study']][i]
 const asset=layer('asset',[],78,50,[3,0,1][i])
 asset.keys[100]=[74,44,114,14,100]
 return {palette:[0,2,1][i],layers:[layer('title',name,31,45),layer('text',desc,31,61),asset]}
}
const key='jr-controll-draft-v1'
let scenes=[0,1,2].map(defaults)
try{
 const saved=JSON.parse(localStorage.getItem(key)||'null')
 if(Array.isArray(saved)&&saved.length===3&&saved.every(s=>s.layers?.length))scenes=saved
}catch{}
let moduleId=0,active=scenes[0].layers.length-1,phone=false,motion=false,preview=false,time=0,frame=0
let mediaId=4
const media=new Map<number,{url:string,name:string,video:boolean}>()
const scene=()=>scenes[moduleId]
const current=()=>scene().layers[active]
const lang=()=>select('lang').selectedIndex
const label=(l:Layer)=>l.kind==='asset'?(['ALVE','Siegelring','Ornament','JR-Logo'][l.art]||media.get(l.art)?.name||'Medium'):l.text[lang()]||'Text'
const undo:string[]=[],redo:string[]=[]
function snapshot(){return JSON.stringify({scenes,moduleId,active,time,phone})}
function remember(){
 undo.push(snapshot())
 if(undo.length>60)undo.shift()
 redo.length=0
}
function status(text:string){get('status').textContent=text}
function save(){
 try{
  const data=scenes.map(s=>({...s,layers:s.layers.filter(l=>l.art<4)}))
  localStorage.setItem(key,JSON.stringify(data))
  status(scenes.some(s=>s.layers.some(l=>l.art>=4))?'Dateien nur temporär':'Lokal gespeichert')
 }catch{status('Speichern nicht möglich')}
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
function pose(layer:Layer):Pose{
 const l=track(layer)
 const keys=Object.keys(l.keys).map(Number).sort((a,b)=>a-b)
 const end=keys.find(k=>k>=time)
 if(end===undefined)return [...l.keys[keys[keys.length-1]]]
 if(end===time)return [...l.keys[end]]
 const start=keys[keys.indexOf(end)-1],t=ease((time-start)/(end-start),l)
 return l.keys[start].map((v,i)=>v+(l.keys[end][i]-v)*t) as Pose
}
function fit(){
 const box=board.parentElement!
 const available=box.clientWidth-40,height=box.clientHeight-40
 const ratio=phone?390/844:1.6
 const width=Math.min(available,height*ratio)
 board.style.width=width+'px';board.style.height=width/ratio+'px'
 get('size').textContent=phone?'390 × 844':'1440 × 900'
}
new ResizeObserver(fit).observe(board.parentElement!)
function paint(){
 scene().layers.forEach((l,i)=>{
  const el=board.children[i] as HTMLElement
  const [x,y,size,angle,alpha]=pose(l)
  Object.assign(el.style,{left:x+'%',top:y+'%',transform:'translate(-50%,-50%) rotate('+angle+'deg) scale('+size/100+')',opacity:String(alpha/100)})
  el.classList.toggle('active',i===active&&!frame)
 })
 pose(current()).forEach((value,i)=>fields[i].value=String(Math.round(value*10)/10))
 seek.value=String(time);get('time').textContent=time+' %'
 get('key').disabled=!!track().keys[time]
 get('unkey').disabled=!time||!track().keys[time]
 get('poseInfo').textContent=motion?(track().keys[time]?'Keyframe bei '+time+' %':'Änderungen setzen einen Keyframe.'):'Ausgangsposition bei 0 %'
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
 get('remove').disabled=l.art<4 && scene().layers.filter(item=>item.art<4).length===1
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
 select('module').selectedIndex=moduleId
 select('palette').selectedIndex=scene().palette
 const [bg,ink,accent]=palette[scene().palette]
 board.style.background=bg;board.style.color=ink
 board.replaceChildren()
 scene().layers.forEach((l,i)=>{
  const el=document.createElement('div')
  el.className='layer '+l.kind
  if(l.kind!=='asset')el.textContent=label(l)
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
get('add').onclick=()=>insert(layer('text',['Neuer Text','New text'],50,75))
get('remove').onclick=()=>edit(()=>{scene().layers.splice(active,1);active=Math.max(0,active-1)})
function move(by:number){edit(()=>{const list=scene().layers;const l=list.splice(active,1)[0];active+=by;list.splice(active,0,l)})}
get('raise').onclick=()=>move(1);get('lower').onclick=()=>move(-1)
get('reset').onclick=()=>edit(()=>{scenes[moduleId]=defaults(moduleId);active=2;time=0})
select('module').onchange=()=>{stop();moduleId=select('module').selectedIndex;active=scene().layers.length-1;time=0;render()}
select('lang').onchange=render
select('palette').onchange=()=>edit(()=>scene().palette=select('palette').selectedIndex)
let typing=false
copy.onfocus=()=>{stop();typing=false}
copy.oninput=()=>{
 if(!typing){remember();typing=true}
 current().text[lang()]=copy.value
 board.children[active].textContent=copy.value||'Text'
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
bin.querySelectorAll('button').forEach((b,i)=>assetButton(b,i))
function importFiles(files:FileList){
 for(const file of files){
  if(!/^(image\/(png|jpeg|webp|avif)|video\/(mp4|webm|quicktime))$/.test(file.type)){status('Dateiformat nicht unterstützt');continue}
  const id=mediaId++,url=URL.createObjectURL(file),video=file.type.startsWith('video/')
  media.set(id,{url,video,name:file.name})
  const b=document.createElement('button'),node=video?document.createElement('video'):new Image()
  node.src=url;b.title=file.name;b.setAttribute('aria-label',file.name)
  b.append(node);assetButton(b,id);bin.append(b)
 }
}
const input=get<HTMLInputElement>('files')
input.onchange=()=>{if(input.files)importFiles(input.files);input.value=''}
board.ondragover=e=>e.preventDefault()
board.ondrop=e=>{
 e.preventDefault()
 if(preview)return
 const data=e.dataTransfer
 if(!data)return
 const raw=data.getData('application/x-jr-art')
 if(!raw){importFiles(data.files);return}
 const id=Number(raw)
 if(!Number.isInteger(id)||id<0||id>=mediaId)return
 const rect=board.getBoundingClientRect()
 insert(layer('asset',[],100*(e.clientX-rect.x)/rect.width,100*(e.clientY-rect.y)/rect.height,id))
}
function stop(){cancelAnimationFrame(frame);frame=0;get('play').textContent='▶ Start'}
get('play').onclick=()=>{
 if(frame){stop();paint();return}
 if(time===100)time=0
 const start=performance.now()-time*40
 get('play').textContent='Ⅱ Pause'
 function tick(now:number){
  time=clamp(Math.round((now-start)/40),0,100)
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
get('theme').onclick=()=>document.documentElement.classList.toggle('light')
get('preview').onclick=()=>{
 preview=!preview
 document.body.classList.toggle('preview',preview)
 get('preview').textContent=preview?'Bearbeiten':'Vorschau'
 for(const id of ['key','unkey','undo','redo'])get(id).hidden=preview
 render()
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&preview)get('preview').click()
 if(preview||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement)return
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();get(e.shiftKey?'redo':'undo').click()}
})
get('undo').disabled=get('redo').disabled=true
render()
