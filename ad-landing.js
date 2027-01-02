(()=>{
'use strict'
const ads=[
['Progress','Are you actually','getting better?','Record your 8-ball practice and see which skills are improving, which have stalled and what deserves your next session.','My performance','performance-full.png'],
['Tennis Level 4','Can you clear','this table?','Start on yellow, alternate colours and finish on the black. Can you pot all 15 while keeping the cue ball in the blue area?','Tennis • Level 4','tennis'],
['IQ Engine','Know exactly what','to practise next.','Tell 8-Ball IQ how much time you have. The <b class="iq">ϟ IQ Engine</b> uses your results to suggest drills and explain why they matter.','Example practice plan','plan'],
['Break & Run','How often do you','break and run?','Count every break, even the dry ones. See your clearance rate, follow your streaks and find out how close you are to the next milestone.','Break & Run Dashboard','break-run.jpg']]

const tags=["ad01_getting_better","ad02_tennis","ad03_iq_engine","ad04_break_run"]
const tag=new URLSearchParams(location.search).get('utm_content')?.trim().toLowerCase()
const $=s=>document.querySelector(s),dialog=$('#zoom')
function draw(i){

 const [label,start,end,copy,caption,asset]=ads[i]
 document.title='8-Ball IQ | '+label
 const media=i===1?`<video controls muted playsinline loop preload="metadata" poster="/tennis-level-4.jpg" src="/tennis-level-4.mp4" aria-label="Tennis Level 4 animated drill"></video>`:i===2?`<div class="plan"><b class="iq">ϟ IQ Engine</b><div class="times">${[15,30,60].map(m=>'<button data-time="'+m+'">'+m+' min</button>').join('')}</div><div id="steps"></div><p>Why these drills? In this example, you’re potting well but often running too far for the next shot.</p></div>`:`<button class="shot" aria-label="Enlarge ${caption}"><img src="/${asset}" alt="${caption} with example player results"><span>Enlarge ↗</span></button>`
 $('#pitch').innerHTML=`<div class="tag">${['Player performance','Drill challenge','Personalised training','Frame analysis'][i]}</div><h1>${start} <span>${end}</span></h1><p>${copy}</p><a class="primary jump" href="#join">Join the launch list ↓</a><figure>${media}<figcaption>${caption}<span>${['Demo data','Animated drill','Pro','Plus & Pro · Demo data'][i]}</span></figcaption></figure>`
 if(i===1&&!matchMedia('(prefers-reduced-motion: reduce)').matches)$('video').play().catch(()=>{})
 if(i===2){
  function plan(m){
   document.querySelectorAll('[data-time]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.time===m))
   const mins=m===15?[5,10]:m===30?[10,15,5]:[15,25,20]
   $('#steps').innerHTML=mins.map((n,j)=>`<div>${['Straight stop shots','Top Distance Ladder','Two-ball finishes'][j]}<strong>${n} min</strong></div>`).join('')
  }
  document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>plan(+b.dataset.time));plan(30)
 }
 if($('.shot'))$('.shot').onclick=()=>{const img=$('.shot img');$('#zoom img').src=img.src;$('#zoom img').alt=img.alt;dialog.showModal()}
}

$('#zoom button').onclick=()=>dialog.close()
const shared=['/progress','/tennis','/iq','/breakrun'].indexOf(location.pathname.replace(/\/$/,''))
const views=['progress','tennis','iq','breakrun']
const params=new URLSearchParams(location.search)
const view=params.get('view')?.toLowerCase()
const organic=location.pathname==='/join' && document.body.dataset.share==='true' && views.includes(view)
if(organic){
  // Never inherit another visit's ad, token or pixel. Use the website's existing consent preference.
  const psc=view==='iq' && params.get('utm_source')==='shared' && params.get('utm_medium')==='organic' &&
    params.get('utm_campaign')==='prelaunch' && params.get('utm_term')==='psc_self_service_01'
  const choice=()=>{
    try{
      const saved=JSON.parse(localStorage.getItem('8biq.analytics.v1'))
      return saved?.until>Date.now() && ['yes','no'].includes(saved.value) ? saved.value : null
    }catch{return null}
  }
  const syncChoice=()=>{
    const box=$('#campaign-choice')
    if(!box)return
    box.hidden=!!choice()
    box.querySelector('span').textContent='Include the shared link and page I used with my registration (optional).'
  }
  window.addEventListener('launch-list-ready',syncChoice)
  window.addEventListener('storage',syncChoice)
  window.addEventListener('pageshow',syncChoice)
  window.launchAttribution=()=>{
    const saved=choice()
    if(saved==='no'||(!saved&&!$('#launch-campaign')?.checked))return {}
    return {source:'shared',medium:'organic',campaign:'prelaunch',content:'organic_'+view,...(psc?{term:'psc_self_service_01'}:{}),page:'/join',device:window.innerWidth<760?'mobile':'desktop'}
  }
}
draw(organic ? views.indexOf(view) : shared>=0 ? shared : Math.max(0,tags.indexOf(tag)))
document.querySelectorAll('a[href="#join"]').forEach(a=>a.onclick=e=>{
  e.preventDefault()
  $('#join').scrollIntoView({block:'start'})
  const target=$('#launch .entry')?.hidden?$('#join-title'):$('#launch [name=first]')
  target?.focus({preventScroll:true})
})
})()
