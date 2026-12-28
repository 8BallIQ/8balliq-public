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
      const file = url.split('?')[0].replace(/^\//,'');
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
  assert.equal((page.match(/aria-label="Enlarge /g)||[]).length,10);
  assert.equal((page.match(/class="iqvalue"/g)||[]).length,5);
  assert.match(page,/either corner pocket at that end/);
  assert.doesNotMatch(page,/Sign-up disabled|DESIGN PREVIEW|\$49|nearest corner pocket/);
});
test('simulated opt-in, all click events, withdrawal and non-production suppression',()=>{
  const urls=links.filter(u=>/join-launch-list|instagram.com|facebook.com/.test(u));
  assert.equal(urls.length,5);
  for(const origin of ['http://127.0.0.1:8926','https://8balliq.com']){
    const controls={},tags=[],events=[];
    let saved, reload=false;
    const document={cookie:'',referrer:'',getElementById:id=>controls[id]??={focus(){},setAttribute(){}},
      querySelectorAll:q=>{assert.equal(q,'a[href]');return urls.map(href=>({href,addEventListener:(_,fn)=>events.push(fn)}))},
      head:{appendChild:s=>tags.push(s.src)},createElement:()=>({})};
    const window={addEventListener(){}};
    vm.runInNewContext(read('consent.js'),{document,window,URL,location:{origin,pathname:'/',reload(){reload=true}},
      localStorage:{getItem:()=>saved,setItem:(_,v)=>{saved=v}},setTimeout(){},clearTimeout(){}});
    controls.decline.onclick();events.forEach(f=>f());assert.equal(tags.length,0);
    controls.accept.onclick();events.forEach(f=>f());
    if(origin.startsWith('https:')){
      assert.equal(tags.length,1);
      assert.deepEqual(window.dataLayer.filter(x=>x[0]==='event').map(x=>x[1]).join(','),'waitlist_click,waitlist_click,social_click,social_click,waitlist_click');
      controls.decline.onclick();assert.ok(reload);
    } else assert.equal(tags.length,0);
  }
});
