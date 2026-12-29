import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js'
import logo from '../assets/brand/jr.svg?raw'

// Sample geometry. The local pivot is on the rear hinge, the logo follows its own arc.
export function setup(canvas:HTMLCanvasElement){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
 renderer.setPixelRatio(Math.min(1.7,devicePixelRatio))
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.1,45)
 camera.position.set(0,4.55,9.7)
 camera.lookAt(0,.84,0)
 const pmrem=new T.PMREMGenerator(renderer)
 const room=new RoomEnvironment()
 scene.environment=pmrem.fromScene(room,.04).texture
 room.dispose();pmrem.dispose()
 scene.environmentIntensity=.58
 const world=new T.Group();scene.add(world)
 const hotspot=document.getElementById('clasp')!
 const projected=new T.Vector3()
 const grain=new Uint8Array(256*256*4)
 for(let i=0;i<grain.length;i+=4){
  const tone=125+Math.random()*130
  grain.set([tone,tone,tone,255],i)
 }
 const nap=new T.DataTexture(grain,256,256)
 nap.magFilter=T.LinearFilter;nap.minFilter=T.LinearMipmapLinearFilter;nap.generateMipmaps=true
 nap.wrapS=nap.wrapT=T.RepeatWrapping;nap.repeat.set(2,2);nap.needsUpdate=true
 const lid=new T.Group();world.add(lid);lid.position.set(0,.28,-1.34)
 const gold=new T.MeshStandardMaterial({color:0xffc64a,roughness:.22,metalness:.94,envMapIntensity:1.55})
 const pale=new T.MeshStandardMaterial({color:0xffdf8c,roughness:.18,metalness:.82,envMapIntensity:1.65})
 const pad=new T.MeshPhysicalMaterial({color:0x041373,map:nap,bumpMap:nap,bumpScale:.005,roughness:.89,sheen:.76,sheenColor:0x193bce,sheenRoughness:.65})
 const inside=new T.MeshPhysicalMaterial({color:0x020932,map:nap,bumpMap:nap,bumpScale:.006,roughness:.86,sheen:.58,sheenColor:0x1630c0,sheenRoughness:.55})
 const ink=new T.MeshStandardMaterial({color:0x01031b,roughness:.8})
 const dot=new T.SphereGeometry(1,24,16)
 function object(parent:T.Object3D,geom:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number){
  const mesh=new T.Mesh(geom,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh
 }
 function ball(parent:T.Object3D,mat:T.Material,x:number,y:number,z:number,a:number,b:number,d:number){
  const mesh=object(parent,dot,mat,x,y,z);mesh.scale.set(a,b,d);return mesh
 }
 function box(parent:T.Object3D,mat:T.Material,w:number,h:number,d:number,r:number,y:number,z=0){
  return object(parent,new RoundedBoxGeometry(w,h,d,5,r),mat,0,y,z)
 }
 function wire(parent:T.Object3D,pts:T.Vector3[],r:number,mat=gold,closed=false){
  return object(parent,new T.TubeGeometry(new T.CatmullRomCurve3(pts,closed),Math.max(30,pts.length*2),r,10,closed),mat,0,0,0)
 }
 function trim(parent:T.Object3D,w:number,d:number,y:number,z:number,r:number,mat=gold){
  const pts=[]
  for(let n=0;n<4;n++){
   const x=n===0||n===3?1:-1,k=n<2?1:-1
   for(let i=0;i<=10;i++){
    const a=(n+i/10)*Math.PI/2
    pts.push(new T.Vector3((w/2-.29)*x+.29*Math.cos(a),y,z+k*(d/2-.29)+.29*Math.sin(a)))
   }
  }
  wire(parent,pts,r,mat,true)
 }
 box(world,ink,3.55,.18,2.52,.085,-.60)
 box(world,pad,3.84,.85,2.87,.31,-.18)
 box(world,gold,3.79,.11,2.82,.05,.18)
 box(world,inside,3.74,.17,2.76,.08,.23)
 trim(world,3.57,2.62,.31,0,.026,pale)
 trim(world,3.38,2.43,.32,0,.009)
 trim(world,3.66,2.68,-.46,0,.014)
 for(const i of [-1,1]){
  const pillow=box(world,inside,3.26,.32,1.08,.16,.32,i*.555)
  pillow.rotation.x=-i*.078
  const hinge=object(world,new T.CylinderGeometry(.085,.085,.62,24),gold,1.03*i,.285,-1.34)
  hinge.rotation.z=Math.PI/2
 }
 box(lid,pad,3.84,.59,2.87,.27,.39,1.34)
 box(lid,gold,3.78,.09,2.81,.044,.142,1.34)
 box(lid,inside,3.72,.14,2.77,.066,.094,1.34)
 box(lid,pad,3.35,.20,2.36,.1,.047,1.34)
 trim(lid,3.54,2.57,.018,1.34,.022,pale)
 trim(lid,3.22,2.21,-.05,1.34,.01)
 trim(lid,3.67,2.7,.54,1.34,.013)
 // Gold foil rosette, inlaid on both sides of the lid.
 function engraving(y:number){
  const paths=[]
  for(let j=0;j<20;j++){
   const a=j*Math.PI/10
   for(let i=0;i<64;i++){
    for(let k=0;k<2;k++){
     const t=(i+k)*Math.PI/32,x=.86*Math.cos(t),z=.36*Math.sin(t)
     paths.push(x*Math.cos(a)-z*Math.sin(a),y,1.34+x*Math.sin(a)+z*Math.cos(a))
    }
   }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(paths,3))
  lid.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:0xffedb4,opacity:.46,transparent:true})))
 }
 engraving(.689);engraving(-.057)
 // A temporary winged clasp. The final bee will be supplied by Josua.
 const bee=new T.Group();world.add(bee);bee.position.set(0,-.075,1.453)
 ball(bee,gold,0,-.04,0,.098,.172,.07)
 ball(bee,pale,0,.129,0,.075,.075,.064)
 for(let i=0;i<3;i++)ball(bee,ink,0,-.12+i*.055,.045,.086,.013,.024)
 for(const sign of [-1,1]){
  for(const [x,y,a,l] of [[.20,.09,.50,.193],[.165,-.062,-.48,.131]]){
   const wing=ball(bee,pale,sign*x,y,0,l,.074,.022)
   wing.rotation.z=sign*a
   const inset=ball(bee,gold,sign*x,y,.015,l*.83,.052,.013)
   inset.rotation.z=sign*a
  }
  wire(bee,[new T.Vector3(sign*.025,.14,.02),new T.Vector3(sign*.068,.225,.02),new T.Vector3(sign*.128,.239,.01)],.009)
 }
 const mark=new T.Group();world.add(mark)
 const data=new SVGLoader().parse(logo)
 for(const shape of data.paths[0].subPaths){
  const pts=shape.getPoints(48).map(p=>new T.Vector3((p.x-904)*.00088,(1268-p.y)*.00088,0))
  wire(mark,pts,.038,pale)
  for(const p of [pts[0],pts[pts.length-1]])ball(mark,pale,p.x,p.y,0,.038,.038,.038)
 }
 const lamp=new T.DirectionalLight(0xfff0cc,2.55);lamp.position.set(-4,6,3);scene.add(lamp)
 const rim=new T.DirectionalLight(0xa6caff,3.5);rim.position.set(3.5,4,-3);scene.add(rim)
 const light=new T.PointLight(0xffdc83,6,8);scene.add(light)
 const sat=(n:number)=>Math.max(0,Math.min(1,n))
 const smooth=(n:number)=>{const a=sat(n);return a*a*(3-2*a)}
 let w=0,h=0
 return (progress:number,px:number,py:number,still:boolean)=>{
  if(w!==canvas.clientWidth||h!==canvas.clientHeight){
   w=canvas.clientWidth;h=canvas.clientHeight
   if(!w||!h)return
   renderer.setSize(w,h,false);camera.aspect=w/h
   camera.fov=29/Math.min(1,camera.aspect*1.04);camera.updateProjectionMatrix()
  }
  const t=still?.79:progress,open=smooth(t/.56),jump=sat((t-.23)/.59)
  const lift=1-Math.pow(1-jump,3)+.21*Math.sin(Math.PI*jump)
  lid.rotation.x=-.58-open*1.37
  world.rotation.y=-.42+.59*open+.15*px
  world.rotation.x=.06+py*.07
  world.position.y=.38-.68*open
  world.scale.setScalar(Math.min(1,canvas.parentElement!.clientWidth>757?canvas.parentElement!.clientWidth*.49/h:1)*(1-.105*open))
  mark.position.set(0,.52+2.10*lift,.37+.45*lift)
  mark.rotation.set(-1.46+1.4*smooth(jump*1.9),-.45*(1-jump)+px*.15,-.14*Math.sin(Math.PI*jump))
  mark.scale.setScalar(.53+.47*smooth(jump*1.9))
  light.position.set(-2+4*t+px*1.5,2.6+py,3.4)
  renderer.render(scene,camera)
  bee.getWorldPosition(projected).project(camera)
  hotspot.style.left=(canvas.offsetLeft+(1+projected.x)*w/2)+'px'
  hotspot.style.top=(canvas.offsetTop+(1-projected.y)*h/2)+'px'
 }
}
