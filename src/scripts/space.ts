import {models,base,type Mesh,type Point} from './geometry'
const canvas=document.querySelector<HTMLCanvasElement>('#space')!
const ctx=canvas.getContext('2d')!
const buttons=[...document.querySelectorAll<HTMLButtonElement>('.focus-object')]
const plus=document.querySelector<HTMLButtonElement>('#plus')!
const minus=document.querySelector<HTMLButtonElement>('#minus')!
const zoomReadout=document.querySelector('#zoom')!
const {sin,cos,min,max}=Math
const clamp=(v:number,lo:number,hi:number)=>min(hi,max(lo,v))
let width=0,height=0,zoom=1,yaw=.22,pitch=.38,focus=-1,frame=0
let hitAreas:{x:number,y:number,r:number,i:number}[]=[]
const metal=Array.from({length:256},(_,i)=>'rgb('+i+','+i+','+min(255,Math.round(i*1.025))+')')
function shade(a:Point,b:Point,c:Point,finish:number){
 const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2],p=c[0]-a[0],q=c[1]-a[1],r=c[2]-a[2]
 const x=v*r-w*q,y=w*p-u*r,z=u*q-v*p
 const l=(z<0?-1:1)*(Math.hypot(x,y,z)||1)
 const nx=x/l,ny=y/l,nz=z/l
 const soft=clamp(.48+.45*ny-.3*nx,.05,1)
 const reflection=nx*.9+ny*.32
 const light=Math.exp(-((reflection+.42)**2)*36)+.9*Math.exp(-((reflection-.68)**2)*85)
 const rim=(1-nz)**3
 const value=finish===2?18+soft*24+light*25:finish===1?10+soft*24+light*65+rim*65:12+soft*103+light*156+rim*118
 return metal[clamp(Math.round(value),0,255)]
}
function render(){
 frame=0
 const cx=cos(yaw),sx=sin(yaw),cy=cos(pitch),sy=sin(pitch)
 const scale=zoom*min(width/(focus<0?8.6:2.9),(height-110)/3.1)
 function rotate(x:number,y:number,z:number):Point{
  const side=cx*x+sx*z,depth=cx*z-sx*x
  return [side,cy*(y-.88)-sy*depth,sy*(y-.88)+cy*depth]
 }
 function project([x,y,z]:Point):Point{
  const k=scale*12/(12-z)
  return [width/2+k*x,height*.48+3-k*y,z]
 }
 function draw(mesh:Mesh,offset:number){
  const vertices=mesh.vertices.map(([x,y,z])=>rotate(x+offset,y,z))
  const points=vertices.map(project)
  const faces=mesh.faces.map(f=>{
    const [a,b,c,d]=f.indices
    return {f,depth:points[a][2]+points[b][2]+points[c][2]+points[d][2]}
  }).sort((a,b)=>a.depth-b.depth)
  ctx.lineWidth=.65;ctx.lineJoin='round'
  for(const {f} of faces){
    const [a,b,c,d]=f.indices
    const color=shade(vertices[a],vertices[b],vertices[c],f.finish)
    ctx.beginPath()
    ctx.moveTo(points[a][0],points[a][1])
    ctx.lineTo(points[b][0],points[b][1])
    ctx.lineTo(points[c][0],points[c][1])
    ctx.lineTo(points[d][0],points[d][1])
    ctx.closePath()
    ctx.fillStyle=ctx.strokeStyle=color
    ctx.fill();ctx.stroke()
  }
 }
 ctx.clearRect(0,0,width,height)
 const glow=ctx.createRadialGradient(width*.47,height*.55,0,width*.5,height*.55,max(width*.64,height*.75))
 glow.addColorStop(0,'#2d3038');glow.addColorStop(1,'#08090b')
 ctx.fillStyle=glow;ctx.fillRect(0,0,width,height)
 ctx.lineWidth=.7;ctx.strokeStyle='#ffffff18'
 for(let i=-12;i<=12;i++){
  for(const sign of [-1,1]){
   const at=(d:number)=>project(rotate(sign===1?i/2:d,-.17,sign===1?d:i/2))
   const a=at(-6),b=at(6)
   ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()
  }
 }
 hitAreas=[]
 const indices=focus<0?(yaw>=0?[2,1,0]:[0,1,2]):[focus]
 for(const i of indices){
  const offset=focus<0?(i-1)*2.65:0
  draw(base,offset)
  // The footprint is projected into the same plane as the display stand.
  const [ox,oy]=project(rotate(offset,0,0))
  const radius=[.74,.61,.54][i]*scale
  ctx.save()
  ctx.translate(ox,oy)
  ctx.scale(1,max(.08,sy)*[1,.55,.72][i])
  const shadow=ctx.createRadialGradient(0,0,0,0,0,radius)
  shadow.addColorStop(0,'rgba(0,0,0,.92)')
  shadow.addColorStop(1,'rgba(0,0,0,0)')
  ctx.fillStyle=shadow
  ctx.fillRect(-radius,-radius,2*radius,2*radius)
  ctx.restore()
  draw(models[i],offset)
  // Draw the intaglio as a single planar inlay, clear of the bezel.
  if(i===1 && sy*12>1.14){
   ctx.beginPath()
   for(let j=0;j<32;j++){
    const a=j*Math.PI/16,r=j%2?.14:.408
    const [u,v]=project(rotate(offset+r*cos(a),1.856,r*sin(a)))
    if(j===0)ctx.moveTo(u,v)
    else ctx.lineTo(u,v)
   }
   ctx.closePath();ctx.fillStyle='#dedede';ctx.fill()
  }
  const [x,y,z]=project(rotate(offset,.96,0))
  hitAreas.unshift({x,y,r:max(23,1.18*scale*12/(12-z)),i})
  if(focus<0){
   const [px,py]=project(rotate(offset,-.12,1.08))
   ctx.fillStyle='#fafafa';ctx.font='12px monospace';ctx.textAlign='center'
   ctx.fillText('0'+(i+1),px,min(height-58,py+20))
  }
 }
 zoomReadout.textContent=Math.round(zoom*100)+'%'
 minus.disabled=zoom<=.7;plus.disabled=zoom>=(focus<0?1.2:1.9)
}
function update(){if(!frame)frame=requestAnimationFrame(render)}
function resize(){
 const ratio=min(2,window.devicePixelRatio||1)
 width=canvas.clientWidth;height=canvas.clientHeight
 canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio)
 ctx.setTransform(ratio,0,0,ratio,0,0)
 update()
}
new ResizeObserver(resize).observe(canvas)
function select(i:number){
 focus=i;zoom=1;yaw=i===1?-.46:.22;pitch=i===1?.59:.38
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 canvas.dataset.selection=String(i)
 update()
}
function orbit(dx:number,dy:number){
 yaw+=dx
 if(focus<0)yaw=clamp(yaw,-.66,.66)
 pitch=clamp(pitch+dy,.11,1.23)
 update()
}
function magnify(delta:number){
 const next=clamp(zoom+delta,.7,focus<0?1.2:1.9)
 if(next===zoom)return false
 zoom=next
 update()
 return true
}
// Preserve browser shortcuts and release page scrolling at the zoom limits.
canvas.addEventListener('wheel',event=>{
 if(!event.cancelable||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
 if(Math.abs(event.deltaX)>Math.abs(event.deltaY)||!event.deltaY)return
 const unit=event.deltaMode===1?32:event.deltaMode===2?height:1
 const pixels=clamp(event.deltaY*unit,-160,160)
 if(magnify(-pixels/1000))event.preventDefault()
},{passive:false})
buttons.forEach((b,i)=>b.onclick=()=>select(i===focus?-1:i))
document.querySelector('#origin')!.addEventListener('click',()=>select(-1))
plus.onclick=()=>magnify(.1)
minus.onclick=()=>magnify(-.1)
let drag:{x:number,y:number,id:number,distance:number}|undefined
canvas.onpointerdown=e=>{
 if(drag||e.button!==0)return
 canvas.setPointerCapture(e.pointerId)
 drag={x:e.clientX,y:e.clientY,id:e.pointerId,distance:0}
}
canvas.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 drag.distance+=Math.hypot(dx,dy)
 drag.x=e.clientX;drag.y=e.clientY
 if(drag.distance>5)orbit(dx/(focus<0?260:115),dy/225)
}
canvas.onlostpointercapture=canvas.onpointercancel=()=>{drag=undefined}
canvas.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 if(drag.distance<=5){
  const rect=canvas.getBoundingClientRect()
  const hit=hitAreas.find(p=>Math.hypot(e.clientX-rect.left-p.x,e.clientY-rect.top-p.y)<p.r)
  if(hit)select(hit.i===focus?-1:hit.i)
 }
 drag=undefined
}
canvas.onkeydown=e=>{
 switch(e.key){
  case 'ArrowLeft': orbit(-.12,0);break
  case 'ArrowRight': orbit(.12,0);break
  case 'ArrowUp': orbit(0,.1);break
  case 'ArrowDown': orbit(0,-.1);break
  case '+':case '=':magnify(.1);break
  case '-':magnify(-.1);break
  case '1':case '2':case '3':select(Number(e.key)-1);break
  case 'Home':case 'Escape':select(-1);break
  default:return
 }
 e.preventDefault()
}
resize()
