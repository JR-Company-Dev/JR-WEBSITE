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
const topics=[['Geschichte','History'],['Kunst','Art'],['Kultur','Culture'],['Symbolismus','Symbolism']]
// Translation drafts and suggested links are separate from the original publication data.
const notes:Record<string,[string,string,number,string?]>={
 'online-library-treasures':['Schätze in digitalen Bibliotheken','Eine Entdeckungsreise durch digitale Bibliotheken zum Thema Schmuck.',0,'grimani-capsule-collection'],
 'handmade-and-handpicked':['Handgemacht und handverlesen','Wie sich Verkaufen und Gestalten verbinden lassen.',1],
 'the-perfect-cross-pendant':['Der perfekte Kreuzanhänger','Ein persönlicher Blick auf Proportionen, Symbolik und die Details, die einen Kreuzanhänger für mich stimmig machen.',3,'resurrection'],
 'patrik-muff':['Patrik Muff','Kunst, die man tragen kann.',1],
 'the-art-of-jewelry-on-album-covers':['Schmuck als Kunst auf Albumcovern','Wie Schmuck zum Kunstwerk wird und Albumcover zum kulturellen Erbe werden.',1],
 'the-daily-jewelry-set':['Schmuck für jeden Tag','Ein persönlicher Leitfaden vom ersten Schmuckstück bis zum eigenen Set.',2],
 'central-cees-jewelry-collection':['Central Cees Schmucksammlung','Die Roségold-Kollektion.',2],
 'generational-reading':['Lesen im Wandel der Generationen','Wie schnell sich unsere Lesegewohnheiten im letzten Jahrzehnt verändert haben – vom gedruckten Buch bis zum Smartphone und zu sozialen Medien.',2],
 'genz-is-killing-conservative-brands':['Wie die Gen Z konservative Marken verdrängt','Warum die Generation Z aus meiner Sicht zum Verschwinden von Marken beiträgt.',2],
 'gucci-manes-jewelry-in-the-y2k-era':['Gucci Manes Schmuck in der Y2K-Ära','Warum Gucci Mane für mich die beste Schmucksammlung der Y2K-Ära hatte.',0]
}
export const articles=feed.map(post=>{
 const slug=post.url.split('/').pop()!
 const [title,intro,pillar,related]=notes[slug]
 return {...post,slug,title:[title,post.title],intro:[intro,post.subtitle],topic:topics[pillar],pillar,related}
})
