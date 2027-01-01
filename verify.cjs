const fs=require('fs'),assert=require('assert'),src=fs.readFileSync('dist/index.html','utf8');
const data=JSON.parse(src.split('type="application/json">')[1].split('</script>')[0]);
const make=Function(fs.readFileSync('engine.js','utf8')+';return generator')();
const sum=a=>a.reduce((x,y)=>x+y,0),norm=a=>a.map(x=>x/sum(a));
let a=data.findLast(x=>x.matches.length===13),cfg={p:a.matches.map(r=>norm(r.slice(4))),q:a.matches.map(r=>norm(r.slice(1,4))),masks:Array(13).fill(7),lo:[0,0,0,0],hi:[13,13,13,13],price:0.25,limit:32,diff:1,order:'spread',seed:3434,minValue:0,maxValue:Infinity,fairMin:0,fairMax:Infinity,turn:0,pot:0,emin:0,emax:Infinity,paymin:0,paymax:Infinity,excluded:[]};
let start=Date.now(),out=make(cfg),ss=out.lines.map(l=>l.s);
console.log('32/13',out.coverage,Date.now()-start);
assert(out.raw===1594323&&out.n===out.raw&&new Set(ss).size===32);
assert.deepStrictEqual(out,make(cfg,()=>{},ss));
const z=make({...cfg,masks:'2 2 12 2 2 12 1 X2 1X 2 2 1X 1'.split(' ').map(m=>sum([...m].map(x=>1<<'1X2'.indexOf(x))))});
assert(z.n===32&&Math.abs(z.coverage[3]-.118962593677)<1e-10);
const ev={...cfg,order:'ev',turn:400000,pot:82000,diff:3,minValue:1.04,lo:[1,2,2,4],hi:[8,5,7,9],excluded:ss,fairMax:1e6};
let e=make(ev);assert(e.lines.length===32);
e.lines.forEach((l,i)=>{assert(!ss.includes(l.s)&&l.v>=1.04&&l.ev>0&&l.pay<=82000&&1/l.prob<=1e6);for(let t of e.lines.slice(i+1))assert(sum([...t.s].map((x,j)=>+(l.s[j]!==x)))>=3);
for(let k=0;k<4;k++){let count=sum(l.d.map((v,j)=>+(v===(k===3?cfg.p[j].indexOf(Math.max(...cfg.p[j])):k))));assert(count>=ev.lo[k]&&count<=ev.hi[k])}})
let f=make({...cfg,diff:13,masks:Array(13).fill(3),order:'chance'});assert(f.lines.length===2);
for(let order of ['chance','value','random','balanced']){
 let x=make({...cfg,order,limit:42,diff:2,masks:[1,7,7,7,7,7,7,7,7,7,7,1,1]});assert(x.lines.length===42&&x.minDist>=2);assert(x.lines.every(r=>r.s[0]==='1'&&r.s.endsWith('11')));
 assert.deepStrictEqual(x,make({...cfg,order,limit:42,diff:2,masks:[1,7,7,7,7,7,7,7,7,7,7,1,1]},()=>{},x.lines.map(l=>l.s)))
}
let f2=make({...cfg,order:'chance',fairMax:15000});assert.equal(f2.lines.length,31);
assert.equal(make({...cfg,lo:[0,13,0,0],hi:[0,13,0,13]}).lines[0].s,'XXXXXXXXXXXXX');
assert.equal(make({...cfg,lo:[13,0,0,0],excluded:['1111111111111']}).lines.length,0);

const {rowPlan,rowCost,settlement,legacySettings}=Function(fs.readFileSync('pricing.js','utf8')+';return {rowPlan,rowCost,settlement,legacySettings}')();
const byBudget=(budget,price)=>rowPlan({mode:'budget',budget,price,qty:'17'});
const byCount=(qty,price)=>rowPlan({mode:'count',qty,price,budget:'9'});
assert.equal(byBudget('0,30','0.10').limit,3);
assert.equal(byBudget('0.29','0,01').limit,29);
assert.equal(byBudget('8','0,25').limit,32);
assert.equal(byBudget('3',',10').limit,30);
assert.equal(byBudget('2400','1').limit,2400);
const bp=byBudget('0,99','0,25');
assert.equal(bp.limit,3);
assert.deepStrictEqual(rowCost(bp,3),{total:.75,unused:.24});
assert.deepStrictEqual(rowCost(bp,1),{total:.25,unused:.74});
assert.deepStrictEqual(rowCost(byCount('17',''),17),{total:null,unused:null});
assert.deepStrictEqual(rowCost(byCount('17','0,1'),17),{total:1.70,unused:null});
assert.equal(byCount('4000','').limit,4000);
assert.deepStrictEqual(settlement(1.7,3.4),{net:1.7,roi:1});
assert.strictEqual(settlement(null,3.4),null);
for(let x of ['','0','-1','1,2','4e2','4001','x','1 1'])assert.throws(()=>byCount(x,''));
for(let x of ['0','-.01','0,001','2.3.2','1 2','x'])assert.throws(()=>byCount(5,x));
for(let [x,y] of [['',''],['3',''],['.2','0,25'],['4001','1'],['0','.05']])assert.throws(()=>byBudget(x,y));
let small={...cfg,masks:[7,7,...Array(11).fill(1)],order:'chance'};
let noFee=make({...small,...byCount(5,'')});
assert(noFee.lines.length===5&&noFee.lines.every(l=>l.ev===null&&l.pay===null));
const evA={...small,order:'ev',turn:10000,pot:1000,price:.50};
const evB={...evA,turn:5000,price:.25};
const resultA=make(evA).lines,resultB=make(evB).lines;
assert.throws(()=>make({...evA,price:null}));
resultA.forEach((v,i)=>{
 assert(v.s===resultB[i].s&&v.pay===resultB[i].pay&&resultB[i].ev===v.ev*2);
 assert(Math.abs(v.ev-v.pay*v.prob/.5)<1e-12)
});
assert.equal(make({...evA,emin:resultA[0].ev*1.1}).lines.length,0);
assert(make({...evB,emin:resultA[0].ev*1.1}).lines.length>0);
const saved={budget:'8,00',turn:'400000',pot:'5000',order:'ev'};
assert.equal(rowPlan(legacySettings(saved,ss,true)).limit,32);
const legacy=legacySettings(saved,ss.slice(0,7),false);
assert(rowPlan(legacy).limit===7&&rowPlan(legacy).price===null&&!legacy.turn&&!legacy.pot&&legacy.order!=='ev');
assert.equal(src,fs.readFileSync('dist/VAKIO_13_Hajarivit.html','utf8'));
new Function(src.split('<script id="main">')[1].split('</script>')[0]);
console.log('PASS: generator, pricing, EV, net/ROI, legacy saves and offline copy');
