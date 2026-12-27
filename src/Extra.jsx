import{useEffect,useMemo,useRef,useState}from'react';
import{ResponsiveContainer as R,LineChart,Line,XAxis,YAxis,Tooltip,CartesianGrid,AreaChart,Area}from'recharts';
import{series,today,add}from'./logic';
const json=u=>fetch(u).then(r=>{if(!r.ok)throw 0;return r.json()});

export function Search({assets}){
 const ref=useRef(),[q,setQ]=useState(''),[list,setL]=useState([]);
 useEffect(()=>{json('./symbols.json').then(setL).catch(()=>{})},[]);
 const s=q.toLowerCase(),all=[...Object.keys(assets).map(k=>[k,k,'w portfelu']),...list.filter(x=>!assets[x[0]])];
 const rank=x=>x[0].toLowerCase().startsWith(s+'.')||x[0].toLowerCase()===s?0:x[0].toLowerCase().startsWith(s)?1:2;
 const hit=s.length>1?all.filter(x=>(x[0]+' '+x[1]).toLowerCase().includes(s)).sort((a,b)=>rank(a)-rank(b)).slice(0,10):[];
 return<><label>Szukaj: nazwa lub ticker<input ref={ref} name="sym" autoComplete="off" onChange={e=>setQ(e.target.value)}/></label>
  {hit.map(([k,n,m,c])=><button type="button" key={k} onClick={()=>{ref.current.value=k;const w=c||assets[k]?.cur;if(w)ref.current.form.cur.value=w;setQ('')}}>{n} · {k} {m}</button>)}</>}

export function Compare({db,days,port,from:f,to}){
 const[on,setOn]=useState({Inflacja:true,'S&P 500':false,WIG:false}),[q,setQ]=useState({});
 useEffect(()=>{json('./quotes.json').then(setQ).catch(()=>{})},[]);
 const names=port==='Wszystkie portfele'?[port,...db.ports.map(p=>p.name)]:[port];
 const sets=useMemo(()=>names.map(n=>[n,series(db,n==='Wszystkie portfele'?db.tx:db.tx.filter(t=>t.acc===n))]).filter(x=>x[1].length),[db,port]);
 const from=f||add(today(),-days),maps=sets.map(([n,a])=>[n,new Map(a.map(x=>[x.d,x]))]),base={},rows=[];
 const at=(h,d)=>{for(let i=0;i<10;i++){const v=h?.[add(d,-i)];if(v)return v}};
 const pct=(k,v)=>{if(!v)return;base[k]??=v;return+((v/base[k]-1)*100).toFixed(2)};
 for(let d=from;d<=(to||today());d=add(d,1)){const r={d};maps.forEach(([n,m])=>{const x=m.get(d);if(x){r[n]=pct(n,x.twr);if(on.Inflacja&&r.Inflacja===undefined)r.Inflacja=pct('I',x.I)}});
  if(on['S&P 500'])r['S&P 500']=pct('S',at(q.SP500?.hist,d));if(on.WIG)r.WIG=pct('W',at(q.WIG?.hist,d));rows.push(r)}
 const keys=[...sets.map(x=>x[0]),...Object.keys(on).filter(k=>on[k])],col=['#3ee6a0','#8b7bff','#4cc9f0','#ffc857','#e0603a','#ff7a8a','#888','#c06ad9'];
 return<section><h2>Zmiana w %</h2><R height={300}><LineChart data={rows}><CartesianGrid stroke="#8884"/><XAxis dataKey="d" minTickGap={40} fontSize={11}/><YAxis width={42} fontSize={11} unit="%"/><Tooltip contentStyle={{background:'var(--card)'}}/>{keys.map((k,i)=><Line key={k} dataKey={k} stroke={col[i%8]} strokeWidth={1.3} dot={false} connectNulls/>)}</LineChart></R>
  <small>{keys.map((k,i)=><span key={k} style={{color:col[i%8],marginRight:10}}>● {k}</span>)}</small>
  {Object.keys(on).map(k=><label className="check" key={k}><input type="checkbox" checked={on[k]} onChange={e=>setOn({...on,[k]:e.target.checked})}/>{k}{k!=='Inflacja'&&!q[k==='WIG'?'WIG':'SP500']?' (brak danych)':''}</label>)}</section>}

export function Spark({all,assets}){
 const d=all.slice(-90);let up=0,down=0;
 Object.values(assets).forEach(a=>{const h=Object.keys(a.hist).filter(k=>k<today()).sort().pop();if(h){if(a.price>a.hist[h])up++;else if(a.price<a.hist[h])down++}});
 return<section><small>Ostatnie 90 dni</small><R height={90}><AreaChart data={d}><YAxis hide domain={['dataMin','dataMax']}/><Area dataKey="v" stroke="var(--up)" fill="var(--up)" fillOpacity={.15} strokeWidth={1.3}/></AreaChart></R><div className="row"><span className="up">↑ {up} w górę</span><span className="down">↓ {down} w dół</span></div></section>}

export function Sources({db,status,reload}){
 const[q,setQ]=useState(null);useEffect(()=>{json('./quotes.json').then(setQ).catch(()=>setQ({}))},[status]);
 const bad=x=>status.some(e=>e.startsWith(x)),miss=Object.values(db.assets).filter(a=>a.yahoo&&q&&!q[a.yahoo]).map(a=>a.yahoo);
 const at=q?._at?'pobrane '+new Date(q._at).toLocaleString('pl-PL'):'brak danych';
 return<section><h2>Źródła</h2>{[['Waluty: NBP tabela A',bad('NBP')?'błąd':'tabela z '+(db.s.fxDate||'—')],['Złoto: NBP',bad('XAU')?'błąd':'bieżące'],['Krypto: CoinGecko',bad('CoinGecko')?'błąd':'bieżące'],['Akcje i ETF: Yahoo (GitHub Actions)',at],['S&P 500 / WIG',(q?.SP500?'S&P ✓':'S&P brak')+', '+(q?.WIG?'WIG ✓':'WIG brak')],['Obligacje','wyliczane z inflacji i stopy NBP'],['Fundusze','ceny ręczne'],['Inflacja r/r: GUS (plik CSV)',bad('GUS')?'błąd':'ostatni odczyt '+Object.keys(db.s.cpi).sort().pop()]].map(([a,b])=><div className="row" key={a}><span>{a}</span><small>{b}</small></div>)}
  {miss.length>0&&<small>Dopisz w tickers.json: {miss.join(', ')}</small>}<button onClick={reload}>⟳ Odśwież dane</button></section>}
