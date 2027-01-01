const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const code=require('node:fs').readFileSync('consent.js','utf8');
function browser(){
  const map=new Map(), storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
  return function page(search='',pathname='/join'){
    const elements={},window={addEventListener(){},innerWidth:400};
    const document={getElementById:k=>elements[k]??={focus(){},setAttribute(){}},cookie:'',referrer:'https://example.org/?secret=1',
      querySelectorAll:()=>[],createElement:()=>({}),head:{appendChild(){}}};
    vm.runInNewContext(code,{document,window,URL,URLSearchParams,localStorage:storage,sessionStorage:storage,
      location:{origin:'https://8balliq.com',pathname,search,reload(){}},setTimeout(){},clearTimeout(){}});
    return {elements,read:()=>JSON.parse(JSON.stringify(window.launchAttribution()))};
  };
}
const query='?utm_source=ig&utm_medium=paid_social&utm_campaign=global_launch_2027&utm_content=ad02_tennis&utm_term=abc&fbclid=private';
test('form opt-in shares only campaign tags, decline blocks tracking',()=>{
  const page=browser(),p=page(query);
  assert.deepEqual(p.read(),{});
  p.elements['launch-campaign']={checked:true};
  assert.deepEqual(p.read(),{source:'ig',medium:'paid_social',campaign:'global_launch_2027',content:'ad02_tennis',term:'abc'});
  assert.deepEqual(page().read(),{});
  p.elements.decline.onclick();
  assert.deepEqual(p.read(),{});
});
test('latest consented tagged visit survives navigation without mixing ads',()=>{
  const page=browser(),p=page(query,'/features');
  p.elements.accept.onclick();
  assert.deepEqual(page().read(),{source:'ig',medium:'paid_social',campaign:'global_launch_2027',content:'ad02_tennis',term:'abc',page:'/features',device:'mobile',referrer:'example.org'});
  page('?utm_content=ad04_break_run&utm_term=%3Cscript%3E');
  const next=page();
  assert.equal(next.read().content,'ad04_break_run');
  assert.equal(next.read().term,undefined);
  assert.equal(next.read().source,undefined);
  next.elements.decline.onclick();
  assert.deepEqual(next.read(),{});
  const fresh=page();
  fresh.elements.accept.onclick();
  assert.equal(fresh.read().content,undefined);
});
