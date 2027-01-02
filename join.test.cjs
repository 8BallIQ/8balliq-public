const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const script = fs.readFileSync('join.js','utf8');
function mount(pathname, ok, code, created) {
  const events = [], fields = {}, link = {removeAttribute(){},addEventListener(k,f){this[k]=f}};
  const modal = {
    open:false, setAttribute(){}, showModal(){this.open=true}, addEventListener(k,f){this['on'+k]=f},
    close(){this.open=false;this.onclose()},
    querySelector(s){return fields[s]??={options:[],append(o){this.options.push(o)},value:'',focus(){},reset(){},addEventListener(k,f){this[k]=f}}}
  };
  const location={pathname};
  vm.runInNewContext(script,{
    document:{createElement:()=>modal,body:{append(){}},querySelectorAll:()=>[link]},
    location,history:{replaceState(a,b,p){location.pathname=p}},Intl,Option:class {constructor(name,value){this.value=value}},
    window:{dispatchEvent:e=>events.push(e.type)},Event,AbortController,setTimeout,clearTimeout,
    FormData:class { *[Symbol.iterator](){yield ['email','sample@example.com']} },
    fetch:async url=>({ok:true,json:async()=>url==='/api/launch-country'?{country:code}:{ok,created}})
  });
  return {fields,link,modal,location,events};
}
test('Direct link opens without a click and closes to homepage',()=>{
  const {modal,location}=mount('/join');
  assert.ok(modal.open);
  modal.close();
  assert.equal(location.pathname,'/');
});
test('Regular page keeps its place when a join button opens the form',()=>{
  const {modal,link,location}=mount('/pricing');
  assert.equal(modal.open,false);
  assert.equal(link.href,'/join');
  link.click({preventDefault(){}});
  assert.ok(modal.open);
  modal.close();
  assert.equal(location.pathname,'/pricing');
});
test('Only an acknowledged submission triggers success',async()=>{
  for (const ok of [false,true]){
    const {fields,events}=mount('/join',ok);
    await fields.form.submit({preventDefault(){}});
    assert.equal(events.filter(x=>x==='launch-list-confirmed').length,Number(ok));
    assert.ok(!events.includes('launch-list-new'));
    if (!ok) assert.match(fields['[role=alert]'].textContent,/confirm/);
  }
});
test('Country suggestion, fallback and manual override',async()=>{
  for(const [code,manual,expected] of [['AU','','Australia'],['GB','','United Kingdom'],['ZZ','',''],[null,'',''],['AU','Canada','Canada']]){
    const field=mount('/join',true,code).fields['[name=country]'];
    if(manual){field.value=manual;field.change()}
    await new Promise(setImmediate);
    assert.equal(field.options.length,249);
    assert.equal(field.value,expected);
  }
});

test('only a confirmed new registration counts as a Meta lead',async()=>{
  for(const created of [true,false,undefined]){
    const {fields,events}=mount('/join',true,'AU',created);
    await fields.form.submit({preventDefault(){}});
    assert.equal(events.filter(x=>x==='launch-list-new').length,Number(created===true));
  }
});

test('the shared signup form never asks for a subscription plan',()=>{
  const {modal}=mount('/join');
  assert.doesNotMatch(modal.innerHTML,/plan interest|name="plan"|choose a plan/i);
  for(const field of ['first','last','email','country','level','consent'])assert.ok(modal.innerHTML.includes('name="'+field+'"'));
  for(const file of ['index.html','pricing.html','features.html','iq-engine.html'])assert.ok(fs.readFileSync(file,'utf8').includes('/join.js?v=7'));
});
