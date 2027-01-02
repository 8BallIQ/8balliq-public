'use strict';
const http=require('node:http');
const {isIP}=require('node:net');
const {Pool}=require('pg');
const {OAuth2Client}=require('google-auth-library');
const google=new OAuth2Client();
const levels=['Beginner','Recreational / social','Club / league','Advanced / open competition','State / regional representative','National / international representative','Professional','Not sure yet'];
const plans=['','Free','Plus','Pro','PSC Coaching','Not sure yet'];
let ready;
async function config(){
  if (!ready) ready=load().catch(e=>{ready=null;throw e});
  return ready;
}
async function read(url,headers){
  const res=await fetch(url,{headers,redirect:'error',signal:AbortSignal.timeout(5500)});
  if(!res.ok) throw Error('config unavailable');
  return res.json();
}
async function load(){
  const token=await read('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token',{'Metadata-Flavor':'Google'});
  const secret=await read('https://secretmanager.googleapis.com/v1/projects/674191877300/secrets/iq-public-launch-registration/versions/latest:access',{Authorization:'Bearer '+token.access_token});
  const c=JSON.parse(Buffer.from(secret.payload.data,'base64').toString());
  if(!c.host.endsWith('.neon.tech')||!c.audience||!c.subject)throw Error('bad config');
  function db(name){
    const pool=new Pool({host:c.host,database:'neondb',user:'launch_'+name,password:c[name],ssl:{rejectUnauthorized:true},max:3,connectionTimeoutMillis:11000,idleTimeoutMillis:15000,query_timeout:13000});
    pool.on('error',()=>console.error('launch pool unavailable'));
    return pool;
  }
  return {signup:db('signup'),sync:db('sync'),aud:c.audience,sub:c.subject};
}
const signupHits=new Map(), formHits=new Map();
function allow(ip,hits=signupHits){
  const now=Date.now();
  if(hits.size>4000)for(const [key,state] of hits)if(now>=state.end)hits.delete(key);
  if(hits.size>8000)return false;
  for(const [key,limit] of [['all',180],[ip,12]]){
    let state=hits.get(key);
    if(!state||state.end<=now){state={n:0,end:now+60000};hits.set(key,state)}
    if(++state.n>limit)return false;
  }
  return true;
}
function parse(d){
  const clean=v=>typeof v==='string'?v.normalize('NFC').trim():'';
  const email=clean(d.email).toLowerCase(), first=clean(d.first),last=clean(d.last),country=clean(d.country),level=clean(d.level),plan=clean(d.plan);
  const name=/^\p{L}[\p{L}\p{M} '\u2019.\u002d]{0,59}$/u;
  const short=d.formVariant==='ad-landing';
  if(d.website||d.consent!=='yes'||!name.test(first)||((!short||last)&&!name.test(last))||((!short||level)&&!levels.includes(level))||!plans.includes(plan))return;
  if(!/^\p{L}[\p{L}\p{M} ,()&.\u2019'\u002d]{1,69}$/u.test(country))return;
  if(email.length>254||!/^([a-z0-9][a-z0-9.%_+'-]{0,63})@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(email)||email.includes('..')||email.includes('.@'))return;
  const meta={};
  for(const k of ['source','medium','campaign','content','term','device','page','referrer']){
    const val=clean(d.meta?.[k]);
    if(/^[a-z0-9 ./_-]{1,80}$/i.test(val))meta[k]=val;
  }
  return [email,first,last||null,country,level||'Not specified',plan,JSON.stringify(meta)];
}
function clientIP(req){
  const chain=(req.headers['x-forwarded-for']||'').split(',');
  const ip=(chain.at(-2)??chain.at(-1)).trim();
  return isIP(ip)?ip:null;
}
const mailURL='https://iq-waitlist-674191877300.australia-southeast1.run.app';
const sendWelcome=(email,firstName)=>sendMail({mode:'welcome',to:email,firstName:firstName||''});
async function sendMail(payload){
  const signal=AbortSignal.timeout(payload.mode==='marketing'?20000:6500);
  const url='http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/identity?audience='+encodeURIComponent(mailURL);
  const identity=await fetch(url,{headers:{'Metadata-Flavor':'Google'},redirect:'error',signal});
  if(!identity.ok)throw Error('identity');
  const jwt=(await identity.text()).trim();
  const response=await fetch(mailURL+'/',{method:'POST',redirect:'error',signal,
    headers:{Authorization:'Bearer '+jwt,'X-Waitlist-Identity':jwt,'Content-Type':'application/json'},
    body:JSON.stringify(payload)});
  if(response.status!==202 || await response.text()!=='accepted')throw Error('not accepted');
}
async function deliver(pool,id,email,send=sendWelcome,firstName){
  try {
    await send(email,firstName);
    await pool.query({text:'select launch.mail_accepted($1::uuid)',values:[id],query_timeout:2500});
    return true;
  } catch {
    console.error('Launch confirmation pending retry',id);
    return false;
  }
}
async function notifyOwner(pool,ticket,send=sendMail){
  try{
    const {rows}=await pool.query({text:'select * from launch.claim_owner_attributed($1::uuid)',values:[ticket],query_timeout:2200});
    if(!rows.length)return null;
    const person=rows[0];
    if(person.last_name===null)person.last_name='';
    await send({mode:'owner',person});
    await pool.query({text:'select launch.owner_accepted($1::uuid)',values:[person.id],query_timeout:2200});
    return true;
  }catch{
    console.error('Owner notification pending retry');
    return false;
  }
}
async function register(pool,values,send=sendWelcome,onNew){
  const result=await pool.query('select launch.register_now($1,$2,$3,$4,$5,$6,$7::jsonb) as ticket',values);
  if(result.rows.length!==1)throw Error('registration');
  const ticket=result.rows[0].ticket;
  if(ticket)await Promise.all([deliver(pool,ticket,values[0],send,values[1]),onNew?.(ticket)]);
  return Boolean(ticket);
}
function validVisit(v){
  return typeof v?.id==='string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(v.id)
    && ['AD01','AD02','AD03','AD04','Other','Untagged'].includes(v.ad);
}
async function recordVisit(pool,v,stage){
  if(!validVisit(v))return;
  try {
    await pool.query({text:'select launch.record_form_visit($1::uuid,$2::text,$3::int)',values:[v.id,v.ad,stage],query_timeout:1200});
  } catch { console.error('Form measurement unavailable'); }
}
async function handle(req,res){
  const reply=(status,data={ok:false})=>{
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));
  };
  if(req.method==='GET' && req.url==='/api/launch-country'){
    const ip=clientIP(req);
    let country=null;
    try {
      const code=ip && require('geoip-country').lookup(ip)?.country;
      if(/^[A-Z]{2}$/.test(code)) country=code;
    } catch { /* Manual selection remains available. */ }
    return reply(200,{country});
  }
  if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type']||''))return reply(400);
  let body='';for await(const chunk of req.setEncoding('utf8')){body+=chunk;if(body.length>4096)return reply(413)}
  let d;try{d=JSON.parse(body)}catch{return reply(400)}
  if(!d||Array.isArray(d)||typeof d!=='object')return reply(400);
  if(req.url==='/api/launch-funnel'){
    if(req.headers.origin!=='https://8balliq.com')return reply(403);
    if(!validVisit(d)||![1,2].includes(d.stage)||Object.keys(d).length!==3)return reply(400);
    if(!allow(clientIP(req)||'local',formHits))return reply(429);
    await recordVisit((await config()).signup,d,d.stage);
    return reply(200,{ok:true});
  }
  if(req.url==='/api/launch-sync'){
    const auth=req.headers.authorization||'';
    if(!/^Bearer [A-Za-z0-9._-]{120,4000}$/.test(auth))return reply(403);
    if(d.action==='daily-marketing'){
      try {
        const t=await google.verifyIdToken({idToken:auth.slice(7),audience:'https://8balliq.com/api/launch-sync/daily-marketing'});
        const p=t.getPayload();
        if(p.sub!=='104073785686512688107'||p.email!=='iq-public-runtime@psc-8ball-iq-dev.iam.gserviceaccount.com'||!p.email_verified)return reply(403);
      }catch{return reply(403)}
      const c=await config();
      const sent=await require('./marketing-report.cjs').run(c.sync,sendMail);
      return reply(200,{ok:true,sent});
    }
    const c=await config();
    try {
      const ticket=await google.verifyIdToken({idToken:auth.slice(7),audience:c.aud});
      if(ticket.getPayload().sub!==c.sub)return reply(403);
    }catch{return reply(403)}
    if(d.action==='retry-mail'){
      const {rows}=await c.sync.query('select * from launch.welcome_retry()');
      const sent=await Promise.all([...rows.map(r=>deliver(c.sync,r.id,r.email,sendWelcome,r.first_name)),notifyOwner(c.sync,null)]);
      return reply(200,{processed:sent.filter(x=>x!==null).length,failed:sent.filter(x=>x===false).length});
    }
    return reply(400);
  }
  if(req.url!=='/api/launch-list'||req.headers.origin!=='https://8balliq.com')return reply(403);
  if(!allow(clientIP(req)||'local'))return reply(429);
  const values=parse(d);
  if(!values)return reply(400);
  const c=await config();
  const created=await register(c.signup,values,sendWelcome,id=>notifyOwner(c.sync,id));
  // Only the registration result can advance a visit to repeat (3) or new (4).
  if(!/^qa_/i.test(d.meta?.campaign||''))await recordVisit(c.signup,d.funnel,created?4:3);
  return reply(200,{ok:true,created});
}
if(require.main===module)http.createServer((req,res)=>handle(req,res).catch(e=>{
  console.error('Launch operation failed',/^[A-Z0-9_]{1,25}$/.test(e.code||'')?e.code:'unavailable');
  if(!res.headersSent)res.writeHead(503,{'Cache-Control':'no-store'});res.end();
})).listen(9090,'127.0.0.1',()=>{
  console.log('Launch API listening');
  const nginx=require('node:child_process').spawn('nginx',['-g','daemon off;'],{stdio:'inherit'});
  nginx.once('exit',code=>process.exit(code??1));
  process.once('SIGTERM',()=>nginx.kill('SIGQUIT'));
});
module.exports={validVisit,recordVisit,parse,allow,handle,register,sendWelcome,notifyOwner};
