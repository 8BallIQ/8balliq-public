(() => {
  'use strict';
  const id = 'G-LPXYW2DRGM';
  const key = '8biq.analytics.v1';
  const lifetime = 180 * 86400000;
  const byId = name => document.getElementById(name);
  const choices = byId('choices'), preferences = byId('preferences'), settings = byId('settings');
  const publicHost = location.origin === 'https://8balliq.com' && ['/', '/index.html', '/join', '/features', '/iq-engine', '/pricing'].includes(location.pathname);
  let active = false, expiryTimer, available = true;
  function read() {
    try {
      const item = JSON.parse(localStorage.getItem(key));
      if (item && ['yes', 'no'].includes(item.value) && item.until > Date.now()) return item;
    } catch { available = false; }
    return null;
  }
  const visitKey = '8biq.visit.v1';
  // One short-lived visit per tab and ad. Never read field values here.
  const funnelKey = '8biq.form.v1';
  let current;
  function forgetForm() {
    current = null;
    try { sessionStorage.removeItem(funnelKey); } catch {}
  }
  function formEvent(stage) {
    try {
      const choice = read();
      if (!publicHost || !active || choice?.value !== 'yes' || !byId('launch')?.open || byId('launch').querySelector('.entry')?.hidden) return;
      const tag = window.launchAttribution()?.content?.toLowerCase();
      const index = ['ad01_getting_better','ad02_tennis','ad03_iq_engine','ad04_break_run'].indexOf(tag);
      const ad = index >= 0 ? 'AD0'+(index+1) : tag ? 'Other' : 'Untagged';
      let v = current;
      try { v = JSON.parse(sessionStorage.getItem(funnelKey)) || v; } catch {}
      if (!v || v.until <= Date.now() || v.choice !== choice.until || v.ad !== ad) {
        if (stage === 3) return;
        v = {id:crypto.randomUUID(), ad, until:Date.now()+1800000, choice:choice.until, stage:0};
      }
      const event = {id:v.id,ad};
      if (stage === 3) return event;
      if (stage <= v.stage) return;
      v.stage = stage;
      current = v;
      try { sessionStorage.setItem(funnelKey,JSON.stringify(v)); } catch {}
      fetch('/api/launch-funnel',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',
        headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify({...event,stage})}).catch(()=>{});
    } catch { /* Measurement never blocks registration. */ }
  }
  window.launchFormToken = () => formEvent(3);
  window.addEventListener('launch-list-open',()=>formEvent(1));
  window.addEventListener('launch-list-start',()=>formEvent(2));
  window.addEventListener('launch-list-confirmed',forgetForm);
  function clearAnalytics() {
    forgetForm();
    try { sessionStorage.removeItem(visitKey); } catch {}
    if (!publicHost) return;
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.trim().split('=')[0];
      if (!/^_ga(?:_LPXYW2DRGM)?$/.test(name)) continue;
      for (const scope of ['', '; Domain=8balliq.com']) {
        document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + scope;
      }
    }
  }
  function gtag() { window.dataLayer.push(arguments); }
  function enable() {
    if (active || !publicHost) return;
    active = true;
    rememberVisit();
    formEvent(1);
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    gtag('consent', 'default', {analytics_storage:'granted', ad_storage:'denied',
      ad_user_data:'denied', ad_personalization:'denied'});
    let source = '';
    try { source = new URL(document.referrer).origin + '/'; } catch {}
    gtag('set', {page_location:location.origin + (location.pathname === '/index.html' ? '/' : location.pathname), page_referrer:source,
      allow_google_signals:false, allow_ad_personalization_signals:false, cookie_update:false});
    window.dataLayer.push({'gtm.start':Date.now(), event:'gtm.js'});
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-KH6GF2SL';
    document.head.appendChild(script);
  }
  function show(open) {
    choices.hidden = !open;
    preferences.hidden = open;
    settings.setAttribute('aria-expanded', String(open));
    byId('accept').textContent = active ? 'Keep enabled' : 'Accept';
    byId('decline').textContent = active ? 'Turn off' : 'Decline';
  }
  function sync() {
    const saved = read();
    clearTimeout(expiryTimer);
    if (saved) expiryTimer = setTimeout(sync, Math.min(2147483647, saved.until - Date.now() + 10));
    if (saved?.value === 'yes') enable();
    else {
      window['ga-disable-' + id] = true;
      clearAnalytics();
      if (active) { active = false; location.reload(); return; }
    }
    show(!saved);
    campaignChoice();
  }
  function decide(value) {
    try {
      localStorage.setItem(key, JSON.stringify({value, until:Date.now()+lifetime}));
      available = true;
    } catch {
      available = false;
      if (active) {
        window['ga-disable-' + id] = true;
        active = false;
        clearAnalytics();
        location.reload();
        return;
      }
    }
    if (available) sync();
    else show(false);
    if (!available) byId('feedback').textContent = 'Storage unavailable. Analytics is off for this visit.';
    settings.focus({preventScroll:true});
  }
  settings.hidden = false;
  settings.onclick = () => { const option = byId('advertising-choice'); if (option) option.hidden = false; show(true); byId('decline').focus(); };
  byId('accept').onclick = () => decide('yes');
  byId('decline').onclick = () => decide('no');
  function tags() {
    const result = {};
    if (!publicHost || !location.search) return result;
    const params = new URLSearchParams(location.search);
    for (const name of ['source','medium','campaign','content','term']) {
      const value = params.get('utm_'+name)?.trim();
      if (value && /^[a-z0-9 ./_-]{1,80}$/i.test(value)) result[name] = value;
    }
    return result;
  }
  function campaignChoice() {
    const box = byId('campaign-choice');
    if (box) box.hidden = !!read() || !Object.keys(tags()).length;
  }
  window.addEventListener('launch-list-ready', campaignChoice);
  window.addEventListener('launch-list-open', campaignChoice);
  function visit(data) {
    let referrer = '';
    try { referrer = new URL(document.referrer).hostname; } catch {}
    return {...data, page:location.pathname, device:window.innerWidth<760?'mobile':'desktop', referrer};
  }
  function rememberVisit() {
    const data = tags();
    if (!Object.keys(data).length) return;
    try { sessionStorage.setItem(visitKey, JSON.stringify({until:read().until, data:visit(data)})); } catch {}
  }
  window.launchAttribution = () => {
    const consent = read();
    if (!consent && byId('launch-campaign')?.checked) return tags();
    if (!active || consent?.value !== 'yes') return {};
    try {
      const saved = JSON.parse(sessionStorage.getItem(visitKey));
      if (saved?.until === consent.until && saved.data) return saved.data;
    } catch {}
    return visit(tags());
  };
  window.addEventListener('launch-list-confirmed', () => {
    if (active && read()?.value === 'yes') gtag('event','waitlist_signup',{send_to:id});
  });
  const links = new Map([
    [location.origin+'/join', ['waitlist_click', {}]],
    ['https://www.instagram.com/8balliq/', ['social_click', {platform:'instagram'}]],
    ['https://www.facebook.com/8balliq/', ['social_click', {platform:'facebook'}]]
  ]);
  document.querySelectorAll('a[href]').forEach(link => {
    link.addEventListener('click', () => {
      if (!active || read()?.value !== 'yes') return;
      const action = links.get(link.href);
      if (action) gtag('event', action[0], {...action[1],send_to:id});
    });
  });
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) sync(); });
  window.addEventListener('pageshow', e => { if (e.persisted) sync(); });
  sync();
  // Advertising is a separate, default-off preference. Never use analytics or email consent.
  const pixel = '3036131833428887', metaKey = '8biq.meta.v1';
  let started = false, enabled = false, metaTimer, viewed = false;
  const allowed = () => {
    try { return publicHost && Number(localStorage.getItem(metaKey)) > Date.now(); }
    catch { return false; }
  };
  function emit(name) {
    if (!enabled || !allowed()) return;
    try { window.fbq('trackSingle', pixel, name); } catch { /* Optional measurement. */ }
  }
  function viewForm() {
    const dialog = byId('launch');
    if (enabled && !viewed && dialog?.open && !dialog.querySelector('.entry').hidden) {
      viewed = true;
      emit('ViewContent');
    }
  }
  function syncMeta() {
    const yes = allowed();
    clearTimeout(metaTimer);
    const control = byId('meta-opt');
    if (control) {
      control.checked = yes;
      control.onchange = () => {
        try { localStorage.setItem(metaKey, control.checked ? String(Date.now()+lifetime) : '0'); }
        catch { control.checked = false; }
        syncMeta();
      };
    }
    if (!yes) {
      if (enabled) {
        enabled = false;
        try { window.fbq('consent','revoke'); } catch {}
      }
      if (publicHost) for (const name of ['_fbp','_fbc']) {
        for (const scope of ['', '; Domain=8balliq.com'])
          document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax' + scope;
      }
      return;
    }
    metaTimer = setTimeout(syncMeta, Math.min(2147483647,Number(localStorage.getItem(metaKey))-Date.now()+10));
    if (enabled) return;
    enabled = true;
    if (started) { window.fbq('consent','grant'); viewForm(); return; }
    started = true;
    if (!window.fbq) {
      const q = window.fbq = function() {
        if (q.callMethod) q.callMethod.apply(q, arguments);
        else q.queue.push(arguments);
      };
      window._fbq=q; q.push=q; q.loaded=true; q.version='2.0'; q.queue=[];
    }
    window.fbq('set','autoConfig',false,pixel);
    window.fbq('init',pixel);
    emit('PageView');
    viewForm();
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.appendChild(script);
  }
  window.addEventListener('launch-list-ready',syncMeta);
  window.addEventListener('launch-list-open',viewForm);
  window.addEventListener('launch-list-close',()=>{viewed=false;});
  window.addEventListener('launch-list-new',()=>emit('Lead'));
  window.addEventListener('storage',e=>{ if (!e.key || e.key===metaKey) syncMeta(); });
  window.addEventListener('pageshow',syncMeta);
  syncMeta();
})();
