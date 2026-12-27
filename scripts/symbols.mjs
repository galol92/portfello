// lista walorów: TradingView (nieoficjalne API skanera), USA z Nasdaq Trader, gpw.txt jako zapas
import{readFileSync,writeFileSync}from'node:fs';
const SUF={GPW:'.WA',NEWCONNECT:'.WA',XETR:'.DE',LSE:'.L',MIL:'.MI',BME:'.MC',SIX:'.SW',VIE:'.VI',OMXSTO:'.ST',OMXCOP:'.CO',OMXHEX:'.HE',OSL:'.OL',PSECZ:'.PR'};
const EURONEXT={france:'.PA',netherlands:'.AS',belgium:'.BR',portugal:'.LS',ireland:'.IR'};
const out=new Map();
for(const c of['poland','germany','uk','italy','spain','switzerland','austria','sweden','denmark','finland','norway','czech',...Object.keys(EURONEXT)])try{
 const r=await fetch(`https://scanner.tradingview.com/${c}/scan`,{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'Mozilla/5.0'},body:JSON.stringify({columns:['name','description','currency'],range:[0,20000]})});
 if(!r.ok)throw new Error('HTTP '+r.status);let n=0;
 for(const{s,d:[name,desc,cur]}of(await r.json()).data){const ex=s.split(':')[0],suf=ex==='EURONEXT'?EURONEXT[c]:SUF[ex];
  if(!suf||!['PLN','EUR','USD'].includes(cur))continue;
  const sym=name.replace(/\.$/,'').replace(/[._]/g,'-')+suf;out.set(sym,[sym,desc,ex==='NEWCONNECT'?'NewConnect':ex,cur]);n++}
 console.log(c+': '+n)}catch(e){console.warn(`::warning::Brak listy ${c}: ${e.message}`)}
for(const x of readFileSync('gpw.txt','utf8').trim().split('|')){const i=x.indexOf(' '),t=i<0?x:x.slice(0,i),sym=t+'.WA';if(!out.has(sym))out.set(sym,[sym,i<0?x:x.slice(i+1),'GPW','PLN'])}
for(const f of['nasdaqlisted','otherlisted'])try{const t=await(await fetch(`https://www.nasdaqtrader.com/dynamic/symdir/${f}.txt`)).text();
 for(const l of t.split('\n').slice(1)){const[s,n]=l.split('|');if(n&&/^[A-Z]{1,5}$/.test(s))out.set(s,[s,n.split(' - ')[0],'USA','USD'])}}catch{console.warn('::warning::Brak listy '+f)}
console.log('Razem walorów: '+out.size);
writeFileSync('public/symbols.json',JSON.stringify([...out.values()]));
