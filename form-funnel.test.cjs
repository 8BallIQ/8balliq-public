const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function mockVisit(tag,consent){
 const handlers={},nodes={},sent=[],storage=new Map();
 const node=id=>nodes[id]??={setAttribute(){},focus(){},querySelector:node,addEventListener(){},append(){},showModal(){this.open=true}};
 const store={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)};
 if(consent)store.setItem('8biq.analytics.v1',JSON.stringify({value:consent,until:Date.now()+50000}));
 const window={addEventListener:(k,f)=>(handlers[k]??=[]).push(f),dispatchEvent:e=>handlers[e.type]?.forEach(f=>f(e))};
 const ctx={window,crypto:require('node:crypto'),localStorage:store,sessionStorage:store,location:{origin:'https://8balliq.com',pathname:'/join',search:'?utm_content='+tag,reload(){}},document:{getElementById:node,head:{appendChild(){}},body:{append(){}},createElement:x=>node(x==='dialog'?'launch':x),cookie:'',querySelectorAll:()=>[]},URL,URLSearchParams,Event,Option:class{},setTimeout:()=>1,clearTimeout(){},fetch:async(path,opts)=>{if(path.endsWith('funnel'))sent.push(JSON.parse(opts.body));return {ok:false}}};
 for(const p of ['consent.js','join.js'])vm.runInNewContext(fs.readFileSync(p,'utf8'),ctx)
 return {window,node,sent,storage,emit:type=>window.dispatchEvent({type})};
}
test('no tracking before consent, on decline or after withdrawal',()=>{
 for(const choice of [null,'no']){
 const {window,node,sent,emit,storage}=mockVisit('ad01_getting_better',choice);
 emit('launch-list-start'); assert.equal(sent.length,0);assert.equal(window.launchFormToken(),undefined);
 node('accept').onclick();assert.equal(sent.length,1);
 node('decline').onclick();emit('launch-list-start');assert.equal(sent.length,1);assert.ok(!storage.has('8biq.form.v1'));
 }
});
test('direct /join, reopen, first edit and ad buckets contain no form answers',()=>{
 for(const [i,tag] of ['ad01_getting_better','ad02_tennis','ad03_iq_engine','ad04_break_run','unknown',''].entries()){
 const {window,sent,emit,storage}=mockVisit(tag,'yes');
 emit('launch-list-open');emit('launch-list-start');emit('launch-list-start');
 assert.deepEqual(sent.map(x=>x.stage),[1,2]);
 assert.equal(sent[0].ad,['AD01','AD02','AD03','AD04','Other','Untagged'][i]);
 assert.deepEqual(Object.keys(sent[1]).sort(),['ad','id','stage']);
 assert.equal(sent[0].id,window.launchFormToken().id);
 emit('launch-list-confirmed');assert.ok(!storage.has('8biq.form.v1'));
 }
});
test('only the server records completions and a failed measurement does not fail signup',async()=>{
 const mod={exports:{}};
 vm.runInNewContext(fs.readFileSync('launch.cjs','utf8'),{module:mod,require:k=>k==='pg'?{}:k==='google-auth-library'?{OAuth2Client:class{}}:require(k),console:{error(){}}});
 const {handle,register,recordVisit}=mod.exports;
 const token={id:require('node:crypto').randomUUID(),ad:'AD01'};
 for(const stage of [3,4]){
 let status;
 await handle({method:'POST',url:'/api/launch-funnel',headers:{'content-type':'application/json',origin:'https://8balliq.com'},setEncoding:()=>[JSON.stringify({...token,stage})]},{writeHead:s=>status=s,end(){}});
 assert.equal(status,400);
 }
 for(const ticket of [null,'new']){
 let count=0;
 const db={query:async q=>{if(q.text?.includes('record_form_visit')){count=q.values[2];throw Error('offline')}return {rows:[{ticket}]}}};
 const created=await register(db,[],async()=>{});await recordVisit(db,token,created?4:3);assert.equal(count,ticket?4:3);
 }
});
