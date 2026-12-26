import{useEffect,useMemo,useState}from'react';
import{ResponsiveContainer as R,LineChart,Line,XAxis,YAxis,Tooltip,Legend,PieChart,Pie,Cell}from'recharts';
import{demo,series,snapshot,refresh,today,add,fx,TERM}from'./logic';
const ACC=['IKE','IKZE','OKI','Maklerskie'],CLS=['Akcje/ETF','Obligacje','Gotówka','Fundusze','Krypto','Metale'];
const COL=['#178a72','#d89b2b','#7a8ca3','#8b5fbf','#e0603a','#3b7dd8'];
const zl=n=>n.toLocaleString('pl-PL',{style:'currency',currency:'PLN',maximumFractionDigits:0}),pc=n=>(n*100).toFixed(2)+'%';
const TYPES={BUY:'Kupno',SELL:'Sprzedaż',DEPOSIT:'Wpłata gotówki',DIVIDEND:'Dywidenda/odsetki',REDEEM:'Wykup obligacji'};
const load=()=>{try{return JSON.parse(localStorage.portfel)}catch{return demo()}};
const In=({l,...p})=><label>{l}<input {...p}/></label>;
const Sel=({l,o,...p})=><label>{l}<select {...p}>{Object.entries(o).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>;
const obj=a=>Object.fromEntries(a.map(x=>[x,x]));

export default function App(){
 const[db,setDb]=useState(load),[acc,setAcc]=useState('Wszystko'),[days,setDays]=useState(365),[from,setFrom]=useState(''),[to,setTo]=useState(''),
  [mode,setMode]=useState('nom'),[pie,setPie]=useState('cls'),[msg,setMsg]=useState('Dane przykładowe. Ustawienia → Wyczyść, aby zacząć.');
 useEffect(()=>{try{localStorage.portfel=JSON.stringify(db)}catch{setMsg('Nie udało się zapisać danych.')}},[db]);
 const tx=useMemo(()=>db.tx.filter(t=>acc==='Wszystko'||t.acc===acc).sort((a,b)=>a.date.localeCompare(b.date)),[db,acc]);
 const all=useMemo(()=>series(db,tx),[db,tx]),now=snapshot(db,tx,today()),last=all.at(-1)||{v:0,line:0};
 const paid=tx.filter(t=>t.type==='DEPOSIT').reduce((s,t)=>s+t.qty*fx(db.s,t.cur),0);
 const cut=from||add(today(),-days),win=all.filter(x=>x.d>=cut&&(!to||x.d<=to)),a=win[0],z=win.at(-1);
 const data=win.map(x=>mode==='pct'?{d:x.d,Portfel:(x.twr/a.twr-1)*100,Inflacja:(x.I/a.I-1)*100}
  :mode==='real'?{d:x.d,'Wartość realna':x.v*z.I/x.I,'Wpłaty realne':x.line*z.I/x.I}:{d:x.d,Portfel:x.v,'Siła nabywcza wpłat':x.line});
 const nom=a?z.twr/a.twr-1:0,inf=a?z.I/a.I-1:0;
 const parts={};now.items.forEach(i=>{const k=i[pie];parts[k]=(parts[k]||0)+i.v});
 const year=today().slice(0,4),lim=db.s.limits[year]||{};
 const dep=k=>db.tx.filter(t=>t.acc===k&&t.type==='DEPOSIT'&&t.date.startsWith(year)).reduce((s,t)=>s+t.qty*fx(db.s,t.cur),0);
 const oki=snapshot(db,db.tx.filter(t=>t.acc==='OKI'),today()),sav=oki.items.filter(i=>i.cls==='Gotówka'||i.cls==='Obligacje').reduce((s,i)=>s+i.v,0);
 const exempt=Math.min(db.s.oki.total,oki.v-sav+Math.min(sav,db.s.oki.save)),okiTax=Math.max(0,oki.v-exempt)*db.s.oki.rate/100;
 const belka=Math.max(0,snapshot(db,db.tx.filter(t=>t.acc==='Maklerskie'),today()).v-db.tx.filter(t=>t.acc==='Maklerskie'&&t.type==='DEPOSIT').reduce((s,t)=>s+t.qty*fx(db.s,t.cur),0))*.19;
 const cpiKey=Object.keys(db.s.cpi).sort().pop(),rr=db.s.cpi[cpiKey];
 const setS=(p)=>setDb({...db,s:{...db.s,...p}});

 function submit(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),cash=f.type==='DEPOSIT'||f.type==='DIVIDEND';
  const sym=cash?null:f.sym.trim().toUpperCase().replace(/^GPW:(\w+)/,'$1.WA');
  if(!cash&&!sym)return setMsg('Podaj kod aktywa.');
  const assets={...db.assets};
  if(sym&&!assets[sym]){const bondT=TERM[sym.slice(0,3)];assets[sym]={cls:bondT?'Obligacje':f.cls,cur:f.cur,price:bondT?100:+f.price,hist:{},r1:+f.r1,margin:+f.margin,unit:f.unit,yahoo:f.cls==='Akcje/ETF'&&!bondT?sym:undefined}}
  setDb({...db,assets,tx:[...db.tx,{id:Date.now(),type:f.type,acc:f.acc,date:f.date,sym,qty:+f.qty,price:+f.price,fee:+f.fee,cur:f.cur}]});setMsg('Dodano transakcję.');e.target.reset()}
 const backup=()=>{const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(db)],{type:'application/json'}));l.download='portfel-'+today()+'.json';l.click()};
 const restore=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!j.tx||!j.s)throw 0;setDb(j);setMsg('Przywrócono kopię.')}catch{setMsg('To nie jest kopia tej aplikacji.')}};
 const Btn=({v,c,set,children})=><button className={v===c?'on':''} onClick={()=>set(v)}>{children}</button>;

 return<main>
  <header><h1>Portfel</h1><button onClick={async()=>{setMsg('Pobieram…');const r=await refresh(db);setDb(r.db);setMsg(r.err.length?'Bez aktualizacji: '+r.err.join(', '):'Kursy odświeżone.')}}>Odśwież kursy</button></header>
  <p role="status">{msg}</p>
  <nav>{['Wszystko',...ACC].map(x=><Btn key={x} v={x} c={acc} set={setAcc}>{x}</Btn>)}</nav>
  <section className="hero"><span>Wartość portfela</span><b>{zl(last.v)}</b>
   <span>Zysk nominalny {zl(last.v-paid)} ({pc(paid?last.v/paid-1:0)})</span>
   <span>Zysk realny {zl(last.v-last.line)} ({pc(last.line?last.v/last.line-1:0)})</span>
   <span>Inflacja {rr}% r/r, {((Math.pow(1+rr/100,1/365)-1)*100).toFixed(4)}% dziennie</span></section>
  <section><nav>{[7,14,30,60,90,180,365,730].map((n,i)=><button key={n} className={!from&&days===n?'on':''} onClick={()=>{setDays(n);setFrom('');setTo('')}}>{['1T','2T','1M','2M','3M','6M','12M','24M'][i]}</button>)}</nav>
   <div className="row"><In l="Ostatnie dni" type="number" min="1" value={days} onChange={e=>{setDays(+e.target.value);setFrom('')}}/><In l="Od" type="date" value={from} onChange={e=>setFrom(e.target.value)}/><In l="Do" type="date" value={to} onChange={e=>setTo(e.target.value)}/></div>
   <nav>{[['nom','Nominalnie'],['real','Realnie'],['pct','% vs inflacja']].map(([v,l])=><Btn key={v} v={v} c={mode} set={setMode}>{l}</Btn>)}</nav>
   <R height={260}><LineChart data={data}><XAxis dataKey="d" minTickGap={40}/><YAxis width={48} domain={['auto','auto']} tickFormatter={v=>mode==='pct'?v.toFixed(0)+'%':Math.round(v/1000)+'k'}/><Tooltip formatter={v=>mode==='pct'?v.toFixed(2)+'%':zl(v)} contentStyle={{background:'var(--card)'}}/><Legend/>
    {data[0]&&Object.keys(data[0]).slice(1).map((k,i)=><Line key={k} dataKey={k} stroke={COL[i]} dot={false} strokeWidth={2}/>)}</LineChart></R>
   <p>W okresie: nominalnie {pc(nom)}, inflacja {pc(inf)}, realnie {pc((1+nom)/(1+inf)-1)}</p></section>
  <section><h2>Alokacja</h2><nav>{[['cls','Klasy'],['cur','Waluty'],['acc','Konta']].map(([v,l])=><Btn key={v} v={v} c={pie} set={setPie}>{l}</Btn>)}</nav>
   <R height={240}><PieChart><Pie data={Object.entries(parts).filter(p=>p[1]>0).map(([name,value])=>({name,value}))} dataKey="value" innerRadius={55} outerRadius={85}>{CLS.map((c,i)=><Cell key={c} fill={COL[i]}/>)}</Pie><Tooltip formatter={zl}/><Legend/></PieChart></R></section>
  <section><h2>Limity i podatki {year}</h2>
   {['IKE','IKZE'].map(k=><label key={k}>{k}: {zl(dep(k))} z {zl(lim[k]||0)}<progress value={dep(k)} max={lim[k]||1}/></label>)}
   <label>OKI, wartość zwolniona: {zl(Math.max(0,exempt))} z {zl(db.s.oki.total)}<progress value={exempt} max={db.s.oki.total}/></label>
   <p>Ulga IKZE ok. {zl(Math.min(dep('IKZE'),lim.IKZE||0)*db.s.bracket/100)}. Podatek od aktywów OKI ok. {zl(okiTax)} rocznie (od 2027, wg bieżącej wartości). Podatek Belki od zysku na koncie maklerskim ok. {zl(belka)}.</p></section>
  <section><h2>Nowa transakcja</h2><form onSubmit={submit}>
   <Sel l="Rodzaj" name="type" o={TYPES}/><Sel l="Konto" name="acc" o={obj(ACC)}/><In l="Data" name="date" type="date" required defaultValue={today()} max={today()}/>
   <In l="Kod (np. CDR.WA, EDO1236)" name="sym" list="s"/><datalist id="s">{Object.keys(db.assets).map(k=><option key={k}>{k}</option>)}</datalist>
   <In l="Ilość (gotówka: kwota)" name="qty" type="number" step="any" min="0" required/><In l="Cena (gotówka: 1)" name="price" type="number" step="any" min="0" required/><In l="Prowizja" name="fee" type="number" step="any" defaultValue="0"/><Sel l="Waluta" name="cur" o={obj(['PLN','EUR','USD'])}/>
   <details><summary>Nowe aktywo</summary><Sel l="Klasa" name="cls" o={obj(CLS.filter(c=>c!=='Gotówka'))}/><Sel l="Jednostka metalu" name="unit" o={{g:'gramy',oz:'uncje'}}/><In l="Obligacja: % w 1. okresie" name="r1" type="number" step="any" defaultValue="5"/><In l="Obligacja: marża %" name="margin" type="number" step="any" defaultValue="1.5"/></details>
   <button className="on">Dodaj transakcję</button></form>
   <details><summary>Historia ({tx.length})</summary>{[...tx].reverse().map(t=><p key={t.id}>{t.date} {t.acc} {TYPES[t.type]} {t.sym} {t.qty} × {t.price} {t.cur} <button onClick={()=>setDb({...db,tx:db.tx.filter(x=>x.id!==t.id)})}>Usuń</button></p>)}</details></section>
  <section><h2>Ceny i ustawienia</h2>
   <details><summary>Ręczna edycja cen</summary>{Object.entries(db.assets).filter(([,v])=>v.cls!=='Obligacje').map(([k,v])=><In key={k} l={`${k} (${v.cur}${v.unit?'/'+v.unit:''})`} type="number" step="any" value={v.price} onChange={e=>setDb({...db,assets:{...db.assets,[k]:{...v,price:+e.target.value}}})}/>)}</details>
   <details><summary>Inflacja i parametry</summary>
    <form onSubmit={e=>{e.preventDefault();const[m,v]=e.target.elements;setS({cpi:{...db.s.cpi,[m.value]:+v.value}})}}><In l="Miesiąc" type="month" required/><In l="CPI r/r % (GUS)" type="number" step="0.1" required/><button>Zapisz odczyt</button></form>
    <In l="Stopa referencyjna NBP %" type="number" step="0.25" value={db.s.ref} onChange={e=>setS({ref:+e.target.value})}/>
    <Sel l="Próg PIT dla IKZE" value={db.s.bracket} onChange={e=>setS({bracket:+e.target.value})} o={{12:'12%',19:'19% liniowy',32:'32%'}}/>
    {['IKE','IKZE'].map(k=><In key={k} l={`Limit ${k} ${year}`} type="number" value={lim[k]||''} onChange={e=>setS({limits:{...db.s.limits,[year]:{...lim,[k]:+e.target.value}}})}/>)}
    {[['total','OKI: zwolnienie łączne'],['save','OKI: w tym oszczędności'],['rate','OKI: stawka %']].map(([k,l])=><In key={k} l={l} type="number" step="any" value={db.s.oki[k]} onChange={e=>setS({oki:{...db.s.oki,[k]:+e.target.value}})}/>)}</details>
   <button onClick={backup}>Pobierz kopię JSON</button><In l="Przywróć kopię" type="file" accept=".json" onChange={restore}/>
   <button onClick={()=>{setDb({...db,tx:[]});setMsg('Usunięto transakcje.')}}>Wyczyść transakcje</button></section>
 </main>}
