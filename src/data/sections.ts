import {services} from './portfolio'
export const offerings = [
 {slug:'3d-motion-design', art:0, focus:['Licht, Bewegung und Timing','Light, motion and timing'], stages:[['Storyboard','Storyboard'],['Material und Licht','Materials and lighting'],['Animation und Schnitt','Animation and editing']]},
 {slug:'product-design', art:3, focus:['Proportion, Material und Funktion','Proportion, material and function'], stages:[['Formstudie','Form study'],['Modellierung','Modelling'],['Visualisierung','Visualisation']]},
 {slug:'jewelry-design', art:1, focus:['Form, Bedeutung und Detail','Form, meaning and detail'], stages:[['Historische Referenzen','Historical references'],['Entwurfszeichnung','Design sketch'],['3D-Modell','3D model']]},
 {slug:'creative-direction', art:2, focus:['Konzept, Bildsprache und Inszenierung','Concept, visual language and direction'], stages:[['Recherche','Research'],['Visuelles Konzept','Visual concept'],['Art Direction','Art direction']]}
].map((item,i)=>({...item,title:services[i],url:'/vorschau/services/'+item.slug+'/'}))

// Ergänzen, sobald Josua die Publikation und die einzelnen Beiträge bestätigt hat.
export const publication:string = ''
type Entry={title:string[], topic:string[], intro:string[], url?:string, date?:string, minutes?:number}
export const articles:Entry[]=[
 {title:['Der Siegelring','The signet ring'],topic:['Geschichte','History'],intro:['Wie wird ein persönliches Zeichen zum Ausdruck von Autorität?','How does a personal mark become a symbol of authority?']},
 {title:['Goldstadt Pforzheim','Pforzheim, city of gold'],topic:['Kultur','Culture'],intro:['Wie prägte das Schmuckhandwerk eine ganze Stadt?','How did jewellery making shape an entire city?']},
 {title:['Das Kreuz als Anhänger','The cross as a pendant'],topic:['Symbolismus','Symbolism'],intro:['Wo begegnen sich Glaube und Form?','Where do faith and form meet?']}
]
