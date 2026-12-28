import records from './migration.json'
// Zweisprachige Entwürfe. Nur öffentlich zeigbare Inhalte hier ablegen.
export const services = ['3D Motion Design','Product Design','Jewelry Design','Creative Direction']
// Beispieljahre dienen ausschließlich zum Testen der Archivfilter.
export const samples = [
  { slug:'alve', featured:true, year:2026, illustration:0,
    title:['ALVE','ALVE'], service:services[0], media:['Produktanimation','Product animation'],
    process:['Lichtstudie und finaler Frame','Lighting study and final frame'] },
  { slug:'siegelring', featured:true, year:2025, illustration:1,
    title:['Siegelring','Signet ring'], service:services[2], media:['Formstudie','Form study'],
    process:['Skizze der Gravur','Engraving sketch'] },
  { slug:'ornament', featured:false, year:2025, illustration:2,
    title:['Ornament','Ornament'], service:'Experimental', media:['Geometriestudie','Geometry study'] }
]
export const projects=records.map(record=>{
 const categories=record.disciplines.map(i=>services[i])
 if(!categories.length)categories.push('Fotografie')
 return {...record,title:[record.name,record.name],media:[record.subtitle,record.subtitleEN],categories,service:categories[0]}
})
export const archive=projects
export const collection = projects.filter(p=>p.featured)
export const projectUrl = (slug:string)=>'/vorschau/projekte/'+slug+'/'
export const pillars = [
  { name:['Geschichte','History'], question:['Was ist die Geschichte des Produkts?','What is the story behind the product?'] },
  { name:['Kunst','Art'], question:['Wo liegt sein künstlerischer Wert?','Where does its artistic value lie?'] },
  { name:['Kultur','Culture'], question:['Warum hat es kulturelle Relevanz?','Why does it matter culturally?'] },
  { name:['Symbolismus','Symbolism'], question:['Welche Symbolik trägt es nach außen?','What symbolism does it convey?'] }
]
export const manifesto = [
  ['Schönheit und Technik haben Überschneidungen. Und ich verbinde beides.', 'Beauty and technology overlap. I bring the two together.'],
  ['Für mich sind Kunst, Kultur, Geschichte und Symbolismus mein Brunnen, aus dem ich Kreativität schöpfe, um Produkte, Animationen und Design zu erschaffen.', 'Art, culture, history and symbolism are the well I draw from when creating products, animations and designs.']
]
export const vocabulary = [['Symbolismus','Symbolism'],['Material','Material'],['Ornamente','Ornaments'],['Form','Form'],['Objekte','Objects'],['Farbe','Colour']]
