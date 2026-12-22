const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function pillar(n){
 const flute=many(18,i=>{let t=(i+1)*Math.PI/19;return '<path d="M'+(100-33*Math.cos(t))+' 85 L'+(100-40*Math.cos(t))+' 367" stroke-width="'+(.4+Math.sin(t)*1.3)+'"/>'})
 const capitals=[
 '<path d="M36 40H164V54H36ZM45 55Q50 73 66 75H134Q150 73 155 55ZM49 61H151M54 66H146M60 71H140"/>',
 '<path d="M33 48Q100 30 167 48M45 48H155M55 54H145M61 60H139"/>'+[0,1].map(i=>'<g transform="translate('+(i?150:50)+' 58) scale('+(i?-1:1)+' 1)"><path d="M20 17C28 -19 -15 -29 -19 -3C-22 21 14 27 14 3C14 -11 -9 -15 -12 0C-14 12 7 15 7 3Q7 -6 -4 -1Q-6 7 2 4"/></g>').join(''),
 '<path d="M35 37H165V44H35ZM40 44L66 75H134L160 44Z"/>'+many(7,i=>'<path d="M'+(57+i*14)+' 44 l14 15 -14 15 -14 -15Z"/>'),
 '<path d="M34 34H166V42H34ZM43 42Q65 52 66 76H134Q135 52 157 42ZM48 46H152M60 61H140"/><circle cx="100" cy="58" r="20" fill="#002eff"/>'+many(16,i=>'<path d="M100 45V40" transform="rotate('+i*22.5+' 100 58)"/>')+'<path d="M100 45V70M91 54H109" stroke-width="3"/>']
 return '<svg viewBox="0 0 200 440" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M60 367L67 84H133L140 367ZM62 76H138V83H62ZM55 368H145V375H55ZM49 376H151L160 390H40ZM36 391H164V402H36ZM32 403H168V410H32ZM47 381H153M43 386H157"/>'+capitals[n]+flute+'</svg>'
}
const metal='<defs><linearGradient id="silver">'+['#222','#999','#fff','#666','#171717','#444','#fff','#aaa','#272727','#fff','#666'].map((c,i)=>'<stop offset="'+i/10+'" stop-color="'+c+'"/>').join('')+'</linearGradient><linearGradient id="body"><stop stop-color="#161616"/><stop offset=".14" stop-color="#585858"/><stop offset=".38" stop-color="#252525"/><stop offset=".84" stop-color="#0b0b0b"/><stop offset=".98" stop-color="#444"/><stop offset="1" stop-color="#121212"/></linearGradient></defs>'
const objects=[
'<g transform="rotate(14 300 250)"><rect x="239" y="46" width="122" height="118" rx="8" fill="url(#silver)"/><ellipse cx="300" cy="50" rx="60" ry="6" fill="#cdcdcd"/><rect x="233" y="149" width="134" height="20" fill="url(#silver)"/><rect x="184" y="168" width="232" height="286" rx="32" fill="url(#body)" stroke="#555"/><text x="300" y="306" text-anchor="middle" fill="#fafafa" font-family="LorettaJR,Times New Roman" font-size="46" letter-spacing="3">ALVE</text></g>',
'<g transform="rotate(-29 300 250)"><ellipse cx="300" cy="280" rx="135" ry="152" fill="none" stroke="url(#body)" stroke-width="66"/><ellipse cx="300" cy="269" rx="150" ry="165" fill="none" stroke="url(#silver)" stroke-width="50"/><path d="M125 262L146 119Q155 48 300 48Q445 48 454 119L475 262L426 263Q409 176 300 176Q190 176 174 263Z" fill="url(#silver)"/><ellipse cx="300" cy="120" rx="155" ry="78" fill="url(#silver)" stroke="#fff" stroke-width="4"/><ellipse cx="300" cy="120" rx="144" ry="68" fill="#282828"/><g transform="translate(300 120) scale(1 .5)" stroke="#eee" fill="none" stroke-width="2">'+many(16,i=>'<path d="M0 -105L23 -24L0 0L-23 -24Z" transform="rotate('+i*22.5+')"/>')+'</g></g>']
export {pillar}
export const art = objects.map(obj=>metal+obj)

// Neutrales Testmotiv für einen reinen Archiveintrag.
art.push('<g transform="translate(300 250)" stroke="currentColor" fill="none">'+
  many(48,i=>'<ellipse rx="186" ry="76" transform="rotate('+i*3.75+')"/>')+
  many(12,i=>'<path d="M0 -216L58 0L0 216L-58 0Z" transform="rotate('+i*15+')"/>')+
  '<circle r="219"/><circle r="225"/></g>')
art.push('<g transform="translate(300 250) rotate(25)" stroke="currentColor" fill="none">'+many(28,i=>'<rect x="-136" y="'+(-202+6*i)+'" width="272" height="226" rx="'+(22+2*i)+'"/>')+'</g>')
