const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
const read=p=>fs.readFileSync(p,'utf8')
test('inline landing form opens without taking focus from the headline',()=>{
 assert.match(read('join.js'),/modal\.setAttribute\('open',''\)/)
 assert.doesNotMatch(read('join.js'),/modal\.show\(\)/)
})
const env={module:{exports:{}},require:n=>n==='pg'?{}:n==='google-auth-library'?{OAuth2Client:class{}}:require(n)}
vm.runInNewContext(read('launch.cjs'),env)
const {parse,register}=env.module.exports
const base={email:'example@example.com',first:'Alex',country:'Australia',consent:'yes',formVariant:'ad-landing'}
test('only ad landing forms can omit surname and level',async()=>{
 const values=parse(base)
 assert.equal(values[2],null)
 assert.equal(values[4],'Not specified')
 assert.equal(parse({...base,level:'Club / league'})[4],'Club / league')
 for(const change of [{consent:''},{website:'robot'},{first:''},{level:'junk'},{last:'123'},{formVariant:''},{email:'invalid'},{country:''}])assert.equal(parse({...base,...change}),undefined)
 const events=[]
 await register({query:async()=>({rows:[{ticket:'ticket'}]})},values,async(email,name)=>events.push(name),async id=>events.push(id))
 assert.deepEqual(events,['Alex','ticket'])
})
test('ad destinations and funnel use the same four tags and the original page remains the fallback',()=>{
 const cfg=read('public.conf')
 assert.match(cfg,/default \/index.html;/)
 for(const tag of ['ad01_getting_better','ad02_tennis','ad03_iq_engine','ad04_break_run']){
  assert.ok(cfg.includes(tag+' /ad-landing.html;'))
  assert.ok(read('ad-landing.js').includes(tag)&&read('consent.js').includes(tag))
 }
 assert.doesNotMatch(read('ad-landing.html')+read('ad-landing.js'),/Local preview|Try again|Full width|Phone view|data-ad=/)
})
