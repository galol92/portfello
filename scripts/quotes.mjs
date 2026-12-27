import{readFileSync,writeFileSync}from'node:fs';
const out={};
for(const s of JSON.parse(readFileSync('tickers.json'))){
 try{const r=await fetch('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(s)+'?range=2y&interval=1d',{headers:{'User-Agent':'Mozilla/5.0'}});
  const x=(await r.json()).chart.result[0],m=x.meta,hist={};x.timestamp?.forEach((t,n)=>{const c=x.indicators.quote[0].close[n];if(c)hist[new Date(t*1000).toISOString().slice(0,10)]=+c.toFixed(4)});out[s]={price:m.regularMarketPrice,cur:m.currency,hist}}
 catch{console.warn('Brak notowania: '+s)}}
writeFileSync('public/quotes.json',JSON.stringify(out));

// benchmarki (historia 2 lata) i czas pobrania
for(const[key,list]of[['SP500',['^GSPC']],['WIG',['WIG.WA','^WIG']]])for(const s of list)try{
 const x=(await(await fetch('https://query1.finance.yahoo.com/v8/finance/chart/'+encodeURIComponent(s)+'?range=2y&interval=1d',{headers:{'User-Agent':'Mozilla/5.0'}})).json()).chart.result[0],hist={};
 x.timestamp.forEach((t,n)=>{const c=x.indicators.quote[0].close[n];if(c)hist[new Date(t*1000).toISOString().slice(0,10)]=c});
 if(Object.keys(hist).length>30){out[key]={hist};break}}catch{}
out._at=new Date().toISOString();
writeFileSync('public/quotes.json',JSON.stringify(out));
