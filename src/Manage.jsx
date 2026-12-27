import{useState}from'react';
import{today,fx,term}from'./logic';

// kontrola limitów i stanu posiadania po zmianie transakcji
export function check(db){const used={},q={};
 for(const t of[...db.tx].sort((a,b)=>a.date.localeCompare(b.date)||a.id-b.id)){
  const type=db.ports.find(p=>p.name===t.acc)?.type;
  if(t.type==='DEPOSIT'&&(type==='IKE'||type==='IKZE')){const k=type+' '+t.date.slice(0,4);used[k]=(used[k]||0)+t.qty*fx(db.s,t.cur);
   const lim=db.s.limits[t.date.slice(0,4)]?.[type];if(!lim||used[k]>lim+.005)return'Przekroczony lub brakujący limit '+k+'.'}
  if(t.sym&&t.type!=='DIVIDEND'){const k=t.acc+'|'+t.sym;q[k]=(q[k]||0)+(t.type==='BUY'?t.qty:-t.qty);if(q[k]<-1e-9)return`Sprzedaż ${t.sym} przekracza stan z ${t.date}.`}}}

export function Edit({db,t,save,msg,close}){
 function submit(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));
  const n={...db,tx:db.tx.map(x=>x.id===t.id?{...x,date:f.date,acc:f.acc,qty:+f.qty,price:+f.price,fee:+f.fee}:x)},err=check(n);
  if(err)return msg(err);save(n);msg('Zapisano zmiany.');close()}
 return<form onSubmit={submit}><input name="date" type="date" defaultValue={t.date} max={today()} required aria-label="Data"/>
  <select name="acc" defaultValue={t.acc} aria-label="Portfel">{db.ports.map(p=><option key={p.name}>{p.name}</option>)}</select>
  {[['qty','Ilość / kwota'],['price','Cena'],['fee','Prowizja']].map(([k,l])=><label key={k}>{l}<input name={k} type="number" step="any" min={k==='fee'?0:1e-8} defaultValue={t[k]} required/></label>)}
  <div className="row"><button className="cta">Zapisz</button><button type="button" onClick={close}>Anuluj</button></div></form>}

export function Portfolios({db,save,msg}){
 function rename(p){const name=prompt('Nowa nazwa portfela',p.name)?.trim();if(!name||name===p.name)return;
  if(name==='Wszystkie portfele'||db.ports.some(x=>x.name===name))return msg('Ta nazwa jest zajęta.');
  const r=l=>l.map(x=>x.acc===p.name?{...x,acc:name}:x);
  save({...db,ports:db.ports.map(x=>x===p?{...x,name}:x),tx:r(db.tx),plan:r(db.plan||[])})}
 function del(p){if(db.tx.some(t=>t.acc===p.name))return msg('Najpierw usuń lub przenieś transakcje z tego portfela.');
  if(confirm(`Usunąć portfel ${p.name}?`))save({...db,ports:db.ports.filter(x=>x!==p),plan:(db.plan||[]).filter(x=>x.acc!==p.name)})}
 return<section><h2>Portfele</h2>{db.ports.map(p=><div className="row" key={p.name}><span>{p.name} <small>{p.type} · od {p.created}</small></span><span><button onClick={()=>rename(p)}>Zmień</button> <button aria-label={'Usuń '+p.name} onClick={()=>del(p)}>×</button></span></div>)}</section>}

const Num=({l,v,set})=><label>{l}<input type="number" step="any" min="0" value={v??''} onChange={e=>set(e.target.value===''?'':+e.target.value)}/></label>;

export function Settings({db,save,msg}){
 const[year,setY]=useState(today().slice(0,4)),lim=db.s.limits[year]||{},s=p=>save({...db,s:{...db.s,...p}});
 const price=(k,v)=>{const a=db.assets[k];save({...db,assets:{...db.assets,[k]:{...a,price:v,hist:v>0?{...a.hist,[today()]:v}:a.hist}}})};
 return<><Portfolios db={db} save={save} msg={msg}/>
  <section><h2>Ceny walorów</h2><details><summary>Ręczna edycja (np. fundusze ING)</summary>{Object.entries(db.assets).filter(([k])=>!term(k)).map(([k,a])=><Num key={k} l={`${k} · ${a.cur}${a.cls==='Metale'?' / '+(a.unit||'oz'):''}`} v={a.price} set={v=>price(k,v)}/>)}</details></section>
  <section><h2>Limity i podatki</h2><label>Rok<select value={year} onChange={e=>setY(e.target.value)}>{['2024','2025','2026','2027','2028'].map(y=><option key={y}>{y}</option>)}</select></label>
   {['IKE','IKZE'].map(k=><Num key={k} l={`Limit ${k} ${year}`} v={lim[k]} set={v=>s({limits:{...db.s.limits,[year]:{...lim,[k]:v}}})}/>)}
   <label>Próg PIT (ulga IKZE)<select value={db.s.bracket} onChange={e=>s({bracket:+e.target.value})}><option value="12">12%</option><option value="19">19% liniowy</option><option value="32">32%</option></select></label>
   <Num l="Stopa referencyjna NBP %" v={db.s.ref} set={ref=>s({ref})}/>
   {[['total','OKI: zwolnienie łączne (zł)'],['save','OKI: w tym oszczędności (zł)'],['rate','OKI: stawka %']].map(([k,l])=><Num key={k} l={l} v={db.s.oki[k]} set={v=>s({oki:{...db.s.oki,[k]:v}})}/>)}</section></>}

export const backupAge=()=>{const d=localStorage.lastBackup;return d?Math.floor((Date.now()-new Date(d))/864e5):null};
