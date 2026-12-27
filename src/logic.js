export const day=d=>d.toISOString().slice(0,10), today=()=>day(new Date());
export const add=(s,n)=>{const d=new Date(s);d.setUTCDate(d.getUTCDate()+n);return day(d)};
const diff=(a,b)=>(new Date(b)-new Date(a))/864e5;
const OZ=31.1034768;
export const TERM={OTS:3,ROR:12,DOR:24,TOS:36,COI:48,ROS:72,EDO:120,ROD:144};

// indeks cen dzień po dniu z odczytów r/r (schodkowo w obrębie miesiąca)
export const term=s=>/^[A-Z]{3}\d{4}$/.test(s||'')?TERM[s.slice(0,3)]:undefined;
export function cpiIndex(cpi,from,to){
 const keys=Object.keys(cpi).sort(),out={};let i=1;
 for(let d=from;d<=to;d=add(d,1)){const k=keys.filter(k=>k<=d.slice(0,7)).pop()||keys[0];out[d]=i;i*=Math.pow(1+cpi[k]/100,1/365)}
 return out}

// wartość 1 obligacji (100 zł): kod np. EDO0534
export function bond(a,sym,buy,d,s){
 const t=sym.slice(0,3),n=TERM[t];if(!n)return a.price;
 const len=n<12?n:(t==='ROR'||t==='DOR')?1:12, cap=['TOS','EDO','ROS','ROD'].includes(t);
 const shift=(m)=>{const x=new Date(buy);x.setUTCMonth(x.getUTCMonth()+m);return day(x)};
 let v=100;
 for(let m=0;m<n;m+=len){
  const from=shift(m),to=shift(m+len);if(d<=from)break;
  let rate=a.r1;
  if(t==='ROR'||t==='DOR')rate=m?s.ref+a.margin:a.r1;
  else if(m&&['COI','EDO','ROS','ROD'].includes(t)){const k=Object.keys(s.cpi).sort().filter(k=>k<=shift(m-2).slice(0,7)).pop();rate=Math.max(0,s.cpi[k]||0)+a.margin}
  const acc=rate/100*(len/12)*Math.min(1,diff(from,d)/diff(from,to));
  if(d<to)return cap?v*(1+acc):100*(1+acc);
  if(cap)v*=1+rate/100*(len/12)}
 return cap?v:100}

function priceAt(a,sym,tx,d){
 const p={...a.hist};tx.forEach(t=>{if(t.sym===sym&&t.type==='BUY')p[t.date]=t.price});p[today()]=a.price;
 const k=Object.keys(p).sort(),hi=k.find(x=>x>=d),lo=k.filter(x=>x<=d).pop();
 if(!lo)return p[k[0]];if(!hi||hi===lo)return p[lo];
 return p[lo]+(p[hi]-p[lo])*diff(lo,d)/diff(lo,hi)}

export const fx=(s,c)=>c==='PLN'?1:s.fx[c];

export function snapshot(db,tx,d){
 const cash={},pos={};let flow=0;
 for(const t of tx){if(t.date>d)continue;
  const g=t.qty*t.price,ck=t.acc+'|'+t.cur,pk=t.acc+'|'+t.sym+(term(t.sym)?'|'+t.date:'');
  const c=v=>cash[ck]=(cash[ck]||0)+v;
  if(t.type==='DEPOSIT'){c(g-t.fee);if(t.date===d)flow+=g*fx(db.s,t.cur)}
  else if(t.type==='DIVIDEND')c(g-t.fee);
  else{const buy=t.type==='BUY';c((buy?-g:g)-t.fee);
   if(!pos[pk])pos[pk]={acc:t.acc,sym:t.sym,q:0,date:t.date};
   if(!buy&&term(t.sym)){let left=t.qty;Object.values(pos).filter(p=>p.sym===t.sym&&p.acc===t.acc).forEach(p=>{const x=Math.min(left,p.q);p.q-=x;left-=x})}
   else pos[pk].q+=buy?t.qty:-t.qty}}
 const items=[];
 Object.values(pos).forEach(p=>{const a=db.assets[p.sym];if(!a||p.q<=0)return;
  const price=a.cls==='Obligacje'?bond(a,p.sym,p.date,d,db.s):priceAt(a,p.sym,tx,d);
  items.push({acc:p.acc,sym:p.sym,q:p.q,cls:a.cls,cur:a.cur,v:p.q*price*fx(db.s,a.cur)})});
 Object.entries(cash).forEach(([k,v])=>{const[acc,cur]=k.split('|');if(Math.abs(v)>.005)items.push({acc,sym:cur,cls:'Gotówka',cur,v:v*fx(db.s,cur)})});
 return{items,flow,v:items.reduce((s,x)=>s+x.v,0)}}

export function series(db,tx){
 if(!tx.length)return[];
 const first=tx.map(t=>t.date).sort()[0],end=today(),I=cpiIndex(db.s.cpi,first,end),out=[];
 let prev=0,line=0,twr=1,prevI=1;
 for(let d=first;d<=end;d=add(d,1)){const{v,flow}=snapshot(db,tx,d);
  line=line*(I[d]/prevI)+flow;if(prev>0)twr*=(v-flow)/prev;prev=v;prevI=I[d];
  out.push({d,v,line,twr,I:I[d]})}
 return out}

export async function refresh(db){
 const s=structuredClone(db),err=[],get=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return r.json()};
 const set=(sym,price)=>{const a=s.assets[sym];a.hist[today()]=a.price=+price.toFixed(4)};
 try{const[t]=await get('https://api.nbp.pl/api/exchangerates/tables/A/?format=json');s.s.fxDate=t.effectiveDate;t.rates.forEach(r=>{if(s.s.fx[r.code])s.s.fx[r.code]=r.mid})}catch{err.push('NBP kursy')}
 const ids={BTC:'bitcoin',ETH:'ethereum',USDT:'tether',BNB:'binancecoin',SOL:'solana'};
 try{const j=await get('https://api.coingecko.com/api/v3/simple/price?vs_currencies=usd&ids='+Object.values(ids));for(const k in ids)if(s.assets[k])set(k,j[ids[k]].usd)}catch{err.push('CoinGecko')}
 for(const[sym,a]of Object.entries(s.assets)){
  try{
   if(sym==='XAU'){const[g]=await get('https://api.nbp.pl/api/cenyzlota/?format=json');set(sym,g.cena*(a.unit==='oz'?OZ:1))}
   else if(a.yahoo){const q=(await get('./quotes.json?t='+Date.now()))[a.yahoo];if(!q)throw 0;
    if(a.cls==='Metale')set(sym,q.price*s.s.fx.USD/(a.unit==='g'?OZ:1));else if(q.cur===a.cur){Object.assign(a.hist,q.hist);set(sym,q.price)}else err.push(sym+' (waluta '+q.cur+')')}
  }catch{err.push(sym)}}
 return{db:s,err}}

export function demo(){
 const t=today(),ago=n=>add(t,-n);
 const A=(cls,cur,price,start,x={})=>{const hist={};for(let n=760;n>0;n-=20)hist[ago(n)]=+(price*(start+(1-start)*(1-n/760)+.04*Math.sin(n/47+price))).toFixed(2);return{cls,cur,price,hist,...x}};
 const assets={'CDR.WA':A('Akcje/ETF','PLN',250,.6,{yahoo:'CDR.WA'}),'PKO.WA':A('Akcje/ETF','PLN',80,.7,{yahoo:'PKO.WA'}),'VWCE.DE':A('Akcje/ETF','EUR',140,.78,{yahoo:'VWCE.DE'}),
  'ING-GS':A('Fundusze','PLN',210,.85),BTC:A('Krypto','USD',90000,.7),ETH:A('Krypto','USD',3000,.9),USDT:A('Krypto','USD',1,1),BNB:A('Krypto','USD',800,.8),SOL:A('Krypto','USD',130,.9),
  XAU:A('Metale','PLN',500,.65,{unit:'g'}),XAG:A('Metale','PLN',7,.6,{unit:'g',yahoo:'SI=F'}),XPT:A('Metale','PLN',5000,.7,{unit:'oz',yahoo:'PL=F'}),
  EDO0135:{cls:'Obligacje',cur:'PLN',price:100,hist:{},r1:6.5,margin:2}};
 let id=0;const tx=[];const T=(acc,n,type,sym,qty,price,cur='PLN')=>tx.push({id:++id,acc,date:ago(n),type,sym,qty,price,fee:0,cur});
 const B=(acc,n,sym,qty,cur='PLN')=>{const a=assets[sym],p=a.hist[ago(Math.ceil(n/20)*20)]||100;T(acc,n,'DEPOSIT',null,Math.ceil(qty*p),1,cur);T(acc,n,'BUY',sym,qty,p,cur)};
 B('IKE',740,'VWCE.DE',20,'EUR');B('IKE',500,'CDR.WA',40);B('IKE',300,'PKO.WA',100);B('IKZE',700,'ING-GS',40);B('IKZE',340,'EDO0135',60);B('Maklerskie',600,'XAU',20);B('Maklerskie',400,'BTC',.03,'USD');B('IKE',100,'VWCE.DE',8,'EUR');
 return{assets,tx,s:{fx:{EUR:4.4388,USD:4.1542},fxDate:'2026-12-23',ref:3.75,bracket:12,oki:{total:100000,save:25000,rate:.85},
  limits:{2024:{IKE:23472,IKZE:9388.8},2025:{IKE:26019,IKZE:10407.6},2026:{IKE:28260,IKZE:11304},2027:{IKE:30099,IKZE:12039.6}},
  cpi:{'2024-10':5,'2025-01':4.9,'2025-04':4.3,'2025-07':3.1,'2025-10':2.8,'2026-01':2.4,'2026-04':3.2,'2026-07':3.1,'2026-10':3.5,'2026-11':3.1}}}}
