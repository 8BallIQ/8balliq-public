(() => {
  'use strict';
  const modal = document.createElement('dialog');
  modal.id = 'launch';
  modal.setAttribute('aria-labelledby', 'join-title');
  modal.innerHTML = `
    <button class="close" aria-label="Close launch list" type="button">×</button>
    <img alt="8-Ball IQ" src="/logo.png">
    <h2 id="join-title" tabindex="-1">Join the launch list</h2>
    <div class="entry">
      <p>Get a first look at 8-Ball IQ and find out when you can start training.</p>
      <form method="post" action="/api/launch-list">
        <div class="names">
          <label>First name<input name="first" required maxlength="60" autocomplete="given-name"></label>
          <label>Last name<input name="last" required maxlength="60" autocomplete="family-name"></label>
        </div>
        <label>Email address<input type="email" name="email" autocomplete="email" maxlength="254" required placeholder="you@example.com"></label>
        <label>Country<input name="country" list="join-countries" autocomplete="country-name" maxlength="70" required placeholder="Start typing your country"></label>
        <datalist id="join-countries"></datalist>
        <label>Playing level<select name="level" required>
          <option value="">Select your playing level</option>
          <option>Beginner</option><option>Recreational / social</option><option>Club / league</option>
          <option>Advanced / open competition</option><option>State / regional representative</option>
          <option>National / international representative</option><option>Professional</option><option>Not sure yet</option>
        </select></label>
        <label>Plan interest (optional)<select name="plan">
          <option value="">Choose a plan if you have one in mind</option>
          <option>Free</option><option>Plus</option><option>Pro</option><option>PSC Coaching</option><option>Not sure yet</option>
        </select></label>
        <div class="trap" aria-hidden="true"><label>Leave blank<input tabindex="-1" autocomplete="off" name="website"></label></div>
        <label class="agree"><input type="checkbox" name="consent" value="yes" required><span>I agree to receive 8-Ball IQ launch emails and previews. I can unsubscribe at any time.</span></label>
        <div role="alert"></div>
        <button class="primary" type="submit">Join the launch list →</button>
        <p class="note">No account or payment needed. <a href="/privacy.html" target="_blank" rel="noopener">Privacy</a></p>
      </form>
    </div>
    <div class="success" hidden>
      <p>Keep an eye on your inbox for launch updates. In the meantime, follow 8-Ball IQ for tips and previews.</p>
      <div class="channels"><a href="https://www.facebook.com/8balliq/" target="_blank" rel="noopener">Facebook ↗</a><a href="https://www.instagram.com/8balliq/" target="_blank" rel="noopener">Instagram ↗</a></div>
      <button type="button" class="primary">Explore 8-Ball IQ</button>
    </div>`;
  document.body.append(modal);
  const find = selector => modal.querySelector(selector);
  const form = find('form'), title = find('h2'), button = find('[type=submit]');
  const error = find('[role=alert]');
  const regions = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW';
  if (typeof Intl.DisplayNames === 'function') {
    const names = new Intl.DisplayNames(['en-AU'],{type:'region'});
    regions.split(' ').map(code=>names.of(code)).sort().forEach(name=>find('datalist').append(new Option(name,name)));
  }
  const direct = location.pathname === '/join';
  const show = () => { if (!modal.open) modal.showModal(); title.focus(); };
  const close = () => modal.close();
  find('.close').onclick = find('.success button').onclick = close;
  modal.addEventListener('close', () => {
    if (location.pathname === '/join') history.replaceState(null,'','/');
  });
  document.querySelectorAll('a.join').forEach(link=>{
    link.href = '/join';
    link.removeAttribute('target');
    link.addEventListener('click', e=>{
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault();
      show();
    });
  });
  form.addEventListener('submit', async event=>{
    event.preventDefault();
    if(button.disabled) return;
    error.textContent = '';
    button.disabled = true;
    button.textContent = 'Joining…';
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(),25000);
    try {
      const data = Object.fromEntries(new FormData(form));
      if (window.launchAttribution) data.meta = window.launchAttribution();
      const res = await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data),signal:controller.signal,credentials:'omit',referrerPolicy:'origin'});
      if (res.status===429) {error.textContent='Please wait a few minutes before trying again.';return;}
      if (res.status===400) {error.textContent='Check your name, email, country and playing level, then try again.';return;}
      if (!res.ok || (await res.json()).ok!==true) throw Error('Unconfirmed');
      form.reset();
      find('.entry').hidden=true;
      find('.success').hidden=false;
      title.textContent=data.first ? 'You’re on the list, '+data.first.trim()+'!' : 'You’re on the list!';
      if (modal.open) title.focus();
      window.dispatchEvent(new Event('launch-list-confirmed'));
    } catch {
      error.textContent='We couldn’t confirm your registration. Please try again or email dan@8balliq.com.';
    } finally {
      clearTimeout(timer);
      button.disabled=false;
      button.textContent='Join the launch list →';
    }
  });
  if(direct) show();
})();
