const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const {playFile,validSelection,fileTarget,compareMatches,vakioBase}=Function(read('pricing.js')+'\n'+read('transfer.js')+'\nreturn {playFile,validSelection,fileTarget,compareMatches,vakioBase}')();
for(const width of [12,13,14]){
 const lines=Array.from({length:4000},(_,i)=>({s:i.toString(3).replaceAll('0','X').padStart(width,'X')}));
 const txt=playFile(lines,new Set([101,3999,0]),width);
 assert.equal(txt,[lines[0].s,lines[101].s,lines[3999].s,''].join('\n'));
 assert.equal(Buffer.byteLength(playFile(lines,new Set(lines.keys()),width)),4000*(width+1));
 assert.throws(()=>playFile(lines,new Set(),width));
 assert.throws(()=>playFile(lines,new Set([4000]),width));
 assert.throws(()=>playFile([lines[0],lines[0]],new Set([0,1]),width));
 for(const s of ['1','a'.repeat(width),'X'.repeat(width-1)+'\n','2'.repeat(width+1)]){
  assert.throws(()=>playFile([{s}],new Set([0]),width))
 }
}
for(const v of [[-1],[0,0],[3],[0.2],['0'],null])assert(!validSelection(v,3));
assert.equal(fileTarget('   '),vakioBase);
const url=vakioBase+'/a_100587';
for(const end of ['','/','/jarjestelma','/hajarivi','/pelitiedosto?x=3#abc']){
 assert.equal(fileTarget(url+end),url+'/pelitiedosto')
}
for(const v of [url.replace('https','http'),url.replace('.fi/','.fi.bad.invalid/'),url.replace('//','//anonymous@'),
 'javascript:alert(1)',vakioBase+'/a_001',vakioBase+'/a_1/aa/bb','1',''])if(v)assert.throws(()=>fileTarget(v));
assert(compareMatches(['Koti – Vieras'],['KOTI-vieras']).exact);
assert(compareMatches(['A','B'],['B','A']).reordered);
assert(!compareMatches(['A','B'],['B','A']).exact);
assert(!compareMatches(['',''],['AB','CD']).exact);
const manifest=JSON.parse(read('extension/manifest.json'));
assert.deepEqual(manifest.permissions,['storage','alarms']);
for(const file of manifest.content_scripts.flatMap(s=>s.js))new Function(read('extension/'+file));
let listener,opened,requestCount=0;
const session={},listen={addListener(){}};
const chrome={
 runtime:{id:'test',onMessage:{addListener(fn){listener=fn}}},
 tabs:{onRemoved:listen,create:async()=>({id:42}),update:async(id,options)=>{opened=options.url}},
 storage:{session:{get:async k=>({[k]:session[k]}),set:async obj=>Object.assign(session,obj),remove:async k=>{delete session[k]}}},
 alarms:{onAlarm:listen,create(){},clear:async()=>{}}
};
const live={gameName:'SPORT',id:100587,listIndex:'1',name:'Testi',closeTime:Date.now()+900000,openTime:Date.now()-1,
 gameRuleSet:{basePrice:25},rows:Array.from({length:13},(_,i)=>({outcome:{home:{name:'Home'+i},away:{name:'Away'+i}}}))};
const fetch=async(endpoint,options)=>{
 assert.equal(endpoint,'https://www.veikkaus.fi/api/sport-open-games/v1/games/SPORT/draws');
 assert.equal(options.credentials,'omit');assert(!options.body&&!options.method);
 requestCount++;
 return {ok:true,json:async()=>[live,{...live,id:1,closeTime:1},{...live,id:2,rows:live.rows.slice(3)}]}
};
vm.runInNewContext(read('extension/background.js'),{chrome,fetch,URL,AbortController,setTimeout,clearTimeout});
const talk=(url,msg,id=1)=>new Promise(resolve=>listener(msg,{tab:{id},url,id:'test',frameId:0},resolve));
(async()=>{
 const origin='https://vakio13-hajarivit-26.kroger-janne.chatgpt.site';
 const {draws}=await talk(origin,{type:'draws'});assert.equal(draws.length,1);
 const draw=draws[0],text='X111111111112\n2X21111111112\n';
 const send=(draft,from=origin)=>talk(from,{type:'send',draft});
 assert.equal(await send({draw,text},'https://example.com'),null);
 for(const bad of ['',text+text,'X\n',text.slice(0,-1)])assert.equal(await send({draw,text:bad}),null);
 assert.equal(await send({draw:{...draw,unit:10},text}),null);
 assert.equal(await send({draw:{...draw,matches:[...draw.matches].reverse()},text}),null);
 assert.equal(opened,undefined);
 assert((await send({draw,text})).ok);
 assert.equal(opened,url+'/pelitiedosto');
 assert.equal(await talk(opened,{type:'take'},41),null);
 assert.equal(await talk(opened.replace('100587','999'),{type:'take'},42),null);
 const preview=await talk(opened,{type:'preview'},42);
 assert.equal(preview.count,2);assert.equal(preview.text,undefined);
 const attempts=await Promise.all([1,2].map(()=>talk(opened,{type:'take'},42)));
 assert.equal(attempts.filter(Boolean).length,1);assert.equal(attempts.find(Boolean).text,text);
 assert.equal(await talk(opened,{type:'take'},42),null);
 await send({draw,text});session['vakio-42'].until=0;
 assert.equal(await talk(opened,{type:'take'},42),null);assert.equal(Object.keys(session).length,0);
 assert(requestCount>0);
 console.log('PASS: selected files, 4000 rows, names, URL validation, public draws, one-time tab-scoped transfer, expiry')
})().catch(error=>{console.error(error);process.exitCode=1});
