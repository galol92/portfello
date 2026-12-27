import{snapshot,today,fx}from'./logic';
import{costs}from'./More';
const zl=n=>Math.round(n).toLocaleString('pl-PL')+' zł';
const Line=({a,b})=><div className="row"><span>{a}</span><strong>{b}</strong></div>;
const WRAP=['IKE','IKZE','OKI'];

export function Taxes({db,year}){
 const type=n=>db.ports.find(p=>p.name===n)?.type,yr=db.tx.filter(t=>t.date.startsWith(year));
 const ikze=yr.filter(t=>t.type==='DEPOSIT'&&type(t.acc)==='IKZE').reduce((s,t)=>s+t.qty*fx(db.s,t.cur),0);
 const taxed=db.tx.filter(t=>!WRAP.includes(type(t.acc))),{pos,real}=costs(taxed);
 const gain=snapshot(db,taxed,today()).items.reduce((s,i)=>{const c=pos[i.acc+'|'+i.sym];return c?s+i.v-c.c*fx(db.s,i.cur):s},0);
 const done=real.filter(t=>t.date.startsWith(year)).reduce((s,t)=>s+t.gain*fx(db.s,t.cur),0);
 const oki=snapshot(db,db.tx.filter(t=>type(t.acc)==='OKI'),today()),sav=oki.items.filter(i=>i.cls==='Gotówka'||i.cls==='Obligacje').reduce((s,i)=>s+i.v,0);
 const exempt=Math.min(db.s.oki.total,oki.v-sav+Math.min(sav,db.s.oki.save));
 return<section><h2>Szacunki podatkowe {year}</h2>
  <Line a={`Ulga IKZE (${db.s.bracket}%)`} b={zl(Math.min(ikze,db.s.limits[year]?.IKZE||0)*db.s.bracket/100)}/>
  <Line a="Belka od zysków zrealizowanych" b={zl(Math.max(0,done)*.19)}/>
  <Line a="Belka, gdyby sprzedać wszystko dziś" b={zl(Math.max(0,gain)*.19)}/>
  <Line a="OKI: podatek od aktywów rocznie" b={zl(Math.max(0,oki.v-exempt)*db.s.oki.rate/100)}/>
  <small>OKI od 2027, liczone od dzisiejszej wartości. Belka obejmuje konta poza IKE, IKZE i OKI, bez dywidend i odsetek. To szacunek, nie zeznanie.</small></section>}

export function Goals({db,save}){
 const goals=db.goals||[];
 function add(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));save({...db,goals:[...goals,{id:Date.now(),name:f.name,amount:+f.amount,date:f.date,port:f.port,rate:+f.rate}]});e.target.reset()}
 return<section><h2>Cele oszczędnościowe</h2>{goals.map(g=>{const have=snapshot(db,db.tx.filter(t=>!g.port||t.acc===g.port),today()).v,
   n=Math.max(0,Math.round((new Date(g.date)-new Date())/2629800000)),r=Math.pow(1+g.rate/100,1/12)-1,fv=have*Math.pow(1+r,n),k=r?(Math.pow(1+r,n)-1)/r:n;
   return<div key={g.id}><Line a={g.name} b={`${zl(have)} z ${zl(g.amount)}`}/><progress value={Math.max(0,have)} max={g.amount}/>
    <small>{have>=g.amount?'Cel osiągnięty':n?`Do ${g.date}: ok. ${zl(Math.max(0,(g.amount-fv)/k))} miesięcznie przy ${g.rate}% rocznie`:'Termin minął'}</small> <button aria-label={'Usuń '+g.name} onClick={()=>confirm('Usunąć cel?')&&save({...db,goals:goals.filter(x=>x.id!==g.id)})}>×</button></div>})}
  <details><summary>Nowy cel</summary><form onSubmit={add}><input name="name" required placeholder="Nazwa" aria-label="Nazwa"/><input name="amount" type="number" min="1" required placeholder="Kwota (zł)" aria-label="Kwota"/><label>Termin<input name="date" type="date" min={today()} required/></label><label>Zakładany zwrot % rocznie<input name="rate" type="number" step="0.1" min="0" defaultValue="4"/></label><label>Portfel<select name="port"><option value="">Wszystkie</option>{db.ports.map(p=><option key={p.name}>{p.name}</option>)}</select></label><button>Dodaj cel</button></form></details></section>}

export function Planned({db,save}){
 const plan=db.plan||[];
 return plan.length>0&&<section><h2>Planowane dywidendy</h2>{plan.map((p,i)=><div className="row" key={i}><span>{p.date} · {p.acc}</span><span>{p.qty} {p.cur} <button aria-label="Usuń" onClick={()=>save({...db,plan:plan.filter((_,n)=>n!==i)})}>×</button></span></div>)}</section>}

// przybliżone, zaokrąglone spadki (%) i osłabienie złotego (%)
const CRISES=[['Kryzys finansowy 2007–09',{'Akcje/ETF':-55,Fundusze:-35,Krypto:-75,Metale:-20},{USD:60,EUR:40}],['Covid 2020',{'Akcje/ETF':-35,Fundusze:-20,Krypto:-50,Metale:-12},{USD:10,EUR:7}],['Inflacja i stopy 2022',{'Akcje/ETF':-30,Fundusze:-20,Krypto:-75,Metale:-15},{USD:20,EUR:8}]];
export function Crisis({db}){
 const{items,v}=snapshot(db,db.tx,today());
 return<><h2>Kryzysy historyczne</h2>{CRISES.map(([n,drop,cur])=>{const after=items.reduce((s,i)=>s+i.v*(1+(drop[i.cls]||0)/100)*(1+(cur[i.cur]||0)/100),0);return<Line key={n} a={n} b={`${zl(after-v)} (${v?((after/v-1)*100).toFixed(1):0}%)`}/>})}
  <small>Scenariusz orientacyjny: zaokrąglone, przybliżone wartości z pamięci, nie z pobranych notowań. Obligacje i gotówka bez spadku nominalnego; inflacja obniża ich realną wartość. Krypto w 2008 nie istniało, przyjęto spadek z 2022.</small></>}
