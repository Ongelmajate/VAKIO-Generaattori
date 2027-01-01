/* Optional bookmaker quotes are reference data; editing them never changes p. */
function bookmakerNumber(v){const s=String(v??'').trim().replace(',','.');return /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(s)?Number(s):NaN}
function validBookmakerOdd(v){const x=bookmakerNumber(v);return Number.isFinite(x)&&x>1&&x<=100000}
function withBookmaker(m){
 if(m.odds!==undefined&&(!Array.isArray(m.odds)||m.odds.length!==3||!m.odds.every(v=>typeof v==='string')))throw Error('Tarkista bookkerikertoimet.');
 for(const k of ['bookmaker','oddsAt'])if(m[k]!==undefined&&typeof m[k]!=='string')throw Error('Tarkista kerrointen lähdetiedot.');
 return {...m,odds:m.odds?m.odds.map(v=>v.slice(0,12)):['','',''],bookmaker:(m.bookmaker||'').slice(0,90),oddsAt:(m.oddsAt||'').slice(0,90)}
}
function parseMatchRows(text,mode){
 const lines=text.split(/\r?\n/).filter(x=>x.trim());if(![12,13,14].includes(lines.length))throw Error('Anna 12, 13 tai 14 ottelua. Nyt rivejä on '+lines.length+'.');
 const norm=a=>a.map(x=>x/a.reduce((s,v)=>s+v,0)),dec=x=>String(x).replace('.',',');
 const perc=t=>{let v=t.map(bookmakerNumber),s=v.reduce((a,b)=>a+b,0);if(s>.989&&s<1.011)v=v.map(x=>100*x);s=v.reduce((a,b)=>a+b,0);if(!v.every(x=>Number.isFinite(x)&&x>0&&x<100)||Math.abs(s-100)>1.001)throw Error('Tarkista prosentit.');return v.map(x=>dec(+x.toFixed(5)))};
 return lines.map((line,i)=>{try{
  let f=line.split(/[;\t]/).map(s=>s.trim().replace(/%$/,'').trim());
  if(mode!=='both'&&f.length===8)f.splice(0,2,f[0]+' – '+f[1]);
  if(mode==='both'?![10,11,12].includes(f.length):f.length!==7)throw Error('Tarkista sarakkeiden määrä.');
  let q=perc(f.slice(1,4)),o=mode==='odds'?f.slice(4,7):mode==='both'?f.slice(7,10):['','',''];
  if((mode==='odds'||o.some(Boolean))&&!o.every(validBookmakerOdd))throw Error('Anna kaikki kolme desimaalikerrointa, kukin yli 1.');
  let p=mode==='odds'?norm(o.map(v=>1/bookmakerNumber(v))).map(v=>dec(+(v*100).toFixed(5))):perc(f.slice(4,7));
  return withBookmaker({name:f[0].slice(0,110),q,p,odds:o,bookmaker:mode==='both'?(f[10]||''):'',oddsAt:mode==='both'?(f[11]||''):'',mask:7})
 }catch(e){throw Error('Rivi '+(i+1)+': '+e.message)}})
}
