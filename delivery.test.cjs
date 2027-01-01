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
    if(mode==='dbError')await assert.rejects(request);else await request;
    assert.deepEqual(log,['register',...({new:['send','ack'],failure:['send']}[mode]||[])]);
  }
});
test('only strict acknowledgement from authenticated mail service counts',async()=>{
  for(const status of [200,202,403,500]){
    sandbox.fetch=async(url,opts)=>{
      if(url.startsWith('http://metadata.google.internal/'))return {ok:true,text:async()=>'test-token'};
      assert.equal(url,'https://iq-waitlist-674191877300.australia-southeast1.run.app/');
      assert.equal(opts.headers.Authorization,'Bearer test-token');
      assert.deepEqual(JSON.parse(opts.body),{mode:'welcome',to:'test@example.org'});
      return {status,text:async()=>'accepted'};
    };
    if(status===202)await sendWelcome('test@example.org');else await assert.rejects(sendWelcome('test@example.org'));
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
