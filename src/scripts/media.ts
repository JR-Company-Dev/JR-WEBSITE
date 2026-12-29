type Stored={file:File,folder:string}
type Item={name:string,video:boolean,url:string,record?:Stored}
export const media=new Map<number,Item>()
const el=<T extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as T
const dialog=el<HTMLDialogElement>('library'), catalog=el('catalog'), bin=el('bin')
const folder=el<HTMLSelectElement>('folder'),move=el<HTMLSelectElement>('moveTo'),kind=el<HTMLSelectElement>('kind')
const search=el<HTMLInputElement>('findMedia'),files=el<HTMLInputElement>('files')
const folders=new Set<string>()
let db:IDBDatabase,selected=0
function request<T>(store:string,fn:(s:IDBObjectStore)=>IDBRequest<T>,write=false){
 return new Promise<T>((resolve,reject)=>{
  const tx=db.transaction(store,write?'readwrite':'readonly')
  const r=fn(tx.objectStore(store))
  tx.oncomplete=()=>resolve(r.result)
  tx.onabort=()=>reject(tx.error)
 })
}
function add(id:number,record:Stored){
 const {file}=record
 media.set(id,{record,name:file.name,video:file.type.startsWith('video/'),url:URL.createObjectURL(file)})
}
const notify=(msg:string)=>{el(dialog.open?'mediaStatus':'status').textContent=msg}
const size=(n:number)=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB'
export function preview(id:number,large=false,prefix='thumb-'){
 const m=media.get(id)!
 if(!m.record){
  const svg=bin.querySelector('[data-art="'+id+'"] svg')!.cloneNode(true) as SVGElement
  for(const n of svg.querySelectorAll('[id]')){
   const old=n.id;n.id=(large?'large-':prefix)+old
   for(const shape of svg.querySelectorAll('[fill],[stroke]'))for(const prop of ['fill','stroke'])
    if(shape.getAttribute(prop)==='url(#'+old+')')shape.setAttribute(prop,'url(#'+n.id+')')
  }
  return svg
 }
 const node=m.video?document.createElement('video'):new Image()
 if(node instanceof HTMLVideoElement){node.controls=large;node.playsInline=true;node.preload='metadata'}
 else {node.alt='';if(!large)node.loading='lazy'}
 if(large){
  const info=(text:string)=>{if(node.isConnected)el('meta').textContent+=' · '+text}
  if(node instanceof HTMLVideoElement)node.onloadedmetadata=()=>info(node.videoWidth+' × '+node.videoHeight+(Number.isFinite(node.duration)?' · '+node.duration.toFixed(1)+' s':''))
  else node.onload=()=>info(node.naturalWidth+' × '+node.naturalHeight+' px')
  node.onerror=()=>info('Vorschau nicht lesbar')
 }
 node.src=m.url
 return node
}
function options(){
 const entries=()=>[new Option('Ohne Ordner',''),...[...folders].sort().map(f=>new Option(f,'f'+f))]
 const old=folder.value
 folder.replaceChildren(new Option('Alle Ordner','*'),new Option('JR · Vorlagen','-'),...entries())
 if(old!=='')folder.value=old
 move.replaceChildren(...entries())
}
type Hooks={forget:(id:number)=>void,bind:(b:HTMLButtonElement,id:number)=>void,place:(id:number)=>void,uses:(id:number)=>string[],stop:()=>void}
let hooks:Hooks
function sidebar(){
 bin.querySelectorAll('[data-own]').forEach(n=>n.remove())
 for(const id of [...media.keys()].filter(id=>id>=4).slice(-6)){
  const b=document.createElement('button')
  b.dataset.own=String(id);b.title=media.get(id)!.name;b.setAttribute('aria-label',b.title)
  b.append(preview(id));hooks.bind(b,id);bin.prepend(b)
 }
}
function inspect(id:number){
 selected=id
 for(const b of catalog.querySelectorAll('button'))b.setAttribute('aria-pressed',String(Number(b.dataset.id)===id))
 const m=media.get(id)
 el('mediaView').replaceChildren()
 el('info').hidden=!m
 if(!m)return
 const file=m.record?.file
 el('filename').textContent=m.name
 el('meta').textContent=file?file.type+' · '+size(file.size):'SVG · JR-Vorlage'
 el('mediaView').append(preview(id,true))
 el('moveLabel').hidden=el('discard').hidden=!file
 move.value=m.record?.folder?'f'+m.record.folder:''
 const uses=hooks.uses(id)
 el('usage').textContent=uses.length?'Verwendet in '+uses.join(', '):'In keinem Abschnitt verwendet'
 el('discard').disabled=uses.length>0
 el('discard').textContent='Löschen'
}
function draw(){
 catalog.replaceChildren()
 let bytes=0,count=0
 const ids:number[]=[]
 for(const [id,m] of [...media].reverse()){
  if(m.record){bytes+=m.record.file.size;count++}
  const group=m.record?(m.record.folder?'f'+m.record.folder:''):'-'
  if(folder.value!=='*'&&folder.value!==group)continue
  if(pick&&m.video)continue
  if(kind.value&&kind.value!==(m.video?'video':'image'))continue
  if(!m.name.toLowerCase().includes(search.value.trim().toLowerCase()))continue
  ids.push(id)
  const b=document.createElement('button')
  b.dataset.id=String(id);b.title=m.name;b.append(preview(id),m.name)
  b.onclick=()=>inspect(id)
  catalog.append(b)
 }
 if(!ids.length)catalog.textContent='Keine Treffer'
 inspect(ids.includes(selected)?selected:ids[0]??-1)
 el('mediaStatus').textContent=ids.length+' Treffer'
 el('storage').textContent=!db?'Kein lokaler Speicher verfügbar':count+' eigene Dateien · '+size(bytes)+' · Nur in diesem Browser. Beim Löschen der Websitedaten gehen Dateien und Entwürfe verloren.'
}
export async function importFiles(list:FileList){
 const incoming=Array.from(list)
 const target=folder.value.startsWith('f')?folder.value.slice(1):''
 let ok=0
 for(const file of incoming){
  if(!/^(image\/(png|jpeg|webp|avif)|video\/(mp4|webm|quicktime))$/.test(file.type)||!file.size)continue
  const record={file,folder:target}
  try{
   const key=await request('files',s=>s.add(record),true)
   selected=Number(key)+4;add(selected,record);ok++
  }catch{break}
 }
 if(ok){
  sidebar();search.value='';kind.value=pick?'image':''
  if(folder.value==='-')folder.value='*'
  if(dialog.open)draw()
 }
 notify(ok+' gespeichert'+(ok<incoming.length?' · '+(incoming.length-ok)+' fehlgeschlagen. Format und lokalen Speicher prüfen.':''))
}
let pick:((id:number)=>void)|undefined
export function chooseCover(done:(id:number)=>void,label='Als Titelbild'){
 pick=done
 search.value='';folder.value='*';kind.value='image';kind.disabled=true
 el('place').textContent=label
 dialog.showModal();draw()
}
export async function setupMedia(actions:Hooks){
 hooks=actions
 bin.querySelectorAll('button').forEach((b,id)=>{
  media.set(id,{name:b.getAttribute('aria-label')!.replace(' einsetzen',''),video:false,url:''})
  hooks.bind(b,id)
 })
 el('browse').onclick=()=>{hooks.stop();dialog.showModal();draw()}
 el('closeLibrary').onclick=()=>dialog.close()
 dialog.onclose=()=>{
  el('mediaView').replaceChildren()
  if(pick){pick=undefined;kind.disabled=false;kind.value='';el('place').textContent='Einsetzen'}
 }
 el('place').onclick=()=>{dialog.close();(pick??hooks.place)(selected)}
 search.oninput=folder.onchange=kind.onchange=draw
 files.onchange=()=>{if(files.files?.length)void importFiles(files.files);files.value=''}
 const upload=el<HTMLInputElement>('upload')
 upload.accept=files.accept
 upload.onchange=()=>{if(upload.files?.length)void importFiles(upload.files);upload.value=''}
 const form=el<HTMLFormElement>('folderForm'),name=el<HTMLInputElement>('folderName')
 el('newFolder').onclick=()=>{form.hidden=!form.hidden;name.focus()}
 form.onsubmit=async e=>{
  e.preventDefault()
  const f=name.value.trim()
  if(!f||folders.has(f))return notify('Bitte einen neuen Ordnernamen wählen.')
  try{
   await request('folders',s=>s.add(f,f),true)
   folders.add(f);options();folder.value='f'+f;form.hidden=true;name.value=search.value=kind.value='';draw()
  }catch{notify('Ordner konnte nicht gespeichert werden.')}
 }
 move.onchange=async()=>{
  const id=selected,m=media.get(id)!
  const record={file:m.record!.file,folder:move.value.slice(1)}
  try{
   await request('files',s=>s.put(record,id-4),true)
   m.record=record;draw();notify('Verschoben nach '+(record.folder||'Ohne Ordner'))
  }catch{inspect(id);notify('Verschieben fehlgeschlagen.')}
 }
 el('discard').onclick=async()=>{
  const id=selected,m=media.get(id)
  if(!m?.record||hooks.uses(id).length)return
  if(el('discard').textContent==='Löschen'){
   el('discard').textContent='Endgültig löschen'
   el('usage').textContent='Auch Bearbeitungsschritte mit dieser Datei werden aus dem Verlauf entfernt.'
   return
  }
  try{
   await request('files',s=>s.delete(id-4),true)
   hooks.forget(id);URL.revokeObjectURL(m.url);media.delete(id);sidebar();draw()
  }catch{notify('Löschen fehlgeschlagen.')}
 }
 options()
 try{
  db=await new Promise<IDBDatabase>((resolve,reject)=>{
   const open=indexedDB.open('jr-controll-library',1)
   open.onupgradeneeded=()=>{
    open.result.createObjectStore('files',{autoIncrement:true})
    open.result.createObjectStore('folders')
   }
   open.onsuccess=()=>resolve(open.result)
   open.onerror=()=>reject(open.error)
  })
  const [names,keys,records]=await Promise.all([
   request('folders',s=>s.getAll()),request('files',s=>s.getAllKeys()),request('files',s=>s.getAll())
  ])
  names.forEach(f=>folders.add(f))
  records.forEach((r,i)=>add(Number(keys[i])+4,r))
  options();sidebar()
 }catch{notify('Lokale Mediathek nicht verfügbar');files.disabled=upload.disabled=el('newFolder').disabled=true
 el('storage').textContent='Kein lokaler Speicher verfügbar'}
}
