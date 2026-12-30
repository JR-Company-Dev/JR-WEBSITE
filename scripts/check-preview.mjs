import {readdirSync,readFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
const projects=JSON.parse(read('src/data/migration.json'))
const pages=new Map()
const matches=(pattern,html)=>[...html.matchAll(pattern)].map(m=>m[1])
for(const path of readdirSync('dist',{recursive:true})){
 if(!path.endsWith('.html'))continue
 const html=read('dist/'+path)
 const url='/'+path.replace(/index\.html$/,'')
 assert.match(html,/<meta name="robots" content="noindex, nofollow">/,url)
 const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'')
 const ids=matches(/\sid="([^"]+)"/g,markup)
 assert.equal(ids.length,new Set(ids).size,'Duplicate id in '+url)
 const transitions=matches(/style="view-transition-name:([^"]+)"/g,markup)
 assert.equal(transitions.length,new Set(transitions).size,'Duplicate transition in '+url)
 pages.set(url,{ids,markup})
}
assert(pages.has('/')&&pages.has('/vorschau/')&&pages.has('/vorschau/controll/'))
let links=0,photos=0
for(const [path,{markup}] of pages){
 for(const href of matches(/<a\b[^>]*?\shref="([^"]+)"/g,markup)){
  const url=new URL(href,'https://preview.invalid'+path)
  if(url.hostname!=='preview.invalid')continue
  const destination=pages.get(url.pathname)
  assert(destination,path+' → '+href)
  const id=url.hash.slice(1).replace(/^return-work-/,'work-')
  if(id)assert(destination.ids.includes(id),path+' → '+href)
  links++
 }
}
for(const p of projects){
 const page=pages.get('/vorschau/projekte/'+p.slug+'/')
 assert(page,p.slug)
 assert.equal(p.body.length,p.bodyEN.length,p.slug+' translations')
 const images=matches(/<a\s+data-photo[^>]*?href="([^"]+)"/g,page.markup)
 const frames=matches(/<button[^>]*?data-src="([^"]+)"/g,page.markup)
 assert.deepEqual(images,frames,p.slug+' gallery sequence')
 assert.equal(frames.length,p.images.length,p.slug)
 photos+=frames.length
 if(p.vimeo)assert(page.ids.includes('watch'),p.slug)
}
console.log(pages.size+' pages, '+links+' internal links, '+projects.length+' projects, '+photos+' gallery entries verified.')
const feed=JSON.parse(read('src/data/substack.json'))
const editorial=pages.get('/vorschau/editorial/').markup
assert(feed.length>0)
assert.equal(new Set(feed.map(post=>post.url)).size,feed.length)
for(const post of feed){
 const url=new URL(post.url)
 assert.equal(url.origin,'https://josuarahn.substack.com')
 assert(url.pathname.startsWith('/p/'))
 assert.equal(new URL(post.cover).origin,'https://substackcdn.com')
 assert(editorial.includes('href="'+post.url+'"'),post.title)
 assert(editorial.includes('datetime="'+post.date+'"'),post.title)
}
console.log(feed.length+' Substack article destinations and dates verified.')

for(const route of ['/','/vorschau/','/vorschau/studie/','/vorschau/experience/']){
 const page=pages.get(route)
 for(const id of ['home','jewel','collection','services','pillars','editorial','about','contact']){
  assert(page?.ids.includes(id),route+' missing landing section '+id)
 }
}
