'use strict';
const {readSEO}=require('./seo-result.cjs');
const render = (r,seo)=>{
const rows=r.breakdown||[],group=k=>rows.filter(x=>x.k===k),num=(k,v,m='total')=>+(group(k).find(x=>x.v===v)?.[m]||0),sum=a=>a.reduce((x,y)=>x+Number(y),0),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),t=r.trend.map(Number),y=t[13],w=sum(t.slice(7)),prev=sum(t.slice(0,7)),total=sum(group('ad').map(x=>x.total)),[web,,wel,alerts,retries,missing,pending]=r.health,pct=(a,b)=>b?Math.round(100*a/b)+'%':'N/A',ads=['ad01','ad02','ad03','ad04'],names=['AD01 · Getting Better','AD02 · Tennis Challenge','AD03 · IQ Engine','AD04 · Break & Run'],paid=sum(['Plus','Pro','PSC Coaching'].map(p=>num('plan',p))),answers=total-num('plan','Unspecified'),peak=group('hour').filter(x=>x.total===group('hour')[0].total),date=r.report_date
if(w>total||web+num('ad','Original form')!==total||t.length!==14)throw Error('Check report totals')
const title=s=>`<h2 style="margin:24px 0 10px;font-size:18px;color:#082440">${s}</h2>`,table=(head,body)=>`<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font:14px Arial;color:#16344d">${[head,...body].map((a,i)=>`<tr>${a.map((s,j)=>`<td align="${j?'right':'left'}" style="padding:8px 5px;border-bottom:1px solid #dce7ed;${i?'':'background:#eaf5fa;font-weight:bold'}">${esc(s)}</td>`).join('')}</tr>`).join('')}</table>`,stats=(k,v,label=v)=>[label,...['yesterday','week','total'].map(m=>num(k,v,m))],metric=(v,l)=>`<td width="33%" style="padding:10px 4px;text-align:center;color:#cbe2f2;font:13px Arial"><b style="font-size:27px;color:#40f1ef">${v}</b><br>${l}</td>`,top=group('level')[0],leaders=ads.filter(a=>num('ad',a,'week')>0&&num('ad',a,'week')===Math.max(...ads.map(b=>num('ad',b,'week')))),adCount=sum(ads.map(a=>num('ad',a))),high=Math.max(...t,1)
let running=total-sum(t)
const chart=t.map((n,i)=>{if(14-i>r.history)return '';running+=n;const dt=new Date(r.day+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()+i-13);return `<tr><td style="padding:2px 5px">${dt.toLocaleDateString('en-AU',{day:'numeric',month:'short',timeZone:'UTC'})}</td><td width="38%">${n?`<table width="${Math.round(100*n/high)||1}%" cellpadding="0" cellspacing="0"><tr><td bgcolor="#009fae" height="9" style="font-size:1px">&nbsp;</td></tr></table>`:''}</td><td align="right">${n}</td><td align="right">${running}</td></tr>`}).join('')
return `<div style="background:#edf3f7;padding:12px 4px"><div style="max-width:610px;margin:auto;background:white;color:#28465d;font:15px/1.5 Arial,sans-serif"><div style="background:#071b30;padding:22px 18px;color:white"><img src="https://8balliq.com/logo.png" alt="8-Ball IQ" width="112" style="display:block;width:112px;height:auto;margin-bottom:14px;color:#40f1ef"><h1 style="font-size:24px;margin:6px 0">Daily marketing report</h1>${date} &nbsp; | &nbsp; Perth, AWST<table width="100%" style="margin-top:12px"><tr>${metric(y,'New yesterday')}${metric(w,'Last 7 days')}${metric(total,'Launch list')}</tr></table></div><div style="padding:1px 18px 22px">
<p>${y} new ${y===1?'registration':'registrations'} yesterday${total>y?' ('+pct(y,total-y)+' list growth)':''}. ${r.history>=7?'Seven-day average of '+(w/7).toFixed(1)+' per day.':'Seven-day average pending a full week.'} ${r.history>=14?'Previous 7 days, '+prev+' signups'+(prev?' ('+(w>=prev?'+':'')+Math.round(100*(w-prev)/prev)+'%).':'.'):'Weekly comparison needs 14 days of history.'}</p>
${title('01 &nbsp; Advertising')}${table(['Registration source','Day','7 days','Total'],[...ads.map((a,i)=>stats('ad',a,names[i])),...['Other tag','No ad tag','Original form'].map(a=>stats('ad',a))])}
<p>${web?adCount+' of '+web+' website registrations matched AD01 to AD04.':'No website registrations yet.'} ${num('ad','Original form')} original form entries predate ad tracking.</p>
${table(['Website platform','Day','7 days','Total'],['Facebook','Instagram','Other','Unknown'].map(v=>stats('source',v)))}
<p style="font-size:13px">Attribution depends on consent and link tags. Platform and ad counts describe the same registrations.</p>
${title('02 &nbsp; Audience')}${['country','level','plan'].map((k,i)=>table([['Top countries','Playing level','Plan interest'][i],'Total','Share'],group(k).slice(0,10).map(x=>[x.v,x.total,pct(x.total,total)]))+'<br>').join('')}
${answers?paid+' of '+answers+' respondents ('+pct(paid,answers)+') chose a paid option.':'No plan responses yet. The original form did not ask about plans.'}
${title('03 &nbsp; Launch list growth')}<table width="100%" style="font:13px Arial;color:#24415b"><tr><th align="left">Perth day</th><th></th><th align="right">New</th><th align="right">List</th></tr>${chart}</table>
<p>${r.history<14?'History covers '+(r.history||0)+' days. ':''}${peak.length?'Busiest signup hour'+(peak.length>1?'s':'')+' across the list (AWST) '+peak.map(x=>String(x.v).padStart(2,'0')+':00').sort().join(', ')+' ('+peak[0].total+' per hour).':''}</p>
${title('04 &nbsp; Email processing')}${web?table(['Website registrations','Count'],[['Welcome emails accepted',wel],['Owner alerts accepted',alerts],['Registrations with retries',retries],['Still awaiting acceptance',pending],['Missing a queue record',missing]])+'<p>Current processing status for the reporting cohort. Provider acceptance does not confirm inbox delivery.</p>':'No website registrations to check. Imported signups are outside the email queue.'}
${seo ? `${title('05 &nbsp; Website SEO')}
<p style="margin:0 0 6px"><b style="color:${seo.colour||'#925600'}">${esc(seo.label)}</b> &nbsp; | &nbsp; ${date}</p>
<p style="margin:0 0 8px">${esc(seo.note)}</p>
<p style="font-size:13px;margin:0">The check covers search engine access, sitemap, redirects, page metadata, links and the launch list form.</p>
<p style="margin:8px 0"><a href="${seo.url}" style="color:#006c80;font-weight:bold">View SEO check on GitHub</a></p>` : ''}
<div style="background:#e3f8f8;border-left:4px solid #00abb7;padding:14px;margin-top:18px"><b>What to watch</b><br>${pending?'Check the outstanding email records. ':''}${top?esc(top.v)+' accounts for '+top.total+' of '+total+' registrations. ':''}${leaders.length?'Highest tagged signup count in the past 7 days belongs to '+leaders.map(a=>a.toUpperCase()).join(' and ')+' ('+num('ad',leaders[0],'week')+'). Compare spend separately before changing budget.':'No signups matched the four ads in the past 7 days. Wait for tagged registrations before ranking the ads.'}</div>
<p style="font-size:12px;color:#536d80">8-Ball IQ &nbsp; | &nbsp; Neon launch list through ${date} &nbsp; | &nbsp; AWST</p></div></div></div>`};

async function run(pool,send,request) {
  const {rows:[{data}]}=await pool.query('select launch.daily_marketing() as data');
  if(!data)return false;
  const seo=await readSEO(data.day,request);
  const html=render(data,seo);
  const text=html.replace(/<\/(tr|p|h1|h2|div)>/gi,'\n').replace(/<\/td>/gi,'  ')
    .replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\n{3,}/g,'\n\n');
  const plain=text.replace('View SEO check on GitHub','View SEO check on GitHub '+seo.url);
  await send({mode:'marketing',report:{day:data.day,html,text:plain}});
  await pool.query('select launch.marketing_accepted($1::date)',[data.day]);
  return true;
}
module.exports={render,run};
