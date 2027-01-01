/* VAKIO 13. No network is used in this computation. */
function generator(cfg, progress=()=>{},restored=null){
 const {p,q,masks,lo,hi,limit,diff,order,minValue,maxValue,fairMin,fairMax,turn,pot,price,emin,emax,paymin,paymax,excluded}=cfg;
 if((turn||pot||order==='ev')&&(!Number.isFinite(price)||price<=0))throw Error('Anna rivihinta EV-laskentaa varten.');
 const K=p.length, maxErrors=Math.min(3,K-10);
 if(![12,13,14].includes(K))throw Error('Tuettu kohdemäärä on 12, 13 tai 14.');
 const ball=1+2*K+4*K*(K-1)/2+(maxErrors===3?8*K*(K-1)*(K-2)/6:0);
 const powers=Array.from({length:K},(_,i)=>3**i),N=3**K,S="1X2",sum=a=>a.reduce((x,y)=>x+y,0);
 const minWin=cfg.minWin??0;
 if(!Number.isFinite(minWin)||minWin<0)throw Error('Tarkista vähimmäisvoitto.');
 const quotes=new Map();
 for(const r of cfg.payoutQuotes||[]){
  if(typeof r.row==='string'&&r.row.length===K&&/^[1X2]+$/.test(r.row)&&Number.isFinite(r.pay)&&r.pay>=0){
   const code=sum([...r.row].map((x,i)=>S.indexOf(x)*powers[i]));
   quotes.set(code,quotes.has(code)?Math.min(quotes.get(code),r.pay):r.pay);
  }
 }
 const winFilter={minimum:minWin,below:0,unknown:0,quoted:0,estimated:0};
 // Use cents for monetary inputs, preserving more precise turnover estimates.
 const turnoverCents=Math.round(turn*100);
 const other=turn?Math.round((turnoverCents/100===turn?turnoverCents:turn*100)/Math.round(price*100)):0;
 const cand=new Int32Array(N),score=new Float64Array(N),advice=new Set(excluded.map(s=>sum([...s].map((x,i)=>S.indexOf(x)*powers[i]))));
 const fav=p.map(a=>a.indexOf(Math.max(...a))),counts=[0,0,0,0];
 let n=0,raw=0,seed=cfg.seed>>>0,removed=0;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return (seed+.5)/4294967296}
 function share(x){return pot?pot*(-Math.expm1((other+1)*Math.log1p(-x)))/((other+1)*x):null}
 const digits=code=>powers.map(a=>Math.floor(code/a)%3);
 function visit(i,code,t,u){
   if(i===K){
    raw++;
    for(let k=0;k<4;k++)if(counts[k]<lo[k]||counts[k]>hi[k])return;
    if(advice.size&&advice.has(code)){removed++;return}
    const v=t/u,f=1/t;
    if(v+1e-10<minValue||v>maxValue+1e-10||f<fairMin-1e-8||f>fairMax+1e-8)return;
    const pay=share(u),ev=pay===null?null:pay*t/price;
    if(minWin>0){
     const quoted=quotes.has(code),win=quoted?quotes.get(code):pay;
     if(win===null||!Number.isFinite(win)){winFilter.unknown++;return}
     if(win<minWin){winFilter.below++;return}
     winFilter[quoted?'quoted':'estimated']++;
    }
    if(pot&&(pay<paymin||pay>paymax||ev<emin||ev>emax))return;
    score[code]=order==='chance'?t:order==='value'?v:order==='ev'?ev:order==='random'?rand():t*Math.sqrt(v);
    cand[n++]=code;return
   }
   for(let j=0;j<3;j++)if(masks[i]&(1<<j)){
    counts[j]++;counts[3]+=fav[i]===j;
    visit(i+1,code+powers[i]*j,t*p[i][j],u*q[i][j]);
    counts[j]--;counts[3]-=fav[i]===j
   }
 }
 visit(0,0,1,1);progress("Järjestetään ehdokkaita…");
 const ids=cand.subarray(0,n),cmp=(a,b)=>score[b]-score[a]||a-b;
 // Order only the most promising prefix first, then extend it if constraints require more.
 let ready=0;
 function extend(){
  const target=Math.min(n,Math.max(2048,2*limit,ready*4));
  let left=ready,right=n-1;
  if(target<n)while(left<right){
   const pivot=ids[(left+right)>>>1];let i=left,j=right;
   while(i<=j){
    while(cmp(ids[i],pivot)<0)i++;while(cmp(ids[j],pivot)>0)j--;
    if(i<=j){let t=ids[i];ids[i++]=ids[j];ids[j--]=t}
   }
   if(target-1<=j)right=j;else if(target-1>=i)left=i;else break;
  }
  ids.subarray(ready,target).sort(cmp);ready=target;
 }
 if(!restored)extend();
 const used=new Uint8Array(N),freq=p.map(()=>[0,0,0]),lines=[],coverage=Array(maxErrors+1).fill(0);
 function describe(code){
  let d=digits(code),t=1,u=1;for(let i=0;i<K;i++){t*=p[i][d[i]];u*=q[i][d[i]]}
  const pay=share(u),quoted=quotes.has(code);return {code,d,s:d.map(j=>S[j]).join(''),prob:t,v:t/u,pay,win:quoted?quotes.get(code):pay,winSource:quoted?'Veikkaus':pay!==null?'Malli':null,ev:pay===null?null:pay*t/price}
 }
 // Membership of each outcome in the union of balls of radius 0,1,2,3.
 // mod-3 distance via blocks of up to five trits, no string conversion
 const block=243,delta=new Uint8Array(block*block);
 for(let a=0;a<block;a++)for(let b=0;b<block;b++){
  let h=0,x=a,y=b;while(x||y){h+=x%3!==y%3;x=(x/3)|0;y=(y/3)|0}delta[a*block+b]=h
 }
 const dist=(a,b)=>delta[(a%block)*block+b%block]+delta[(((a/block)|0)%block)*block+((b/block)|0)%block]+delta[((a/59049)|0)*block+((b/59049)|0)];
 function accept(r){
  lines.push(r);r.d.forEach((v,i)=>freq[i][v]++);
  function scan(i,depth,code,mass){
   let last=used[code]?used[code]-1:maxErrors+1;
   if(last>depth){for(let j=depth;j<last;j++)coverage[j]+=mass;used[code]=depth+1}
   if(depth===maxErrors)return;
   for(let k=i;k<K;k++){const a=r.d[k],base=mass/p[k][a];for(let b=0;b<3;b++)if(a!==b)scan(k+1,depth+1,code+(b-a)*powers[k],base*p[k][b])}
  }
  scan(0,0,r.code,r.prob)
 }
 let minDist=K;
 function eligible(code){if(diff===1)return true;for(let i=lines.length-1;i>=0;i--)if(dist(code,lines[i].code)<diff)return false;return true}
 const chosen=new Set();
 if(restored){
   let available=new Uint8Array(N);
   for(let v of ids)available[v]=1;
   for(let s of restored){
     const code=sum([...s].map((x,i)=>S.indexOf(x)*powers[i]));
     if(!available[code]||!eligible(code))throw Error('invalid');
     accept(describe(code));available[code]=0;
   }
 }else{
 if(order==='spread'&&n>0){
  progress("Lasketaan voittoluokkien osumapeittoa…");
  const pool=[],num=Math.min(1100,n);
  for(let k=0;k<num;k++){
    const r=describe(ids[k]),ix=new Int32Array(ball),w=new Float64Array(ball);let at=0,total=0;
    function build(start,d,code,mass){
     ix[at]=code;w[at++]=mass;total+=mass;
     if(!d)return;
     for(let i=start;i<K;i++){let x=r.d[i],b=mass/p[i][x];for(let j=0;j<3;j++)if(j!==x)build(i+1,d-1,code+(j-x)*powers[i],b*p[i][j])}
    }
    build(0,maxErrors,r.code,r.prob);pool.push({r,ix,w,g:total,step:0})
  }
  while(pool.length&&lines.length<Math.min(limit,64)){
    let m=0;for(let l=1;l<pool.length;l++)if(pool[l].g>pool[m].g)m=l;
    let a=pool[m];
    if(!eligible(a.r.code)){pool.splice(m,1);continue}
    if(a.step!==lines.length){
      let z=0;for(let k=0;k<ball;k++)if(!used[a.ix[k]])z+=a.w[k];a.g=z;a.step=lines.length;continue
    }
    accept(a.r);chosen.add(a.r.code);pool.splice(m,1)
  }
 }
 progress("Viimeistellään rivit…");
 for(let i=0;i<n&&lines.length<limit;i++){if(i===ready)extend();if(!chosen.has(ids[i])&&eligible(ids[i]))accept(describe(ids[i]))}
 }
 for(let i=1;i<lines.length&&minDist>diff;i++)for(let j=0;j<i&&minDist>diff;j++)minDist=Math.min(minDist,dist(lines[i].code,lines[j].code));
 return {lines,coverage,freq,raw,n,removed,winFilter,minDist:lines.length<2?null:minDist}
}
