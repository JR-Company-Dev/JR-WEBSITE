import feed from './substack.json'
import {services} from './portfolio'
export const offerings = [
 {slug:'3d-motion-design', art:0, focus:['Licht, Bewegung und Timing','Light, motion and timing'], stages:[['Storyboard','Storyboard'],['Material und Licht','Materials and lighting'],['Animation und Schnitt','Animation and editing']]},
 {slug:'product-design', art:3, focus:['Proportion, Material und Funktion','Proportion, material and function'], stages:[['Formstudie','Form study'],['Modellierung','Modelling'],['Visualisierung','Visualisation']]},
 {slug:'jewelry-design', art:1, focus:['Form, Bedeutung und Detail','Form, meaning and detail'], stages:[['Historische Referenzen','Historical references'],['Entwurfszeichnung','Design sketch'],['3D-Modell','3D model']]},
 {slug:'creative-direction', art:2, focus:['Konzept, Bildsprache und Inszenierung','Concept, visual language and direction'], stages:[['Recherche','Research'],['Visuelles Konzept','Visual concept'],['Art Direction','Art direction']]}
].map((item,i)=>({...item,title:services[i],url:'/vorschau/services/'+item.slug+'/'}))


export const publication='https://josuarahn.substack.com/'
export const profile='https://substack.com/@josuarahn'
const topics=['History','Art','Culture','Symbolism']
const notes:Record<string,[number,string?]>={
 'online-library-treasures':[0,'grimani-capsule-collection'],
 'handmade-and-handpicked':[1],
 'the-perfect-cross-pendant':[3,'resurrection'],
 'patrik-muff':[1],
 'the-art-of-jewelry-on-album-covers':[1],
 'the-daily-jewelry-set':[2],
 'central-cees-jewelry-collection':[2],
 'generational-reading':[2],
 'genz-is-killing-conservative-brands':[2],
 'gucci-manes-jewelry-in-the-y2k-era':[0]
}
export const articles=feed.map(post=>{
 const slug=post.url.split('/').pop()!
 const [pillar,related]=notes[slug]
 return {...post,slug,topic:topics[pillar],pillar,related}
})
