'use strict';
/* Kopfkarten. Seiten sind immer die der Person selbst (r = ihre rechte Seite). */
const ZONEN={'stirn-r':'Stirn rechts','stirn-m':'Stirn Mitte','stirn-l':'Stirn links','schlaefe-r':'Schläfe rechts','schlaefe-l':'Schläfe links','auge-r':'Auge rechts','auge-l':'Auge links','wange-r':'Wange rechts','wange-l':'Wange links','kiefer-r':'Kiefer rechts','kiefer-l':'Kiefer links','ohr-r':'Ohr rechts','ohr-l':'Ohr links','scheitel-r':'Oben rechts','scheitel-m':'Oben Mitte','scheitel-l':'Oben links','hinterkopf-r':'Hinterkopf rechts','hinterkopf-l':'Hinterkopf links','nacken-r':'Nacken rechts','nacken-l':'Nacken links'};
const SEITE={umriss:'M40 119 L40 104 C33 105 26 104 22 100 C19 97 21 92 20 89 C18 87 17 85 19 83 C17 81 17 79 18 77 C14 76 10 74 11 71 C13 66 18 60 18 54 C17 48 16 44 17 38 C20 16 38 5 57 5 C81 5 95 23 94 46 C93 62 87 72 83 81 C81 91 81 104 86 119 Z',
 deko:'M22 56 q5 -4 10 0 M20 48 q6 -4 13 -1 M60 55 q9 -7 12 2 q1 8 -5 12 q-2 6 -6 3 M20 86 L29 87',
 z:{stirn:'0,0 30,0 38,24 34,44 0,44',scheitel:'30,0 100,0 77,30 56,27 38,24',schlaefe:'38,24 56,27 56,56 34,56 34,44',auge:'0,44 34,44 34,62 0,62',wange:'0,62 34,62 34,56 50,56 48,82 0,82',kiefer:'0,82 48,82 57,76 57,92 38,120 0,120',ohr:'56,44 75,44 74,76 57,76 48,82 50,56 56,56',hinterkopf:'56,27 77,30 100,0 100,80 74,76 75,44 56,44',nacken:'57,76 74,76 100,80 100,120 38,120 57,92'}};
const FRONT='M50 4 C75 4 87 22 86 48 C85 72 72 104 50 113 C28 104 15 72 14 48 C13 22 25 4 50 4 Z';
const HINTEN='M50 4 C75 4 87 22 86 48 C86 66 78 80 70 90 L72 119 L28 119 L30 90 C22 80 14 66 14 48 C13 22 25 4 50 4 Z';
const OBEN='M50 6 L56 14 C76 17 87 38 86 64 C85 92 70 113 50 113 C30 113 15 92 14 64 C13 38 24 17 44 14 Z';
const sp=(t,s)=>Object.fromEntries(Object.entries(t).map(([k,v])=>[k+'-'+s,v]));
const spiegel=p=>p.split(' ').map(q=>{const[x,y]=q.split(',');return(100-x)+','+y}).join(' ');
const beid=(t,s1,s2)=>Object.fromEntries(Object.entries(t).flatMap(([k,p])=>[[k+'-'+s1,p],[k+'-'+s2,spiegel(p)]]));
const ANSICHTEN=[
 {n:'Linke Seite',u:SEITE.umriss,d:SEITE.deko,z:sp(SEITE.z,'l')},
 {n:'Rechte Seite',u:SEITE.umriss,d:SEITE.deko,z:sp(SEITE.z,'r'),flip:1},
 {n:'Vorne',u:FRONT,l:'rechts',r:'links',d:'M27 53 q8 -6 16 0 M57 53 q8 -6 16 0 M50 56 L46 74 L53 75 M40 90 q10 6 20 0',
  z:{...beid({stirn:'0,0 39,0 39,44 27,44 27,24 0,24',schlaefe:'0,24 27,24 27,62 0,62',auge:'27,44 50,44 50,62 27,62',wange:'0,62 50,62 50,83 0,83',kiefer:'0,83 50,83 50,120 0,120'},'r','l'),'stirn-m':'39,0 61,0 61,44 39,44'}},
 {n:'Hinten',u:HINTEN,l:'links',r:'rechts',d:'',
  z:{...beid({scheitel:'0,0 38,0 38,32 0,32',hinterkopf:'0,32 50,32 50,80 26,80 26,46 0,46',ohr:'0,46 26,46 26,80 0,80',nacken:'0,80 50,80 50,120 0,120'},'l','r'),'scheitel-m':'38,0 62,0 62,32 38,32'}},
 {n:'Oben',u:OBEN,l:'links',r:'rechts',d:'M12 58 q-6 8 1 16 M88 58 q6 8 -1 16',
  z:{...beid({stirn:'0,0 38,0 38,38 0,38',scheitel:'0,38 38,38 38,84 0,84',hinterkopf:'0,84 50,84 50,120 0,120'},'l','r'),'stirn-m':'38,0 62,0 62,38 38,38','scheitel-m':'38,38 62,38 62,84 38,84'}}
];
function kopfkarten(gewaehlt){
  return '<div class="koepfe">'+ANSICHTEN.map((a,i)=>{
    const zonen=Object.entries(a.z).map(([id,p])=>{const an=gewaehlt.includes(id);
      return `<polygon class="zone${an?' an':''}" data-a="zone" data-v="${id}" points="${p}" role="button" aria-pressed="${an}" aria-label="${ZONEN[id]}"><title>${ZONEN[id]}</title></polygon>`}).join('');
    return `<figure><svg viewBox="0 0 100 120" ${a.flip?'class="flip"':''}><clipPath id="c${i}"><path d="${a.u}"/></clipPath><g clip-path="url(#c${i})">${zonen}</g><path class="umriss" d="${a.u}"/><path class="deko" d="${a.d}"/></svg>
    <figcaption>${a.l?`<small>${a.l}</small>`:''}<span>${a.n}</span>${a.r?`<small>${a.r}</small>`:''}</figcaption></figure>`}).join('')+'</div>';
}
