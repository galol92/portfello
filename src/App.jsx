import{useEffect,useMemo,useState}from'react';
import{ResponsiveContainer as R,LineChart,Line,XAxis,YAxis,Tooltip,CartesianGrid,PieChart,Pie,Cell}from'recharts';
import{demo,series,snapshot,refresh,today,add,fx,term}from'./logic';
import{Calc,Risk,Extras,Profile,PinSet,dataKey,backup,readBackup,costs}from'./More';
import{Search,Compare,Spark,Sources}from'./Extra';
import{Settings,Edit,backupAge}from'./Manage';
const ALL='Wszystkie portfele',TYPES=['Otwarty','OKI','IKZE','IKE','Inny'],CLS=['Akcje/ETF','Obligacje','Fundusze','Krypto','Metale'];
const OPS={BUY:'Kupno',SELL:'Sprzedaż',DEPOSIT:'Wpłata',DIVIDEND:'Dywidenda',REDEEM:'Wykup obligacji'};
const COL=['var(--acc)','var(--up)','var(--warn)','var(--down)','#4cc9f0','#888'];
const num=(n,d=2)=>n.toLocaleString('pl-PL',{minimumFractionDigits:d,maximumFractionDigits:d});
const zl=n=>num(n)+' zł',pc=n=>(n>0?'+':'')+num(n*100)+'%';
function init(){let d;try{d=JSON.parse(localStorage[dataKey()])}catch{}if(!d){d=demo();if(dataKey()!=='portfel')d.tx=[]}
 if(!d.ports)d.ports=[...new Set(['IKE','IKZE','Maklerskie',...d.tx.map(t=>t.acc)])].map(n=>({name:n,type:TYPES.includes(n)?n:'Otwarty',created:today()}));
 d.s.limits={...demo().s.limits,...d.s.limits};d.theme=d.theme||'neon';for(const[k,y]of[['XAG','SI=F'],['XPT','PL=F']])if(d.assets[k])d.assets[k].yahoo=y;return d}
const F=({l,children})=><label>{l}{children}</label>;
const Sel=({l,o,...p})=><F l={l}><select {...p}>{(Array.isArray(o)?o.map(x=>[x,x]):Object.entries(o)).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></F>;
const In=({l,...p})=><F l={l}><input {...p}/></F>;
const Seg=({o,v,set})=><nav className="seg">{Object.entries(o).map(([k,n])=><button type="button" key={k} aria-pressed={k===String(v)} onClick={()=>set(k)}>{n}</button>)}</nav>;
const ICON={home:'M4 11l8-7 8 7v9H4z',add:'M12 5v14M5 12h14',str:'M6 20v-7M12 20V5M18 20v-10',more:'M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1',chart:'M4 19h16M5 15l4-5 4 3 6-8',calc:'M6 3h12v18H6zM9 7h6M9 12h1M14 12h1M9 16h1M14 16h1',user:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4 21c1-5 15-5 16 0',set:'M4 7h16M4 17h16M9 4v6M15 14v6'};
const Ico=({k,label,page,go})=><button className="ico" aria-label={label} aria-current={page===k?'page':undefined} onClick={()=>go(k)}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d={ICON[k]}/></svg></button>;

export default function App(){
 const[db,setDb]=useState(init),[page,go]=useState('home'),[port,setPort]=useState(ALL),[msg,setMsg]=useState(''),[mode,setMode]=useState('tx'),
  [days,setDays]=useState(365),[infl,setInfl]=useState(true),[op,setOp]=useState('BUY'),[status,setStatus]=useState([]),[view,setView]=useState('kw'),[asOf,setAsOf]=useState(today()),[from,setFrom]=useState(''),[to,setTo]=useState(''),[rate,setRate]=useState(4),[dep,setDep]=useState(true),[by,setBy]=useState('cls'),[edit,setEdit]=useState(null);
 useEffect(()=>{try{localStorage[dataKey()]=JSON.stringify(db)}catch{setMsg('Nie udało się zapisać danych.')}document.documentElement.dataset.theme=db.theme},[db]);
 async function reload(){setMsg('Odświeżam dane…');try{const r=await refresh(db);const gus=await fetch('./cpi.json').then(x=>x.json()).catch(()=>{r.err.push('GUS');return{}});setDb(cur=>({...cur,s:{...r.db.s,cpi:{...cur.s.cpi,...gus}},assets:{...r.db.assets,...Object.fromEntries(Object.entries(cur.assets).filter(([k])=>!r.db.assets[k]))}}));setStatus(r.err);setMsg(r.err.length?'Bez aktualizacji: '+r.err.join(', '):'Dane odświeżone.')}catch{setMsg('Brak połączenia, pokazuję zapisane dane.')}}
 useEffect(()=>{reload()},[]);
 const tx=useMemo(()=>db.tx.filter(t=>port===ALL||t.acc===port).sort((a,b)=>a.date.localeCompare(b.date)),[db,port]);
 const all=useMemo(()=>series(db,tx),[db,tx]),at=page==='home'&&asOf?asOf:today(),upto=all.filter(x=>x.d<=at),now=snapshot(db,tx,at),last=upto.at(-1)||{v:0,line:0,twr:1},prev=upto.at(-2)||last;
 const paid=tx.filter(t=>t.type==='DEPOSIT'&&t.date<=at).reduce((s,t)=>s+t.qty*fx(db.s,t.cur),0);
 const annual=upto.length>=365?Math.pow(last.twr,365/upto.length)-1:null;
 // lokata: te same wpłaty, oprocentowanie po podatku Belki
 let L=0,p=null;const full=all.map(x=>{const flow=p?x.line-p.line*x.I/p.I:x.line;L=L*Math.pow(1+rate*.81/100,1/365)+flow;p=x;return{...x,lok:L}});
 const win=full.filter(x=>x.d>=(from||add(today(),-days))&&(!to||x.d<=to)),z=win.at(-1);
 const data=view==='real'?win.map(x=>({d:x.d,v:x.v*z.I/x.I,line:x.line*z.I/x.I,lok:x.lok*z.I/x.I})):win;
 const used=(type,year)=>db.tx.filter(t=>t.type==='DEPOSIT'&&t.date.startsWith(year)&&db.ports.find(p=>p.name===t.acc)?.type===type).reduce((s,t)=>s+t.qty*fx(db.s,t.cur),0);
 const names=db.ports.map(p=>p.name),year=today().slice(0,4);
 const picker=<Sel l="Portfel" o={[ALL,...names]} value={port} onChange={e=>setPort(e.target.value)}/>;

 function addPort(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),name=f.name.trim();
  if(!name||name===ALL||names.includes(name))return setMsg('Podaj inną nazwę portfela.');
  setDb({...db,ports:[...db.ports,{name,type:f.type,created:f.created}]});setMsg('Utworzono portfel '+name+'.');e.target.reset()}
 function addTx(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target)),cash=op==='DEPOSIT'||op==='DIVIDEND',p=db.ports.find(x=>x.name===f.acc);
  const sym=cash?null:f.sym.trim().toUpperCase().replace(/^GPW:(\w+)/,'$1.WA'),qty=+f.qty,price=cash?1:+f.price,fee=+f.fee||0;
  if(!(qty>0)||!(price>0)||(!cash&&!sym))return setMsg('Uzupełnij kod, ilość i cenę.');
  const base={acc:f.acc,date:f.date,cur:f.cur},rows=[];
  if(op==='BUY'&&f.fund)rows.push({...base,id:Date.now()-1,type:'DEPOSIT',sym:null,qty:qty*price+fee,price:1,fee:0});
  const dep=(op==='DEPOSIT'?qty:rows[0]?.qty||0)*fx(db.s,f.cur),y=f.date.slice(0,4),lim=db.s.limits[y]?.[p.type];
  if(dep&&(p.type==='IKE'||p.type==='IKZE')){
   if(!lim)return setMsg(`Brak limitu ${p.type} na ${y}. Dodaj go w ustawieniach.`);
   const left=lim-used(p.type,y);if(dep>left+.005)return setMsg(`Przekroczony limit ${p.type} ${y}. Zostało ${zl(Math.max(0,left))}.`)}
  if(op==='SELL'||op==='REDEEM'){const have=costs(db.tx).pos[f.acc+'|'+sym]?.q||0;if(qty>have+1e-9)return setMsg(`W portfelu ${f.acc} masz ${have} szt. ${sym}.`)}
  if(['XAU','XAG','XPT'].includes(sym)&&f.cur!=='PLN')return setMsg('Metale zapisuj w PLN.');
  const assets={...db.assets};
  if(sym){const a=assets[sym],bond=term(sym);
   if(a&&a.cur!==f.cur)return setMsg(`${sym} jest notowany w ${a.cur}.`);
   if(!a)assets[sym]={cls:bond?'Obligacje':['XAU','XAG','XPT'].includes(sym)?'Metale':f.cls,cur:f.cur,price:bond?100:price,hist:{},r1:+f.r1,margin:+f.margin,unit:f.unit,yahoo:{XAG:'SI=F',XPT:'PL=F'}[sym]||(!bond&&f.cls==='Akcje/ETF'&&sym!=='XAU'?sym:undefined)}}
  setDb({...db,assets,tx:[...db.tx,...rows,{...base,id:Date.now(),type:op,sym,qty,price,fee}]});
  setMsg(p.type==='OKI'&&snapshot(db,db.tx.filter(t=>t.acc===f.acc),today()).v+dep>db.s.oki.total?'Zapisano. Uwaga: OKI ponad progiem zwolnienia.':'Zapisano transakcję.');e.target.reset()}
 const restore=async e=>{try{const j=await readBackup(e.target.files[0]);localStorage[dataKey()]=JSON.stringify(j);setDb(init());setMsg('Przywrócono kopię.')}catch{setMsg('Zły plik albo hasło.')}};
 const cost=costs(db.tx).pos;
 const byCur={};now.items.forEach(i=>byCur[i.cur]=(byCur[i.cur]||0)+i.v);
 const byCls={};now.items.forEach(i=>byCls[i[by]]=(byCls[i[by]]||0)+i.v);
 const title={home:'Pulpit',add:'Dodaj',str:'Struktura',more:'Więcej',calc:'Kalkulator',user:'Profil',chart:'Wykres',set:'Ustawienia'}[page];
 return<main>
  <header><h1>{title}</h1><div><Ico k="chart" label="Wykres" page={page} go={go}/><Ico k="calc" label="Kalkulator" page={page} go={go}/><Ico k="user" label="Profil" page={page} go={go}/><Ico k="set" label="Ustawienia" page={page} go={go}/></div></header>
  <p role="status">{msg}</p>

  {page==='home'&&<>{tx.length>0&&!(backupAge()<30)&&<button onClick={()=>go('set')}>⚠ {backupAge()===null?'Nie masz jeszcze kopii zapasowej':`Ostatnia kopia: ${backupAge()} dni temu`}</button>}{picker}<In l="Stan na dzień" type="date" value={asOf} max={today()} onChange={e=>setAsOf(e.target.value)}/>{at<today()&&<small>Dane na {at}, waluty po dzisiejszym kursie.</small>}
   <section><small>Wartość inwestycji</small><b className="big">{zl(last.v)}</b><span className={last.v>=paid?'up':'down'}>{zl(last.v-paid)} ({pc(paid?last.v/paid-1:0)}) od wpłat</span></section>
   <section>{Object.entries(byCur).map(([c,v])=><div className="row" key={c}><span>{c} {num(v/fx(db.s,c))}</span><small>{c==='PLN'?'1,0000':'NBP '+num(db.s.fx[c],4)}</small><strong>{zl(v)}</strong></div>)}<small>Tabela A NBP z {db.s.fxDate||'—'}</small></section>
   <div className="two"><section><small>Zysk całkowity</small><strong className={last.v>=paid?'up':'down'}>{zl(last.v-paid)}</strong></section><section><small>Stopa zwrotu (TWR)</small><strong>{pc(last.twr-1)}</strong>{annual!==null&&<small>{pc(annual)} rocznie</small>}</section></div>
   <Spark all={upto} assets={db.assets}/>
   <div className="two"><section><small>Zmiana dzienna</small><strong>{pc(prev.twr?last.twr/prev.twr-1:0)}</strong></section><section><small>Zysk realny</small><strong>{zl(last.v-last.line)}</strong></section></div>
   <section><h2>Limity {year}</h2>{['IKE','IKZE'].map(k=><F key={k} l={`${k}: ${zl(used(k,year))} z ${zl(db.s.limits[year]?.[k]||0)}`}><progress value={used(k,year)} max={db.s.limits[year]?.[k]||1}/></F>)}</section></>}

  {page==='add'&&<><div className="main-seg"><Seg o={{tx:'⇄ Transakcja',port:'＋ Portfel'}} v={mode} set={setMode}/></div>
   {mode==='port'?<form onSubmit={addPort}><In l="Nazwa portfela" name="name" required/><In l="Data utworzenia" name="created" type="date" defaultValue={today()} required/><Sel l="Typ portfela" name="type" o={TYPES}/><button className="cta">Utwórz portfel</button></form>
   :<form onSubmit={addTx}><Sel l="Rodzaj" o={OPS} value={op} onChange={e=>setOp(e.target.value)}/><Sel l="Portfel" name="acc" o={names}/>
    {op!=='DEPOSIT'&&op!=='DIVIDEND'&&<><Search assets={db.assets}/></>}
    <div className="two"><In l="Data" name="date" type="date" defaultValue={today()} max={today()} required/><Sel l="Waluta" name="cur" o={['PLN','EUR','USD']}/><In l={op==='DEPOSIT'||op==='DIVIDEND'?'Kwota':'Ilość'} name="qty" type="number" step="any"/>{op!=='DEPOSIT'&&op!=='DIVIDEND'&&<In l="Cena" name="price" type="number" step="any"/>}<In l="Prowizja" name="fee" type="number" step="any" defaultValue="0"/></div>
    {op==='BUY'&&<label className="check"><input type="checkbox" name="fund"/>Zapisz też wpłatę na ten zakup (liczy się do limitu)</label>}
    <details><summary>Nowy walor</summary><Sel l="Klasa" name="cls" o={CLS}/><In l="Obligacja: % w 1. okresie" name="r1" type="number" step="any" defaultValue="5"/><In l="Obligacja: marża %" name="margin" type="number" step="any" defaultValue="1.5"/><Sel l="Jednostka metalu (XAU, XAG, XPT)" name="unit" o={{oz:'uncje',g:'gramy'}}/><small>Metale XAU, XAG, XPT zapisuj w PLN.</small></details>
    <button className="cta">Dodaj transakcję</button></form>}</>}

  {page==='str'&&<>{picker}<Seg o={{cls:'Klasy',cur:'Waluty',acc:'Konta'}} v={by} set={setBy}/>
   <section><R height={180}><PieChart><Pie data={Object.entries(byCls).filter(x=>x[1]>0).map(([name,value])=>({name,value}))} dataKey="value" innerRadius={50} outerRadius={80}>{Object.keys(byCls).map((k,i)=><Cell key={k} fill={COL[i%6]}/>)}</Pie><Tooltip formatter={zl}/></PieChart></R>{Object.entries(byCls).map(([k,v],i)=><div className="row" key={k}><span><i style={{background:COL[i%6]}}/>{k}</span><strong>{num(last.v?v/last.v*100:0,1)}%</strong></div>)}</section>
   {now.items.map(i=>{const a=db.assets[i.sym];return<section key={i.acc+i.sym+i.v}><div className="row"><strong>{i.sym} · {i.acc}</strong><strong>{zl(i.v)}</strong></div>{a&&<div className="row"><small>Ilość {num(i.q,i.q%1?4:0)}</small>{a.cls!=='Obligacje'&&<small>Kurs {num(a.price)} {a.cur}</small>}<small>Udział {num(last.v?i.v/last.v*100:0,1)}%</small></div>}{(()=>{const d=a&&a.cls!=='Obligacje'&&Object.keys(a.hist).filter(k=>k<today()).sort().pop();if(!d)return null;const c=a.price/a.hist[d]-1;return<small className={c>=0?'up':'down'}>Zmiana od {d}: {pc(c)}</small>})()}{(()=>{const c=cost[i.acc+'|'+i.sym];if(!c?.q||a?.cls==='Obligacje')return null;const paid=c.c*fx(db.s,i.cur);return<div className="row"><small>Śr. zakup {num(c.c/c.q)} {i.cur}</small><small className={i.v>=paid?'up':'down'}>Zysk {zl(i.v-paid)} ({pc(i.v/paid-1)})</small></div>})()}</section>})}</>}

  {page==='chart'&&<>{picker}
    <Seg o={{7:'1T',14:'2T',30:'1M',60:'2M',90:'3M',180:'6M',365:'12M',730:'24M'}} v={from?'':days} set={k=>{setDays(+k);setFrom('');setTo('')}}/>
   <In l="Dowolna liczba dni" type="number" min="1" value={days} onChange={e=>{setDays(+e.target.value);setFrom('')}}/>
   <div className="two"><In l="Od" type="date" value={from} max={today()} onChange={e=>setFrom(e.target.value)}/><In l="Do" type="date" value={to} max={today()} onChange={e=>setTo(e.target.value)}/></div>
   <Seg o={{kw:'Nominalnie',real:'Realnie',pct:'Zmiana %'}} v={view} set={setView}/>
   {view==='pct'?<Compare db={db} days={days} from={from} to={to} port={port}/>:<section><R height={300}><LineChart data={data}><CartesianGrid stroke="#8884"/><XAxis dataKey="d" minTickGap={40} fontSize={11}/><YAxis width={52} fontSize={11} domain={['auto','auto']} tickFormatter={v=>num(v/1000,0)+' tys.'}/><Tooltip formatter={zl} contentStyle={{background:'var(--card)'}}/><Line name="Portfel" dataKey="v" stroke="var(--up)" strokeWidth={1.3} dot={false}/>{infl&&<Line name={view==='real'?'Wpłaty (realnie)':'Wpłaty + inflacja'} dataKey="line" stroke="var(--down)" strokeWidth={1.3} strokeDasharray="5 3" dot={false}/>}{dep&&<Line name="Lokata" dataKey="lok" stroke="var(--warn)" strokeWidth={1.3} dot={false}/>}</LineChart></R>
    <small><span className="up">● Portfel</span> · <span className="down">● Wpłaty i inflacja</span> · <span style={{color:'var(--warn)'}}>● Lokata</span></small>
    <label className="check"><input type="checkbox" checked={infl} onChange={e=>setInfl(e.target.checked)}/>Wpłaty i inflacja</label><label className="check"><input type="checkbox" checked={dep} onChange={e=>setDep(e.target.checked)}/>Lokata</label>{dep&&<In l="Oprocentowanie lokaty %" type="number" step="0.1" value={rate} onChange={e=>setRate(+e.target.value)}/>}</section>}<Risk all={all}/></>}

  {page==='set'&&<><Settings db={db} save={setDb} msg={setMsg}/><section><h2>Wygląd</h2><Seg o={{brown:'Brąz i złoto',neon:'Neonowy granat',biz:'Biznesowy'}} v={db.theme} set={theme=>setDb({...db,theme})}/></section>
   <Sources db={db} status={status} reload={reload}/><section><h2>Inflacja</h2><form onSubmit={e=>{e.preventDefault();const f=new FormData(e.target);setDb({...db,s:{...db.s,cpi:{...db.s.cpi,[f.get('m')]:+f.get('c')}}});setMsg('Zapisano odczyt.')}}><div className="two"><In l="Miesiąc" name="m" type="month" required/><In l="CPI r/r %" name="c" type="number" step="0.1" required/></div><button>Zapisz odczyt</button></form></section>
   <section><h2>Kopia zapasowa</h2><button onClick={()=>backup(db,false)}>Pobierz zaszyfrowaną</button><button onClick={()=>backup(db,true)}>Wyślij mailem / udostępnij</button><PinSet/><In l="Przywróć" type="file" accept=".json,.txt" onChange={restore}/><button onClick={()=>confirm('Usunąć wszystkie transakcje?')&&setDb({...db,tx:[]})}>Usuń przykładowe i własne transakcje</button></section></>}

  {page==='calc'&&<Calc db={db} save={setDb}/>}
  {page==='user'&&<Profile/>}
  {page==='more'&&<><Extras db={db} save={setDb} port={a=>port===ALL||a===port}/><section><h2>Historia ({tx.length})</h2>{picker}{[...tx].reverse().map(t=>edit===t.id?<Edit key={t.id} db={db} t={t} save={setDb} msg={setMsg} close={()=>setEdit(null)}/>:<div className="row" key={t.id}><small>{t.date} · {t.acc} · {OPS[t.type]} {t.sym} {num(t.qty,t.qty%1?4:0)} {t.cur}</small><button aria-label="Edytuj" onClick={()=>setEdit(t.id)}>✎</button><button aria-label="Usuń" onClick={()=>confirm('Usunąć transakcję?')&&setDb({...db,tx:db.tx.filter(x=>x.id!==t.id)})}>×</button></div>)}</section></>}

  <nav className="bar">{[['home','Pulpit'],['add','Dodaj'],['str','Struktura'],['more','Więcej']].map(([k,l])=><Ico key={k} k={k} label={l} page={page} go={go}/>)}</nav>
 </main>}
