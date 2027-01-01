const test=require('node:test'), assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const sandbox={module:{exports:{}},require:n=>n==='pg'?{}:n==='google-auth-library'?{OAuth2Client:class {}}:require(n),AbortSignal,console:{error(){}}};
vm.runInNewContext(fs.readFileSync('launch.cjs','utf8'),sandbox);
const {register,sendWelcome}=sandbox.module.exports;
test('store before send, only mark accepted after delivery provider accepts',async()=>{
  for(const mode of ['new','duplicate','failure','dbError']){
    const log=[];
    const pool={async query(q){
      if(typeof q==='string'){
        assert.match(q,/register_now/);
        log.push('register');
        if(mode==='dbError') throw Error();
        return {rows:[{ticket:mode==='duplicate'?null:'abc'}]};
      }
      assert.match(q.text,/mail_accepted/);assert.equal(q.values[0],'abc');log.push('ack');
    }};
    const request=register(pool,['test@example.org'],async email=>{
      assert.equal(email,'test@example.org');log.push('send');if(mode==='failure')throw Error();
    });
    if(mode==='dbError')await assert.rejects(request);else assert.equal(await request,mode!=='duplicate');
    assert.deepEqual(log,['register',...({new:['send','ack'],failure:['send']}[mode]||[])]);
  }
});
test('only strict acknowledgement from authenticated mail service counts',async()=>{
  for(const status of [200,202,403,500]){
    sandbox.fetch=async(url,opts)=>{
      if(url.startsWith('http://metadata.google.internal/'))return {ok:true,text:async()=>'test-token'};
      assert.equal(url,'https://iq-waitlist-674191877300.australia-southeast1.run.app/');
      assert.equal(opts.headers.Authorization,'Bearer test-token');
      assert.deepEqual(JSON.parse(opts.body),{mode:'welcome',to:'test@example.org',firstName:'Dan'});
      return {status,text:async()=>'accepted'};
    };
    if(status===202)await sendWelcome('test@example.org','Dan');else await assert.rejects(sendWelcome('test@example.org','Dan'));
  }
});
test('a lost acknowledgement leaves retry possible and does not roll back signup',async()=>{
  let sent=0;
  const pool={async query(q){
    if(typeof q==='string')return {rows:[{ticket:'abc'}]};
    throw Error('ack timed out');
  }};
  await register(pool,['test@example.org'],async()=>{sent++});
  assert.equal(sent,1);
});
test('retry cannot be invoked by unauthenticated visitors',async()=>{
  await sandbox.module.exports.handle({url:'/api/launch-sync',method:'POST',headers:{'content-type':'application/json'},setEncoding(){return ['{"action":"retry-mail"}']}},
    {writeHead(status){assert.equal(status,403)},end(){}});
});
const {notifyOwner}=sandbox.module.exports;
test('one private alert per new ticket, no extra recipient on repeats',async()=>{
  const alerts=[];
  for(const ticket of ['one',null]){
    const pool={query:async()=>({rows:[{ticket}]})};
    await register(pool,['test@example.org'],async()=>{},async id=>alerts.push(id));
  }
  assert.deepEqual(alerts,['one']);
});
test('owner alert uses stored values, retries independently and skips acknowledged items',async()=>{
  let done=false;
  const person={id:'one',email:'test@example.org'};
  const pool={query:async q=>{
    if(q.text.includes('claim_owner'))return {rows:done?[]:[person]};
    assert.match(q.text,/owner_accepted/);
    done=true;
  }};
  assert.equal(await notifyOwner(pool,'one',async()=>{throw Error()}),false);
  assert.equal(done,false);
  assert.equal(await notifyOwner(pool,null,async p=>{assert.equal(p.person,person);assert.equal(p.mode,'owner');assert.equal(p.to,undefined)}),true);
  assert.equal(await notifyOwner(pool,null),null);
});
test('retired spreadsheet actions never return registration rows',()=>{
  assert.doesNotMatch(fs.readFileSync('launch.cjs','utf8'),/launch\.(pending|ack)\(/);
});
test('signup forwards given name only and retry uses the stored first name',async()=>{
  const sent=[];
  await register({query:async()=>({rows:[{ticket:'abc'}]})},['player@example.org','Mary Jane','Smith'],async(...args)=>sent.push(args));
  assert.deepEqual(sent,[['player@example.org','Mary Jane']]);
  const src=fs.readFileSync('launch.cjs','utf8');
  assert.match(src,/launch\.welcome_retry\(\)/);
  assert.match(src,/deliver\(c.sync,r.id,r.email,sendWelcome,r.first_name\)/);
});
