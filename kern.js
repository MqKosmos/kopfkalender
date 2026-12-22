'use strict';
/* Datenmodell: jeder Eintrag ist ein Datensatz mit id.
   at = wann es passiert ist, created = wann es eingetragen wurde (bleibt fest).
   u  = Zeitstempel je Feld, damit zwei Handys gleichzeitig ändern können. */
const K={};
K.lies=(k,d)=>{try{const v=localStorage.getItem(k);return v===null?d:JSON.parse(v)}catch(e){return d}};
K.schreib=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}};
K.daten=K.lies('kk-daten',{});      // id -> Datensatz
K.offen=K.lies('kk-offen',{});      // id -> 1, noch nicht auf GitHub
K.sha={};                           // Datei -> sha, zuletzt gelesen
K.zugang=K.lies('kk-zugang',null);  // {t,r,w}
K.lokalOk=true;
K.neuId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
K.sichern=()=>{K.lokalOk=K.schreib('kk-daten',K.daten)&&K.schreib('kk-offen',K.offen);return K.lokalOk};
K.verbinde=(a,b)=>{
  if(!a)return b; if(!b)return a;
  const o={...a,u:{...a.u}};
  for(const f in b.u||{}){
    const ta=(a.u||{})[f]||0,tb=b.u[f];
    if(tb>ta||(tb===ta&&JSON.stringify(b[f])>JSON.stringify(a[f]))){o[f]=b[f];o.u[f]=tb}
  }
  return o;
};
K.neu=(k,felder)=>{
  const t=Date.now(),r={id:K.neuId(),k,created:t,u:{}};
  if(K.zugang&&K.zugang.w)r.von=K.zugang.w;
  const alle={at:t,...felder};
  for(const f in alle){r[f]=alle[f];r.u[f]=t}
  K.daten[r.id]=r;K.offen[r.id]=1;K.sichern();K.anstoss();return r;
};
K.setze=(id,felder)=>{
  const r=K.daten[id];if(!r)return;
  for(const f in felder){r[f]=felder[f];r.u[f]=Math.max(Date.now(),(r.u[f]||0)+1)}
  K.offen[id]=1;K.sichern();K.anstoss();return r;
};
K.alle=k=>Object.values(K.daten).filter(r=>r.k===k&&!r.del).sort((a,b)=>a.at-b.at);

/* Abgleich mit dem privaten Repo. Eine Datei je Monat der Eintragung. */
K.datei=r=>{const d=new Date(r.created);return d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'.json'};
K.status={art:'lokal',zeit:0,text:''};
K.beiStatus=()=>{};K.beiDaten=()=>{};
const melde=(art,text)=>{K.status={art,text:text||'',zeit:art==='ok'?Date.now():K.status.zeit};K.beiStatus()};
const b64=s=>{const b=new TextEncoder().encode(s);let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(o)};
K.b64url=s=>b64(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
K.unb64=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').replace(/\s/g,'')),c=>c.charCodeAt(0)));
K.api=async(pfad,opt={},z=K.zugang)=>{
  const ab=new AbortController(),uhr=setTimeout(()=>ab.abort(),20000);
  try{return await fetch('https://api.github.com/repos/'+z.r+pfad,{...opt,cache:'no-store',signal:ab.signal,
    headers:{Authorization:'Bearer '+z.t,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'}})}
  finally{clearTimeout(uhr)}
};
const fehler=(s)=>Object.assign(new Error('HTTP '+s),{s});
async function holeDatei(n){
  const a=await K.api('/contents/daten/'+n);
  if(a.status===404)return{sha:null,r:{}};
  if(!a.ok)throw fehler(a.status);
  const j=await a.json();let txt;
  if(j.content)txt=K.unb64(j.content);
  else{const g=await K.api('/git/blobs/'+j.sha);if(!g.ok)throw fehler(g.status);txt=K.unb64((await g.json()).content)}
  return{sha:j.sha,r:JSON.parse(txt).eintraege};
}
function nimm(fern){
  let neu=false;
  for(const id in fern){
    const alt=K.daten[id],v=K.verbinde(alt,fern[id]);
    if(!alt||JSON.stringify(v)!==JSON.stringify(alt)){K.daten[id]=v;neu=true}
  }
  return neu;
}
let laeuft=false,nochmal=false,uhr=null;
K.anstoss=()=>{melde(K.zugang?'wartet':'lokal');clearTimeout(uhr);uhr=setTimeout(K.abgleich,1500)};
K.abgleich=async()=>{
  if(!K.zugang)return melde('lokal');
  if(laeuft){nochmal=true;return}
  laeuft=true;let neu=false;
  try{
    // 1. Holen: nur Dateien, die sich geändert haben
    const l=await K.api('/contents/daten');
    if(l.ok){
      for(const f of await l.json()){
        if(!/^\d{4}-\d\d\.json$/.test(f.name)||K.sha[f.name]===f.sha)continue;
        const d=await holeDatei(f.name);
        if(nimm(d.r))neu=true;
        K.sha[f.name]=d.sha;
      }
    }else if(l.status===404){
      // Leeres Repo ist in Ordnung, fehlendes Repo oder fehlendes Recht nicht
      const p=await K.api('');if(!p.ok)throw fehler(p.status);
    }else throw fehler(l.status);
    if(neu)K.sichern();
    // 2. Schicken: je Monatsdatei, bei Konflikt neu holen und zusammenführen
    const gruppen={};
    for(const id in K.offen){const r=K.daten[id];if(r)(gruppen[K.datei(r)]??=[]).push(id);else delete K.offen[id]}
    for(const n in gruppen){
      for(let v=0;;v++){
        const d=await holeDatei(n);
        if(nimm(d.r))neu=true;
        const inhalt={};
        for(const id in d.r)inhalt[id]=K.daten[id];
        for(const id of gruppen[n])inhalt[id]=K.daten[id];
        const stand=JSON.stringify(gruppen[n].map(id=>K.daten[id]));
        const txt=JSON.stringify({version:1,eintraege:inhalt},null,1);
        const p=await K.api('/contents/daten/'+n,{method:'PUT',body:JSON.stringify({message:'Eintrag',content:b64(txt),...(d.sha?{sha:d.sha}:{})})});
        if((p.status===409||p.status===422)&&v<5){await new Promise(z=>setTimeout(z,300+Math.random()*900));continue}
        if(!p.ok)throw fehler(p.status);
        K.sha[n]=(await p.json()).content.sha;
        // Nur als gesichert markieren, was seitdem nicht weiter geändert wurde
        const alt=JSON.parse(stand);
        gruppen[n].forEach((id,i)=>{if(JSON.stringify(K.daten[id])===JSON.stringify(alt[i]))delete K.offen[id];else nochmal=true});
        break;
      }
    }
    K.sichern();
    melde(Object.keys(K.offen).length?'wartet':'ok');
  }catch(e){
    if(e.s===401)melde('fehler','Zugang abgelaufen oder ungültig');
    else if(e.s===403||e.s===404)melde('fehler','Kein Zugriff auf den Speicher (Fehler '+e.s+')');
    else if(e.s)melde('fehler','GitHub antwortet mit Fehler '+e.s);
    else melde('wartet','Kein Netz');
  }finally{
    laeuft=false;
    if(neu)K.beiDaten();
    if(nochmal){nochmal=false;clearTimeout(uhr);uhr=setTimeout(K.abgleich,1500)}
  }
};
/* Zugang */
K.linkLesen=s=>{const m=/#k=([\w-]+)/.exec(s||'');if(!m)return null;try{const z=JSON.parse(K.unb64(m[1]));return z.t&&/^[\w.-]+\/[\w.-]+$/.test(z.r)?{t:z.t,r:z.r,w:z.w||''}:null}catch(e){return null}};
K.linkBauen=(z,w)=>location.origin+location.pathname+'#k='+K.b64url(JSON.stringify({t:z.t,r:z.r,w}));
K.pruefe=async z=>{
  let a;try{a=await K.api('',{},z)}catch(e){return'Kein Netz. Bitte noch einmal versuchen.'}
  if(a.status===401)return'Der Schlüssel ist ungültig.';
  if(!a.ok)return'Repo nicht gefunden. Stimmt der Name, und ist der Schlüssel dafür freigegeben?';
  if((await a.json()).private!==true)return'Das Repo ist öffentlich. Bitte erst auf privat stellen, sonst kann jeder die Einträge lesen.';
  // Schreibprobe
  const alt=await K.api('/contents/probe.txt',{},z),sha=alt.ok?(await alt.json()).sha:undefined;
  const p=await K.api('/contents/probe.txt',{method:'PUT',body:JSON.stringify({message:'Schreibprobe',content:b64('ok '+new Date().toISOString()),sha})},z);
  return p.ok?'':'Lesen geht, Schreiben nicht. Der Schlüssel braucht "Contents: Read and write".';
};
