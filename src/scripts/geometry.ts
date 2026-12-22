// Y is up. Vertices are defined once in object space, then projected by the camera.
export type Point=[number,number,number]
type Face={indices:number[], finish:number}
export type Mesh={vertices:Point[], faces:Face[]}
const {sin,cos,PI}=Math, tau=2*PI
function mesh():Mesh{return {vertices:[],faces:[]}}
function surface(m:Mesh,u:number,v:number,point:(a:number,b:number)=>Point,finish:number){
 const start=m.vertices.length
 for(let i=0;i<u;i++){
  for(let j=0;j<=v;j++)m.vertices.push(point(tau*i/u,j))
 }
 for(let i=0;i<u;i++)for(let j=0;j<v;j++){
  const a=start+i*(v+1)+j,b=start+((i+1)%u)*(v+1)+j
  m.faces.push({indices:[a,b,b+1,a+1],finish})
 }
}
function lathe(m:Mesh,profile:number[][],finish:number){
 surface(m,72,profile.length-1,(a,j)=>{
  const [radius,y]=profile[j]
  return [radius*cos(a),y,radius*sin(a)]
 },finish)
}
function bottle(){
 const m=mesh()
 lathe(m,[[0,0],[.44,0],[.49,.045],[.5,.1],[.5,1.14],[.485,1.2],[.44,1.24],[.24,1.31],[0,1.31]],1)
 lathe(m,[[.28,1.28],[.28,1.36],[.26,1.38],[.35,1.39],[.35,1.98],[.32,2.01],[0,2.01]],0)
 lathe(m,[[.5,.16],[.502,.18],[.5,.20]],0)
 return m
}
function signet(){
 const m=mesh()
 // Rounded oval shoulders and a continuous inner band.
 const section=[[.58,-.16],[.61,-.2],[.79,-.19],[.83,-.14],[.83,.14],[.79,.19],[.61,.2],[.58,.16],[.58,-.16]]
 surface(m,96,section.length-1,(a,j)=>{
  const [r,z]=section[j],t=Math.max(0,sin(a))**4
  const y=r*sin(a)+.83+(r>.75?.17*t:0)
  return [r*cos(a)*(1+.12*t),y,z*(1+1.25*t)]
 },0)
 lathe(m,[[.47,1.65],[.56,1.74],[.56,1.84],[.53,1.87],[.47,1.87],[.46,1.85]],0)
 lathe(m,[[.46,1.85],[0,1.85]],1)
 return m
}
function ornament(){
 const m=mesh()
 // A single tubular trefoil with a moving orthonormal cross section.
 const curve=(a:number):Point=>[(sin(a)+2*sin(2*a))*.31,1.036+(cos(a)-2*cos(2*a))*.31,-sin(3*a)*.31]
 surface(m,144,14,(a,j)=>{
  const p=curve(a),q=curve(a+.0001),x=q[0]-p[0],y=q[1]-p[1],z=q[2]-p[2]
  const h=Math.hypot(x,y),l=Math.hypot(x,y,z),u=.106*cos(tau*j/14),v=.106*sin(tau*j/14)
  return [p[0]-u*y/h-v*x*z/(h*l),p[1]+u*x/h-v*y*z/(h*l),p[2]+v*h/l]
 },0)
 return m
}
export const models=[bottle(),signet(),ornament()]
export const base=mesh()
lathe(base,[[1.11,-.16],[1.11,-.03],[1.08,0],[0,0]],2)
