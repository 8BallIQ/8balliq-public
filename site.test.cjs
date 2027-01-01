const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = file => fs.readFileSync(file, 'utf8');
const page = read('index.html');
const links = [...page.matchAll(/<a [^>]*href="([^"]+)"/g)].map(m=>m[1]);
test('all internal links, assets and deployment files resolve', () => {
  const docker = read('Dockerfile');
  const files = [...page.matchAll(/(?:href|src)="([^"]+)"/g),...read('marketing.css').matchAll(/url\(([^)]+)\)/g)];
  for(const [,url] of files){
    if(url.startsWith('#')) assert.ok(page.includes('id="'+url.slice(1)+'"'),url);
    else if(!url.startsWith('https:')){
      const file = url.split('?')[0].replace(/^\//,'').replace(/^(features|iq-engine|pricing)$/, '$1.html');
      assert.ok(fs.existsSync(file),file);
      assert.ok(docker.includes(file.startsWith('assets/')?'COPY assets/':file),file);
    }
  }
});
test('approved content, SEO and gallery',()=>{
  assert.equal((page.match(/<h1>/g)||[]).length,1);
  assert.match(page,/<title>8-Ball IQ \| Pool Training/);
  assert.ok(page.includes('rel="canonical" href="https://8balliq.com/"'));
  assert.equal(JSON.parse(page.split('application/ld+json">')[1].split('</script>')[0])['@graph'].length,2);
  for (const key of ['og:image','google-site-verification','msvalidate.01','twitter:image']) assert.ok(page.includes('"'+key+'"'));
  assert.equal((page.match(/aria-label="Enlarge /g)||[]).length,12);
  assert.equal((page.match(/class="iqvalue"/g)||[]).length,5);
  assert.match(page,/either corner pocket at that end/);
  assert.doesNotMatch(page,/Sign-up disabled|DESIGN PREVIEW|\$49|nearest corner pocket/);
});
test('simulated opt-in, all click events, withdrawal and non-production suppression',()=>{
  const urls=links.filter(u=>/join-launch-list|instagram.com|facebook.com/.test(u));
  assert.equal(urls.length,5);
  for(const pathname of ['/', '/features', '/iq-engine', '/pricing']) for(const origin of ['http://127.0.0.1:8926','https://8balliq.com']){
    const controls={},tags=[],events=[];
    let saved, reload=false;
    const document={cookie:'',referrer:'',getElementById:id=>controls[id]??={focus(){},setAttribute(){}},
      querySelectorAll:q=>{assert.equal(q,'a[href]');return urls.map(href=>({href,addEventListener:(_,fn)=>events.push(fn)}))},
      head:{appendChild:s=>tags.push(s.src)},createElement:()=>({})};
    const window={addEventListener(){}};
    vm.runInNewContext(read('consent.js'),{document,window,URL,location:{origin,pathname,reload(){reload=true}},
      localStorage:{getItem:()=>saved,setItem:(_,v)=>{saved=v}},setTimeout(){},clearTimeout(){}});
    controls.decline.onclick();events.forEach(f=>f());assert.equal(tags.length,0);
    controls.accept.onclick();events.forEach(f=>f());
    if(origin.startsWith('https:')){
      assert.equal(tags.length,1);
      assert.ok(window.dataLayer.some(x=>x[0]==='set' && x[1].page_location===origin+pathname));
      assert.deepEqual(window.dataLayer.filter(x=>x[0]==='event').map(x=>x[1]).join(','),'waitlist_click,waitlist_click,social_click,social_click,waitlist_click');
      controls.decline.onclick();assert.ok(reload);
    } else assert.equal(tags.length,0);
  }
});

test('product pages have working links, unique metadata and launch access',()=>{
  const titles=new Set(), descriptions=new Set();
  for(const slug of ['features','iq-engine','pricing']){
    const html=read(slug+'.html'), url='https://8balliq.com/'+slug;
    assert.ok(links.includes('/'+slug) && read('sitemap.xml').includes('<loc>'+url+'</loc>'));
    assert.ok(html.includes('rel="canonical" href="'+url+'"') && html.includes('property="og:url" content="'+url+'"'));
    assert.equal(html.match(/<h1>/g).length,1);
    assert.ok(html.includes('https://link.8balliq.com/join-launch-list'));
    assert.doesNotMatch(html,/\$49/);
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1]);
    for(const [,href] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
      if(href.startsWith('https:')) continue;
      const [file,fragment]=href.split('#');
      if(fragment) assert.ok((file==='/'?page:html).includes('id="'+fragment+'"'),href);
      if(file && file!=='/') assert.ok(fs.existsSync(file.slice(1)+'.html') || fs.existsSync(file.replace(/^\//,'').split('?')[0]),href);
    }
  }
  assert.equal(titles.size,3);
  assert.equal(descriptions.size,3);
  assert.ok(read('pricing.html').includes(page.split('<div class="plans">')[1].split('</details>')[0]));
});

test('Tennis demo is shipped and Break & Run is paid only', () => {
  assert.match(page, /<video [^>]*controls playsinline muted loop[^>]*src="tennis-level-4.mp4"/);
  assert.ok(fs.existsSync('tennis-level-4.jpg') && read('Dockerfile').includes('tennis-level-4.jpg'));
  for (const html of [page, read('pricing.html')]) {
    const cards = [...html.matchAll(/<h3>(Free|Plus|Pro)<\/h3>(.*?)<\/ul>/gs)];
    assert.deepEqual(cards.filter(m => m[2].includes('Break &amp; Run Dashboard')).map(m => m[1]), ['Plus','Pro']);
    assert.ok(html.includes('Break &amp; Run Dashboard</th><td>No</td><td>Yes</td><td>Yes</td>'));
  }
});

test('Both galleries show the paid dashboard before Achievements', () => {
  for (const html of [page, read('features.html')]) {
    assert.deepEqual([...html.matchAll(/<label for="t([0-9])">/g)].map(m=>m[1]), ['0','1','2','3','4']);
    const panel = html.split('class="preview p3"')[1].split('class="preview p4"')[0];
    assert.ok(html.includes('Break &amp; Run <span>PLUS &amp; PRO</span>'));
    assert.ok(panel.includes('break-run.jpg') && panel.includes('break-run-phone.jpg'));
    assert.ok(panel.includes(html === page ? 'href="#pricing"' : 'href="/pricing"'));
    assert.ok(html.includes('05 &nbsp; / &nbsp; ACHIEVEMENTS'));
  }
});

const apiSource=read('launch.cjs');
const sandbox={module:{exports:{}},require:n=>n==='geoip-country'?{lookup:ip=>ip==='8.8.8.8'?{country:'US'}:null}:n==='pg'?{}:n==='google-auth-library'?{OAuth2Client:class {}}:require(n)};
vm.runInNewContext(apiSource,sandbox);
const api=sandbox.module.exports;
test('Names, email, playing level, consent and optional plan',()=>{
  const record={first:'Test',last:"O'Connor",email:' Test@Example.com ',country:'Australia',level:'Club / league',consent:'yes'};
  assert.equal(api.parse(record)[0],'test@example.com');
  assert.equal(api.parse(record)[5],'');
  assert.equal(api.parse({...record,plan:'Pro'})[5],'Pro');
  for(const invalid of [{first:''},{last:''},{email:'bad'},{consent:''},{country:'=BAD()'},{level:'x'},{plan:'x'},{website:'bot'}])
    assert.equal(api.parse({...record,...invalid}),undefined);
});
test('Branded direct route, safe origin and authenticated sync',async()=>{
  assert.ok(read('public.conf').includes('location = /join '));
  for(const f of ['index.html','pricing.html','features.html','iq-engine.html'])assert.ok(read(f).includes('/join.js'));
  for(const url of ['/api/launch-list','/api/launch-sync']){
    let status;
    await api.handle({url,method:'POST',headers:{'content-type':'application/json',origin:'https://example.com'},setEncoding(){return ['{}']}},{writeHead(s){status=s},end(){}});
    assert.equal(status,403);
  }
  for(let i=0;i<12;i++)assert.ok(api.allow('127.0.0.1'));
  assert.equal(api.allow('127.0.0.1'),false);
});
test('Country response is uncached and excludes raw addresses',async()=>{
  for(const [chain,country] of [['8.8.8.8','US'],['1.2.3.4, 8.8.8.8, 10.0.0.1','US'],['8.8.8.8, bad, 10.0.0.1',null],['',null]]){
    await api.handle({url:'/api/launch-country',method:'GET',headers:{'x-forwarded-for':chain}},{
      writeHead(s,h){assert.equal(s,200);assert.equal(h['Cache-Control'],'no-store')},
      end(body){assert.deepEqual(JSON.parse(body),{country})}
    });
  }
});
test('All dropdown choices pass signup validation',()=>{
  for(const [,country] of read('join.js').matchAll(/\["[A-Z]{2}","([^"]+)"\]/g))
    assert.ok(api.parse({first:'Test',last:'Test',country,email:'test@example.com',level:'Beginner',consent:'yes'}),country);
});
