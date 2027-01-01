const test=require('node:test'), assert=require('node:assert/strict');
const {render,run}=require('./marketing-report.cjs');
const data={day:'2026-12-31',report_date:'31 Dec 2026',history:1,trend:[...Array(13).fill(0),1],
 health:[1,1,1,1,0,0,0],breakdown:['ad','level','country','source','plan'].map((k,i)=>({k,v:['ad02','Club','<example>','Instagram','Pro'][i],yesterday:1,week:1,total:1}))};
test('branded HTML escapes input, counts attributed signups and handles empty cohorts',()=>{
 const html=render(data);
 for(const text of ['&lt;example&gt;','AD02','logo.png','100%','Instagram'])assert.ok(html.includes(text));
 assert.ok(!html.includes('<example>'));
 assert.ok(render({...data,history:null,trend:Array(14).fill(0),health:[0,null,0,0,0,0,0],breakdown:null}).includes('No website'));
});
test('acknowledge only after acceptance and skip repeat sends',async()=>{
 let accepted=false,count=0;
 const db={async query(q){if(q.includes('daily_marketing'))return {rows:[{data:accepted?null:data}]};accepted=true;}};
 await assert.rejects(run(db,async()=>{throw Error('retry')}));
 assert.equal(accepted,false);
 const send=async m=>{assert.equal(m.mode,'marketing');assert.ok(m.report.text.includes('31 Dec'));count++};
 assert.equal(await run(db,send),true);assert.equal(await run(db,send),false);assert.equal(count,1);
});
