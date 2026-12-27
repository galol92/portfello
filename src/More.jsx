import{useEffect,useState}from'react';
import{snapshot,today,fx,TERM}from'./logic';
const zl=n=>n.toLocaleString('pl-PL',{maximumFractionDigits:0})+' zł',pc=n=>(n*100).toFixed(1).replace('.',',')+'%';
const Num=({l,v,set})=><label>{l}<input type="number" step="any" value={v} onChange={e=>set(+e.target.value)}/></label>;
const Line=({a,b})=><div className="row"><span>{a}</span><strong>{b}</strong></div>;

// średni koszt pozycji i zyski zrealizowane
export function costs(tx){const pos={},real=[];
 for(const t of[...tx].sort((a,b)=>a.date.localeCompare(b.date))){if(!t.sym||t.type==='DIVIDEND')continue;const k=t.acc+'|'+t.sym,p=pos[k]||(pos[k]={q:0,c:0});
  if(t.type==='BUY'){p.q+=t.qty;p.c+=t.qty*t.price+t.fee}else if(p.q>0){const q=Math.min(t.qty,p.q),c=p.c*q/p.q;real.push({...t,gain:q*t.price-t.fee-c});p.q-=q;p.c-=c}}
 return{pos,real}}

export function Calc({db,save}){
 const[tab,setTab]=useState('Lokata'),[k,setK]=useState(10000),[m,setM]=useState(36),[r,setR]=useState(5),[i,setI]=useState(3.1),
  [dep,setDep]=useState(5000),[spend,setSpend]=useState(8000),[yrs,setYrs]=useState(25),[w,setW]=useState(3.5),[month,setMonth]=useState(1500),[pause,setPause]=useState(0),[vol,setVol]=useState(12),[eq,setEq]=useState(30),[pln,setPln]=useState(15),[bp,setBp]=useState(200);
 const now=snapshot(db,db.tx,today()),V=now.v,by={};now.items.forEach(x=>by[x.cls]=(by[x.cls]||0)+x.v);
 const target=db.target||{'Akcje/ETF':60,Obligacje:30,Gotówka:10},sum=Object.values(target).reduce((a,b)=>a+b,0);
 const classes=[...new Set([...Object.keys(target),...Object.keys(by)])];
 const need=classes.map(c=>Math.max(0,(target[c]||0)/100*(V+dep)-(by[c]||0))),ns=need.reduce((a,b)=>a+b,0)||1;
 const gross=k*(Math.pow(1+r/100,m/12)-1),net=gross*.81,infl=Math.pow(1+i/100,m/12);
 const sim=()=>{const out=[];for(let n=0;n<2000;n++){let v=V;for(let y=0;y<yrs;y++){const z=Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(6.283*Math.random());v=v*Math.max(.2,1+r/100+vol/100*z)+(y<pause?0:month*12*Math.pow(1+i/100,y))}out.push(v/Math.pow(1+i/100,yrs))}out.sort((a,b)=>a-b);return[200,1000,1800].map(q=>out[q])};
 const rr=(1+r/100)/(1+i/100)-1,g=Math.pow(1+rr,yrs),an=Math.abs(rr)<1e-9?yrs-pause:(Math.pow(1+rr,Math.max(0,yrs-pause))-1)/rr,goal=w>0?spend*12/(w/100):0;
 const foreign=now.items.filter(x=>x.cur!=='PLN').reduce((a,x)=>a+x.v,0);
 const mc=tab==='Symulacje'?sim():[];
 return<><nav className="seg">{['Lokata','Dopłaty','Symulacje','Stress'].map(t=><button key={t} aria-pressed={t===tab} onClick={()=>setTab(t)}>{t}</button>)}</nav>
  {tab==='Lokata'&&<section><Num l="Kwota" v={k} set={setK}/><Num l="Miesiące" v={m} set={setM}/><Num l="Oprocentowanie % (kapitalizacja roczna)" v={r} set={setR}/><Num l="Inflacja % rocznie" v={i} set={setI}/>
   <Line a="Zysk brutto" b={zl(gross)}/><Line a="Po podatku Belki" b={zl(net)}/><Line a="Zysk realny" b={zl((k+net)/infl-k)}/><Line a="Realny w IKE (po spełnieniu warunków)" b={zl((k+gross)/infl-k)}/><Line a="Próg pobicia inflacji" b={pc(i/81)}/></section>}
  {tab==='Dopłaty'&&<section><h2>Cel alokacji (suma {sum}%)</h2>{classes.map(c=><Num key={c} l={`${c} % (teraz ${pc(V?(by[c]||0)/V:0)})`} v={target[c]||0} set={x=>save({...db,target:{...target,[c]:x}})}/>)}
   <Num l="Kwota wpłaty" v={dep} set={setDep}/><h2>Co dokupić bez sprzedaży</h2>{sum===100?classes.map((c,n)=><Line key={c} a={c} b={zl(dep*need[n]/ns)}/>):<p>Ustaw cele tak, by dawały 100%.</p>}<small>Sprzedaż poza IKE/IKZE może oznaczać podatek.</small></section>}
  {tab==='Symulacje'&&<section><Num l="Wydatki miesięczne" v={spend} set={setSpend}/><Num l="Lata do emerytury" v={yrs} set={x=>setYrs(Math.min(60,Math.max(1,x)))}/><Num l="Stopa wypłat %" v={w} set={setW}/><Num l="Dopłata miesięczna" v={month} set={setMonth}/><Num l="Przerwa w dopłatach (lata)" v={pause} set={setPause}/><Num l="Zwrot %" v={r} set={setR}/><Num l="Zmienność %" v={vol} set={setVol}/><Num l="Inflacja %" v={i} set={setI}/>
   <Line a="Potrzebny kapitał (FIRE)" b={zl(goal)}/><Line a="Przy tych dopłatach" b={zl(V*g+month*12*an)}/><Line a="Wymagana dopłata / mies." b={goal<=V*g?'0 zł':an>0?zl((goal-V*g)/an/12):'—'}/>
   <h2>Monte Carlo za {yrs} lat (dzisiejsze zł)</h2>{['P10','P50','P90'].map((p,n)=><Line key={p} a={p} b={zl(mc[n])}/>)}<small>Scenariusz, nie prognoza.</small></section>}
  {tab==='Stress'&&<section><Num l="Spadek akcji %" v={eq} set={setEq}/><Line a="Skutek" b={zl(-(by['Akcje/ETF']||0)*eq/100)}/><Num l="Umocnienie PLN %" v={pln} set={setPln}/><Line a="Skutek" b={zl(-foreign*(1-1/(1+pln/100)))}/><Num l="Wzrost stóp pb" v={bp} set={setBp}/><Line a="Skutek (obligacje rynkowe, duration 4)" b={zl(-(by.Obligacje||0)*4*bp/10000)}/></section>}</>}

export function Risk({all}){
 if(all.length<31)return null;
 const a=all.slice(-730),ret=a.slice(1).map((x,n)=>x.twr/a[n].twr-1),mean=ret.reduce((s,x)=>s+x,0)/ret.length,sd=f=>Math.sqrt(ret.reduce((s,x)=>s+f(x)**2,0)/ret.length*365);
 let peak=a[0].twr,dd=0,since=0,rec=0;a.forEach((x,n)=>{if(x.twr>=peak){rec=Math.max(rec,n-since);peak=x.twr;since=n}dd=Math.min(dd,x.twr/peak-1)});
 const cagr=Math.pow(a.at(-1).twr/a[0].twr,365/a.length)-1,inf=Math.pow(a.at(-1).I/a[0].I,365/a.length)-1,vol=sd(x=>x-mean),down=sd(x=>Math.min(0,x));
 return<section><h2>Ryzyko i backtest</h2><Line a="CAGR" b={pc(cagr)}/><Line a="CAGR realny" b={pc((1+cagr)/(1+inf)-1)}/><Line a="Max drawdown" b={pc(dd)}/><Line a="Najdłuższa zakończona odbudowa" b={rec+' dni'}/><Line a="Zmienność" b={pc(vol)}/><Line a="Sharpe (stopa 3,75%)" b={vol?((cagr-.0375)/vol).toFixed(2):'—'}/><Line a="Sortino" b={down?((cagr-.0375)/down).toFixed(2):'—'}/><small>Gdzie brak historii notowań, ceny są interpolowane i ryzyko wygląda na niższe.</small></section>}

export function Extras({db,save,port}){
 const[year,setY]=useState(+today().slice(0,4)),tx=db.tx.filter(t=>port(t.acc)),plan=db.plan||[],y=String(year);
 const divs=[...tx.filter(t=>t.type==='DIVIDEND'),...plan.filter(t=>port(t.acc))].filter(t=>t.date.startsWith(y));
 const type=a=>db.ports.find(p=>p.name===a)?.type,sumz=l=>l.reduce((s,t)=>s+t.qty*fx(db.s,t.cur),0);
 const real=costs(db.tx).real.filter(t=>t.date.startsWith(y)&&!['IKE','IKZE','OKI'].includes(type(t.acc)));
 const bonds=[...new Set(db.tx.filter(t=>TERM[t.sym?.slice(0,3)]).map(t=>t.sym))];
 function addPlan(e){e.preventDefault();const f=Object.fromEntries(new FormData(e.target));save({...db,plan:[...plan,{date:f.date,qty:+f.qty,cur:f.cur,acc:f.acc}]});e.target.reset()}
 return<><section><h2>Kalendarz dywidend</h2><Num l="Rok" v={year} set={setY}/><div className="months">{Array.from({length:12},(_,n)=>{const l=divs.filter(t=>+t.date.slice(5,7)===n+1);return<div key={n}><small>{new Date(2000,n).toLocaleString('pl',{month:'short'})}</small><strong>{l.length?zl(sumz(l)):'—'}</strong></div>})}</div><Line a="Razem" b={zl(sumz(divs))}/>
   <details><summary>Dodaj planowaną</summary><form onSubmit={addPlan}><input name="date" type="date" required aria-label="Data"/><input name="qty" type="number" step="any" required placeholder="Kwota"/><select name="cur" aria-label="Waluta"><option>PLN</option><option>EUR</option><option>USD</option></select><select name="acc" aria-label="Portfel">{db.ports.map(p=><option key={p.name}>{p.name}</option>)}</select><button>Dodaj</button></form></details></section>
  <section><h2>Przypomnienia</h2>{bonds.map(s=><Line key={s} a={'Wykup '+s} b={`${s.slice(3,5)}.20${s.slice(5)}`}/>)}{['IKE','IKZE'].map(k=><Line key={k} a={`Wolny limit ${k} do 31.12`} b={zl(Math.max(0,(db.s.limits[today().slice(0,4)]?.[k]||0)-sumz(db.tx.filter(t=>t.type==='DEPOSIT'&&t.date.startsWith(today().slice(0,4))&&type(t.acc)===k))))}/>)}<small>Odsetki: COI raz w roku, ROR i DOR co miesiąc od daty zakupu.</small></section>
  <section><h2>Pomoc do PIT-38 za {y}</h2><Line a="Zyski i straty zrealizowane" b={zl(real.reduce((s,t)=>s+t.gain*fx(db.s,t.cur),0))}/><Line a="Dywidendy (konta opodatkowane)" b={zl(sumz(divs.filter(t=>t.type&&!['IKE','IKZE','OKI'].includes(type(t.acc)))))}/><Line a="Wpłaty na IKZE" b={zl(sumz(db.tx.filter(t=>t.type==='DEPOSIT'&&t.date.startsWith(y)&&type(t.acc)==='IKZE')))}/><small>Orientacyjnie: waluty po dzisiejszym kursie, bez podatku u źródła. Do zeznania użyj dokumentów od brokera.</small></section></>}

// profile: osobny klucz danych dla każdego
const prof=()=>{try{return JSON.parse(localStorage.profiles)}catch{return{list:[{id:'',name:'Mój profil'}],def:''}}};
export const dataKey=()=>{const id=sessionStorage.profile??prof().def;return'portfel'+(id?':'+id:'')};
export function Profile(){
 const[p,setP]=useState(prof),id=sessionStorage.profile??p.def,cur=p.list.find(x=>x.id===id)||p.list[0];
 const put=n=>{localStorage.profiles=JSON.stringify(n);setP(n)},use=x=>{sessionStorage.profile=x;location.reload()};
 return<section>{p.list.map(x=><button key={x.id} aria-pressed={x.id===cur.id} onClick={()=>use(x.id)}>{x.name}{x.id===p.def?' · domyślny':''}</button>)}
  <button onClick={()=>{const name=prompt('Nazwa nowego profilu');if(name){const n=String(Date.now());put({...p,list:[...p.list,{id:n,name}]})}}}>Nowy profil</button>
  <button onClick={()=>{const name=prompt('Nowa nazwa',cur.name);if(name)put({...p,list:p.list.map(x=>x.id===cur.id?{...x,name}:x)})}}>Zmień nazwę</button>
  <button onClick={()=>put({...p,def:cur.id})}>Ustaw ten profil jako domyślny</button>
  <button disabled={p.list.length<2} onClick={()=>{if(!confirm('Usunąć profil i jego dane?'))return;const list=p.list.filter(x=>x.id!==cur.id);localStorage.removeItem(dataKey());put({list,def:p.def===cur.id?list[0].id:p.def});use(list[0].id)}}>Usuń profil</button></section>}

const enc=s=>new TextEncoder().encode(s),b64=u=>{let s='';new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)},un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const hash=async p=>b64(await crypto.subtle.digest('SHA-256',enc('portfel:'+p)));
export function Lock({children}){
 const[open,setOpen]=useState(!localStorage.pin),[pin,setPin]=useState(''),[fails,setF]=useState(0),[wait,setW]=useState(false);
 useEffect(()=>{let t=0;const h=()=>{if(document.hidden)t=Date.now();else if(localStorage.pin&&t&&Date.now()-t>60000)setOpen(false)};document.addEventListener('visibilitychange',h);return()=>document.removeEventListener('visibilitychange',h)},[]);
 async function go(e){e.preventDefault();if(await hash(pin)===localStorage.pin){setOpen(true);setF(0)}else{const n=fails+1;setF(n);if(n>=3){setW(true);setTimeout(()=>setW(false),n*5000)}}setPin('')}
 return open?children:<main><form onSubmit={go}><h1>Portfel zablokowany</h1><input type="password" inputMode="numeric" maxLength="6" value={pin} onChange={e=>setPin(e.target.value)} aria-label="PIN"/><button className="cta" disabled={wait}>{wait?'Poczekaj…':'Odblokuj'}</button></form></main>}
export const PinSet=()=><button onClick={async()=>{if(localStorage.pin){if(await hash(prompt('Obecny PIN')||'')===localStorage.pin){localStorage.removeItem('pin');alert('PIN wyłączony')}return}const p=prompt('Nowy PIN, 6 cyfr');if(/^\d{6}$/.test(p)&&prompt('Powtórz PIN')===p){localStorage.pin=await hash(p);alert('PIN włączony')}else alert('PIN nieustawiony')}}>Włącz / wyłącz PIN</button>;

const key=async(pass,salt)=>crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:250000,hash:'SHA-256'},await crypto.subtle.importKey('raw',enc(pass),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
export async function backup(db,share){const pass=prompt('Hasło do kopii (min. 8 znaków). Nie da się go odzyskać.');if(!pass||pass.length<8)return alert('Hasło za krótkie');
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(pass,salt),enc(JSON.stringify(db)));
 const file=new File([JSON.stringify({salt:b64(salt),iv:b64(iv),data:b64(data)})],`portfel-${today()}.txt`,{type:'text/plain'});
 if(share&&navigator.canShare?.({files:[file]}))return navigator.share({files:[file]}).catch(()=>{});
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click()}
export async function readBackup(file){let j=JSON.parse(await file.text());
 if(j.iv)j=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(j.iv)},await key(prompt('Hasło do kopii')||'',un(j.salt)),un(j.data))));
 if(!j.tx||!j.s||!j.assets)throw 0;return j}

// CSV: data;rodzaj;portfel;kod;ilość;cena;waluta;prowizja
export function importCsv(db,text){const tx=[...db.tx],assets={...db.assets};let n=0;
 for(const row of text.trim().split(/\r?\n/)){const[date,type,acc,s,q,p,cur='PLN',fee='0']=row.split(';').map(x=>x.trim());
  if(!/^\d{4}-\d\d-\d\d$/.test(date))continue;const port=db.ports.find(x=>x.name===acc),qty=+q.replace(',','.'),price=+(p||'1').replace(',','.'),sym=s?s.toUpperCase():null;
  if(!port||!['BUY','SELL','DEPOSIT','DIVIDEND','REDEEM'].includes(type)||!(qty>0)||!(price>0)||!['PLN','EUR','USD'].includes(cur))throw'Błędny wiersz: '+row;
  if(type==='DEPOSIT'){const lim=db.s.limits[date.slice(0,4)]?.[port.type];if(['IKE','IKZE'].includes(port.type)){const used=tx.filter(t=>t.type==='DEPOSIT'&&t.date.slice(0,4)===date.slice(0,4)&&db.ports.find(x=>x.name===t.acc)?.type===port.type).reduce((a,t)=>a+t.qty*fx(db.s,t.cur),0);if(!lim||used+qty*fx(db.s,cur)>lim)throw'Limit przekroczony: '+row}}
  if(sym&&!assets[sym])assets[sym]={cls:TERM[sym.slice(0,3)]?'Obligacje':'Akcje/ETF',cur,price:TERM[sym.slice(0,3)]?100:price,hist:{},r1:5,margin:1.5,yahoo:TERM[sym.slice(0,3)]?undefined:sym};
  tx.push({id:Date.now()+n++,date,type,acc,sym,qty,price,cur,fee:+fee.replace(',','.')||0})}
 return{db:{...db,tx,assets},n}}
