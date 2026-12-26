import{readFileSync,writeFileSync}from'node:fs';
const out={};
for(const s of JSON.parse(readFileSync('tickers.json'))){
 try{const r=await fetch('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(s),{headers:{'User-Agent':'Mozilla/5.0'}});
  const m=(await r.json()).chart.result[0].meta;out[s]={price:m.regularMarketPrice,cur:m.currency}}
 catch{console.warn('Brak notowania: '+s)}}
writeFileSync('public/quotes.json',JSON.stringify(out));
