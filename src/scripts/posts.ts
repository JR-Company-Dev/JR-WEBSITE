import {articles} from '../data/sections'
import {media,chooseCover,preview} from './media'

type Copy={title:string,topic:string,intro:string,text:string,url:string}
type Post={source?:string,copy:Copy[],date:string,cover:number,ready:boolean,trash:boolean}
const key='jr-controll-posts-v1'
const empty=():Copy=>({title:'',topic:'',intro:'',text:'',url:''})
const imports:Post[]=articles.map(a=>({
 copy:[empty(),{...empty(),title:a.title,intro:a.subtitle,topic:a.topic,url:a.url}],
 source:a.slug,date:a.date,cover:-2,ready:true,trash:false
}))
let posts=imports.slice()
let readable=true
try{
 const saved=JSON.parse(localStorage.getItem(key)??'null')
 if(saved!==null){
  if(!Array.isArray(saved)||!saved.every(p=>Array.isArray(p?.copy)&&p.copy.length===2&&p.copy.every((c:Copy)=>Object.keys(empty()).every(k=>typeof c?.[k as keyof Copy]==='string'))))throw Error()
  // The source slug survives edits to the local links and moves to the trash.
  posts=[...imports.filter(item=>!saved.some(p=>p.source===item.source||p.copy.some((c:Copy)=>c.url===item.copy[1].url))),...saved]
 }
}catch{readable=false}
const title=(p:Post)=>(p.source?p.copy[1].title.trim():p.copy[0].title.trim()||p.copy[1].title.trim())||'Ohne Titel'
export function coverUses(id:number){
 return posts.filter(p=>p.cover===id).map(p=>'JR Editorial · '+title(p)+(p.trash?' (Papierkorb)':''))
}
function link(value:string){
 try{
  const url=new URL(value)
  if(url.protocol==='https:'&&!url.username&&!url.password)return url.href
 }catch{}
 return ''
}
function issue(p:Post){
 if(p.source){
  const c=p.copy[1]
  if(!c.title.trim())return 'Englischer Titel fehlt.'
  return link(c.url)?'':'Gültigen Substack-Link ergänzen.'
 }
 const invalid=p.copy.findIndex(c=>c.url.trim()&&!link(c.url))
 if(invalid>=0)return 'Bitte den '+(invalid?'englischen':'deutschen')+' Link als gültige HTTPS-Adresse eintragen.'
 if(!p.copy[0].title.trim())return 'Für „Bereit“ fehlt der deutsche Titel.'
 if(!p.copy[0].text.trim()&&!link(p.copy[0].url))return 'Für „Bereit“ einen deutschen Beitrag oder einen Link ergänzen.'
 return ''
}
export function setupPosts(stop:()=>void){
 const el=<T extends HTMLElement=HTMLButtonElement>(id:string)=>document.getElementById(id) as T
 const dialog=el<HTMLDialogElement>('posts'),list=el('postList'),reader=el('postReader')
 const input=(id:string)=>el<HTMLInputElement>(id)
 const filter=el<HTMLSelectElement>('postFilter'),search=input('postSearch'),date=input('postDate')
 const fields:Record<keyof Copy,HTMLInputElement|HTMLTextAreaElement>={
  title:input('postName'),topic:input('postTopic'),intro:el<HTMLTextAreaElement>('postIntro'),
  text:el<HTMLTextAreaElement>('postText'),url:input('postURL')
 }
 let current=posts[0],language=0,reading=false
 const note=(s:string)=>el('postNote').textContent=s
 function save(){
  if(!readable)return note('Lokale Beiträge nicht lesbar. Speichern gesperrt.')
  try{localStorage.setItem(key,JSON.stringify(posts));note('Lokal gespeichert · Keine Veröffentlichung')}
  catch{note('Speichern fehlgeschlagen. Bitte den lokalen Speicher prüfen.')}
 }
 function matches(p:Post){
  const n=filter.selectedIndex
  if(p.trash!==(n===3)||n===1&&p.ready||n===2&&!p.ready)return false
  return (p.source?[p.copy[1]]:p.copy).some(c=>(c.title+' '+c.topic).toLowerCase().includes(search.value.trim().toLowerCase()))
 }
 function refresh(){
  list.replaceChildren()
  const shown=posts.filter(matches)
  if(!shown.includes(current))current=shown[0]
  for(const p of shown){
   const b=document.createElement('button'),meta=document.createElement('small')
   b.setAttribute('aria-pressed',String(p===current))
   meta.textContent=[p.copy[p.source?1:language].topic,p.date,p.source?'Substack':'',p.trash?'Papierkorb':p.ready?'Bereit':'Entwurf'].filter(Boolean).join(' · ')
   b.append(p.copy[p.source?1:language].title.trim()||title(p),meta)
   b.onclick=()=>{current=p;reading=false;refresh();show()}
   list.append(b)
  }
  if(!shown.length)list.textContent='Keine Beiträge in dieser Ansicht.'
  el('postEditor').hidden=!current
 }
 function paintCover(node:HTMLElement){
  node.replaceChildren()
  const source=articles.find(a=>a.slug===current.source)
  if(current.cover===-2&&source){
   const image=new Image()
   image.alt='';image.src=source.cover;image.referrerPolicy='no-referrer'
   image.onerror=()=>image.remove()
   node.append(image)
  }else if(media.has(current.cover))node.append(preview(current.cover,false,'editorial-'))
  else if(node!==reader)node.textContent=current.cover<0?'Kein Titelbild':'Bild fehlt'
 }
 function read(c:Copy){
  paintCover(reader)
  function add(tag:string,text:string){
   if(!text)return
   const n=document.createElement(tag);n.textContent=text;reader.append(n)
  }
  add('small',[c.topic,current.date].filter(Boolean).join(' · '))
  add('h3',c.title||'Ohne Titel')
  add('strong',c.intro);add('p',c.text)
  if(link(c.url)){
   const a=document.createElement('a')
   a.href=link(c.url);a.target='_blank';a.rel='noopener noreferrer'
   a.textContent='Substack ↗ · '+new URL(a.href).hostname
   reader.append(a)
  }
 }
 function validate(){
  const error=issue(current)
  el('postWarning').textContent=current.trash?'Im Papierkorb bleibt das Titelbild reserviert.':error
  el('postReady').disabled=!!error
  el('postReady').textContent=current.ready?'Zurück zum Entwurf':'Als bereit markieren'
 }
 function show(){
  if(!current)return
  const locale=current.source?1:language
  el('postDE').hidden=!!current.source
  const c=current.copy[locale]
  el('postEditor').scrollTop=0
  el('postDE').setAttribute('aria-pressed',String(!locale))
  el('postEN').setAttribute('aria-pressed',String(!!locale))
  el('postFields').hidden=reading
  reader.hidden=!reading
  reader.replaceChildren();el('postCover').replaceChildren()
  el('readPost').textContent=reading?'Bearbeiten':'Leseansicht'
  if(reading){read(c);return}
  paintCover(el('postCover'))
  el('clearCover').hidden=current.cover===-1
  for(const k of Object.keys(fields) as (keyof Copy)[])fields[k].value=c[k]
  fields.text.placeholder=current.source?'Volltext auf Substack · Hier kannst du einen lokalen Entwurf anlegen.':''
  date.value=current.date
  el('postTopics').replaceChildren(...(locale?['History','Art','Culture','Symbolism']:['Geschichte','Kunst','Kultur','Symbolismus']).map(t=>new Option(t,t)))
  el('trashPost').textContent=current.trash?'Wiederherstellen':'In den Papierkorb'
  el('postReady').hidden=current.trash
  validate()
 }
 function reset(){search.value='';filter.selectedIndex=0}
 function update(){
  if(issue(current))current.ready=false
  if(!matches(current)){reset();if(current.trash)filter.selectedIndex=3}
  save();refresh();validate()
 }
 for(const k of Object.keys(fields) as (keyof Copy)[])fields[k].oninput=()=>{
  current.copy[current.source?1:language][k]=fields[k].value;update()
 }
 date.oninput=()=>{current.date=date.value;update()}
 el('journal').onclick=()=>{
  stop();reset();language=0;reading=false
  note('Lokal · Keine Veröffentlichung')
  refresh();show();dialog.showModal()
  if(!readable)note('Lokale Beiträge nicht lesbar. Speichern gesperrt.')
 }
 el('exitPosts').onclick=()=>dialog.close()
 search.oninput=filter.onchange=()=>{reading=false;refresh();show()}
 for(const [i,id] of ['postDE','postEN'].entries())el(id).onclick=()=>{language=i;refresh();show()}
 el('readPost').onclick=()=>{reading=!reading;show()}
 el('newPost').onclick=()=>{
  reset();language=0;reading=false
  current={copy:[empty(),empty()],date:'',ready:false,trash:false,cover:-1}
  posts.unshift(current);update();show();list.scrollTop=0;fields.title.focus()
 }
 el('pickCover').onclick=()=>chooseCover(id=>{current.cover=id;update();show()})
 el('clearCover').onclick=()=>{current.cover=-1;update();show()}
 el('postReady').onclick=()=>{current.ready=!current.ready;update()}
 el('trashPost').onclick=()=>{
  current.trash=!current.trash;current.ready=false
  if(!current.trash)reset()
  save();refresh();show()
 }
}
