const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const script = fs.readFileSync('join.js','utf8');
function mount(pathname, ok) {
  const events = [], fields = {}, link = {removeAttribute(){},addEventListener(k,f){this[k]=f}};
  const modal = {
    open:false, setAttribute(){}, showModal(){this.open=true}, addEventListener(k,f){this['on'+k]=f},
    close(){this.open=false;this.onclose()},
    querySelector(s){return fields[s]??={focus(){},reset(){},addEventListener(k,f){this[k]=f}}}
  };
  const location={pathname};
  vm.runInNewContext(script,{
    document:{createElement:()=>modal,body:{append(){}},querySelectorAll:()=>[link]},
    location,history:{replaceState(a,b,p){location.pathname=p}},Intl:{},
    window:{dispatchEvent:e=>events.push(e.type)},Event,AbortController,setTimeout,clearTimeout,
    FormData:class { *[Symbol.iterator](){yield ['email','sample@example.com']} },
    fetch:async()=>({ok:true,json:async()=>({ok})})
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
    assert.equal(events.length,Number(ok));
    if (!ok) assert.match(fields['[role=alert]'].textContent,/confirm/);
  }
});
