import {projects,pillars} from '../data/portfolio'
import {chooseCover,media,preview} from './media'
type Photo={source:number,alt:string[]}
export type Content={subtitle:string[],body:string[],process:string[],film:string,themes:number[],photos:Photo[]}
type RecordInfo={sourceSlug?:string,title:string[],content?:Content}
export function localPhoto(p:RecordInfo|undefined,id:number){
 return !!p?.content?.photos.some(photo=>photo.source===id)
}
const el=<T extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as T
const dialog=el<HTMLDialogElement>('contentEditor')
const fields=['subtitle','bodyText','processText','filmURL'].map(id=>el<HTMLInputElement|HTMLTextAreaElement>(id))
const checks=[...dialog.querySelectorAll<HTMLInputElement>('[data-theme-id]')]
const note=el('contentStatus')
const reader=el('readContent')
function vimeo(value:string){
 try{
  const u=new URL(value)
  if(u.protocol!=='https:'||u.username||u.password||u.port)return false
  return u.hostname==='player.vimeo.com'?/^\/video\/\d+\/?$/.test(u.pathname):
   ['www.vimeo.com','vimeo.com'].includes(u.hostname)&&/^\/\d+(\/[a-zA-Z0-9]+)?\/?$/.test(u.pathname)
 }catch{return false}
}
export function openContent(p:RecordInfo,commit:(value:Content)=>boolean){
 const original=projects.find(r=>r.slug===p.sourceSlug)
 const draft:Content=structuredClone(p.content??{
  subtitle:original?.media??['',''],body:[original?.body.join('\n\n')??'',original?.bodyEN.join('\n\n')??''],
  process:['',''],film:original?.vimeo??'',themes:original?.themes??[],
  photos:original?.images.map((_,i)=>({source:-1-i,alt:['','']}))??[]
 })
 let lang=0,reading=false,saved=JSON.stringify(draft)
 note.textContent=''
 function image(photo:Photo,i:number){
  if(photo.source>=0&&media.has(photo.source))return preview(photo.source,false,'content-'+i+'-')
  const img=new Image()
  img.loading='lazy';img.alt=photo.alt[lang]
  const src=original?.images[-1-photo.source]
  if(src)img.src=src
  else img.alt='Medium fehlt'
  return img
 }
 function list(){
  const order=el('photoOrder')
  order.replaceChildren()
  draft.photos.forEach((photo,i)=>{
   const row=document.createElement('div')
   const alt=document.createElement('input')
   alt.placeholder=lang?'Alt text · EN':'Alternativtext · DE'
   alt.setAttribute('aria-label',alt.placeholder+' '+(i+1))
   alt.value=photo.alt[lang]
   alt.oninput=()=>{photo.alt[lang]=alt.value}
   row.append(String(i+1),image(photo,i),alt)
   for(const [delta,label] of [[-1,'↑'],[1,'↓'],[0,'×']] as const){
    const button=document.createElement('button')
    button.textContent=label
    button.setAttribute('aria-label','Bild '+(i+1)+' '+(delta===0?'entfernen':delta===1?'nach unten':'nach oben'))
    button.disabled=delta!==0&&!draft.photos[i+delta]
    button.onclick=()=>{
     draft.photos.splice(i,1)
     if(delta)draft.photos.splice(i+delta,0,photo)
     list()
     const target=order.children[Math.min(i+delta,draft.photos.length-1)]
     target?.querySelector('input')?.focus({preventScroll:true})
     target?.scrollIntoView({block:'nearest'})
    }
    row.append(button)
   }
   order.append(row)
  })
 }
 function show(){
  const title=p.title[lang]||p.title[0]||'Ohne Titel'
  el('contentName').textContent=title
  el('contentDE').setAttribute('aria-pressed',String(!lang))
  el('contentEN').setAttribute('aria-pressed',String(!!lang))
  el('contentInputs').hidden=reading;reader.hidden=!reading
  el('contentRead').textContent=reading?'Bearbeiten':'Leseansicht'
  if(!reading){
   const values=[draft.subtitle[lang],draft.body[lang],draft.process[lang],draft.film]
   fields.forEach((f,i)=>f.value=values[i])
   checks.forEach((c,i)=>c.checked=draft.themes.includes(i))
   list()
   return
  }
  reader.replaceChildren()
  const line=(tag:string,text:string)=>{
   const node=document.createElement(tag);node.textContent=text;reader.append(node);return node
  }
  line('small',draft.themes.map(i=>pillars[i].name[lang]).join(' · '))
  line('h3',title);line('p',draft.subtitle[lang])
  if(vimeo(draft.film)){
   const a=line('a','Vimeo ↗') as HTMLAnchorElement
   a.href=draft.film;a.target='_blank';a.rel='noopener'
  }
  line('p',draft.body[lang])
  draft.photos.forEach((photo,i)=>reader.append(image(photo,i)))
  if(draft.process[lang]){line('h4','Behind the Process');line('p',draft.process[lang])}
 }
 fields.forEach((f,i)=>f.oninput=()=>{
  if(i===3)draft.film=f.value.trim()
  else [draft.subtitle,draft.body,draft.process][i][lang]=f.value
  note.textContent=''
 })
 checks.forEach(c=>c.onchange=()=>{draft.themes=checks.flatMap((c,i)=>c.checked?[i]:[])})
 el('contentDE').onclick=()=>{lang=0;show()}
 el('contentEN').onclick=()=>{lang=1;show()}
 el('contentRead').onclick=()=>{reading=!reading;show()}
 el('addPhoto').onclick=()=>chooseCover(id=>{
  draft.photos.push({source:id,alt:['','']});list()
  el('photoOrder').lastElementChild?.scrollIntoView({block:'nearest'})
 },'Bild hinzufügen')
 el('saveContent').onclick=()=>{
  if(draft.film&&!vimeo(draft.film)){
   reading=false;show();fields[3].focus()
   note.textContent='Bitte einen gültigen HTTPS-Link zu einem Vimeo-Video eintragen.'
   return
  }
  if(!commit(structuredClone(draft))){
   note.textContent='Speichern nicht möglich. Bitte lokalen Speicher prüfen. Die Arbeitskopie bleibt offen.'
   return
  }
  saved=JSON.stringify(draft);dialog.close()
 }
 const discard=()=>saved===JSON.stringify(draft)||confirm('Nicht übernommene Änderungen verwerfen?')
 dialog.oncancel=e=>{if(!discard())e.preventDefault()}
 el('leaveContent').onclick=()=>{if(discard())dialog.close()}
 dialog.onclose=()=>{reader.replaceChildren();el('photoOrder').replaceChildren()}
 show();dialog.showModal();dialog.scrollTop=0
}
