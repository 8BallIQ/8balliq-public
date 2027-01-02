'use strict';
const {readSEO}=require('./seo-result.cjs');
const render = (r,seo)=>{
const rows=r.breakdown||[],group=k=>rows.filter(x=>x.k===k),num=(k,v,m='total')=>+(group(k).find(x=>x.v===v)?.[m]||0),sum=a=>a.reduce((x,y)=>x+Number(y),0),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),t=r.trend.map(Number),y=t[13],w=sum(t.slice(7)),prev=sum(t.slice(0,7)),total=sum(group('ad').map(x=>x.total)),[web,,wel,alerts,retries,missing,pending]=r.health,pct=(a,b)=>b?Math.round(100*a/b)+'%':'N/A',ads=['ad01','ad02','ad03','ad04'],names=['AD01 · Getting Better','AD02 · Tennis Challenge','AD03 · IQ Engine','AD04 · Break & Run'],paid=sum(['Plus','Pro','PSC Coaching'].map(p=>num('plan',p))),answers=total-num('plan','Unspecified'),peak=group('hour').filter(x=>x.total===group('hour')[0].total),date=r.report_date
if(w>total||web+num('ad','Original form')!==total||t.length!==14)throw Error('Check report totals')
const organicViews=['organic_progress','organic_tennis','organic_iq','organic_breakrun']
const organicNames=['Progress','Tennis Level 4','IQ Engine','Break & Run']
const font="'DM Sans',Arial,sans-serif"
const paint=c=>'background-color:'+c+';box-shadow:inset 0 0 0 3000px '+c+';'
const navy=paint('#101f33'),card=paint('#162a42')
const title=s=>`</div><div class="panel" style="${card}margin:22px 0 0;padding:23px;border:1px solid #2a415a;border-radius:17px"><h2 style="margin:0 0 14px;font:700 20px/1.3 ${font};color:#58eaff">${s}</h2>`
const cell=s=>s==='AD03 · IQ Engine'?'<span>AD03 · </span><span style="white-space:nowrap;color:#d5baff;font-weight:700;letter-spacing:.015em"><span aria-hidden="true" style="color:#f4deff;font:1.2em/1 Arial">ϟ</span> IQ Engine</span>':esc(s)
const table=(head,body)=>`<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;font:14px/1.4 ${font};color:#eff7ff">${[head,...body].map((a,i)=>`<tr>${a.map((s,j)=>`<td align="${j?'right':'left'}" style="padding:9px 3px;border-bottom:1px solid #304962;${i?'':'color:#b6c9dd;font-weight:bold'}">${cell(s)}</td>`).join('')}</tr>`).join('')}</table>`,stats=(k,v,label=v)=>[label,...['yesterday','week','total'].map(m=>num(k,v,m))],metric=(v,l)=>`<td width="33%" style="${card}border-radius:12px;padding:15px 3px;text-align:center;color:#cbe2f2;font:13px ${font}"><b style="font-size:27px;color:#58eaff">${v}</b><br>${l}</td>`,top=group('level')[0],leaders=ads.filter(a=>num('ad',a,'week')>0&&num('ad',a,'week')===Math.max(...ads.map(b=>num('ad',b,'week')))),adCount=sum(ads.map(a=>num('ad',a))),high=Math.max(...t,1)
// One row per consented form visit, grouped by the Perth day it opened.
function funnel(){
 if(!Array.isArray(r.funnel)) return '<p>Form tracking data unavailable for this day.</p>'
 const keys=['views','starts','abandoned','repeats','signups']
 const totals=keys.map(k=>sum(r.funnel.map(x=>x[k])))
 const [views,starts,abandoned,repeats,signups]=totals
 const line=(ad,a)=>[ad,...a,a[0]?pct(a[4],a[0]):'N/A']
 const list=['AD01','AD02','AD03','AD04','Other','Untagged'].map(ad=>{
   const row=r.funnel.find(x=>x.ad===ad)
   return line(ad,keys.map(k=>Number(row?.[k]||0)))
 })
 const intro=views?`<b style="color:#eff7ff">${views} opened · ${starts} started · ${signups} new</b><br>${views-starts} left before starting. ${abandoned} started without finishing. ${repeats} completed with an existing email.`:'No measured visits for this day.'
 return `<p>${intro}</p>`+
   table(['Ad','Open','Start','Left','Repeat','New','Rate'],[...list,line('All',totals)]).replace('font:14px','font:13px').replace('width="100%"','class="funnel" width="100%"')+
   '<p style="font-size:13px;margin-bottom:0">Left counts starts without a completed submission. Rate is new signups divided by opens. Each visit counts once per tab and ad for up to 30 minutes, on the Perth day it opened. Only visits with analytics enabled are included. Registration totals below include all sources.</p>'
}
let running=total-sum(t)
const chart=t.map((n,i)=>{if(14-i>r.history)return '';running+=n;const dt=new Date(r.day+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()+i-13);return `<tr><td style="padding:2px 5px">${dt.toLocaleDateString('en-AU',{day:'numeric',month:'short',timeZone:'UTC'})}</td><td width="38%">${n?`<table width="${Math.round(100*n/high)||1}%" cellpadding="0" cellspacing="0"><tr><td bgcolor="#49def7" height="9" style="font-size:1px">&nbsp;</td></tr></table>`:''}</td><td align="right">${n}</td><td align="right">${running}</td></tr>`}).join('')
return `<!doctype html><html lang="en-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Daily marketing report</title>
<style>@font-face{font-family:'DM Sans';font-weight:400;src:url(https://8balliq.com/400.ttf)}@font-face{font-family:'DM Sans';font-weight:700;src:url(https://8balliq.com/700.ttf)}
@media(max-width:520px){.main{padding:20px 12px!important}.panel{padding:15px 10px!important}.panel td,.panel th{font-size:12px!important}.metrics td{font-size:11px!important}}@media(max-width:520px){.panel .funnel td{font-size:11px!important;padding:8px 1px!important}.panel .funnel td:first-child{overflow-wrap:anywhere;max-width:52px}}</style></head>
<body style="margin:0;background:#e9eff4"><table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:14px 6px">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="#101f33" style="max-width:660px;table-layout:fixed;border-radius:14px;${navy}"><tr><td><img width="660" style="display:block;width:100%;height:auto;border-radius:14px 14px 0 0;color:#58eaff" alt="8-Ball IQ | Daily marketing report" src="https://8balliq.com/daily-marketing-v1.png"></td></tr>
<tr><td class="main" align="left" bgcolor="#101f33" style="${navy}padding:32px 38px;border-radius:0 0 14px 14px;font:16px/1.5 ${font};color:#b6c9dd">
<div><h1 style="font:700 22px/1.4 ${font};color:#eff7ff;margin:0 0 6px">Hey Dan,</h1>
<p style="margin:0 0 16px">Launch list through ${date} &nbsp; | &nbsp; Perth, AWST</p>
<table class="metrics" width="100%" cellspacing="4" style="table-layout:fixed"><tr>${metric(y,'New yesterday')}${metric(w,'Last 7 days')}${metric(total,'Launch list')}</tr></table>
<p>${y} new ${y===1?'registration':'registrations'} yesterday${total>y?' ('+pct(y,total-y)+' list growth)':''}. ${r.history>=7?'Seven-day average of '+(w/7).toFixed(1)+' per day.':'Seven-day average pending a full week.'} ${r.history>=14?'Previous 7 days, '+prev+' signups'+(prev?' ('+(w>=prev?'+':'')+Math.round(100*(w-prev)/prev)+'%).':'.'):'Weekly comparison needs 14 days of history.'}</p>
${title('Signup funnel')}${funnel()}
${title('Organic shares')}${table(['Landing page','Day','7 days','Total'],[...organicViews.map((v,i)=>stats('ad',v,organicNames[i])),stats('source','Organic shares','All organic shares')])}
<p>These signups come from shared prelaunch links where the player allowed attribution. They count towards the launch list and are excluded from the paid ad funnel.</p>
${title('Pool Shark Coaching email')}
${table(['Campaign','Day','7 days','Total'],[stats('psc','psc_self_service_01','Self-service 01')])}
<p>New registrations through the PSC email link with attribution enabled. Already included in IQ Engine organic shares. Forwarded links count too.</p>
${title('01 &nbsp; Advertising')}${table(['Registration source','Day','7 days','Total'],[...ads.map((a,i)=>stats('ad',a,names[i])),...['Other tag','No ad tag','Original form'].map(a=>stats('ad',a))])}
<p>${web?adCount+' of '+web+' website registrations matched AD01 to AD04.':'No website registrations yet.'} ${num('ad','Original form')} original form entries predate ad tracking.</p>
${table(['Website platform','Day','7 days','Total'],['Facebook','Instagram','Organic shares','Other','Unknown'].map(v=>stats('source',v)))}
<p style="font-size:13px">Attribution depends on consent and link tags. Platform and ad counts describe the same registrations.</p>
${title('02 &nbsp; Audience')}${['country','level','plan'].map((k,i)=>table([['Top countries','Playing level','Plan interest'][i],'Total','Share'],group(k).slice(0,10).map(x=>[x.v,x.total,pct(x.total,total)]))+'<br>').join('')}
${answers?paid+' of '+answers+' respondents ('+pct(paid,answers)+') chose a paid option.':'No plan responses yet. The original form did not ask about plans.'}
${title('03 &nbsp; Launch list growth')}<table width="100%" style="font:13px ${font};color:#eff7ff"><tr><th align="left">Perth day</th><th></th><th align="right">New</th><th align="right">List</th></tr>${chart}</table>
<p>${r.history<14?'History covers '+(r.history||0)+' days. ':''}${peak.length?'Busiest signup hour'+(peak.length>1?'s':'')+' across the list (AWST) '+peak.map(x=>String(x.v).padStart(2,'0')+':00').sort().join(', ')+' ('+peak[0].total+' per hour).':''}</p>
${title('04 &nbsp; Email processing')}${web?table(['Website registrations','Count'],[['Welcome emails accepted',wel],['Owner alerts accepted',alerts],['Registrations with retries',retries],['Still awaiting acceptance',pending],['Missing a queue record',missing]])+'<p>Current processing status for the reporting cohort. Provider acceptance does not confirm inbox delivery.</p>':'No website registrations to check. Imported signups are outside the email queue.'}
${seo ? `${title('05 &nbsp; Website SEO')}
<p style="margin:0 0 6px"><b style="color:${seo.colour==='#04745c'?'#5ee6b4':seo.colour==='#af2433'?'#ff939c':'#ffc471'}">${esc(seo.label)}</b> &nbsp; | &nbsp; ${date}</p>
<p style="margin:0 0 8px">${esc(seo.note)}</p>
<p style="font-size:13px;margin:0">The check covers search engine access, sitemap, redirects, page metadata, links and the launch list form.</p>
<p style="margin:8px 0"><a href="${seo.url}" style="color:#58eaff;font-weight:bold">View SEO check on GitHub</a></p>` : ''}
${title('What to watch')}${pending?'Check the outstanding email records. ':''}${top?esc(top.v)+' accounts for '+top.total+' of '+total+' registrations. ':''}${leaders.length?'Highest tagged signup count in the past 7 days belongs to '+leaders.map(a=>a.toUpperCase()).join(' and ')+' ('+num('ad',leaders[0],'week')+'). Compare spend separately before changing budget.':'No signups matched the four ads in the past 7 days. Wait for tagged registrations before ranking the ads.'}</div>
<p style="text-align:center;font-size:13px;margin:26px 0 0;color:#97b2c9"><b style="color:#eff7ff;letter-spacing:1px">8-BALL <span style="color:#58eaff">IQ</span></b><br>Neon launch list through ${date} &nbsp; | &nbsp; AWST</p></td></tr></table></td></tr></table></body></html>`};

async function run(pool,send,request) {
  const {rows:[{data}]}=await pool.query('select launch.daily_marketing_funnel() as data');
  if(!data)return false;
  const seo=await readSEO(data.day,request);
  const html=render(data,seo);
  const text=html.replace(/<style>[\s\S]*?<\/style>/gi,'').replace(/<\/(tr|p|h1|h2|div)>/gi,'\n').replace(/<\/td>/gi,'  ')
    .replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\n{3,}/g,'\n\n');
  const plain=text.replace('View SEO check on GitHub','View SEO check on GitHub '+seo.url);
  await send({mode:'marketing',report:{day:data.day,html,text:plain}});
  await pool.query('select launch.marketing_accepted($1::date)',[data.day]);
  return true;
}
module.exports={render,run};
