const test=require('node:test'), assert=require('node:assert/strict');
const {render,run}=require('./marketing-report.cjs');
const data={day:'2026-12-31',report_date:'31 Dec 2026',history:1,trend:[...Array(13).fill(0),1],
 health:[1,1,1,1,0,0,0],breakdown:['ad','level','country','source','plan'].map((k,i)=>({k,v:['ad02','Club','<example>','Instagram','Pro'][i],yesterday:1,week:1,total:1}))};
test('branded HTML escapes input, counts attributed signups and handles empty cohorts',()=>{
 const html=render(data);
 for(const text of ['&lt;example&gt;','AD02','daily-marketing-v1.png','Hey Dan,','#101f33','#162a42','#d5baff','100%','Instagram'])assert.ok(html.includes(text));
 assert.ok(!html.includes('<example>'));
 assert.ok(render({...data,history:null,trend:Array(14).fill(0),health:[0,null,0,0,0,0,0],breakdown:null}).includes('No website'));
});
test('acknowledge only after acceptance and skip repeat sends',async()=>{
 let accepted=false,count=0;
 const db={async query(q){if(q.includes('daily_marketing_funnel'))return {rows:[{data:accepted?null:data}]};accepted=true;}};
 await assert.rejects(run(db,async()=>{throw Error('retry')},mock([])));
 assert.equal(accepted,false);
 const send=async m=>{assert.equal(m.mode,'marketing');assert.ok(m.report.text.includes('31 Dec'));count++};
 assert.equal(await run(db,send,mock([])),true);assert.equal(await run(db,send,mock([])),false);assert.equal(count,1);
});

const {readSEO}=require('./seo-result.cjs');
const mock=(runs,count=runs.length)=>async()=>({ok:true,json:async()=>({workflow_runs:runs,total_count:count})});
const check={id:101,run_number:8,head_branch:'main',event:'schedule',path:'.github/workflows/public-seo.yml',
  status:'completed',conclusion:'failure',created_at:'2026-12-31T02:47:54Z',updated_at:'2026-12-31T02:48:34Z'};
const fix={...check,id:102,run_number:9,event:'push',conclusion:'success',updated_at:'2026-12-31T02:56:33Z'};
test('Perth day, main branch and SEO workflow only',async()=>{
  const results=[check,{...fix,head_branch:'dev'},{...fix,path:'other.yml'},{...fix,event:'pull_request'},
    {...fix,created_at:'2026-12-31T16:00:00Z'},{...fix,created_at:'2026-12-30T15:59:59Z'}];
  let target;
  const seo=await readSEO(data.day,async url=>{target=new URL(url);return mock(results)()});
  assert.equal(target.searchParams.get('created'),'2026-12-30T16:00:00Z..2026-12-31T15:59:59Z');
  assert.equal(seo.label,'Failed');
  assert.match(seo.note,/10:48 AWST failed/);
});
test('shows scheduled failure and later recovery with a trusted link in both formats',async()=>{
  let message;
  const db={query:async()=>({rows:[{data}]})};
  await run(db,async m=>{message=m.report},mock([{...fix,html_url:'https://example.invalid'},check]));
  assert.doesNotMatch(message.text,/@font-face|@media/);
  for(const part of [message.html,message.text]){
    assert.match(part,/Passed after an earlier failure/);
    assert.match(part,/10:48 AWST failed/);
    assert.match(part,/10:56 AWST passed/);
    assert.ok(part.includes('https://github.com/8BallIQ/8balliq-public/actions/runs/102'));
    assert.ok(!part.includes('example.invalid'));
  }
});
test('separates passes, missed schedules, pending runs and cancellations',async()=>{
  for(const [runs,label] of [
    [[{...check,conclusion:'success'}],'Passed'],[[],'No check recorded'],
    [[{...check,status:'in_progress',conclusion:null}],'Pending'],
    [[{...check,conclusion:'cancelled'}],'Cancelled'],
    [[{...check,conclusion:'timed_out'}],'Failed']]){
    assert.equal((await readSEO(data.day,mock(runs))).label,label);
  }
  assert.match((await readSEO(data.day,mock([fix]))).note,/No scheduled check/);
});
test('GitHub errors and partial results never suppress email or claim a pass',async()=>{
  for(const request of [mock([fix],2),async()=>({ok:false}),async()=>{throw Error('timeout')}]){
    let sent=0;
    await run({query:async()=>({rows:[{data}]})},async({report})=>{
      assert.ok(report.html.includes('Result unavailable'));
      assert.ok(report.text.includes('Launch list growth'));
      sent++;
    },request);
    assert.equal(sent,1);
  }
});

test('form visits separate repeats and unfinished starts and show rates by ad',()=>{
 const funnel=[{ad:'AD01',views:10,starts:6,abandoned:3,repeats:1,signups:2},{ad:'Untagged',views:2,starts:1,abandoned:0,repeats:0,signups:1}];
 const html=render({...data,funnel});
 assert.ok(html.includes('12 opened · 7 started · 3 new'));
 assert.ok(html.includes('5 left before starting. 3 started without finishing. 1 completed'));
 assert.ok(html.includes('>25%</td>')&&html.includes('>20%</td>'));
 assert.ok(render({...data,funnel:[]}).includes('No measured visits'));
 assert.ok(render(data).includes('tracking data unavailable'));
 assert.ok(!html.includes('NaN'));
});

test('organic links count separately from paid signups',()=>{
 const breakdown=data.breakdown.map(row=>({...row,v:row.k==='ad'?'organic_progress':row.k==='source'?'Organic shares':row.v}))
 const html=render({...data,breakdown})
 assert.match(html,/All organic shares/)
 assert.match(html,/0 of 1 website registrations matched AD01 to AD04/)
 assert.match(html,/Progress<\/td>[^]*?>1<\/td>/)
 assert.match(html,/No signups matched the four ads/)
})

test('PSC email signups are a subset of IQ organic shares, counted once',()=>{
 const breakdown=data.breakdown.map(row=>({...row,v:row.k==='ad'?'organic_iq':row.k==='source'?'Organic shares':row.v}))
 breakdown.push({k:'psc',v:'psc_self_service_01',yesterday:1,week:1,total:1})
 const html=render({...data,breakdown})
 assert.match(html,/Self-service 01<\/td>[^]*?>1<\/td>/)
 assert.match(html,/0 of 1 website registrations matched AD01 to AD04/)
 assert.match(html,/No signups matched the four ads/)
})
