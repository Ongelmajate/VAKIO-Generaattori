
'use strict';
const el=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)],data=JSON.parse(el('data').textContent),S='1X2',seq=n=>Array.from({length:n},(_,i)=>i),abc=[0,1,2],sum=a=>a.reduce((x,y)=>x+y,0),norm=a=>a.map(v=>v/sum(a));
const fmt=(x,n=0)=>Number(x).toLocaleString('fi-FI',{maximumFractionDigits:n,minimumFractionDigits:n}),money=x=>fmt(x,2)+' €',pct=(x,k=1)=>fmt(100*x,k)+' %',read=x=>String(x).trim().replace(/\s/g,'').replace(',','.'),num=x=>/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(read(x))?Number(read(x)):NaN,esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;"),icons={save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',folder:'M3 19V5h7l2 3h9v11z',help:'M12 17v.1M9 10a3 3 0 1 1 5 2l-2 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 15h2m4 0h2',paste:'M8 5H5v16h14V5h-3M8 3h8v4H8zM9 12h6m-6 4h6',plus:'M4 12h16M12 4v16'};
const icon=x=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[x]}"/></svg>`;
all('[data-i]').forEach(x=>x.outerHTML=icon(x.dataset.i));
const labels=['Kotivoitot','Tasapelit','Vierasvoitot','Suosikit'],base={mode:'count',qty:'',budget:'',price:'',order:'spread',diff:'1',minWin:'5000',minValue:'',maxValue:'',fairMin:'',fairMax:'',turn:'',pot:'',emin:'',emax:'',paymin:'',paymax:'',exclude:''};
const fieldPair=(title,x,y)=>`<h3 class="lab">${title}</h3><div class="field2"><label>Vähintään<input inputmode="decimal" id="${x}" placeholder="Ei rajaa" aria-label="${title} vähintään"></label><label>Enintään<input inputmode="decimal" id="${y}" placeholder="Ei rajaa" aria-label="${title} enintään"></label></div>`;
el('limits').innerHTML=`<div class="limits"><b>Rivillä</b><span class="mini" style="text-align:center">Min.</span><span class="mini" style="text-align:center">Maks.</span>${labels.map((v,i)=>{base['lo'+i]='0';base['hi'+i]='13';return `<span>${v}</span><input aria-label="${v} vähintään" inputmode="numeric" id="lo${i}"><input aria-label="${v} enintään" inputmode="numeric" id="hi${i}">`}).join('')}</div>`;
el('valFilters').innerHTML=fieldPair('Rivin arvoindeksi','minValue','maxValue')+fieldPair('Rajakerroin','fairMin','fairMax');
el('evFilters').innerHTML=fieldPair('Laskennallinen osinko € / rivi','paymin','paymax')+fieldPair('EV 13 · palautuskerroin','emin','emax');
let ids=seq(13);
const matchCount=()=>ids.length,prizeFloor=()=>Math.max(10,matchCount()-3),prizeIndices=()=>seq(matchCount()-prizeFloor()+1).reverse();
let active=0,round=null,out=null,task=null,token=0,timer=0,subtab=0,page=0,sortBy='gen',seed=1;
function flash(t){el('msg').textContent=t;el('msg').hidden=false;clearTimeout(timer);timer=setTimeout(()=>el('msg').hidden=true,3500)}
function err(t){for(let id of ['err','banner']){el(id).hidden=!t;el(id).textContent=t}if(t)flash(t)}
function controls(){return Object.fromEntries(Object.keys(base).map(k=>[k,el(k).value]))}
function fillFilters(obj){for(let k in base)el(k).value=obj[k]??base[k];updateCost()}
function priceInputs(){return Object.fromEntries(['mode','qty','budget','price'].map(k=>[k,el(k).value]))}
function resetFilters(){fillFilters({...base,...priceInputs(),minWin:el('minWin').value});dirty()}
function setMinWin(value){el('minWin').value=value;dirty()}
function selectMode(mode){
 if(el('mode').value===mode)return;
 el('mode').value=mode;dirty();el(mode==='count'?'qty':'budget').focus({preventScroll:true})
}
const rowText=n=>fmt(n)+(n===1?' rivi':' riviä');
function currentPlan(){return rowPlan(priceInputs())}
const dec=x=>String(x).replace('.',',');
function loadRound(i){
 let x=data[i],date=x.d==='26.12. • ennakko'?'26.12.2026 · Ennakko':x.d==='19.12. • työkirja'?'19.12.2026 · Maalimalli':x.d.split('-').reverse().join('.')+' · Sulkemishetki';
 let matches=x.matches.map((a,k)=>({name:a[0],q:a.slice(1,4).map(n=>dec(+n.toFixed(5))),p:a.slice(4,7).map(n=>dec(+n.toFixed(5))),odds:(x.quotes?.[k]?.odds||['','','']).map(String),bookmaker:x.quotes?.[k]?.bookmaker||'',oddsAt:x.quotes?.[k]?.oddsAt||'',mask:7}));
 setRound({name:x.name||'Esimerkki · '+date,ref:i,matches,truth:matches.map(()=>''),prizes:['','','',''],note:x.note||'',payoutSnapshot:x.payoutSnapshot||null},!round&&Number.isFinite(x.rowPrice)?{...base,price:dec(x.rowPrice),hi0:String(matches.length),hi1:String(matches.length),hi2:String(matches.length),hi3:String(matches.length)}:undefined)
}
function roundFields(a,fields){
 const n=a.matches.length;
 if(fields===undefined||fields===base){
  fields={...base,...(fields===undefined&&round?priceInputs():{})};
  for(let k=0;k<4;k++)fields['hi'+k]=String(n)
 }else fields={...fields};
 for(let k=0;k<4;k++)if(+fields['hi'+k]>n)fields['hi'+k]=String(n);
 if(+fields.diff>n)fields.diff=String(n);
 return fields
}
function setRound(a,fields){
 if(![12,13,14].includes(a.matches.length))throw Error('Anna 12, 13 tai 14 kohdetta.');
 fields=roundFields(a,fields);
 round={...a,matches:a.matches.map(withBookmaker)};ids=seq(a.matches.length);
 for(let k=0;k<4;k++)base['hi'+k]=String(matchCount());
 el('diff').max=matchCount();el('brandCount').textContent=matchCount();
 el('order').querySelector('[value="spread"]').textContent='Hajautus · tavoite '+prizeFloor()+'–'+matchCount()+' oikein';
 el('potTitle').textContent='Voitto-osuus ja EV '+matchCount();el('potLabel').firstChild.textContent=matchCount()+' oikein -potti €';
 el('evFilters').innerHTML=fieldPair('Laskennallinen osinko € / rivi','paymin','paymax')+fieldPair('EV '+matchCount()+' · palautuskerroin','emin','emax');
 fillFilters(fields);dirty();buildGrid();go(0)
}
function busy(on,t='Muodostetaan rivejä…'){for(let id of ['generate','mobileGo']){el(id).disabled=on;el(id).textContent=on?t:'Muodosta hajarivit'}}
function dirty(){selectedRows.clear();token++;if(task){task.terminate();task=null}out=null;busy(false);el('num').textContent='0';err('');updateCost()}
function updateCost(){
 const minimum=num(el('minWin').value),on=Number.isFinite(minimum)&&minimum>0;
 all('[data-win]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.win)===(on?minimum:0))));
 el('winStatus').textContent=on?'Raja: '+money(minimum)+'. Tarkistettu Veikkaus-arvio on ensisijainen. Muille riveille tarvitaan rivihinta, muiden vaihto ja jaettava täysosumapotti.':'Vähimmäisvoiton raja ei ole käytössä.';
 const fields=priceInputs(),count=fields.mode==='count',note=el('costnote');
 el('countLabel').hidden=!count;el('budgetLabel').hidden=count;
 el('byCount').setAttribute('aria-pressed',String(count));el('byBudget').setAttribute('aria-pressed',String(!count));
 el('price').placeholder=count?'Valinnainen':'Anna hinta';
 el('price').required=!count;
 note.classList.remove('invalid');
 try{
  const p=rowPlan(fields),c=rowCost(p,p.limit);
  note.innerHTML=(count?'':'Enintään ')+'<strong>'+rowText(p.limit)+'</strong>'+(c.total===null?' · Rivihinta on valinnainen.':' × '+money(p.price)+' = <strong>'+money(c.total)+'</strong>')+(c.unused>0?'<br>Budjetista jää vähintään '+money(c.unused)+'.':'')
 }catch(e){
  const empty=count?!fields.qty.trim():!fields.budget.trim()||!fields.price.trim();
  note.textContent=empty?(count?'Anna 1–4 000 riviä. Hinta on valinnainen.':'Anna kokonaisbudjetti ja rivihinta.'):e.message;
  note.classList.toggle('invalid',!empty)
 }
 el('diffLabel').textContent=el('diff').value;
 let x=el('order').value;
 el('explain').textContent=({spread:'Lisää rivejä, jotka kattavat uusia '+prizeFloor()+'–'+matchCount()+' oikein -tuloksia.',balanced:'Järjestää rivit todennäköisyyden ja arvoindeksin yhdistelmällä.',chance:'Valitsee todennäköisimmät sallitut '+matchCount()+' oikein -rivit.',value:'Painottaa suurinta p/q-suhdetta. Mukaan voi tulla erittäin harvinaisia rivejä.',ev:'Arvioi täysosuman palautusta. Anna rivihinta, vaihto ja potti.',random:'Arpoo uusia rivejä ehtojen puitteissa jokaisella haulla.'})[x]||'';
}
function displayPercent(v,t){const n=num(v);return t==='p'&&Number.isFinite(n)?fmt(n,1):v}
function trip(i,t,label){return `<div class="trip ${t}" id="${t}${i}">${abc.map(j=>`<input autocomplete="off" inputmode="decimal" maxlength="10" aria-label="${i+1}. ${label} ${S[j]}" placeholder="–" value="${esc(displayPercent(round.matches[i][t][j],t))}" title="${esc(round.matches[i][t][j])} %" onfocus="this.value=round.matches[${i}]['${t}'][${j}];this.select()" onblur="this.value=displayPercent(round.matches[${i}]['${t}'][${j}],'${t}')" oninput="edit(${i},'${t}',${j},this.value)">`).join('')}</div>`}
function buildGrid(){
 el('grid').innerHTML=round.matches.map((m,i)=>`<tr><td>${i+1}</td><td class="left"><input class="name" maxlength="110" placeholder="Koti – Vieras" aria-label="Ottelu ${i+1}" oninput="renameMatch(${i},this.value)" value="${esc(m.name)}"></td><td>${trip(i,'q','Pelattu')}</td><td class="estimateCell">${trip(i,'p','Oma arvio')}${bookmakerFields(i,m)}</td><td><div class="pick" id="pick${i}"></div><div class="pickStatus" id="pickStatus${i}"></div></td><td class="tiny" id="edge${i}"></td></tr>`).join('');
 ids.forEach(paint);combo();el('roundNote').textContent=round.note||'';el('roundNote').hidden=!round.note;el('payoutSnapshot').innerHTML=snapshotView()
}
function bookmakerFields(i,m){return `<div class="bookmaker"><div class="bookTitle">Bookkerin kertoimet</div><div class="trip odds">${abc.map(j=>`<label>${S[j]}<input inputmode="decimal" maxlength="12" aria-label="${i+1}. Bookkerin kerroin ${S[j]}" placeholder="–" value="${esc(m.odds[j])}" oninput="editOdd(${i},${j},this)"></label>`).join('')}</div><input class="bookSource" aria-label="${i+1}. Bookkeri ja lähde" placeholder="Bookkeri / lähde" maxlength="90" value="${esc(m.bookmaker)}" title="${esc(m.bookmaker)}" oninput="round.matches[${i}].bookmaker=this.value"><input class="bookSource" aria-label="${i+1}. Kerrointen tarkistusaika" placeholder="Tarkistusaika" maxlength="90" value="${esc(m.oddsAt)}" title="${esc(m.oddsAt)}" oninput="round.matches[${i}].oddsAt=this.value"></div>`}
function editOdd(i,j,input){round.matches[i].odds[j]=input.value;const invalid=input.value.trim()!==''&&!validBookmakerOdd(input.value);input.classList.toggle('invalid',invalid);input.setAttribute('aria-invalid',String(invalid));input.title=invalid?'Anna desimaalikerroin, joka on yli 1.':''}
function matchingQuotes(snapshot,price){
 const quoted=snapshot?.price;
 return Number.isFinite(quoted)&&quoted>0&&(price===null||Math.abs(price-quoted)<1e-9)&&Array.isArray(snapshot.rows)?snapshot.rows:[]
}
function quotedPay(row){
 const quotes=matchingQuotes(round.payoutSnapshot,currentPlan().price);
 return quotes.reduce((best,r)=>r.row===row&&Number.isFinite(r.pay)&&r.pay>=0&&(!best||r.pay<best.pay)?r:best,null)
}
function snapshotView(){
 const s=round.payoutSnapshot;if(!s||!Array.isArray(s.rows))return '';
 const rows=s.rows.filter(r=>typeof r.row==='string'&&r.row.length===matchCount()&&/^[1X2]+$/.test(r.row)&&Number.isFinite(r.pay)&&r.pay>=0&&Number.isInteger(r.count)&&r.count>=0);
 if(!rows.length)return '';
 return `<div class="snapshot"><h3>Veikkauksen voitto-osuusarviot</h3><p class="sub">Tarkistetut vertailurivit. Tämä taulukko ei ole muodostettu pelirivilista.</p><p class="sub">${esc(s.observedAt||'')} · ${matchCount()} oikein · ${esc(s.priceText||'')} · tarkistettu erikseen, ei livepäivitystä.</p>${table(['Rivi','Täysosuma €','kpl sivulla'],rows.map(r=>`<tr><td class="num">${esc(r.row)}</td><td>${money(r.pay)}</td><td>${r.count}</td></tr>`).join(''))}<p class="sub">Arviot voivat muuttua ennen sulkeutumista. <a href="${esc(/^https:\/\/(?:vedot-icasino\.)?veikkaus\.fi\//.test(s.url||'')?s.url:'https://vedot-icasino.veikkaus.fi/fi/pottivedot/vakio')}" target="_blank" rel="noopener">Tarkistettu kierrossivu</a></p></div>`
}
function renameMatch(i,name){round.matches[i].name=name;round.payoutSnapshot=null;el('payoutSnapshot').innerHTML='';if(round.ref!=null)unlink();dirty()}
function unlink(){round.ref=null;round.name='Muokattu kierros';round.truth=ids.map(()=>'');round.prizes=['','','',''];title()}
function edit(i,t,j,v){round.matches[i][t][j]=v;paint(i);dirty()}
function getTrip(arr){const a=arr.map(num);return a.every(x=>x>0&&x<100)&&Math.abs(sum(a)-100)<1.001?norm(a):null}
function paint(i){
 const a=round.matches[i],p=getTrip(a.p),q=getTrip(a.q),r=el('pick'+i);
 for(let t of ['p','q'])el(t+i).classList.toggle('invalid',!getTrip(a[t])&&a[t].some(x=>x!==''));
 let v=p&&q?p.map((x,j)=>x/q[j]):null;
 const j=v? v.indexOf(Math.max(...v)):0;
 const manual=a.mask!==7;
 r.innerHTML=abc.map(k=>`<button onclick="togglePick(${i},${k})" aria-label="Kohde ${i+1}, merkki ${S[k]}" aria-pressed="${manual&&!!(a.mask&(1<<k))}" title="${manual?(a.mask&(1<<k)?'Valittu · paina poistaaksesi':'Ei valittu · paina lisätäksesi'):'Automaattinen · paina lukitaksesi'}${v?' · p/q '+fmt(v[k],2):''}">${S[k]}</button>`).join('');
 const selected=abc.filter(k=>a.mask&(1<<k));
 el('pickStatus'+i).textContent=manual?(selected.length===1?'Varma: ':'Sallitut: ')+selected.map(k=>S[k]).join(' / '):'Automaattinen · 1 X 2';
 el('edge'+i).innerHTML=v?`<span class="${v[j]>=1.1?'goodTxt':''}">${S[j]} · ${fmt(v[j],3)}</span>`:'–'
}
function combo(){let n=1,c=0;for(let m of round.matches){let v=abc.filter(k=>m.mask&(1<<k)).length;n*=v;c+=v===1}el('combinations').textContent=fmt(n)+(n===1?' yhdistelmä':' yhdistelmää')+' ennen suodatusta';el('nc').textContent=c+' '+(c===1?'varma':'varmaa')}
function togglePick(i,k){const m=round.matches[i];m.mask=m.mask===7?(1<<k):(m.mask^(1<<k))||7;paint(i);combo();dirty();el('pick'+i).children[k].focus({preventScroll:true})}
function masks(mode){if(mode!=='all'&&round.matches.some(m=>!getTrip(m.p)))return err('Täytä ensin omat 1X2-arviot.');round.matches.forEach((m,i)=>{let p=getTrip(m.p);m.mask=mode==='all'?7:sum(abc.slice().sort((a,b)=>p[b]-p[a]).slice(0,mode==='two'?2:1).map(j=>1<<j));paint(i)});combo();dirty()}
el('filters').addEventListener('input',e=>{dirty();if(e.target.id==='order'&&e.target.value==='ev')el('potFields').open=true});
el('budget').oninput=el('qty').oninput=dirty;
el('price').oninput=()=>{
 // A count-only search with no pot or EV filter is independent of price.
 if(out&&out.winFilter.minimum===0&&el('mode').value==='count'&&out.lines[0].pay===null){
  err('');updateCost();
  try{currentPlan()}catch{return}
  for(const line of out.lines){
   const quote=quotedPay(line.s);
   line.win=quote?.pay??null;line.winSource=quote?'Veikkaus':null
  }
  return
 }
 dirty()
};
function parseConfig(){return buildConfig(round,controls(),seed,true)}
function buildConfig(round,settings,seed,interactive=false){
 const matchCount=()=>round.matches.length;
 let p=[],q=[],masks=[],a={p,q,masks,seed,lo:[],hi:[],order:settings.order};
 round.matches.forEach((m,i)=>{
   let x=getTrip(m.p),y=getTrip(m.q);
   if(!x||!y)throw Error('Kohde '+(i+1)+' · Tarkista '+(!y?'peliosuudet':'oma arvio')+'. Anna kolme positiivista prosenttia. Summan tulee olla 99–101.');
   p.push(x);q.push(y);masks.push(m.mask)
 });
 const number=(k,l,def,top=1e15,integer=false)=>{
  if(settings[k].trim()===''&&def!=null)return def;
  let x=num(settings[k]);if(!Number.isFinite(x)||x<0||x>top||(integer&&!Number.isInteger(x)))throw Error('Tarkista '+l+' (0–'+fmt(top)+').');return x
 };
 Object.assign(a,rowPlan(settings));
 a.diff=number('diff','merkkiero',null,matchCount(),true);if(a.diff<1)throw Error('Merkkieron on oltava ainakin 1.');
 for(let k=0;k<4;k++){
   let l=number('lo'+k,labels[k],0,matchCount(),true),h=number('hi'+k,labels[k],matchCount(),matchCount(),true);
   if(l>h)throw Error(labels[k]+' · minimi ylittää maksimin.');a.lo.push(l);a.hi.push(h)
 }
 if(sum(a.lo.slice(0,3))>matchCount()||sum(a.hi.slice(0,3))<matchCount())throw Error('Kotivoittojen, tasapelien ja vierasvoittojen rajat eivät salli kierroksen merkkimäärää.');
 for(let [k,j,title] of [['minValue','maxValue','arvoindeksi'],['fairMin','fairMax','rajakerroin'],['paymin','paymax','voitto-osuus'],['emin','emax','Täysosuman EV']]){
  a[k]=number(k,title,0);a[j]=number(j,title,Infinity);if(a[k]>a[j])throw Error('Tarkista '+title+'. Minimi on maksimia suurempi.')
 }
 a.turn=number('turn','vaihto',0,1e10);a.pot=number('pot','potti',0,1e10);
 if(a.turn||a.pot||a.order==='ev'||['paymin','paymax','emin','emax'].some(k=>settings[k].trim())){
  if(a.price===null)throw Error('Anna rivihinta voitto-osuuden ja täysosuman EV:n arviointiin.');
  if(a.turn<a.price||a.pot<=0){if(interactive)el('potFields').open=true;throw Error('Anna vähintään yhden rivin verran muiden vaihtoa sekä positiivinen täysosumapotti.')}
 }
 a.minWin=number('minWin','vähimmäisvoitto',0);
 a.payoutQuotes=matchingQuotes(round.payoutSnapshot,a.price);
 a.excluded=settings.exclude.toUpperCase().split(/\r?\n/).map(x=>x.replace(/\s+/g,'')).filter(Boolean);
 if(a.excluded.some(x=>x.length!==matchCount()||!/^[1X2]+$/.test(x)))throw Error('Poissuljetulla rivillä tulee olla kierroksen mukainen määrä merkkejä 1, X tai 2.');
 return a
}
function generate(reuse=false){
 if(!reuse)seed=(Date.now()^Math.floor(Math.random()*2**32))>>>0;
 let cfg;try{cfg=parseConfig()}catch(e){err(e.message);return}
 dirty();const runId=token;busy(true);
 const finish=r=>{
  if(token!==runId)return;if(task)task.terminate();task=null;busy(false);
  if(!r.lines.length)return err(r.winFilter.minimum>0?'Ei rajan '+money(r.winFilter.minimum)+' täyttäviä rivejä. '+winFilterSummary(r)+' Lisää muiden rivien arviointiin rivihinta, muiden pelivaihto ja jaettava täysosumapotti tai muuta muita rajauksia.':'Ehdot täyttäviä rivejä ei löytynyt. Väljennä rajauksia tai lisää sallittuja merkkejä.');
  out=r;el('num').textContent=r.lines.length;page=0;subtab=0;sortBy='gen';go(1)
 };
 function fallback(){if(task)task.terminate();task=null;setTimeout(()=>{if(token!==runId)return;try{finish(generator(cfg))}catch(e){err('Laskenta ei onnistunut. '+e.message);busy(false)}},35)}
 try{
 let url=URL.createObjectURL(new Blob(['const run='+generator.toString()+';onmessage=e=>postMessage({done:run(e.data,t=>postMessage({t}))})'],{type:'text/javascript'}));
 task=new Worker(url);URL.revokeObjectURL(url);
 task.onmessage=({data})=>{if(token!==runId)return;if(data.t)busy(true,data.t);else finish(data.done)};
 task.onerror=e=>{e.preventDefault();if(token===runId)fallback()};task.postMessage(cfg)
 }catch(e){fallback()}
}
function winFilterSummary(r){return 'Vähimmäisvoiton seulonta: '+rowText(r.winFilter.below)+' alle rajan, '+rowText(r.winFilter.unknown)+' ilman käyttökelpoista arviota. Luvut koskevat tätä suodatusvaihetta.'}
function lineSummary(){
 const n=out.lines.length,c=rowCost(currentPlan(),n);
 return rowText(n)+(c.total===null?'':' · '+money(c.total))
}
function title(){
 el('heading').textContent=['Hajarivigeneraattori','Hajarivit','Tulostarkistus'][active];
 el('subtitle').textContent=round.name+'   ·   '+(active===0?'Muokkaa prosentteja ja valitse sallitut merkit.':out?lineSummary():'Ei muodostettuja rivejä');
 el('actions').hidden=active!==0
}
function go(n){
 if(n!==0&&!out){flash('Muodosta ensin hajarivit.');return}
 if(n!==0){try{currentPlan()}catch(e){err(e.message);return}}
 active=n;all('#nav button').forEach((b,k)=>b.setAttribute('aria-current',k===n?'true':'false'));['entry','output','results'].forEach((v,i)=>el(v).hidden=n!==i);title();
 if(n===1)drawOutput();if(n===2){gradeAll=false;checkView()}window.scrollTo(0,0)
}


const label=i=>round.matches[i].name||'Kohde '+(i+1),metric=(t,v,d)=>`<div class="stat"><small>${t}</small><b>${v}</b><small>${d}</small></div>`,table=(titles,rows,cls='')=>`<div class="scroll"><table class="${cls}"><thead><tr>${titles.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>`;
const hits=s=>sum(round.truth.map((x,i)=>+(s[i]===x))),played=()=>round.truth.filter(Boolean).length;
function drawOutput(){
 const n=out.lines.length,plan=currentPlan(),{limit}=plan,cost=rowCost(plan,n);
 const priceStat=cost.total===null?metric('Rivejä',fmt(n),'Rivihintaa ei annettu'):metric('Hinta',money(cost.total),fmt(n)+' × '+money(plan.price));
 const unused=cost.unused>0?'Budjetista jäi käyttämättä '+money(cost.unused)+'.':'';
 el('output').innerHTML=`<div class="results">
 ${n<limit?`<div class="notice">Haku tuotti ${n} / ${limit} riviä. ${out.n<limit?'Suodatusten jälkeen jäi liian vähän ehdokkaita.':'Valittu merkkiero rajoitti hakua. Toinen valintajärjestys voi antaa lisää rivejä.'} ${unused}</div>`:unused?'<div class="notice soft">'+unused+'</div>':''}
 ${out.winFilter.minimum>0?`<div class="notice soft">Vähimmäisvoitto ${money(out.winFilter.minimum)} / täysosumarivi. ${winFilterSummary(out)} Arvio ei takaa lopullista voitto-osuutta.</div>`:''}
 <div class="metrics">${priceStat+prizeIndices().map(r=>metric(r===0?matchCount()+' oikein':'Vähintään '+(matchCount()-r)+' oikein',pct(out.coverage[r],r===0?4:2),'Ainakin yksi rivi')).join('')}</div>
 <div class="card"><div class="bar sb"><div><h2>${el('order').selectedOptions[0].textContent}</h2><p class="sub">${fmt(out.raw)} yhdistelmää · ${fmt(out.n)} läpäisi suodattimet · pienin merkkiero ${out.minDist??'–'}</p></div><div class="tools"><button onclick="go(0)">Muokkaa</button><button onclick="again()">Hae uudet rivit</button><button class="strong" onclick="go(2)">Tarkista tulos</button></div></div>
 <div class="bar sb" style="border-top:1px solid #e6edec">
 <div class="choices">${['Rivilista','Merkkijakauma'].map((t,j)=>`<button class="${j===subtab?'selected':''}" onclick="subtab=${j};drawOutput()">${t}</button>`).join('')}</div>
 <div class="tools"><button onclick="copyRows()">Kopioi kaikki</button><button onclick="rowFile(false)">Kaikki TXT</button><button onclick="rowFile(true)">Kaikki CSV</button><button onclick="print()">Tulosta</button></div></div>
 <div id="list"></div></div>${snapshotView()}
 <p class="mini">Todennäköisyydet perustuvat omiin 1X2-arvioihin ja otteluiden riippumattomuuteen. Päällekkäiset tulokset on laskettu vain kerran. Indeksi kuvaa suhteellista suosiota. ${out.lines[0].pay==null?'Laskennallinen osinko ja täysosuman EV edellyttävät rivihintaa sekä vaihto- ja pottiarvioita. Veikkausarvio näkyy erikseen vain tarkistetuille riveille; sen aikaleima ja rivihinta ovat alla.':'Voitto-osuus on suuntaa antava. Täysosuman EV ei sisällä alempien voittoluokkien palkintoja.'}</p>
 <div class="tools"><button onclick="excludeCurrent()">Sulje nämä rivit pois seuraavasta hausta</button><button onclick="save()">Tallenna kierros</button></div></div>`;
 showList()
}
function again(){if(el('order').value!=='random'){el('dialog').innerHTML=`<h2>Arvo uudet rivit?</h2><p>Nykyisillä asetuksilla haku toistaisi samat rivit. Uusi arvonta vaihtaa valintatavan satunnaiseksi ja pitää suodattimet voimassa. Tallenna nykyiset rivit ensin, jos haluat säilyttää ne.</p><div class="dialogend"><button onclick="closeDlg()">Peruuta</button><button class="strong" onclick="closeDlg();el('order').value='random';go(0);generate()">Arvo uudelleen</button></div>`;el('dialog').showModal()}else{go(0);generate()}}
function excludeCurrent(){const l=el('exclude');l.value=[...new Set((l.value+'\n'+plain()).trim().split('\n'))].join('\n');l.closest('details').open=true;go(0);dirty();flash('Rivit lisättiin poissuljettuihin.')}
function showList(){
 const n=out.lines.length;
 if(subtab===1){
 el('list').innerHTML=table(['#','Ottelu','1','X','2','Jakauma','Pelattu %','Oma arvio %'],out.freq.map((f,i)=>{
 const values=t=>getTrip(round.matches[i][t]).map(v=>fmt(v*100,1)).join(' / ');
 return `<tr><td>${i+1}</td><td class="left">${esc(label(i))}</td>${f.map((y,j)=>`<td><b>${y}</b> <span class="mini">(${pct(y/n,0)})</span></td>`).join('')}<td><div class="stripe">${f.map(y=>`<i style="width:${y/n*100}%"></i>`).join('')}</div></td><td>${values('q')}</td><td>${values('p')}</td></tr>`}).join(''))+`<div class="bar mini">Jakauma esittää merkkien 1, X ja 2 määrät tässä järjestyksessä. Sallittu merkki voi jäädä ilman rivejä.</div>`;return}
 const a=out.lines.map((l,i)=>({...l,i})),b=played(),pages=Math.ceil(n/100);
 if(sortBy!=='gen')a.sort((x,y)=>sortBy==='hit'?hits(y.s)-hits(x.s):y[sortBy]-x[sortBy]);
 const visibleRows=a.slice(page*100,(page+1)*100);
 let lines=visibleRows.map(l=>`<tr><td class="selectCell"><label><input type="checkbox" class="rowChoice" data-index="${l.i}" aria-label="Valitse rivi ${l.i+1}" onchange="chooseRow(this)" ${selectedRows.has(l.i)?'checked':''}><span>${l.i+1}</span></label></td>${[...l.s].map((x,i)=>`<td class="tick ${round.truth[i]?(x===round.truth[i]?'okcell':'miss'):''}" title="${esc(label(i))}">${x}</td>`).join('')}<td>${pct(l.prob,6)}</td><td>${fmt(1/l.prob)}</td><td>${fmt(l.v,3)}</td><td>${l.pay==null?'–':money(l.pay)}</td><td title="${esc(round.payoutSnapshot?.observedAt||'')}">${quotedPay(l.s)?money(quotedPay(l.s).pay):'–'}</td><td>${l.win==null?'–':money(l.win)+'<br><small>'+l.winSource+'</small>'}</td><td>${l.ev==null?'–':fmt(l.ev,3)}</td><td>${b?hits(l.s)+' / '+b:'–'}</td></tr>`).join('');
 el('list').innerHTML=transferBar(pages)+`<div class="bar sb" style="padding-top:2px"><div class="flex mini">Järjestä <select aria-label="Rivien järjestys" id="sort" onchange="sortBy=this.value;page=0;showList()">${[['gen','Hakujärjestys'],['prob','Todennäköisyys'],['v','Arvoindeksi'],['ev','Täysosuman EV'],['hit','Osumat']].map(([k,t])=>`<option value="${k}" ${k===sortBy?'selected':''}>${t}</option>`).join('')}</select></div>${pages>1?`<div class="tools"><button onclick="page--;showList()" ${page?'':'disabled'}>Edellinen</button>${page+1} / ${pages}<button onclick="page++;showList()" ${page+1<pages?'':'disabled'}>Seuraava</button></div>`:`<span class="mini">${n===1?'1 rivi':fmt(n)+' erilaista riviä'}</span>`}</div>`+table(['Rivi',...ids.map(i=>i+1),'P('+matchCount()+')','Rajakerroin','Indeksi','Osinko '+matchCount()+' (malli)','Veikkausarvio €','Seulonnan arvio €','EV '+matchCount(),'Oikein'],lines,'betrow')+(pages>1?'<div class="bar mini">Tulostus koskee näkyvää sivua. Veikkauksen pelitiedosto sisältää valintasi kaikilta sivuilta.</div>':'')
 updateSelection()
}
let gradeAll=false;
function checkView(){
 const subset=selectedRows.size>0&&selectedRows.size<out.lines.length;
 const scope=subset?`<label class="tools">Tarkista <select id="gradeScope" onchange="gradeAll=this.value==='all';grade()"><option value="selected">Valitut rivit (${fmt(selectedRows.size)})</option><option value="all" ${gradeAll?'selected':''}>Koko haku (${fmt(out.lines.length)})</option></select></label>`:'';
 el('results').innerHTML=`<div class="results"><div class="card bar sb"><div class="tools">${scope}<button onclick="go(1)">Näytä rivit</button>${round.ref!=null&&Array.from(data[round.ref].truth||[]).some(Boolean)?'<button class="strong" onclick="reveal()">Täytä esimerkin tulos</button>':''}<button onclick="clearScores()">Tyhjennä tulokset</button></div><div class="tools"><input type="text" placeholder="Oikea rivi, ${matchCount()} merkkiä" aria-label="Oikea rivi" id="real" style="max-width:215px" value="${round.truth.map(x=>x||'-').join('')}"><button onclick="setTruth()">Käytä riviä</button></div></div>
 <div class="checkgrid"><div class="card"><div class="bar"><h2>Oikeat merkit</h2><p class="sub">Napauta merkkiä uudelleen, jos tulos on vielä avoin.</p></div>
 ${table(['#','Ottelu','Tulos'],ids.map(i=>`<tr><td>${i+1}</td><td class="left">${esc(label(i))}</td><td><div class="pick">${abc.map(j=>`<button class="result" aria-pressed="${round.truth[i]===S[j]}" onclick="score(${i},${j})">${S[j]}</button>`).join('')}</div></td></tr>`).join(''))}</div>
 <div class="results"><div id="checkSummary" class="card pad"></div><div class="card pad"><h2>Voitonjako</h2><p class="sub">Anna julkaistu euromäärä yhtä voittoriviä kohti. Jätä tuntematon osinko tyhjäksi.</p><div id="payouts">${prizeIndices().map(i=>`<label>${prizeFloor()+i} oikein <input inputmode="decimal" placeholder="–" value="${esc(round.prizes[i])}" oninput="round.prizes[${i}]=this.value;grade()"> €</label>`).join('')}</div><div id="profit"></div></div><div class="tools"><button onclick="save()">Tallenna tuloksineen</button><button onclick="rowFile(true)">Lataa koko haku CSV:nä</button></div></div></div></div>`;grade()
}
function score(i,j){round.truth[i]=round.truth[i]===S[j]?'':S[j];checkView()}
function reveal(){let a=data[round.ref];round.truth=[...a.truth];round.prizes=a.pay.map(x=>x==null?'':dec(x));if(a.pay[3]===0)round.prizes[3]='';checkView();flash('Esimerkin tulokset täytetty.')}
function clearScores(){round.truth=ids.map(()=>'');round.prizes=['','','',''];checkView()}
function setTruth(){let v=el('real').value.toUpperCase().replace(/\s/g,'');if(v.length!==matchCount()||!/^[12X-]+$/.test(v))return flash('Anna '+matchCount()+' merkkiä. Avoin kohde merkitään viivalla.');round.truth=[...v].map(x=>x==='-'?'':x);checkView()}
function grade(){
 const selected=!gradeAll&&selectedRows.size>0&&selectedRows.size<out.lines.length;
 const lines=selected?out.lines.filter((_,i)=>selectedRows.has(i)):out.lines;
 const m=played(),K=matchCount(),count=Array(K+1).fill(0);for(let r of lines)count[hits(r.s)]++;
 let best=count.findLastIndex(x=>x>0),live=sum(count.slice(Math.max(0,prizeFloor()-(K-m)))),paid=0,known=true;
 el('checkSummary').innerHTML=`<div class="sb"><h2>${m===K?'Lopputulos':'Tämänhetkinen tilanne'}</h2><span class="tag">${m} / ${K}</span></div><p class="sub">${selected?'Valitut rivit':'Koko haku'} · ${rowText(lines.length)} · Hinta perustuu syöttämääsi rivihintaan.</p><p style="font-size:23px;margin:10px 0"><b>${best} oikein</b> · paras rivi</p><p class="sub">${m===K?'Vähintään '+prizeFloor()+' oikein sai '+live+' riviä.':'Parhaimmillaan vielä '+(best+K-m)+' oikein. Vähintään '+prizeFloor()+' osumaan voi yltää '+live+' riviä.'}</p>${table(['Oikein nyt','Rivejä','Osuus'],seq(K+1).reverse().filter(k=>count[k]||(m===K&&k>=prizeFloor())).map(k=>`<tr><td>${k}</td><td>${count[k]}</td><td>${pct(count[k]/lines.length)}</td></tr>`).join(''))}`;
 round.prizes.forEach((v,i)=>{if(prizeFloor()+i<=K&&count[prizeFloor()+i]){const n=num(v);if(!isFinite(n)||n<0)known=false;else paid+=n*count[prizeFloor()+i]}});
 const {total}=rowCost(currentPlan(),lines.length),summary=settlement(total,paid);
 const info=m<K?'Nettotulos lasketaan kaikkien otteluiden ratkettua.':!known?'Täytä osingot niille luokille, joissa on osumia.':
  !summary?'Palautus '+money(paid)+'<br>Anna rivihinta Kohteet-välilehdellä, jos haluat nähdä nettotuloksen ja ROI:n.':
  'Palautus '+money(paid)+' · Hinta '+money(total)+'<br><b>Nettotulos '+money(summary.net)+' · ROI '+pct(summary.roi)+'</b>';
 el('profit').innerHTML='<div class="notice soft" style="margin:14px 0 0">'+info+'</div>'
}
function dl(name,t,mime='text/plain'){const a=document.createElement('a'),u=URL.createObjectURL(new Blob([t],{type:mime}));a.download=name;a.href=u;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3500)}
function plain(){return out.lines.map(r=>r.s).join('\n')}
async function copyRows(){try{await navigator.clipboard.writeText(plain());flash('Kaikki rivit kopioitu.')}catch{popup('Kopioi hajarivit','<textarea id="copy" rows="12" readonly>'+plain()+'</textarea>');el('copy').select()}}
function rowFile(csv){
 if(!csv)return dl('Vakio'+matchCount()+'_rivit.txt',plain()+'\n');
 const rows=[['Rivi',...ids.map(i=>i+1),'P'+matchCount()+' (%)','Rajakerroin','Indeksi','Voitto-osuus '+matchCount()+' malli (€)','Veikkausarvio (€)','Tarkistusaika','Seulonnan arvio (€)','Arvion lähde','Vähimmäisvoitto (€)','EV'+matchCount(),'Oikein','Ratkennut'],...out.lines.map((l,k)=>[k+1,...l.s,dec(+(l.prob*100).toPrecision(10)),dec(+(1/l.prob).toFixed(3)),dec(+l.v.toPrecision(6)),l.pay==null?'':dec(+l.pay.toFixed(2)),quotedPay(l.s)?dec(quotedPay(l.s).pay):'',quotedPay(l.s)?round.payoutSnapshot.observedAt:'',l.win==null?'':dec(+l.win.toFixed(2)),l.winSource||'',dec(out.winFilter.minimum),l.ev==null?'':dec(+l.ev.toPrecision(6)),played()?hits(l.s):'',played()])];
 dl('Vakio'+matchCount()+'_rivit.csv','\ufeff'+rows.map(row=>row.join(';')).join('\r\n'),'text/csv;charset=utf-8')
}


function save(){
 if(out){try{currentPlan()}catch(e){err(e.message);return}}
 const a={version:8,round,settings:controls(),seed,selected:out?[...selectedRows]:[],lines:out?out.lines.map(l=>l.s):null};dl('VAKIO'+matchCount()+'_'+round.name.replace(/[^0-9A-Za-zäöÄÖ]+/g,'_').slice(0,55)+'.json',JSON.stringify(a,null,2),'application/json');flash('Kierrostiedosto tallennettu ladattavaksi.')
}
async function openSaved(file){
 if(!file.files[0])return;
 try{
  if(file.files[0].size>2500000)throw Error('big');
  let a=JSON.parse(await file.files[0].text()),r=a.round;
  const old=a.version===3;
  if([3,4,5].includes(a.version)){a.settings={...a.settings,minWin:'0'};if(r.payoutSnapshot?.priceText==='0,10 € / rivi')r.payoutSnapshot.price=0.1;}
  if(old)a.settings={...a.settings,mode:'count',price:'',qty:''};
  if((!old&&![4,5,6,7,8].includes(a.version))||!['count','budget'].includes(a.settings.mode)||!Array.isArray(r.matches)||![12,13,14].includes(r.matches.length)||!r.matches.every(m=>typeof m.name==='string'&&Number.isInteger(m.mask)&&m.mask>=1&&m.mask<=7&&[m.q,m.p].every(t=>Array.isArray(t)&&t.length===3&&t.every(v=>typeof v==='string')))||!Array.isArray(r.truth)||r.truth.length!==r.matches.length||r.truth.some(x=>!['','1','X','2'].includes(x))||!Array.isArray(r.prizes)||r.prizes.length!==4||r.prizes.some(x=>typeof x!=='string')||typeof r.name!=='string'||(r.ref!=null&&(!Number.isInteger(r.ref)||!data[r.ref]))||!Object.keys(base).every(k=>typeof a.settings[k]==='string')||!Array.from(el('order').options).some(o=>o.value===a.settings.order))throw Error('format');
  if(a.version===8&&!validSelection(a.selected,a.lines?.length||0))throw Error('selected');
  if(a.lines&&(!Array.isArray(a.lines)||a.lines.length>MAX_ROWS||a.lines.some(s=>typeof s!=='string'||s.length!==r.matches.length||!/^[1X2]+$/.test(s))||new Set(a.lines).size!==a.lines.length))throw Error('lines');
  if(old){
   const keep=await legacyChoice();if(keep===null)return;
   a.settings=legacySettings(a.settings,a.lines,keep)
  }
  // Validate the entire incoming result before changing any current controls.
  if(r.ref!=null&&data[r.ref].matches.length!==r.matches.length)throw Error('round');
  if(r.payoutSnapshot?.rows&&(!Array.isArray(r.payoutSnapshot.rows)||r.payoutSnapshot.rows.some(v=>!v||typeof v!=='object')))throw Error('quotes');
  const fields=roundFields(r,a.settings),nextSeed=a.seed>>>0;
  let restored=null;
  if(a.lines?.length){
   const cfg=buildConfig(r,fields,nextSeed);if(a.lines.length>cfg.limit)throw Error('budget');
   restored=generator(cfg,()=>{},a.lines);
   if(restored.lines.length!==a.lines.length)throw Error('constraints');
  }
  setRound(r,fields);seed=nextSeed;
  if(restored){
   out=restored;if(a.version===8)for(const i of a.selected)selectedRows.add(i);el('num').textContent=out.lines.length;page=subtab=0;sortBy='gen';go(1)
  }flash('Kierros avattu.')
 }catch{flash('Tiedostoa ei voitu avata. Käytä generaattorin tallentamaa JSON-kierrosta.')}finally{file.value=''}
}
function legacyChoice(){
 return new Promise(resolve=>{
  const dlg=el('dialog');
  dlg.returnValue='';
  dlg.addEventListener('close',()=>resolve(dlg.returnValue==='price'?true:dlg.returnValue==='count'?false:null),{once:true});
  popup('Vanha kierrostiedosto','<p>Versio 0.3 laski kaikki rivit hinnalla 0,25 €. Voit palauttaa vanhan laskennan tai avata tallennetut rivit lukumäärän mukaan ilman hintaa. Jälkimmäinen valinta tyhjentää vaihdon, potin ja niihin liittyvät rajat.</p><div class="tools"><button onclick="this.closest(&quot;dialog&quot;).close(&quot;price&quot;)">Käytä vanhaa hintaa</button><button class="strong" onclick="this.closest(&quot;dialog&quot;).close(&quot;count&quot;)">Avaa ilman hintaa</button></div>')
 })
}
function offline(){
 const a=document.createElement('a');a.href=location.protocol==='file:'?location.href:'./VAKIO_13_Hajarivit.html';a.download='VAKIO_13_Hajarivit.html';document.body.appendChild(a);a.click();a.remove();flash('Tallenna omat kierrokset erikseen Tallenna-painikkeella.')
}
function popup(t,b,ok='',fun=''){
 let m=el('dialog');m.innerHTML=`<div class="sb"><h2>${t}</h2><button class="link" aria-label="Sulje" onclick="closeDlg()">Sulje</button></div>${b}<div id="modalErr" class="warnTxt" role="alert"></div>${ok?`<div class="dialogend"><button onclick="closeDlg()">Peruuta</button><button class="strong" onclick="${fun}">${ok}</button></div>`:''}`;m.showModal()
}
function closeDlg(){el('dialog').close()}
function modal(t){
 if(t==='help')return popup('Hajarivien pikaohje',`<div class="info"><h3>1. Täytä kohteet</h3><p>Tuo 12, 13 tai 14 ottelua Excelistä tai muokkaa esimerkkiä. Pelattu tarkoittaa muiden pelaajien 1X2-jakaumaa. Oma arvio on ennusteesi samoille merkeille. Käytä positiivisia lukuja. Summat 99–101 % suhteutetaan sataan. Puuttuvaa arviota ei korvata peliosuudella.</p>
 <p>Bookkerin desimaalikertoimet näkyvät oman arvion alla. Niiden muokkaaminen ei muuta omaa arviota eikä p/q-laskentaa. Syötä myös bookkeri ja tarkistusaika. Kertoimia voi tuoda erillisinä oman arvion rinnalle tai käyttää tuontitapaa, joka muuntaa kertoimet marginaalittomiksi prosenteiksi. Kerroinlukemat ja tuontiaikaiset voitto-osuudet ovat tallennettuja havaintoja, eivät automaattisesti päivittyviä livearvoja.</p><h3>2. Valitse sallitut merkit</h3><p>Ilman käsin tehtyä valintaa kaikki kolme merkkiä ovat valkoisia ja generaattori saa valita niistä. Ensimmäinen painallus lukitsee yhden merkin vihreäksi: se on varma kaikilla riveillä. Voit lisätä toisen merkin painamalla sitä. Vain vihreät merkit ovat silloin sallittuja. Viimeisen vihreän merkin poistaminen tai kaikkien kolmen valitseminen palauttaa automaattisen valinnan. Vapauta valinnat palauttaa kaikki ottelut automaattisiksi. Paras p/q näyttää kaikkien kolmen merkin suurimman suhteen, myös rajauksen ulkopuolelta.</p>
 <h3>3. Säädä haku</h3><p>Valitse Rivimäärä ja syötä haluamasi määrä kokonaislukuna. Voit jättää rivihinnan tyhjäksi. Voit lisätä sen myöhemmin Kohteet-välilehdellä ilman uutta hakua, jos et käytä voitto-osuus- tai EV-laskentaa.</p>
 <p>Valitse Budjetti ja syötä sekä käytettävä summa että yhden rivin hinta euroina. Käytä enintään kahta desimaalia. Budjettiin mahtuvat kokonaiset rivit lasketaan sentteinä. Näet toteutuneen hinnan ja mahdollisen ylijäämän haun jälkeen. Kummallakin tavalla voi muodostaa enintään 4 000 erilaista riviä yhdellä haulla.</p><p> Merkkiero kertoo, monessako kohteessa jokaisen riviparin on erottava. Suosikki on suurimman oman arvion merkki, tasatilanteessa järjestyksessä 1, X, 2. Rajat koskevat yksittäistä riviä.</p>
 <p>Todennäköisyys P on valittujen arvioiden tulo ja Q kansan osuuksien tulo. Indeksi P/Q arvioi alipelattavuutta. Tasapaino käyttää painoa P × √(P/Q). Hajautus valitsee 1 100 korkeimman tasapainopainon ehdokkaasta enintään 64 riviä, jotka kasvattavat vähintään ${prizeFloor()} osuman yhteenlaskettua peittoa vaiheittain. Loppuosa täytetään tasapainojärjestyksessä. Valinta on likimääräinen ja voi jäädä vajaaksi. Satunnaisotannan voi uusia. Samoja rivejä voi esiintyä eri hauissa, ellei niitä suljeta pois.</p>
 <p>Vähimmäisvoitto on muokattava euroarvo täysosuman brutto-osuudelle yhtä riviä kohti. Panosta ei vähennetä eikä alavoittoja lasketa mukaan. Raja 5 000 € hyväksyy myös täsmälleen 5 000 €:n arvion. Raja käyttää saman rivihinnan tarkistettua Veikkaus-arviota ensisijaisesti, muuten vaihdosta ja potista laskettua arviota. Jos rivihintaa ei ole annettu, Veikkaus-arvio koskee lähteessä ilmoitettua hintaa. Muulla rivihinnalla vanha Veikkaus-arvio ei kelpaa seulontaan. Rajan alle jäävät ja arviottomat rivit hylätään. Ei rajaa poistaa tämän suodattimen. Lopullinen voitto-osuus voi muuttua. Asetus tallentuu kierrostiedostoon; vanhat kierrokset avataan ilman uutta rajaa.</p>
 <h3>4. Tulkitse luvut</h3><p>Rivistön osumaprosenteissa kukin mahdollinen tulos lasketaan vain kerran. Ottelut oletetaan riippumattomiksi. Täysosumarivit ovat keskenään erillisiä.</p>
 <p>Täysosuman EV on vain täysosuman arvioitu bruttopalautus suhteessa rivihintaan. Laskenta käyttää muille samaa rivihintaa kuin omille riveille. Jos muiden rivimäärä on N = muiden vaihto / rivihinta pyöristettynä lähimpään kokonaislukuun ja jaettava potti A, oletus muiden itsenäisistä riveistä antaa osinkoarvion A × [1 − (1 − Q)ᴺ⁺¹] / [(N + 1) × Q]. Täysosuman EV = P × osinko / rivihinta. Järjestelmäpelaaminen ja pelaajien merkkiriippuvuudet voivat vääristää arviota. Takuupottia ainoalle voittajalle ei voi syöttää suoraan jaettavana pottina. Alavoitot ja erityissäännöt eivät sisälly arvioon.</p>
 <h3>5. Siirrä valitut rivit Veikkaukseen</h3><p>Rastita rivit Hajarivit-välilehdellä tai valitse kaikki. Paina <b>Vie Veikkaukseen</b>. Valinnat säilyvät sivua ja järjestystä vaihtaessa sekä kierroksen tallennuksessa. Uusi haku tyhjentää valinnat. Jos valitset osan riveistä, Tulostarkistus laskee ensin niiden hinnan ja tuloksen. Voit vaihtaa tarkistukseen koko haun. Valinta ei osoita, mitkä rivit on pelattu. Yleiset kopiointi-, TXT- ja CSV-painikkeet koskevat koko listaa.</p>
 <p>Voit liittää Veikkauksen kierroslinkin, jolloin Pelitiedosto avautuu suoraan. Muuten valitse oikea Vakio ja sen Pelitiedosto-välilehti itse. Kirjaudu Veikkauksessa ja valitse ladattu TXT. Tarkista ottelujärjestys, rivimäärä ja vähimmäispanoksella laskettu hinta ennen hyväksymistä. Tarkista lopuksi hyväksytyt rivit omista peleistä.</p>
 <p>Yksityisessä verkkoversiossa voit myös käyttää <b>Vakio-siirto</b>-selainlaajennusta. Se hakee avoimet kierrokset ja välittää valitut rivit Veikkauksen välilehdelle. ${addonInstructions()}</p>
 <h3>6. Säilytä rivit ja tarkista</h3><p>Tallenna kierros JSON-tiedostoksi ennen kuin vaihdat tietoja tai suljet selaimen. Avaa palauttaa tallentamasi rivit. TXT ja CSV ovat yleisiä vientimuotoja. Tarkista tulokset syöttämällä oikeat merkit ja voitto-osuudet. Esimerkkitulokset ovat erillään rivihausta.</p><p>Esimerkit perustuvat VAKIO 0.2:n arkistoon. 26.12. ennakkorivi käyttää aiemmin kirjattuja prosentteja. Vanhojen kierrosten sulkemishetken tiedot käyttävät <a href="https://vetokone.com/vakio/lauantaivakio-1-2026-12-26" target="_blank" rel="noopener">Vetokoneen arkistoa</a>. 29.12.2026 kierroksen prosentit ja kertoimet ovat Veikkauksen sivuilta; oma arvio yhdistää 80 % marginaalittomia kertoimia ja 20 % projektin maalimallia. Päiväkohtainen lähde ja tarkistusaika ovat kierroksen huomautuksessa. Suodattimien esikuvana on <a href="https://annabet.com/vakio/" target="_blank" rel="noopener">AnnaBetin Vakiorobotti</a>. Tämä itsenäinen toteutus ei käytä pelitiliä, hae liveprosentteja tai jätä pelejä.</p></div>`);
 if(t==='example')return popup('Avaa esimerkkikierros',`<p>Esimerkin avaaminen korvaa nykyiset syötteet ja rivit. Tallenna ne ensin tarvittaessa.</p><select class="full" id="sample">${data.map((d,i)=>`<option value="${i}">${esc(d.name||(d.d==='26.12. • ennakko'?'26.12.2026 · Alkuperäiset ennakkoarviot':d.d.split('-').reverse().join('.')+' · Sulkemishetki'))}</option>`).reverse().join('')}</select><p class="mini">Oikea rivi on saatavilla tulostarkistuksessa vasta rivien muodostamisen jälkeen.</p>`,'Avaa esimerkki','loadRound(+el(\'sample\').value);closeDlg()');
 if(t==='new')return popup('Uusi kierros',`<p>Nykyiset syötteet ja rivit korvataan. Tallenna ne ensin tarvittaessa.</p><label>Kierroksen nimi<input class="full" id="newName" maxlength="70" placeholder="Esim. Lauantaivakio 2.1.2027"></label><label>Kohteita<select id="newCount" class="full"><option>14</option><option>13</option><option>12</option></select></label>`,'Aloita tyhjästä','createBlank()');
 popup('Tuo ottelut',`<p>Liitä 12, 13 tai 14 ottelua ilman otsikkoa. Erotin on sarkain tai puolipiste. Käytä desimaalipilkkua tai -pistettä. Tiedot korvaavat nykyisen kierroksen.</p><label>Kierroksen nimi<input class="full" maxlength="70" id="newName" placeholder="Oma kierros"></label><label>Tuonnin sisältö<select class="full" id="type"><option value="pct">Omat 1X2-prosentit</option><option value="odds">Bookkerikertoimet 1X2 → oma arvio</option><option value="both">Oma arvio + bookkerikertoimet</option></select></label>
 <p class="mini">Ottelu ; pelattu 1 ; X ; 2 ; oma 1 ; X ; 2<br>Esim. Koti – Vieras;48;27;25;42;27;31</p>
 <textarea id="bulk" rows="10" wrap="off" placeholder="Liitä Excelistä tähän" aria-label="Taulukkotiedot"></textarea><div class="tools"><button class="link" onclick="insertNow()">Käytä nykyisiä lukuja pohjana</button></div><p class="mini">Oma arvio + bookkerikertoimet: lisää oman arvion perään kerroin 1 ; X ; 2 ja halutessasi bookkeri ; tarkistusaika (10–12 saraketta). Kerrointen muunnos omaksi arvioksi tapahtuu vain valitsemalla sitä tarkoittava tuontitapa. Muissa tuontitavoissa joukkueet voi jakaa kahteen ensimmäiseen sarakkeeseen.</p>`,'Tuo kohteet','importNow()')
}
function fresh(matches,fields){setRound({name:el('newName').value.trim()||'Oma kierros',matches,ref:null,truth:matches.map(()=>''),prizes:['','','','']},fields);closeDlg()}
function createBlank(){fresh(seq(+el('newCount').value).map(()=>({name:'',q:['','',''],p:['','',''],mask:7})),base)}
function insertNow(){el('type').value='both';el('bulk').value=round.matches.map((m,i)=>[label(i),...m.q,...m.p,...m.odds,m.bookmaker,m.oddsAt].join(';')).join('\n')}
function importNow(){try{fresh(parseMatchRows(el('bulk').value,el('type').value))}catch(e){el('modalErr').textContent=e.message}}
loadRound(data.length-1);
