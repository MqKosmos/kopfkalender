'use strict';
const $=(s,w=document)=>w.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const zz=n=>String(n).padStart(2,'0');
const tagKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+zz(d.getMonth()+1)+'-'+zz(d.getDate())};
const uhrzeit=t=>{const d=new Date(t);return zz(d.getHours())+':'+zz(d.getMinutes())};
const WT=['So','Mo','Di','Mi','Do','Fr','Sa'],MON=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const datum=t=>{const d=new Date(t);return WT[d.getDay()]+' '+zz(d.getDate())+'.'+zz(d.getMonth()+1)+'.'};
const wann=t=>tagKey(t)===tagKey(Date.now())?uhrzeit(t):datum(t)+' '+uhrzeit(t);
const voll=t=>tagKey(t)+' '+uhrzeit(t);
const lokal=t=>tagKey(t)+'T'+uhrzeit(t);
const vonLokal=s=>{const t=new Date(s).getTime();return Number.isFinite(t)?t:null};
const STD=36e5,TAG=864e5;
const plusTag=(k,n)=>{const[a,b,c]=k.split('-');return tagKey(new Date(+a,b-1,+c+n,12))};
const zahl=(n,s=1)=>n.toLocaleString('de-DE',{maximumFractionDigits:s});

const ORTE=['Überall','Wie ein Band','Tief in der Mitte','Hinter den Augen','Wandert'];
const ORTZONEN={'Beide Schläfen':['schlaefe-l','schlaefe-r'],'Stirn':['stirn-l','stirn-m','stirn-r'],'Hinterkopf':['hinterkopf-l','hinterkopf-r'],'Nacken':['nacken-l','nacken-r'],'Oben':['scheitel-l','scheitel-m','scheitel-r'],'Linke Hälfte':Object.keys(ZONEN).filter(z=>/^(stirn|schlaefe|auge|scheitel|hinterkopf)-l$/.test(z)),'Rechte Hälfte':Object.keys(ZONEN).filter(z=>/^(stirn|schlaefe|auge|scheitel|hinterkopf)-r$/.test(z))};
const FELDER=[
 ['art','Wie fühlt es sich an?',['pulsierend','stechend','dumpf','drückend','ziehend','brennend']],
 ['sym','Dazu kommt',['Übelkeit','Erbrechen','Licht stört','Lärm stört','Gerüche stören','Schwindel','Nacken steif','Auge tränt','Auge rot','Nase läuft oder zu','Unruhe','Fieber']],
 ['sicht','Aura: Sehen',['Flimmern oder Zickzack','Blinder Fleck','Halbes Bild weg','Rechtes Auge weg','Linkes Auge weg','Beide Augen weg']],
 ['sichtdauer','Wie lange war das Sehen gestört?',['unter 5 Min.','5 bis 60 Min.','über 60 Min.'],1],
 ['aura','Aura: anderes',['Kribbeln oder taub','Sprache gestört','Schwäche oder Lähmung']],
 ['schlimmer','Schlimmer bei',['Bewegung','Liegen','Stehen','Bücken oder Husten','Lesen','Bildschirm']],
 ['vorher','Kurz davor',['müde','gähnen','gereizt','Heißhunger','schlecht konzentriert']],
 ['ausloeser','Möglicher Auslöser',['Stress','Erholung nach Stress','Schlaf anders','Regel','Mahlzeit ausgelassen','zu wenig getrunken','Bildschirm','Wetter','Alkohol']],
 ['hilft','Was hat geholfen?',['Kälte','Dunkelheit','Ruhe','Schlaf','Wärme','frische Luft','Tablette','nichts']],
 ['alltag','Alltag und Arbeit',['ging normal','eingeschränkt','ging nicht','nur im Bett'],1]
];
// Schnell-Check: Angaben, die für die Dringlichkeit zählen. Alles freiwillig, leer = nicht bekannt.
const CHECK=[
 ['beginn','Wie schnell war der Schmerz ganz stark?',['langsam','in Minuten','schlagartig (unter 1 Min.)','war beim Aufwachen da'],1],
 ['schlimmste','Schlimmster Kopfschmerz des Lebens?',['ja','nein'],1],
 ['kinn','Kinn auf die Brust legen?',['geht','geht, tut weh','geht nicht'],1],
 ['anders','Anders als sonst?',['wie sonst','anders','ganz neu'],1],
 ['sturz','Vorher Sturz oder Stoß am Kopf?',['ja','nein'],1]
];
const ALLEFELDER=[...CHECK,...FELDER];
const GENAU=[[0,'genau'],[15,'± 15 Min.'],[30,'± 30 Min.'],[60,'± 1 Std.'],[120,'± 2 Std.']];
const MITTEL={Ibuprofen:{k:'Ibu',mg:[200,400,600]},Paracetamol:{k:'Para',mg:[500,1000]}};
const GRUND=['Kopfschmerz','Migräne','Halsschmerz','Erkältung','Fieber','Regelschmerz','vorsorglich','anderes'];
const NOTIZTAGS=['Stress','wenig Schlaf','Bildschirm','Hülsenfrüchte','Mahlzeit ausgelassen','Kaffee','Sport','Wetter'];

// Gemüt, Tag und Zyklus. Eigene Wörter kommen automatisch dazu, sobald sie einmal benutzt wurden.
const GEMUET=['gut','ruhig','müde','gereizt','gestresst','traurig','erschöpft','unruhig','ängstlich','überfordert','unkonzentriert','Heißhunger','voller Energie','irgendwie anders'];
const WASWAR=['Stress','wenig getrunken','Mahlzeit ausgelassen','viel Bildschirm','Kaffee','Sport','Alkohol','Wetterwechsel','laut oder grell','Entspannung'];
const BESCHWERDEN=['Unterleibsschmerz','Rücken tut weh','Brust spannt','Blähbauch','Heißhunger','Stimmung schwankt'];
const EINS=new Set(['schlaf','dienst','blut']);
const EIGEN=new Set(['sym','vorher','ausloeser','hilft']);

const ui={tab:'kalender',monat:tagKey(Date.now()).slice(0,7),tag:null,med:null,notiz:null,nach:false,auf:{},zeit:{},spanne:'3',mit:K.lies('kk-mit',{zyk:true,gem:false})};

/* Auswertung */
const attacken=()=>K.alle('kopf'),mittel=()=>K.alle('med'),notizen=()=>K.alle('notiz');
const gemueter=()=>K.alle('gemuet'),perioden=()=>K.alle('periode'),tagRec=k=>{const x=K.daten['tag-'+k];return x&&!x.del?x:null};
// Alle Wörter eines Feldes, häufige zuerst. Heutige zählen noch nicht, damit die Knöpfe nicht springen.
function woerter(k,f,vorgabe){
  const n={},heute=tagKey(Date.now());vorgabe.forEach(x=>n[x]=0);
  for(const x of K.alle(k))for(const w of x[f]||[])n[w]=(n[w]||0)+(tagKey(x.at)<heute?1:0);
  return Object.keys(n).map((w,i)=>[w,i]).sort((a,b)=>n[b[0]]-n[a[0]]||a[1]-b[1]).map(x=>x[0]);
}
const mittag=k=>vonLokal(k+'T12:00'),abstand=(a,b)=>Math.round((mittag(b)-mittag(a))/TAG);
// Vergessenes Ende: Die Periode zählt höchstens 7 Tage
const perEnde=x=>{const s=tagKey(x.at),max=plusTag(s,6),h=tagKey(Date.now());return x.end?tagKey(x.end):max<h?max:h};
const perAm=k=>perioden().find(x=>tagKey(x.at)<=k&&perEnde(x)>=k);
function zyklustag(k){const x=perioden().filter(x=>tagKey(x.at)<=k).at(-1);if(!x)return null;const n=abstand(tagKey(x.at),k)+1;return n<=60?n:null}
const umBeginn=k=>perioden().some(x=>{const d=abstand(tagKey(x.at),k);return d>=-2&&d<=2});
const zyklen=()=>perioden().slice(1).map((x,i)=>abstand(tagKey(perioden()[i].at),tagKey(x.at))).filter(n=>n<=60);
const tagText=x=>x?[x.schlaf?'Schlaf '+x.schlaf:'',x.dienst?(x.dienst==='frei'?'frei':x.dienst+'dienst'):'',...(x.was||[])].filter(Boolean).join(', '):'';
const zykText=k=>{const n=zyklustag(k),x=tagRec(k);return[n?'Zyklustag '+n:'',perAm(k)?'Periode'+(x&&x.blut?' '+x.blut:''):'',...((x&&x.bes)||[])].filter(Boolean).join(', ')};
let werteIndex=null;
const werte=id=>{
  if(!werteIndex){werteIndex={};for(const r of K.alle('wert'))(werteIndex[r.a]??=[]).push(r)}
  return werteIndex[id]||[];
};
const temps=a=>K.alle('temp').filter(x=>x.a===a.id);
const grad=v=>v.toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})+' °C';
const spanneText=a=>a.unsicher?`zwischen ${wann(a.at-a.unsicher*6e4)} und ${wann(Math.min(a.at+a.unsicher*6e4,a.end||Date.now()))}`:'';
const maxWert=a=>{const w=werte(a.id);return w.length?Math.max(...w.map(x=>x.v)):null};
const letzter=a=>{const w=werte(a.id);return Math.max(a.at,...w.map(x=>x.at))};
// Vergessene offene Einträge zählen nur bis zum letzten Lebenszeichen
const ende=a=>a.end||(Date.now()-letzter(a)>TAG?letzter(a):Date.now());
const wertBis=(a,t)=>{let v=null;for(const w of werte(a.id))if(w.at<=t)v=w.v;return v};
function tage(){
  const T={},hol=k=>T[k]??={kopf:[],med:[],notiz:[],gem:[],max:null,frei:false};
  for(const a of attacken()){
    const e=Math.max(a.at,ende(a));let k=tagKey(a.at);const bis=tagKey(e);
    for(let i=0;i<400;i++){
      const t=hol(k);t.kopf.push(a);
      const start=vonLokal(k+'T00:00');
      const vs=werte(a.id).filter(w=>tagKey(w.at)===k).map(w=>w.v);
      const vor=wertBis(a,start);if(vor!==null)vs.push(vor);
      if(vs.length)t.max=Math.max(t.max??0,...vs);
      if(k===bis)break;k=plusTag(k,1);
    }
  }
  for(const m of mittel())hol(tagKey(m.at)).med.push(m);
  for(const n of notizen())hol(tagKey(n.at)).notiz.push(n);
  for(const g of gemueter())hol(tagKey(g.at)).gem.push(g);
  for(const x of K.alle('tag'))if(tagText(x)||x.blut||(x.bes||[]).length)hol(x.id.slice(4)).tag=x;
  for(const x of perioden())for(let k=tagKey(x.at),e=perEnde(x);k<=e;k=plusTag(k,1))hol(k).per=true;
  for(const f of K.alle('frei')){const t=hol(tagKey(f.at));if(!t.kopf.length){t.frei=true;t.freiId=f.id}}
  return T;
}
const auraJa=a=>!!((a.sicht||[]).length||(a.aura||[]).length);
const hatMittel=(t,n)=>t.med.some(m=>m.mittel===n);
function summe(T,von,bis){
  const s={tage:0,kopf:0,med:0,ibu:0,para:0,stark:0,frei:0,aura:0};
  for(let k=von;k<=bis;k=plusTag(k,1)){s.tage++;const t=T[k];if(!t)continue;
    if(t.kopf.length)s.kopf++;if(t.max>=7)s.stark++;if(t.med.length)s.med++;if(hatMittel(t,'Ibuprofen'))s.ibu++;if(hatMittel(t,'Paracetamol'))s.para++;
    if(t.frei)s.frei++;if(t.kopf.some(a=>auraJa(a)&&tagKey(a.at)===k))s.aura++}
  return s;
}
const mgText=m=>m.mg?(m.anz>1?`${zahl(m.anz)} × ${m.mg} mg`:`${m.mg} mg`):(m.anz>1?`${zahl(m.anz)} Stück`:'');
const medText=m=>[m.mittel,mgText(m)].filter(Boolean).join(' ');
const ortText=a=>[...(a.orte||[]),...(a.zonen||[]).map(z=>ZONEN[z])].join(', ');
const seite=a=>{const o=a.orte||[],z=a.zonen||[];if(o.some(x=>x==='Überall'||x==='Wie ein Band'))return'beidseitig';const l=z.some(x=>x.endsWith('-l')),r=z.some(x=>x.endsWith('-r'));return l&&r?'beidseitig':l?'einseitig links':r?'einseitig rechts':z.length||o.includes('Tief in der Mitte')?'Mitte':''};
const verlaufText=a=>werte(a.id).map(w=>w.v).join(' → ');
const dauerText=ms=>{const m=Math.round(ms/6e4);return m<60?m+' Min.':zahl(m/60)+' Std.'};

/* Bausteine */
const kn=(a,t,v='',c='')=>`<button type="button" class="${c}" data-a="${a}" data-v="${esc(v)}">${t}</button>`;
const chips=(a,liste,an,id)=>`<div class="chips">${liste.map(x=>`<button type="button" class="chip${an.includes(x)?' an':''}" aria-pressed="${an.includes(x)}" data-a="${a}" data-id="${id||''}" data-v="${esc(x)}">${esc(x)}</button>`).join('')}</div>`;
const zeitfeld=(a,id,t,text='Zeit',leer='offen')=>{
  const auf=ui.zp===a+'|'+id;
  return `<div class="zeit"><div class="feld"><span>${text}</span><button type="button" class="zeitknopf${auf?' an':''}" data-a="zpauf" data-v="${a}" data-id="${id}" aria-expanded="${auf}">${t?wann(t):leer} <small>ändern</small></button></div>${auf?zeitwahl(a,id,t||Date.now()):''}</div>`;
};
const zeitwahl=(a,id,t)=>{const k=(x,l,m)=>`<button type="button" data-a="${m}" data-v="${x}" data-f="${a}" data-id="${id}" data-t="${t}">${l}</button>`;
  return `<div class="wahl"><div class="tagwahl">${k(-1440,'‹','zpum')}<span>${tagKey(t)===tagKey(Date.now())?'heute':tagKey(t)===tagKey(Date.now()-TAG)?'gestern':datum(t)}</span>${k(1440,'›','zpum')}</div>
  <label class="feld"><span>Uhrzeit tippen</span><input class="uhr" inputmode="numeric" autocomplete="off" maxlength="5" data-c="uhr" data-f="${a}" data-id="${id}" data-t="${t}" placeholder="${uhrzeit(t)}" aria-label="Uhrzeit, zum Beispiel 2315"></label>
  <div class="schritte">${[[-60,'−1 Std.'],[-15,'−15'],[-5,'−5'],[-1,'−1'],[60,'+1 Std.'],[15,'+15'],[5,'+5'],[1,'+1']].map(([x,l])=>k(x,l,'zpum')).join('')}</div>
  <div class="chips">${[[0,'jetzt'],[15,'vor 15 Min.'],[30,'vor 30 Min.'],[60,'vor 1 Std.'],[120,'vor 2 Std.']].map(([x,l])=>k(x,l,'zpvor')).join('')}</div>${kn('zpzu','Fertig','','')}</div>`};
const klapp=(k,titel,inhalt,extra='')=>`<details data-k="${k}" ${ui.auf[k]?'open':''}><summary>${titel}${extra}</summary>${ui.auf[k]?`<div class="innen">${inhalt()}</div>`:''}</details>`;

const wortfeld=(art,f,id,text='Eigenes Wort')=>`<div class="wort"><input data-c="wort" data-art="${art}" data-f="${f}" data-id="${id||''}" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="${text}" aria-label="${text}">${kn('nix','+','','')}</div>`;
const wahlchips=(a,liste,an,id,k,n=9)=>{const zu=!ui.auf[k]&&liste.length>n+1,l=zu?liste.filter((x,i)=>i<n||an.includes(x)):liste;
  return chips(a,l,an,id).replace(/<\/div>$/,zu?`<button type="button" class="chip mehr" data-a="mehrw" data-v="${k}">mehr …</button></div>`:'</div>')};
function gemEditor(g){
  return `<div class="karte"><h3>Wie ging es dir?</h3>${chips('gem',woerter('gemuet','tags',GEMUET),g.tags||[],g.id)}${wortfeld('gem','tags',g.id)}
  <label class="feld lang"><span>Mehr dazu, wenn du magst</span><textarea rows="2" data-c="text" data-id="${g.id}">${esc(g.text)}</textarea></label>
  ${zeitfeld('at',g.id,g.at,'Wann war das?')}${kn('weg','löschen',g.id,'klein gefahr')}</div>`;
}
const aktGem=()=>{const x=ui.gem&&K.daten[ui.gem];if(x&&!x.del)return x;const l=gemueter().at(-1);return l&&l.id!==ui.gemzu&&Date.now()-l.created<20*6e4&&(l.von||'')===((K.zugang||{}).w||'')?l:null};
function gemKarte(){
  const g=aktGem(),l=g?null:gemueter().filter(x=>Date.now()-x.at<TAG).at(-1);
  return `<div class="karte"><div class="zeile"><h3>Wie geht es dir gerade?</h3>${g?`<span class="leise">✓ ${wann(g.at)}</span>`:''}</div>
  ${wahlchips('gem',woerter('gemuet','tags',GEMUET),g?g.tags||[]:[],g?g.id:'','gemmehr')}${wortfeld('gem','tags',g?g.id:'','Eigenes Wort')}
  ${g?`<div class="reihe">${kn('oeffne','Notiz oder Uhrzeit',g.id)}${kn('gemfertig','Fertig',g.id)}</div>`:''}
  ${l?`<div class="zeile"><span class="leise">Zuletzt ${wann(l.at)}: ${esc((l.tags||[]).join(', ')||l.text||'Notiz')}</span>${kn('oeffne','ändern',l.id,'klein')}</div>`:''}</div>`;
}
function tagKarte(){
  const h=tagKey(Date.now()),k=ui.gestern?plusTag(h,-1):h,id='tag-'+k,x=tagRec(k)||{};
  return `<div class="reiter">${kn('gestern','Heute','',ui.gestern?'':'an')}${kn('gestern','Gestern','1',ui.gestern?'an':'')}</div>
  <h4>Geschlafen</h4>${chips('tfeld:schlaf',['gut','geht so','schlecht'],[x.schlaf],id)}
  <h4>Arbeit</h4>${chips('tfeld:dienst',['frei','Früh','Spät'],[x.dienst],id)}
  <h4>Was war los?</h4>${wahlchips('tfeld:was',woerter('tag','was',WASWAR),x.was||[],id,'wasmehr')}${wortfeld('tag','was',id)}`;
}
function zykKarte(){
  const h=tagKey(Date.now()),l=perioden().at(-1),an=l&&!l.end&&perAm(h)===l,id='tag-'+h,x=tagRec(h)||{},z=zyklen().slice(-6),offen=l&&!l.end&&!an;
  const m=z.length>1?Math.round(z.reduce((a,b)=>a+b)/z.length):0,n=m?plusTag(tagKey(l.at),m):'';
  return `${offen?`<div class="frage"><p>Die Periode vom ${datum(l.at)} hat noch kein Ende.</p><div class="reihe">${kn('perplus','Ging 5 Tage',l.id)}${kn('perauf','Ende eintragen',l.id)}</div></div>`:''}
  ${an?`<h4>Heute</h4>${chips('tfeld:blut',['leicht','mittel','stark'],[x.blut],id)}${kn('perende','Periode ist vorbei',l.id,'gross')}`:kn('perstart','Periode hat heute angefangen',h,'gross')}
  <h4>Was merkst du?</h4>${wahlchips('tfeld:bes',woerter('tag','bes',BESCHWERDEN),x.bes||[],id,'besmehr')}${wortfeld('tag','bes',id)}
  ${n&&n>=h?`<p class="leise">Nächste Periode grob um den ${datum(mittag(n))} (Schnitt ${m} Tage). Nicht zur Verhütung geeignet.</p>`:''}
  ${l?`<details data-k="perliste" ${ui.auf.perliste?'open':''}><summary>Bisherige Perioden</summary>${ui.auf.perliste?`<div class="innen">${perioden().slice(-6).reverse().map(q=>`<div class="frage">${zeitfeld('pstart',q.id,q.at,'Beginn')}${zeitfeld('pende',q.id,q.end,'Ende')}${kn('weg','löschen',q.id,'klein gefahr')}</div>`).join('')}${z.length?`<p class="leise">Abstände: ${z.join(', ')} Tage</p>`:''}</div>`:''}</details>`:''}
  <p class="leise">Frühere Periode nachtragen: im Kalender auf den Tag tippen.</p>`;
}
const zykStand=()=>{const h=tagKey(Date.now()),n=zyklustag(h);return n?` <small class="leise">${perAm(h)?'Periode, ':''}Tag ${n}</small>`:''};
function woche(T){
  const h=tagKey(Date.now()),l=Array.from({length:7},(_,i)=>plusTag(h,i-6));
  return `<div class="woche" aria-label="Letzte 7 Tage">${l.map(k=>{const t=T[k];return`<span class="${t?(t.kopf.length?TAGFARBE(t.max):'da'):''}"><i>${WT[new Date(mittag(k)).getDay()]}</i><b>${t?(t.kopf.length?t.max??'?':t.frei?'✓':t.gem.length||t.tag||t.med.length||t.notiz.length?'•':'·'):'·'}</b></span>`}).join('')}</div>`;
}
// Muster: vergleicht nur Tage, bei denen klar ist, ob Kopfschmerz da war
function muster(){
  const T=tage(),h=tagKey(Date.now()),ab=plusTag(h,-89),tk=Object.keys(T).filter(k=>k>=ab&&k<=h&&(T[k].kopf.length||T[k].frei)),M={};
  for(const k of tk){const t=T[k],x=t.tag||{},s=new Set([...(x.was||[]),...(x.bes||[]),...t.gem.flatMap(g=>g.tags||[]),...t.notiz.flatMap(n=>n.tags||[])]);
    if(x.schlaf)s.add('Schlaf '+x.schlaf);if(x.dienst)s.add(x.dienst==='frei'?'Freier Tag':x.dienst+'dienst');if(umBeginn(k))s.add('Rund um den Beginn der Periode');
    for(const w of s)(M[w]??=new Set()).add(k)}
  const q=l=>{const m=l.filter(k=>T[k].kopf.length),v=m.map(k=>T[k].max).filter(v=>v!==null);return{n:l.length,m:m.length,a:l.length?m.length/l.length:0,s:v.length?v.reduce((a,b)=>a+b)/v.length:null}};
  const e=Object.entries(M).map(([w,d])=>[w,q([...d]),q(tk.filter(k=>!d.has(k)))]).filter(([,a,b])=>a.n>=4&&b.n>=4).sort((x,y)=>Math.abs(y[1].a-y[2].a)-Math.abs(x[1].a-x[2].a)||Math.abs((y[1].s||0)-(y[2].s||0))-Math.abs((x[1].s||0)-(x[2].s||0))).slice(0,8);
  const z=o=>`${o.m} von ${o.n} Tagen${o.s!==null?', im Schnitt Stärke '+zahl(o.s):''}`;
  const vor={},at=attacken().filter(a=>tagKey(a.at)>=ab);for(const a of at)for(const w of new Set(gemueter().filter(g=>g.at<a.at&&a.at-g.at<=TAG).flatMap(g=>g.tags||[])))vor[w]=(vor[w]||0)+1;
  const vl=Object.entries(vor).filter(x=>x[1]>1).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const pe=perioden().filter(x=>plusTag(tagKey(x.at),2)<=h).slice(-6),pt=pe.filter(x=>[-2,-1,0,1,2].some(d=>(T[plusTag(tagKey(x.at),d)]||{kopf:[]}).kopf.length)).length;
  return `<p class="leise">Letzte 90 Tage, ${tk.length} Tage mit klarer Angabe (Kopfschmerz oder „Heute schmerzfrei“).</p>
  ${pe.length?`<p><b>Rund um den Beginn der Periode</b> (2 Tage davor bis 3. Tag): Kopfschmerz bei ${pt} von ${pe.length} Perioden.</p>`:''}
  ${e.length?`<ul class="muster">${e.map(([w,a,b])=>`<li><b>${esc(w)}</b><span>mit: ${z(a)}</span><i style="--w:${Math.round(a.a*100)}%"></i><span class="leise">ohne: ${z(b)}</span><i class="ohne" style="--w:${Math.round(b.a*100)}%"></i></li>`).join('')}</ul>`:'<p>Noch zu wenig Tage für einen Vergleich. Nach etwa zwei Wochen lohnt sich ein Blick.</p>'}
  ${vl.length?`<h4>Gemüt in den 24 Stunden vor Kopfschmerz</h4><p>${vl.map(([w,n])=>`${esc(w)} (${n}×)`).join(', ')}</p>`:''}
  <p class="leise">Das zeigt nur, was zusammen vorkommt. Es beweist keine Ursache.</p>`;
}
function kurve(a){
  const w=werte(a.id);if(w.length<2)return'';
  const t0=Math.min(a.at,w[0].at),t1=Math.max(a.end||0,w.at(-1).at),sp=Math.max(t1-t0,6e4),x=t=>8+284*(t-t0)/sp,y=v=>66-5.6*v;
  const med=mittel().filter(m=>m.at>=t0&&m.at<=t1);
  return `<svg class="kurve" viewBox="0 0 300 84" role="img" aria-label="Verlauf ${verlaufText(a)}"><path class="gitter" d="M8 66H292M8 38H292M8 10H292"/>
  ${med.map(m=>`<path class="medlinie" d="M${x(m.at)} 8V66"/><text x="${Math.min(280,Math.max(12,x(m.at)))}" y="7" text-anchor="middle">${esc((MITTEL[m.mittel]||{k:'Mittel'}).k)}</text>`).join('')}
  <polyline points="${w.map(p=>x(p.at)+','+y(p.v)).join(' ')}"/>${w.map(p=>`<circle cx="${x(p.at)}" cy="${y(p.v)}" r="3"/>`).join('')}
  <text x="8" y="80">${wann(t0)}</text><text x="292" y="80" text-anchor="end">${wann(t1)}</text></svg>`;
}
function warnung(a){
  const g=[],n=[],fieber=(a.sym||[]).includes('Fieber')||temps(a).some(x=>x.v>=38),steif=(a.sym||[]).includes('Nacken steif')||a.kinn==='geht nicht';
  if((a.beginn||'').startsWith('schlagartig'))g.push('schlagartig starker Schmerz');
  if(a.schlimmste==='ja')g.push('schlimmster Kopfschmerz des Lebens');
  if(fieber&&steif)g.push('Fieber mit steifem Nacken');
  if(a.sturz==='ja')n.push('Kopfschmerz nach Sturz');
  if((a.aura||[]).includes('Schwäche oder Lähmung'))n.push('Schwäche oder Lähmung');
  if((a.aura||[]).includes('Sprache gestört'))n.push('Sprache gestört');
  if(a.sichtdauer==='über 60 Min.')n.push('Sehen über 60 Min. gestört');
  if(!g.length&&!n.length)return'';
  const alle=[...g,...n].join(', '),kopf=alle[0].toUpperCase()+alle.slice(1);
  if(a.end&&Date.now()-a.end>TAG)return`<p class="warn"><b>${kopf}:</b> Falls das noch niemand abgeklärt hat, bald ärztlich ansprechen.</p>`;
  return g.length?`<p class="warn"><b>${kopf}:</b> Bitte jetzt <a href="tel:112">112</a> anrufen, auch wenn es schon besser ist.</p>`
    :`<p class="warn"><b>${kopf}:</b> Ist das neu oder anders als sonst, ruft <a href="tel:112">112</a> an.</p>`;
}
function kopfEditor(a){
  const w=werte(a.id),jetzt=w.at(-1),fertig=!!a.end,id=a.id;
  const wahl=w.find(x=>x.id===ui.sel),zt=ui.zeit[id]??(fertig?a.at:null);
  const orteAn=[...(a.orte||[]),...Object.keys(ORTZONEN).filter(o=>ORTZONEN[o].every(z=>(a.zonen||[]).includes(z)))];
  const T=temps(a),n=CHECK.filter(([f])=>a[f]).length;
  const checkStand=T.length||n?` <small class="leise">${[T.length?grad(T.at(-1).v):'',n?`${n} von ${CHECK.length}`:''].filter(Boolean).join(', ')}</small>`:'';
  const check=()=>`<label class="feld"><span>Temperatur jetzt (°C)</span><input class="uhr" inputmode="decimal" autocomplete="off" maxlength="5" data-c="temp" data-id="${id}" placeholder="z. B. 37,8"></label>
  ${T.length?`<ul class="werte temp">${T.map(x=>`<li><b>${grad(x.v)}</b>${zeitfeld('at',x.id,x.at,'um')}${kn('weg','✕',x.id,'klein weg')}</li>`).join('')}</ul>`:''}
  ${mittel().some(m=>MITTEL[m.mittel]&&m.at<=Date.now()&&Date.now()-m.at<8*STD)?'<p class="leise">Ibuprofen und Paracetamol können Fieber verdecken.</p>':''}
  ${CHECK.map(([f,titel,liste])=>`<h4>${titel}</h4>${chips('feld:'+f,liste,[a[f]],id)}`).join('')}<p class="leise">Leer lassen heißt: nicht bekannt.</p>`;
  const mehr=()=>FELDER.map(([f,titel,liste,eins])=>`<h4>${titel}</h4>${chips('feld:'+f,EIGEN.has(f)?woerter('kopf',f,liste):liste,eins?[a[f]]:(a[f]||[]),id)}${EIGEN.has(f)?wortfeld('kopf',f,id):''}`).join('')
    +`<label class="feld lang"><span>Sonst noch</span><textarea rows="2" data-c="text" data-id="${id}" placeholder="Freier Text">${esc(a.text)}</textarea></label>`
    +kn('weg','Diesen Kopfschmerz löschen',id,'klein gefahr');
  return `<div class="karte" data-kopf="${id}">
  <div class="zeile"><h2>${fertig?'Kopfschmerz '+datum(a.at):'Kopfschmerz läuft'}</h2><span class="leise">${fertig?uhrzeit(a.at)+' bis '+wann(a.end):'seit '+(a.unsicher?'etwa ':'')+wann(a.at)}</span></div>
  ${!fertig&&Date.now()-letzter(a)>12*STD?`<div class="frage"><p>Letzter Wert: ${wann(letzter(a))}. Läuft der Schmerz noch?</p><div class="reihe">${kn('nochda','Ja, noch da',id)}${kn('endeda','Nein, endete etwa da',id)}</div></div>`:''}
  ${zeitfeld('start',id,a.at,a.unsicher?'Angefangen etwa':'Angefangen')}
  ${ui.zp==='start|'+id||a.unsicher?`<div class="chips eng">${GENAU.map(([m,t])=>`<button type="button" class="chip${(a.unsicher||0)===m?' an':''}" aria-pressed="${(a.unsicher||0)===m}" data-a="unsicher" data-id="${id}" data-v="${m}">${t}</button>`).join('')}</div>`:''}
  ${a.unsicher?`<p class="leise">${spanneText(a)}</p>`:''}${fertig?zeitfeld('ende',id,a.end,'Vorbei'):''}
  <h3>${wahl?`Wert von ${wann(wahl.at)} ändern`:zt?`Wie stark war es um ${wann(zt)}?`:'Wie stark ist es jetzt?'}</h3>
  ${!wahl&&zt?zeitfeld('wertzeit',id,zt,'Wert gilt für'):''}
  <div class="skala">${Array.from({length:11},(_,i)=>`<button type="button" class="${(wahl?wahl.v===i:!zt&&jetzt&&jetzt.v===i)?'an':''}" data-a="wert" data-id="${id}" data-v="${i}" aria-label="Stärke ${i} von 10">${i}</button>`).join('')}</div>
  <div class="zeile leise"><span>0 = kein Schmerz</span><span>10 = stärkster</span></div>
  ${w.length?`<p class="verlauf">${w.slice(-6).map(x=>`<b>${x.v}</b>`).join(' → ')} <span class="leise">${wann(jetzt.at)}${w.length>1?', '+(jetzt.v<w.at(-2).v?'besser':jetzt.v>w.at(-2).v?'schlechter':'gleich'):''}</span></p>${kurve(a)}`:''}
  ${w.length?`<ul class="werte">${w.slice(ui.auf['w'+id]?0:-4).map(x=>`<li>${`<button type="button" class="wertknopf${wahl===x?' an':''}" data-a="sel" data-v="${x.id}" aria-label="Wert ${x.v} ändern">${x.v}</button>`}${zeitfeld('at',x.id,x.at,'um')}${kn('weg','✕',x.id,'klein weg')}</li>`).join('')}</ul>${w.length>4&&!ui.auf['w'+id]?kn('allewerte',`Alle ${w.length} Werte zeigen`,id,'klein'):''}`:''}
  <div class="reihe">${wahl||(zt&&!fertig)?kn('zurueck','Zurück zu „jetzt“',id):kn('andere',fertig?'Weiterer Wert':'Früheren Wert nachtragen',id)}</div>
  ${klapp('check-'+id,'Schnell-Check und Fieber',check,checkStand)}
  ${warnung(a)}
  ${klapp('wo-'+id,'Wo tut es weh?',()=>chips('ort',[...ORTE,...Object.keys(ORTZONEN)],orteAn,id)+kopfkarten(a.zonen||[]),ortText(a)?` <small class="leise">${esc(ortText(a))}</small>`:'')}
  ${klapp('mehr-'+id,'Mehr angeben',mehr)}
  ${fertig?(Date.now()-a.end<TAG?kn('dochnicht','Ist doch noch nicht vorbei',id):''):kn('vorbei','Schmerz ist vorbei',id,'gross')}
  </div>`;
}
function medEditor(m,kurz){
  const M=MITTEL[m.mittel];
  const rest=()=>`<label class="feld lang"><span>Notiz</span><input data-c="text" data-id="${m.id}" value="${esc(m.text)}"></label>
  ${kn('weg','löschen',m.id,'klein gefahr')}`;
  return `<div class="karte"><div class="zeile"><h3>${esc(m.mittel)}</h3></div>${zeitfeld('at',m.id,m.at,'Genommen um')}
  ${M?`<h4>Stärke pro Tablette</h4>${chips('mg',M.mg.map(x=>x+' mg'),[m.mg+' mg'],m.id)}`:`<label class="feld lang"><span>Name und Stärke</span><input data-c="mittel" data-id="${m.id}" value="${m.mittel==='Anderes Mittel'?'':esc(m.mittel)}" placeholder="z. B. Aspirin 500"></label>`}
  <h4>Wie viele?</h4>${chips('anz',['½','1','2','3'],[m.anz===.5?'½':String(m.anz)],m.id)}
  <h4>Wofür?</h4>${chips('grund',GRUND,m.grund||[],m.id)}
  ${Date.now()-m.at>30*6e4?`<h4>Hat es geholfen?</h4>${chips('geholfen',['ja','wenig','nein'],[m.geholfen],m.id)}`:''}
  ${kurz?klapp('med-'+m.id,'Notiz, löschen',rest):rest()}</div>`;
}
function notizEditor(n){
  const oft={};for(const x of notizen())for(const t of x.tags||[])oft[t]=(oft[t]||0)+1;
  const liste=[...new Set([...(n.tags||[]),...Object.keys(oft).sort((a,b)=>oft[b]-oft[a]).slice(0,20),...NOTIZTAGS])];
  return `<div class="karte"><h3>Notiz</h3><label class="feld lang"><textarea rows="3" data-c="text" data-id="${n.id}" aria-label="Notiz" placeholder="Was ist dir aufgefallen?">${esc(n.text)}</textarea></label>
  ${chips('tag',liste,n.tags||[],n.id)}
  <label class="feld lang"><span>Eigenes Stichwort</span><input data-c="neutag" data-id="${n.id}" enterkeyhint="done"></label>
  ${zeitfeld('at',n.id,n.at,'Wann war das?')}${kn('weg','löschen',n.id,'klein gefahr')}</div>`;
}
/* Verlauf */
const TAGFARBE=v=>v===null?'s0':v<=3?'s1':v<=6?'s2':'s3';
function eintragZeile(r){
  const spaet=Math.abs(r.created-r.at)>5*6e4?`<small>eingetragen ${wann(r.created)}</small>`:'';
  let t='';
  if(r.k==='kopf')t=`<b>${maxWert(r)??'?'}/10</b> Kopfschmerz, ${r.end?dauerText(r.end-r.at):'offen'}<small>${esc([r.unsicher?`Beginn ± ${r.unsicher} Min.`:'',verlaufText(r),ortText(r),temps(r).map(x=>grad(x.v)).join(', ')].filter(Boolean).join(' · '))}</small>`;
  if(r.k==='med')t=`<b>${esc(medText(r))}</b><small>${esc([(r.grund||[]).join(', '),r.geholfen?'geholfen: '+r.geholfen:'',r.text].filter(Boolean).join(' · '))}</small>`;
  if(r.k==='notiz')t=`${esc(r.text||'Notiz')}<small>${esc((r.tags||[]).join(', '))}</small>`;
  if(r.k==='gemuet')t=`Gemüt: ${esc((r.tags||[]).join(', ')||'Notiz')}<small>${esc(r.text)}</small>`;
  return `<li><button type="button" data-a="oeffne" data-v="${r.id}"><time>${uhrzeit(r.at)}</time><span>${t}${spaet}</span></button></li>`;
}
const monatNav=()=>{const[j,m]=ui.monat.split('-');return`<div class="zeile nav">${kn('monat','‹','-1')}<b>${MON[m-1]} ${j}</b>${kn('monat','›','1')}</div>`};
function monatsGrenzen(m){const[j,n]=m.split('-').map(Number);return[m+'-01',tagKey(new Date(j,n,0,12))]}
function kalender(T){
  const[von,bis]=monatsGrenzen(ui.monat),heute=tagKey(Date.now()),[j,m]=ui.monat.split('-').map(Number);
  let h='<div class="kal">'+['Mo','Di','Mi','Do','Fr','Sa','So'].map(x=>`<i>${x}</i>`).join('')+'<span></span>'.repeat((new Date(j,m-1,1).getDay()+6)%7);
  for(let k=von;k<=bis;k=plusTag(k,1)){const t=T[k];
    const kz=t?[hatMittel(t,'Ibuprofen')?'I':'',hatMittel(t,'Paracetamol')?'P':'',t.med.some(x=>!MITTEL[x.mittel])?'M':'',t.kopf.some(a=>auraJa(a)&&tagKey(a.at)===k)?'A':'',t.per?'Z':'',t.notiz.length||t.gem.length||t.tag?'·':''].join(''):'';
    h+=`<button type="button" class="${t&&t.kopf.length?TAGFARBE(t.max):t&&t.frei?'frei':''}${k===heute?' heute':''}${k===ui.tag?' an':''}" data-a="tag" data-v="${k}"><small>${+k.slice(8)}</small><b>${t&&t.kopf.length?t.max??'?':t&&t.frei?'✓':''}</b><em>${kz}</em></button>`}
  h+='</div><p class="leise">Zahl = stärkster Wert, ✓ = kopfschmerzfrei, I = Ibuprofen, P = Paracetamol, M = anderes Mittel, A = Aura, Z = Periode, · = Notiz, Gemüt oder Tag</p>';
  if(ui.tag){const t=T[ui.tag],e=t?[...new Set([...t.kopf,...t.med,...t.notiz,...t.gem])].sort((a,b)=>a.at-b.at):[];
    h+=`<h3>${datum(vonLokal(ui.tag+'T12:00'))}</h3>${e.length?`<ul class="eintraege">${e.map(eintragZeile).join('')}</ul>`:'<p class="leise">Keine Einträge.</p>'}${[tagText(t&&t.tag),zykText(ui.tag)].filter(Boolean).map(x=>`<p class="leise">${esc(x)}</p>`).join('')}${ui.tag<=heute&&!perAm(ui.tag)?kn('perstart','Periode begann an diesem Tag',ui.tag,'klein'):''}${t&&t.frei?kn('weg','„Kopfschmerzfrei“ entfernen',t.freiId,'klein'):''}`}
  return h;
}
function diagramm(T){
  const[von,bis]=monatsGrenzen(ui.monat),n=+bis.slice(8),b=310/n;let h='';
  for(let i=1;i<=n;i++){const t=T[ui.monat+'-'+zz(i)],x=24+(i-1)*b;
    if(t&&t.kopf.length){const v=t.max??0;h+=`<rect class="${TAGFARBE(t.max)}" x="${x+1}" y="${110-v*10}" width="${b-2}" height="${Math.max(2,v*10)}" rx="1.5"/>`}
    if(t&&hatMittel(t,'Ibuprofen'))h+=`<circle cx="${x+b/2}" cy="120" r="3"/>`;
    if(t&&hatMittel(t,'Paracetamol'))h+=`<circle class="hohl" cx="${x+b/2}" cy="130" r="2.6"/>`;
    if(t&&t.per)h+=`<rect class="per" x="${x}" y="137" width="${b+.3}" height="5"/>`;
    if(i===1||i%5===0)h+=`<text x="${x+b/2}" y="156" text-anchor="middle">${i}</text>`}
  return `<svg class="dia" viewBox="0 0 338 160" role="img" aria-label="Stärkster Schmerz je Tag"><path class="gitter" d="M24 110H334M24 60H334M24 10H334"/><text x="18" y="113" text-anchor="end">0</text><text x="18" y="63" text-anchor="end">5</text><text x="18" y="13" text-anchor="end">10</text><text x="18" y="123" text-anchor="end">I</text><text x="18" y="133" text-anchor="end">P</text><text x="18" y="143" text-anchor="end">Z</text>${h}</svg><p class="leise">Balken = stärkster Schmerz am Tag. Punkte = Ibuprofen (I) und Paracetamol (P). Streifen = Periode (Z).</p>`;
}
function verlauf(){
  const T=tage(),[von,bis0]=monatsGrenzen(ui.monat),heute=tagKey(Date.now()),bis=bis0>heute&&von<=heute?heute:bis0,s=summe(T,von,bis);
  const alle=()=>{const e=[...attacken(),...mittel(),...notizen(),...gemueter()].filter(r=>tagKey(r.at).startsWith(ui.monat)).sort((a,b)=>b.at-a.at);let t='',h='';
    for(const r of e){const k=tagKey(r.at);if(k!==t){h+=`${t?'</ul>':''}<h4>${datum(r.at)}</h4><ul class="eintraege">`;t=k}h+=eintragZeile(r)}return h?h+'</ul>':'<p class="leise">Keine Einträge.</p>'};
  return `<div class="reiter">${[['kalender','Kalender'],['diagramm','Diagramm'],['liste','Liste'],['muster','Muster']].map(([k,t])=>kn('tab',t,k,ui.tab===k?'an':'')).join('')}</div>${ui.tab==='muster'?muster():`${monatNav()}
  <p class="summe"><b>${s.kopf}</b> Kopfschmerztage · <b>${s.med}</b> Schmerzmitteltage<br><span class="leise">Ibuprofen ${s.ibu}, Paracetamol ${s.para}, starke Tage (ab 7) ${s.stark}, Aura ${s.aura}</span></p>
  ${ui.tab==='kalender'?kalender(T):ui.tab==='diagramm'?diagramm(T):alle()}`}`;
}
/* Ausgabe */
const zelle=s=>String(s??'').replace(/\|/g,'/').replace(/\s*\n\s*/g,' ').trim();
const tab=(kopf,zeilen)=>zeilen.length?`| ${kopf.join(' | ')} |\n|${kopf.map(()=>'---').join('|')}|\n${zeilen.map(z=>`| ${z.map(zelle).join(' | ')} |`).join('\n')}\n`:'Keine Einträge.\n';
function bereich(){
  const heute=tagKey(Date.now()),alle=[...attacken(),...mittel(),...notizen(),...K.alle('frei'),...K.alle('tag'),...(ui.mit.zyk?perioden():[]),...(ui.mit.gem?gemueter():[])].map(r=>Math.min(r.at,Date.now()));
  const erst=alle.length?tagKey(Math.min(...alle)):heute;
  if(ui.spanne==='alles')return[erst,heute>tagKey(Math.max(0,...alle))?heute:tagKey(Math.max(...alle))];
  const ab=v=>[v>erst?v:erst>heute?heute:erst,heute];if(ui.spanne==='1')return ab(heute.slice(0,7)+'-01');
  const d=new Date();return ab(tagKey(new Date(d.getFullYear(),d.getMonth()-2,1,12)));
}
const TK=()=>[...TK0,...(ui.mit.zyk?['Zyklus']:[]),...(ui.mit.gem?['Gemüt']:[])];
const TK0=['Datum','Stärke max. (0-10)','Dauer (Std.)','Seite und Ort','Art','Begleitsymptome','Aura','Mittel','Geholfen','Auslöser und Notizen'];
function tagZeile(k,t){
  const s0=vonLokal(k+'T00:00'),s1=vonLokal(plusTag(k,1)+'T00:00'),u=l=>[...new Set(l.flat().filter(Boolean))].join(', ');
  const d=t.kopf.reduce((s,a)=>s+Math.max(0,Math.min(ende(a),s1)-Math.max(a.at,s0)),0);
  return[k,t.kopf.length?t.max??'?':t.frei?'0 (kopfschmerzfrei)':'',t.kopf.length?zahl(d/STD)+(t.kopf.some(a=>!a.end)?' (offen)':''):'',u(t.kopf.map(a=>[seite(a),ortText(a)])),u(t.kopf.map(a=>a.art||[])),u(t.kopf.map(a=>[...(a.sym||[]),...temps(a).filter(x=>tagKey(x.at)===k).map(x=>grad(x.v)),(a.beginn||'').startsWith('schlagartig')?'schlagartig':'',a.schlimmste==='ja'?'schlimmster bisher':'',a.kinn==='geht nicht'?'Kinn nicht auf Brust':'',['anders','ganz neu'].includes(a.anders)?'Schmerz: '+a.anders:'',a.sturz==='ja'?'nach Sturz':''])),
    u(t.kopf.filter(a=>tagKey(a.at)===k).map(a=>[...(a.sicht||[]),a.sichtdauer,...(a.aura||[])])),t.med.map(m=>`${uhrzeit(m.at)} ${medText(m)}${(m.grund||[]).length?' ('+m.grund.join(', ')+')':''}`).join('; '),t.med.map(m=>m.geholfen).filter(Boolean).join(', '),
    u([t.kopf.map(a=>a.ausloeser||[]).flat(),t.notiz.map(n=>[...(n.tags||[]),n.text]).flat(),[tagText(t.tag)]]),...(ui.mit.zyk?[zykText(k)]:[]),...(ui.mit.gem?[t.gem.map(g=>uhrzeit(g.at)+' '+[...(g.tags||[]),g.text].filter(Boolean).join(', ')).join('; ')]:[])];
}
function monate(von,bis){const l=[];for(let m=von.slice(0,7);m<=bis.slice(0,7);m=plusTag(monatsGrenzen(m)[1],1).slice(0,7)){const[a,b]=monatsGrenzen(m);l.push([m,a<von?von:a,b>bis?bis:b])}return l}
function markdown(){
  const T=tage(),[von,bis]=bereich(),drin=r=>tagKey(r.at)>=von&&tagKey(r.at)<=bis,ein=r=>voll(r.created)+(r.von?' von '+r.von:'');
  const d=(K.daten.profil||{}).dauer;let m=`# Kopfschmerzkalender\n\nZeitraum: ${von} bis ${bis}. Erstellt: ${voll(Date.now())}.\n`;
  if(d)m+=`Dauermedikamente: ${zelle(d)}\n`;
  m+=`\nSelbst eingetragene Angaben, keine Diagnose. Tage ohne Eintrag sind unbekannt, nicht kopfschmerzfrei.\n\n## Übersicht je Monat\n\n`;
  m+=tab(['Monat','Kalendertage','Kopfschmerztage','davon stark (ab 7)','Schmerzmitteltage','Ibuprofen-Tage','Paracetamol-Tage','Tage mit Aura','kopfschmerzfrei bestätigt'],monate(von,bis).map(([n,a,b])=>{const s=summe(T,a,b);return[n,s.tage,s.kopf,s.stark,s.med,s.ibu,s.para,s.aura,s.frei]}));
  m+=`\n## Kalender\n\n`+tab(TK(),Object.keys(T).filter(k=>k>=von&&k<=bis&&(t=>t.kopf.length||t.med.length||t.notiz.length||t.frei||tagText(t.tag)||(ui.mit.zyk&&(t.per||t.tag))||(ui.mit.gem&&t.gem.length))(T[k])).sort().map(k=>tagZeile(k,T[k])));
  m+=`\n## Kopfschmerzen im Detail\n`;
  const at=attacken().filter(drin);if(!at.length)m+='\nKeine Einträge.\n';
  for(const a of at){
    m+=`\n### ${voll(a.at)} bis ${a.end?voll(a.end):'offen'}\n\n`;
    const z=(n,v)=>{v=Array.isArray(v)?v.join(', '):v;if(v)m+=`- ${n}: ${zelle(v)}\n`};
    z('Stärke (Uhrzeit: Wert)',werte(a.id).map(w=>`${wann2(w.at,a.at)}: ${w.v}`));z('Seite',seite(a));z('Ort',ortText(a));
    if(a.unsicher)z('Beginn ungefähr',`± ${a.unsicher} Min.`);z('Temperatur',temps(a).map(x=>`${wann2(x.at,a.at)}: ${grad(x.v)}`));for(const[f,n]of ALLEFELDER)z(n.replace('?',''),a[f]);z('Notiz',a.text);z('Eingetragen',ein(a));
  }
  m+=`\n## Schmerzmittel\n\n`+tab(['Genommen','Mittel','Menge','Wofür','Geholfen','Notiz','Eingetragen'],mittel().filter(drin).map(x=>[voll(x.at),x.mittel,mgText(x)||x.anz,(x.grund||[]).join(', '),x.geholfen,x.text,ein(x)]));
  m+=`\n## Notizen und mögliche Auslöser\n\n`+tab(['Wann','Stichworte','Text','Eingetragen'],notizen().filter(drin).map(x=>[voll(x.at),(x.tags||[]).join(', '),x.text,ein(x)]));
  if(ui.mit.zyk)m+=`\n## Zyklus\n\n`+tab(['Beginn','Ende','Abstand zur vorigen (Tage)'],perioden().map((x,i,l)=>[tagKey(x.at),x.end?tagKey(x.end):'offen',i?abstand(tagKey(l[i-1].at),tagKey(x.at)):'']).filter(z=>z[0]>=von&&z[0]<=bis));
  if(ui.mit.gem)m+=`\n## Gemüt\n\n`+tab(['Wann','Stichworte','Text','Eingetragen'],gemueter().filter(drin).map(x=>[voll(x.at),(x.tags||[]).join(', '),x.text,ein(x)]));
  return m;
}
const wann2=(t,start)=>tagKey(t)===tagKey(start)?uhrzeit(t):voll(t);
function drucken(){
  const T=tage(),[von,bis]=bereich(),d=(K.daten.profil||{}).dauer;
  $('#druck').innerHTML=`<h1>Kopfschmerzkalender</h1><p>${von} bis ${bis}. Selbst eingetragen, keine Diagnose. Tage ohne Eintrag sind unbekannt.${d?'<br>Dauermedikamente: '+esc(d):''}</p>`+monate(von,bis).map(([m,a,b])=>{
    const s=summe(T,a,b);let z='';for(let k=a;k<=b;k=plusTag(k,1)){const t=T[k];z+=t?`<tr>${tagZeile(k,t).map((x,i)=>`<td>${esc(i?x:x.slice(8))}</td>`).join('')}</tr>`:`<tr><td>${k.slice(8)}</td>${'<td></td>'.repeat(TK().length-1)}</tr>`}
    return `<section><h2>${MON[+m.slice(5)-1]} ${m.slice(0,4)}</h2><p>Kopfschmerztage: <b>${s.kopf}</b>, davon stark (ab 7): ${s.stark}. Schmerzmitteltage: <b>${s.med}</b> (Ibuprofen ${s.ibu}, Paracetamol ${s.para}). Tage mit Aura: ${s.aura}.</p><table><thead><tr>${TK().map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${z}</tbody></table></section>`}).join('');
  window.print();
}
function laden(name,typ,inhalt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([inhalt],{type:typ}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9999)}
async function kopiere(t){try{await navigator.clipboard.writeText(t);toast('Kopiert')}catch(e){toast('Kopieren ging nicht. Nimm „Datei speichern“.')}}

/* Seiten */
function statusText(){
  const s=K.status,n=Object.keys(K.offen).length;
  if(!K.lokalOk)return['schlecht','Handyspeicher voll. Bitte Datei sichern.'];
  if(s.art==='ok')return['gut','Gesichert '+uhrzeit(s.zeit)];
  if(s.art==='fehler')return['schlecht',s.text+(n?`. ${n} nur auf diesem Handy`:'')];
  if(s.art==='wartet')return['warte',n?`${n} noch nicht gesichert`+(s.text?' ('+s.text+')':''):s.text||'Prüfe …'];
  return['schlecht','Nur auf diesem Handy'];
}
function medZeile(){
  const h=mittel().filter(m=>Date.now()-m.at<TAG&&m.at<=Date.now());if(!h.length)return'';
  return `<p class="leise">Letzte 24 Std.: ${h.map(m=>`${esc(medText(m))} um ${uhrzeit(m.at)}`).join(', ')}</p>`;
}
function start(){
  const akt=attacken().filter(a=>!a.end).reverse(),T=tage(),heute=tagKey(Date.now()),s=summe(T,plusTag(heute,-29),heute);
  const med=ui.med&&K.daten[ui.med],no=ui.notiz&&K.daten[ui.notiz];
  const frage=mittel().filter(m=>!m.geholfen&&Date.now()-m.at>1.5*STD&&Date.now()-m.at<TAG&&(m.grund||[]).some(g=>g==='Kopfschmerz'||g==='Migräne')).at(-1);
  return `${akt.length?'':kn('neukopf','Kopfschmerz jetzt','','riesig')}
  <div class="reihe drei">${kn('neumed','Ibuprofen','Ibuprofen','gross')}${kn('neumed','Paracetamol','Paracetamol','gross')}${kn('neumed','Anderes','Anderes Mittel','gross schmal')}</div>
  ${medZeile()}
  ${med&&!med.del?medEditor(med,1)+kn('fertig','Fertig','med','gross'):''}
  ${frage&&frage.id!==ui.med?`<div class="frage"><p>${esc(frage.mittel)} um ${uhrzeit(frage.at)}: Hat es geholfen?</p>${chips('geholfen',['ja','wenig','nein'],[],frage.id)}</div>`:''}
  ${akt.length?kopfEditor(akt[0]):''}
  ${(l=>l&&!akt.length&&Date.now()-l.end<TAG?`<div class="zeile"><span class="leise">Zuletzt: ${wann(l.at)} bis ${wann(l.end)}</span>${kn('oeffne','ändern',l.id,'klein')}</div>`:'')(attacken().at(-1))}
  ${akt.slice(1).map(a=>`<p class="frage">Noch offen seit ${wann(a.at)} ${kn('oeffne','ansehen',a.id,'klein')}</p>`).join('')}
  <div class="reihe">${kn('neunotiz','Notiz')}${kn('nach','Nachtragen')}${!akt.length&&!(T[heute]&&(T[heute].frei||T[heute].kopf.length))?kn('frei','Heute schmerzfrei'):''}</div>
  ${no&&!no.del?notizEditor(no)+kn('fertig','Fertig','notiz','gross'):''}
  ${gemKarte()}
  ${klapp('meintag','Mein Tag',tagKarte,(x=>x?` <small class="leise">${esc(x)}</small>`:'')(tagText(tagRec(heute))))}
  ${klapp('zyklus','Zyklus',zykKarte,zykStand())}
  ${ui.nach?`<div class="karte"><h3>Nachtragen</h3>${zeitfeld('nachvon','',ui.nachvon,'Wann?')}${zeitfeld('nachbis','',ui.nachbis,'Kopfschmerz bis','läuft noch')}<p class="leise">„Bis“ nur für Kopfschmerz.</p>
    <div class="reihe">${kn('nachkopf','Kopfschmerz')}${kn('nachmed','Ibuprofen','Ibuprofen')}${kn('nachmed','Paracetamol','Paracetamol')}${kn('nachmed','Anderes Mittel','Anderes Mittel')}${kn('nachnotiz','Notiz')}${kn('nachgem','Gemüt')}${kn('nachfrei','Tag ohne Kopfschmerz')}</div></div>`:''}
  ${woche(T)}
  <p class="summe">Letzte 30 Tage: <b>${s.kopf}</b> Kopfschmerztage, <b>${s.med}</b> Schmerzmitteltage${s.med>=10?`<br><span class="leise">${s.med>=15?'Ab 15 Tagen im Monat können Schmerzmittel selbst Kopfschmerz machen.':'Empfohlen sind höchstens 10 Tage im Monat.'} Sprich es beim Arzt an, setze nichts allein ab.</span>`:''}</p>
  ${klapp('verlauf','Verlauf',verlauf)}
  ${klapp('ausgabe','Für den Arzt und Export',ausgabe)}
  ${klapp('notfall','Wann 112, wann 116117?',notfall)}
  ${klapp('einst','Einstellungen',einst)}
  <footer><span class="leise">Ansicht</span><div class="reiter">${[['ruhe','Migräne'],['dunkel','Dunkel'],['hell','Hell']].map(([k,t])=>kn('theme',t,k,document.documentElement.dataset.theme===k?'an':'')).join('')}</div></footer>`;
}
const ausgabe=()=>`<div class="reiter">${[['1','Dieser Monat'],['3','3 Monate'],['alles','Alles']].map(([k,t])=>kn('spanne',t,k,ui.spanne===k?'an':'')).join('')}</div>
  <h4>Auch in den Bericht?</h4>${chips('mit',['Zyklus','Gemüt'],[ui.mit.zyk?'Zyklus':'',ui.mit.gem?'Gemüt':''])}
  <div class="reihe">${kn('druck','Arztbericht drucken / PDF')}${kn('mdkopie','Markdown kopieren')}${navigator.share?kn('mdteilen','Markdown teilen'):''}${kn('mddatei','Markdown speichern')}</div>
  <label class="feld lang"><span>Dauermedikamente (steht oben im Bericht)</span><textarea rows="2" data-c="dauer">${esc((K.daten.profil||{}).dauer)}</textarea></label>`;
const notfall=()=>`<p><b>Sofort <a href="tel:112">112</a>:</b></p><ul><li>Schmerz ist schlagartig in höchstens 1 Minute maximal</li><li>Fieber mit steifem Nacken, starke Benommenheit</li><li>Lähmung, Taubheit, Sprachstörung, Verwirrtheit, Krampfanfall, Ohnmacht</li><li>Sehausfall, der neu oder anders ist oder über 1 Stunde dauert</li><li>starker Kopfschmerz nach einem Sturz auf den Kopf</li></ul><p><b><a href="tel:116117">116117</a>, wenn nichts davon zutrifft:</b></p><ul><li>Schmerz bleibt unerträglich oder wird stärker</li><li>ständiges Erbrechen</li><li>ihr seid unsicher</li></ul>`;
const einst=()=>`${K.zugang?`<h4>Zugangslink für ein Handy</h4><p class="leise">Der Link ist der Schlüssel. Wer ihn hat, kann alles lesen und ändern. Als Lesezeichen gespeichert funktioniert er auch nach dem Löschen der Browserdaten.</p>
  <label class="feld lang"><span>Für wen? (steht bei neuen Einträgen)</span><input id="linkname" value="${esc(K.zugang.w)}"></label>
  <div class="reihe">${kn('linkkopie','Link kopieren')}${kn('abmelden','Dieses Handy abmelden','','gefahr')}</div>`:kn('einrichten','Sicherung einrichten','','gross')}
  <h4>Sicherungsdatei</h4><div class="reihe">${kn('json','Alles als Datei sichern')}${kn('jsonrein','Datei einlesen')}</div><input type="file" id="datei" accept=".json,application/json" hidden>
  ${K.zugang?`<p class="leise">Jede Änderung bleibt zusätzlich im Verlauf des privaten Repos ${esc(K.zugang.r)} erhalten.</p>`:''}`;
function einrichtung(){
  const besitzer=location.hostname.endsWith('.github.io')?location.hostname.split('.')[0]:'';
  return `<div class="karte"><h2>Kopfkalender verbinden</h2><p>Hast du einen Zugangslink bekommen? Dann öffne ihn oder füge ihn hier ein.</p>
  <label class="feld lang"><span>Zugangslink</span><input id="elink" autocomplete="off" autocapitalize="off" spellcheck="false"></label>${kn('linkrein','Verbinden','','gross')}</div>
  <details data-k="erst" ${ui.auf.erst?'open':''}><summary>Zum ersten Mal einrichten</summary><div class="innen">
  <label class="feld lang"><span>Privates Repo</span><input id="erepo" value="${esc(besitzer?besitzer+'/kopfkalender-daten':'')}" autocapitalize="off" spellcheck="false" placeholder="name/kopfkalender-daten"></label>
  <label class="feld lang"><span>GitHub-Schlüssel (Token)</span><input id="etoken" type="password" autocomplete="off"></label>
  <label class="feld lang"><span>Dein Name (steht bei deinen Einträgen)</span><input id="ename" autocomplete="off"></label>
  <p id="emeld" class="warn" hidden></p>${kn('verbinde','Prüfen und verbinden','','gross')}</div></details>
  ${kn('ohne','Erst einmal ohne Sicherung ausprobieren','','klein')}`;
}
let ohne=K.lies('kk-ohne',false),anstehend=false;
function male(){
  const f=document.activeElement;
  if(f&&f.matches('input:not([type=file]),textarea')&&!male.jetzt){anstehend=true;return}
  male.jetzt=false;anstehend=false;werteIndex=null;
  const y=scrollY,st=statusText();
  $('#app').innerHTML=(K.zugang||ohne)?`<header><button type="button" id="stat" class="${st[0]}" data-a="${K.zugang?'sync':'einrichten'}">${esc(st[1])}</button></header>${start()}`:einrichtung();
  scrollTo(0,y);
  const d=$('#dlg');if(d.open){const r=K.daten[ui.dlg];if(!r||r.del)d.close();else{const s=d.scrollTop;d.innerHTML=dlgInhalt(r);d.scrollTop=s;if(!TOAST.hidden)d.append(TOAST)}}
}
const malJetzt=()=>{male.jetzt=true;male()};
const dlgInhalt=r=>`${r.k==='kopf'?kopfEditor(r):r.k==='med'?medEditor(r):r.k==='gemuet'?gemEditor(r):notizEditor(r)}<p class="leise">Eingetragen ${voll(r.created)}${r.von?' von '+esc(r.von):''}</p>${kn('zu','Fertig','','gross')}`;
function oeffne(id){ui.dlg=id;const d=$('#dlg');d.innerHTML=dlgInhalt(K.daten[id]);if(!d.open)d.showModal();d.scrollTop=0}
const TOAST=$('#toast');let tuhr;
function toast(t,zurueck){const e=TOAST;e.innerHTML=`<span>${esc(t)}</span>`;if(zurueck){const b=document.createElement('button');b.type='button';b.textContent='Rückgängig';b.onclick=()=>{zurueck();e.hidden=true;malJetzt()};e.append(b)}
  ($('#dlg').open?$('#dlg'):document.body).append(e);e.hidden=false;clearTimeout(tuhr);tuhr=setTimeout(()=>{e.hidden=true;document.body.append(e)},6000)}
const um=(l,x)=>(l||[]).includes(x)?l.filter(y=>y!==x):[...(l||[]),x];
function neuesMittel(n,at){
  const vor=mittel().filter(m=>m.mittel===n).at(-1),laeuft=attacken().some(a=>a.at<=at&&(a.end||Date.now()+1)>=at);
  return K.neu('med',{at,mittel:n,mg:vor?vor.mg||null:null,anz:1,grund:laeuft?['Kopfschmerz']:[]});
}
// Ein Datensatz je Tag mit fester id, damit zwei Handys denselben Tag treffen
function tagSetze(id,felder){
  if(!K.daten[id]){const k=id.slice(4),[a,b,c]=k.split('-');K.daten[id]={id,k:'tag',created:Date.UTC(+a,b-1,+c,12),u:{}};felder={at:mittag(k),...felder}}
  if(K.daten[id].del)felder={...felder,del:false};
  K.setze(id,felder);
}
function gemSetze(id,tags){
  if(id&&K.daten[id])K.setze(id,{tags});
  else{const g=K.neu('gemuet',{tags,text:''});ui.gem=g.id;ui.gemzu=null}
}
function wortRein(art,f,id,v){
  const vorg={gem:GEMUET,tag:f==='was'?WASWAR:BESCHWERDEN,kopf:(FELDER.find(x=>x[0]===f)||[,,[]])[2]}[art],alle=woerter({gem:'gemuet',tag:'tag',kopf:'kopf'}[art],f,vorg);
  const neu=v.split(/[,;\n]/).map(x=>x.trim().slice(0,40)).filter(Boolean).map(x=>alle.find(y=>y.toLowerCase()===x.toLowerCase())||x);if(!neu.length)return;
  const alt=((K.daten[id]||{})[f])||[],l=[...new Set([...alt,...neu])];
  if(art==='gem')gemSetze(id,l);else if(art==='tag')tagSetze(id,{[f]:l});else K.setze(id,{[f]:l});
  toast(neu.join(', ')+' gespeichert');
}
const A={
  nix(){},mehrw(v){ui.auf[v]=1},
  gem(v,id){const t=um((K.daten[id]||{}).tags,v);gemSetze(id,t);const g=K.daten[id];if(g&&!t.length&&!g.text&&ui.dlg!==id){K.setze(id,{del:true});ui.gem=null}},
  gemfertig(v){ui.gem=null;ui.gemzu=v;toast('Danke dir. Das reicht für heute völlig.')},
  gestern(v){ui.gestern=!!v},
  tfeld(v,id,el){const f=el.dataset.a.split(':')[1],x=K.daten[id]||{};tagSetze(id,{[f]:EINS.has(f)?(x[f]===v?null:v):um(x[f],v)})},
  mit(v){const k=v==='Zyklus'?'zyk':'gem';ui.mit[k]=!ui.mit[k];K.schreib('kk-mit',ui.mit)},
  perstart(k){const n=perioden().find(x=>Math.abs(abstand(tagKey(x.at),k))<10);if(n)return toast('Es gibt schon einen Beginn am '+datum(n.at)+' Ändern geht unter „Zyklus“.');
    const h=tagKey(Date.now()),x=K.neu('periode',{at:k===h?Date.now():mittag(k),...(abstand(k,h)>7?{end:mittag(plusTag(k,4))}:{})});toast('Periode ab '+datum(x.at)+' gespeichert',()=>K.setze(x.id,{del:true}))},
  perende(id){K.setze(id,{end:Date.now()});toast('Ende gespeichert',()=>K.setze(id,{end:null}))},
  perplus(id){K.setze(id,{end:mittag(plusTag(tagKey(K.daten[id].at),4))})},
  perauf(id){ui.auf.perliste=1;ui.zp='pende|'+id},
  nachgem(){const r=K.neu('gemuet',{at:ui.nachvon,tags:[],text:''});ui.nach=false;oeffne(r.id)},
  neukopf(){const r=K.neu('kopf',{});toast('Gestartet um '+uhrzeit(r.at),()=>K.setze(r.id,{del:true}))},
  neumed(v){const r=neuesMittel(v,Date.now());ui.med=r.id;toast(v+' um '+uhrzeit(r.at)+' gespeichert',()=>{K.setze(r.id,{del:true});ui.med=null})},
  neunotiz(){ui.notiz=K.neu('notiz',{text:'',tags:[]}).id;setTimeout(()=>$('#app textarea[aria-label=Notiz]')?.focus(),0)},
  frei(){const r=K.neu('frei',{});toast('Heute schmerzfrei gespeichert',()=>K.setze(r.id,{del:true}))},
  fertig(v){const r=K.daten[ui[v]];if(v==='notiz'&&r&&!r.text&&!(r.tags||[]).length)K.setze(r.id,{del:true});ui[v]=null},
  nach(){ui.nach=!ui.nach;ui.nachvon=Date.now();ui.nachbis=null},
  nachkopf(){const b=ui.nachbis;if(b&&b<=ui.nachvon)return toast('„Bis“ liegt vor dem Beginn.');if(ui.nachvon>Date.now())return toast('Die Zeit liegt in der Zukunft.');const r=K.neu('kopf',{at:ui.nachvon,...(b?{end:b}:{})});ui.nach=false;oeffne(r.id)},
  nachmed(v){const r=neuesMittel(v,ui.nachvon);ui.nach=false;oeffne(r.id)},
  nachnotiz(){const r=K.neu('notiz',{at:ui.nachvon,text:'',tags:[]});ui.nach=false;oeffne(r.id)},
  nachfrei(){K.neu('frei',{at:ui.nachvon});ui.nach=false;toast('Gespeichert: '+datum(ui.nachvon)+' ohne Kopfschmerz')},
  wert(v,id){
    const a=K.daten[id],wahl=werte(id).find(w=>w.id===ui.sel);v=+v;
    if(wahl){K.setze(wahl.id,{v});ui.sel=null;return toast(`Geändert: ${v} um ${wann(wahl.at)}`)}
    const fest=ui.zeit[id]??(a.end?a.at:null),at=fest??Date.now();
    const nah=werte(id).filter(w=>Math.abs(w.at-at)<(fest?6e4:2*6e4)).at(-1);
    if(nah)K.setze(nah.id,{v});else K.neu('wert',{a:id,at,v});
    if(at<a.at)K.setze(id,{at});
    delete ui.zeit[id];if((ui.zp||'').startsWith('wertzeit'))ui.zp=null; // danach gilt wieder „jetzt“
    toast(`Stärke ${v} um ${wann(at)}`);
  },
  unsicher(v,id){K.setze(id,{unsicher:+v||null})},
  andere(id){ui.sel=null;const a=K.daten[id],w=werte(id);ui.zeit[id]=a.end?Math.round((a.at+a.end)/2):w.length?Math.round((a.at+Date.now())/2):a.at;ui.zp='wertzeit|'+id},
  zurueck(id){ui.sel=null;delete ui.zeit[id];ui.zp=null},
  dochnicht(id){const l=werte(id).at(-1),a=K.daten[id];if(l&&l.v===0&&Math.abs(l.at-a.end)<6e4)K.setze(l.id,{del:true});K.setze(id,{end:null});delete ui.zeit[id];toast('Läuft wieder')},
  sel(v){ui.sel=ui.sel===v?null:v},
  allewerte(id){ui.auf['w'+id]=1},
  zpauf(v,id){const k=v+'|'+id;ui.zp=ui.zp===k?null:k},
  zpzu(){ui.zp=null},
  zpum(v,id,el){zeitSetzen(el.dataset.f,id,+el.dataset.t+v*6e4)},
  zpvor(v,id,el){zeitSetzen(el.dataset.f,id,Date.now()-v*6e4)},
  nochda(id){const w=werte(id).at(-1);if(w)K.neu('wert',{a:id,v:w.v});else K.setze(id,{at:Date.now()})},
  endeda(id){K.setze(id,{end:Math.max(letzter(K.daten[id]),K.daten[id].at+6e4)})},
  vorbei(id){const t=Date.now(),w=K.neu('wert',{a:id,at:t,v:0});K.setze(id,{end:t});delete ui.zeit[id];toast('Beendet um '+uhrzeit(t),()=>{K.setze(id,{end:null});K.setze(w.id,{del:true})})},
  zone(v,_,el){const id=el.closest('[data-kopf]').dataset.kopf;K.setze(id,{zonen:um(K.daten[id].zonen,v)})},
  ort(v,id){const r=K.daten[id],z=ORTZONEN[v];if(!z)return K.setze(id,{orte:um(r.orte,v)});const h=r.zonen||[],alle=z.every(x=>h.includes(x));K.setze(id,{zonen:alle?h.filter(x=>!z.includes(x)):[...new Set([...h,...z])]})},
  mg(v,id){K.setze(id,{mg:parseInt(v)})},
  anz(v,id){K.setze(id,{anz:v==='½'?.5:+v})},
  grund(v,id){K.setze(id,{grund:um(K.daten[id].grund,v)})},
  geholfen(v,id){K.setze(id,{geholfen:K.daten[id].geholfen===v?null:v})},
  tag(v,id){if(id)K.setze(id,{tags:um(K.daten[id].tags,v)});else ui.tag=ui.tag===v?null:v},
  weg(v){K.setze(v,{del:true});toast('Gelöscht',()=>K.setze(v,{del:false}))},
  oeffne(v){oeffne(v)},
  zu(){const r=K.daten[ui.dlg];if(r&&(r.k==='notiz'||r.k==='gemuet')&&!r.text&&!(r.tags||[]).length)K.setze(r.id,{del:true});$('#dlg').close()},
  tab(v){ui.tab=v},spanne(v){ui.spanne=v},
  monat(v){const[j,m]=ui.monat.split('-').map(Number);ui.monat=tagKey(new Date(j,m-1+ +v,1,12)).slice(0,7);ui.tag=null},
  theme(v){document.documentElement.dataset.theme=v;try{localStorage.setItem('kk-theme',v)}catch(e){}},
  druck:drucken,mdkopie(){kopiere(markdown())},mddatei(){laden('Kopfkalender '+tagKey(Date.now())+'.md','text/markdown',markdown())},
  mdteilen(){navigator.share({title:'Kopfkalender',text:markdown()}).catch(()=>{})},
  json(){laden('Kopfkalender Sicherung '+tagKey(Date.now())+'.json','application/json',JSON.stringify({version:1,eintraege:K.daten},null,1))},
  jsonrein(){$('#datei').click()},
  sync(){K.abgleich()},
  linkkopie(){kopiere(K.linkBauen(K.zugang,$('#linkname').value.trim()))},
  abmelden(){if(Object.keys(K.offen).length)return toast('Erst warten, bis alles gesichert ist.');for(const k of['kk-zugang','kk-daten','kk-offen','kk-ohne'])localStorage.removeItem(k);location.replace(location.pathname);},
  einrichten(){ohne=false;K.schreib('kk-ohne',false);ui.auf.erst=true},
  ohne(){ohne=true;K.schreib('kk-ohne',true)},
  linkrein(){const z=K.linkLesen($('#elink').value);if(!z)return toast('Das ist kein gültiger Zugangslink.');anmelden(z)},
  async verbinde(){const z={r:$('#erepo').value.trim().replace(/^https:\/\/github\.com\//,'').replace(/\/$/,''),t:$('#etoken').value.trim(),w:$('#ename').value.trim()},m=$('#emeld');
    const sag=t=>{m.textContent=t;m.hidden=!t};if(!z.t||!/^[\w.-]+\/[\w.-]+$/.test(z.r))return sag('Bitte Repo und Schlüssel eintragen.');sag('Prüfe …');const f=await K.pruefe(z);if(f)return sag(f);anmelden(z)}
};
const OHNEMALEN=new Set(['verbinde','druck','mdkopie','mddatei','mdteilen','json','jsonrein','linkkopie','abmelden','sync']);
function anmelden(z){K.zugang=z;K.schreib('kk-zugang',z);history.replaceState(null,'',K.linkBauen(z,z.w));for(const id in K.daten)K.offen[id]=1;K.sichern();malJetzt();K.abgleich()}

document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  const[a,f]=b.dataset.a.split(':'),v=b.dataset.v,id=b.dataset.id;
  if(document.activeElement&&document.activeElement.matches('input,textarea')&&document.activeElement!==b)document.activeElement.blur();
  if(a==='feld'){const r=K.daten[id],eins=ALLEFELDER.find(x=>x[0]===f)[3];K.setze(id,{[f]:eins?(r[f]===v?null:v):um(r[f],v)})}
  else A[a](v,id,b);
  if(!OHNEMALEN.has(a))malJetzt();
});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.k;if(!k||!!ui.auf[k]===e.target.open)return;ui.auf[k]=e.target.open;if(k!=='erst')malJetzt()},true);
// Text wird schon beim Tippen gesichert, nicht erst am Ende
let tippuhr;
document.addEventListener('input',e=>{const c=e.target.dataset.c,id=e.target.dataset.id,v=e.target.value;
  if(c!=='text'&&c!=='dauer')return;clearTimeout(tippuhr);tippuhr=setTimeout(()=>feld(c,id,v),400)});
function feld(c,id,v){
  if(c==='text'){if((K.daten[id]?.text||'')!==v)K.setze(id,{text:v})}
  else if(c==='dauer'){if(!K.daten.profil)K.daten.profil={id:'profil',k:'profil',created:Date.UTC(2026,0,1),u:{}};if((K.daten.profil.dauer||'')!==v)K.setze('profil',{dauer:v})}
}
function zeitSetzen(c,id,t){
  if(t>Date.now()+6e4)return toast('Die Zeit liegt in der Zukunft.');
  const r=K.daten[id];
  if(c==='start'){
    if(r.end&&t>=r.end)return toast('Beginn liegt nach dem Ende.');
    const w=werte(id),erst=w[0];
    // Der erste Wert wandert mit, wenn er zum Beginn gehört
    if(erst&&Math.abs(erst.at-r.at)<3*6e4)K.setze(erst.id,{at:t});
    else if(erst&&t>erst.at)return toast('Es gibt schon einen früheren Wert um '+wann(erst.at)+'.');
    K.setze(id,{at:t});
  }else if(c==='ende'){
    if(t<=r.at)return toast('Ende liegt vor dem Beginn.');
    const l=werte(id).at(-1);if(l&&l.v===0&&Math.abs(l.at-r.end)<6e4)K.setze(l.id,{at:t});
    K.setze(id,{end:t});
  }else if(c==='pstart'){
    if(r.end&&t>r.end)return toast('Beginn liegt nach dem Ende.');K.setze(id,{at:t});
  }else if(c==='pende'){
    if(t<r.at)return toast('Ende liegt vor dem Beginn.');K.setze(id,{end:t});
  }else if(c==='at'){
    K.setze(id,{at:t});
    if(r.k==='wert'&&K.daten[r.a]&&t<K.daten[r.a].at)K.setze(r.a,{at:t});
  }else if(c==='wertzeit')ui.zeit[id]=t;
  else if(c==='nachvon')ui.nachvon=t;
  else if(c==='nachbis')ui.nachbis=t;
}
document.addEventListener('change',e=>{
  const c=e.target.dataset.c,id=e.target.dataset.id,v=e.target.value;
  if(e.target.id==='datei'){const f=e.target.files[0];if(f)f.text().then(t=>{const d=JSON.parse(t).eintraege;let n=0;for(const i in d){if(!d[i]||!d[i].k||d[i].id!==i)continue;K.daten[i]=K.verbinde(K.daten[i],d[i]);K.offen[i]=1;n++}K.sichern();K.anstoss();malJetzt();toast(n+' Einträge eingelesen')}).catch(()=>toast('Die Datei ist keine gültige Sicherung.'));return}
  if(!c)return;const r=K.daten[id];
  if(c==='wort'){e.target.value='';wortRein(e.target.dataset.art,e.target.dataset.f,id,v)}
  if(c==='text'||c==='dauer'){clearTimeout(tippuhr);feld(c,id,v)}
  else if(c==='mittel')K.setze(id,{mittel:v.trim()||'Anderes Mittel'});
  else if(c==='neutag'){if(v.trim())K.setze(id,{tags:[...new Set([...(r.tags||[]),v.trim()])]})}
  else if(c==='temp'){
    let t=v.trim().replace(',','.');if(/^\d{3}$/.test(t))t=t.slice(0,2)+'.'+t[2]; // 378 meint 37,8
    if(t){if(!/^\d{2}(\.\d+)?$/.test(t)||t<34||t>43)toast('Bitte so eingeben: 37,8');
      else{const x=K.neu('temp',{a:id,at:r.end||Date.now(),v:Math.round(t*10)/10});toast(grad(x.v)+' gespeichert',()=>K.setze(x.id,{del:true}))}}
  }
  else if(c==='uhr'){
    const m=/^(\d{1,2})[:., ]?(\d{2})$/.exec(v.trim())||/^(\d{1,2})()$/.exec(v.trim());
    if(!m||+m[1]>23||+(m[2]||0)>59)toast('Bitte so eingeben: 2315 oder 23:15');
    else{const d=new Date(+e.target.dataset.t);d.setHours(+m[1],+(m[2]||0),0,0);let t=d.getTime();
      if(t>Date.now()+6e4)t-=TAG; // 23:15 kurz nach Mitternacht meint gestern
      zeitSetzen(e.target.dataset.f,id,t);ui.zp=null}
  }
  if(c!=='text'&&c!=='dauer')setTimeout(malJetzt,0);
});
document.addEventListener('focusout',()=>setTimeout(()=>{if(anstehend)male()},150));
$('#dlg').addEventListener('close',()=>{document.body.append(TOAST);malJetzt()});
K.beiStatus=()=>{const e=$('#stat');if(e){const s=statusText();e.className=s[0];e.textContent=s[1]}};
K.beiDaten=male;
addEventListener('online',K.abgleich);addEventListener('focus',K.abgleich);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){male();K.abgleich()}});
setInterval(()=>{if(!document.hidden)K.abgleich()},60000);
addEventListener('storage',e=>{if(e.key==='kk-daten'&&e.newValue){const d=JSON.parse(e.newValue);for(const i in d)K.daten[i]=K.verbinde(K.daten[i],d[i]);male()}});
addEventListener('hashchange',()=>{const z=K.linkLesen(location.hash);if(z)anmelden(z)});
{const z=K.linkLesen(location.hash);if(z&&(!K.zugang||z.t!==K.zugang.t||z.r!==K.zugang.r||z.w!==K.zugang.w)){if(!K.zugang||z.r!==K.zugang.r)for(const id in K.daten)K.offen[id]=1;K.zugang=z;K.schreib('kk-zugang',z)}
 else if(!z&&K.zugang)history.replaceState(null,'',K.linkBauen(K.zugang,K.zugang.w))}
if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
male();K.abgleich();
