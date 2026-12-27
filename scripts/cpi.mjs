// miesięczna inflacja r/r z oficjalnego pliku CSV GUS; przy błędzie zostaje dotychczasowy public/cpi.json
import{readFileSync,writeFileSync}from'node:fs';
const URL_CSV=process.env.CPI_URL||'https://stat.gov.pl/download/gfx/portalinformacyjny/pl/defaultstronaopisowa/4741/1/1/miesieczne_wskazniki_cen_towarow_i_uslug_konsumpcyjnych_od_1982_roku__3.csv';
try{const r=await fetch(URL_CSV,{headers:{'User-Agent':'Mozilla/5.0'}});if(!r.ok)throw new Error('HTTP '+r.status);
 const text=new TextDecoder('windows-1250').decode(await r.arrayBuffer()),out={};
 for(const line of text.split(/\r?\n/)){const c=line.split(';').map(x=>x.replace(/"/g,'').trim());
  if(!c.some(x=>x.startsWith('Analogiczny mies')))continue;
  const i=c.findIndex(x=>/^(19|20)\d\d$/.test(x)),m=+c[i+1],v=parseFloat((c[i+2]||'').replace(',','.'));
  if(i>=0&&+c[i]>=2015&&m>=1&&m<=12&&v>50)out[`${c[i]}-${String(m).padStart(2,'0')}`]=+(v-100).toFixed(1)}
 if(Object.keys(out).length<24)throw new Error('nieznany układ pliku');
 writeFileSync('public/cpi.json',JSON.stringify({...JSON.parse(readFileSync('public/cpi.json')),...out}));
 console.log('GUS: '+Object.keys(out).length+' odczytów')}
catch(e){console.warn('::warning::Nie pobrano inflacji z GUS: '+e.message)}
