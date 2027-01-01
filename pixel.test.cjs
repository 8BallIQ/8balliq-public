const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const source=fs.readFileSync('consent.js','utf8');
for(const pathname of ['/','/join','/features','/pricing','/iq-engine']) for(const live of [true,false]){
  test('separate consent and explicit events '+pathname+' live='+live,()=>{
    const controls={},storage=new Map(),scripts=[],handlers={};
    const window={addEventListener(k,f){(handlers[k]??=[]).push(f)}};
    const fire=k=>handlers[k].forEach(f=>f({}));
    const document={cookie:'',referrer:'',getElementById:id=>controls[id]??={focus(){},setAttribute(){}},
      querySelectorAll:()=>[],createElement:()=>({}),head:{appendChild:s=>scripts.push(s.src)}};
    const env={window,document,URL,location:{origin:live?'https://8balliq.com':'https://staging.example.org',pathname},
      localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},setTimeout(){},clearTimeout(){}};
    vm.runInNewContext(source,env);
    controls.accept.onclick();
    assert.equal(window.fbq,undefined);
    const entry={hidden:false};
    controls.launch={open:pathname==='/join',querySelector:()=>entry};
    fire('launch-list-ready');
    fire('launch-list-new');
    assert.equal(window.fbq,undefined);
    controls.settings.onclick();
    const opt=controls['meta-opt'];
    opt.checked=true;opt.onchange();
    if(!live){assert.equal(window.fbq,undefined);return;}
    const events=()=>window.fbq.queue.filter(a=>a[0]==='trackSingle').map(a=>a[2]).join(',');
    assert.equal(events(),pathname==='/join'?'PageView,ViewContent':'PageView');
    controls.launch.open=true;
    fire('launch-list-open');fire('launch-list-open');fire('pageshow');
    assert.equal(events(),'PageView,ViewContent');
    fire('launch-list-confirmed');
    assert.equal(events(),'PageView,ViewContent');
    fire('launch-list-new');
    assert.equal(events(),'PageView,ViewContent,Lead');
    assert.equal(scripts.filter(x=>x.includes('fbevents.js')).length,1);
    assert.ok(window.fbq.queue.some(a=>a[0]==='init'&&a[1]==='3036131833428887'));
    opt.checked=false;opt.onchange();
    fire('launch-list-close');fire('launch-list-open');fire('launch-list-new');
    assert.equal(events(),'PageView,ViewContent,Lead');
    assert.equal(window.fbq.queue.at(-1)[1],'revoke');
  });
}

test('Meta Pixel consent is only in Cookie settings',()=>{
  assert.doesNotMatch(fs.readFileSync('join.js','utf8'),/launch-meta|Meta Pixel/i);
  for(const page of ['index.html','pricing.html','features.html','iq-engine.html']){
    const html=fs.readFileSync(page,'utf8');
    assert.match(html,/id="advertising-choice" hidden>\s*<label><input id="meta-opt"/);
    assert.equal(html.split('id="meta-opt"').length,2);
  }
});
