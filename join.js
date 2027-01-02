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
        <label>Country<select name="country" required autocomplete="country-name">
          <option value="">Select your country</option>
        </select></label>
        <label>Playing level<select name="level" required>
          <option value="">Select your playing level</option>
          <option>Beginner</option><option>Recreational / social</option><option>Club / league</option>
          <option>Advanced / open competition</option><option>State / regional representative</option>
          <option>National / international representative</option><option>Professional</option><option>Not sure yet</option>
        </select></label>
        <div class="trap" aria-hidden="true"><label>Leave blank<input tabindex="-1" autocomplete="off" name="website"></label></div>
        <label class="agree"><input type="checkbox" name="consent" value="yes" required><span>I agree to receive 8-Ball IQ launch emails and previews. I can unsubscribe at any time.</span></label>
        <div id="campaign-choice" hidden><label class="agree"><input id="launch-campaign" type="checkbox"><span>Include the campaign and ad that brought me here with my registration (optional)</span></label></div>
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
  const landing = location.pathname === '/join' && document.querySelector?.('main > #join.card');
  if (landing) {
    modal.querySelector('.close').remove();
    modal.querySelector('img').remove();
    modal.querySelector('[name=last]').closest('label').remove();
    modal.querySelector('[name=first]').placeholder='First name';
    const level=modal.querySelector('[name=level]');
    level.required=false;
    level.before(Object.assign(document.createElement('em'),{textContent:' (optional)'}));
    modal.querySelector('.entry p').textContent='Get training previews and an email when 8-Ball IQ opens to players.';
    modal.querySelector('.note').outerHTML='<small>Free plan available at launch. No card needed. <a href="/privacy.html" target="_blank" rel="noopener">Privacy</a></small>';
    landing.append(modal);
  } else document.body.append(modal);
  const find = selector => modal.querySelector(selector);
  const form = find('form'), title = find('h2'), button = find('[type=submit]');
  const error = find('[role=alert]');
  const country = find('[name=country]');
  const countries = new Map([
    ["AD","Andorra"],
    ["AE","United Arab Emirates"],
    ["AF","Afghanistan"],
    ["AG","Antigua and Barbuda"],
    ["AI","Anguilla"],
    ["AL","Albania"],
    ["AM","Armenia"],
    ["AO","Angola"],
    ["AQ","Antarctica"],
    ["AR","Argentina"],
    ["AS","American Samoa"],
    ["AT","Austria"],
    ["AU","Australia"],
    ["AW","Aruba"],
    ["AX","Åland Islands"],
    ["AZ","Azerbaijan"],
    ["BA","Bosnia and Herzegovina"],
    ["BB","Barbados"],
    ["BD","Bangladesh"],
    ["BE","Belgium"],
    ["BF","Burkina Faso"],
    ["BG","Bulgaria"],
    ["BH","Bahrain"],
    ["BI","Burundi"],
    ["BJ","Benin"],
    ["BL","St Barthélemy"],
    ["BM","Bermuda"],
    ["BN","Brunei"],
    ["BO","Bolivia"],
    ["BQ","Caribbean Netherlands"],
    ["BR","Brazil"],
    ["BS","Bahamas"],
    ["BT","Bhutan"],
    ["BV","Bouvet Island"],
    ["BW","Botswana"],
    ["BY","Belarus"],
    ["BZ","Belize"],
    ["CA","Canada"],
    ["CC","Cocos (Keeling) Islands"],
    ["CD","Congo - Kinshasa"],
    ["CF","Central African Republic"],
    ["CG","Congo - Brazzaville"],
    ["CH","Switzerland"],
    ["CI","Côte d’Ivoire"],
    ["CK","Cook Islands"],
    ["CL","Chile"],
    ["CM","Cameroon"],
    ["CN","China"],
    ["CO","Colombia"],
    ["CR","Costa Rica"],
    ["CU","Cuba"],
    ["CV","Cape Verde"],
    ["CW","Curaçao"],
    ["CX","Christmas Island"],
    ["CY","Cyprus"],
    ["CZ","Czechia"],
    ["DE","Germany"],
    ["DJ","Djibouti"],
    ["DK","Denmark"],
    ["DM","Dominica"],
    ["DO","Dominican Republic"],
    ["DZ","Algeria"],
    ["EC","Ecuador"],
    ["EE","Estonia"],
    ["EG","Egypt"],
    ["EH","Western Sahara"],
    ["ER","Eritrea"],
    ["ES","Spain"],
    ["ET","Ethiopia"],
    ["FI","Finland"],
    ["FJ","Fiji"],
    ["FK","Falkland Islands"],
    ["FM","Micronesia"],
    ["FO","Faroe Islands"],
    ["FR","France"],
    ["GA","Gabon"],
    ["GB","United Kingdom"],
    ["GD","Grenada"],
    ["GE","Georgia"],
    ["GF","French Guiana"],
    ["GG","Guernsey"],
    ["GH","Ghana"],
    ["GI","Gibraltar"],
    ["GL","Greenland"],
    ["GM","Gambia"],
    ["GN","Guinea"],
    ["GP","Guadeloupe"],
    ["GQ","Equatorial Guinea"],
    ["GR","Greece"],
    ["GS","South Georgia and South Sandwich Islands"],
    ["GT","Guatemala"],
    ["GU","Guam"],
    ["GW","Guinea-Bissau"],
    ["GY","Guyana"],
    ["HK","Hong Kong SAR China"],
    ["HM","Heard Island and McDonald Islands"],
    ["HN","Honduras"],
    ["HR","Croatia"],
    ["HT","Haiti"],
    ["HU","Hungary"],
    ["ID","Indonesia"],
    ["IE","Ireland"],
    ["IL","Israel"],
    ["IM","Isle of Man"],
    ["IN","India"],
    ["IO","British Indian Ocean Territory"],
    ["IQ","Iraq"],
    ["IR","Iran"],
    ["IS","Iceland"],
    ["IT","Italy"],
    ["JE","Jersey"],
    ["JM","Jamaica"],
    ["JO","Jordan"],
    ["JP","Japan"],
    ["KE","Kenya"],
    ["KG","Kyrgyzstan"],
    ["KH","Cambodia"],
    ["KI","Kiribati"],
    ["KM","Comoros"],
    ["KN","St Kitts and Nevis"],
    ["KP","North Korea"],
    ["KR","South Korea"],
    ["KW","Kuwait"],
    ["KY","Cayman Islands"],
    ["KZ","Kazakhstan"],
    ["LA","Laos"],
    ["LB","Lebanon"],
    ["LC","St Lucia"],
    ["LI","Liechtenstein"],
    ["LK","Sri Lanka"],
    ["LR","Liberia"],
    ["LS","Lesotho"],
    ["LT","Lithuania"],
    ["LU","Luxembourg"],
    ["LV","Latvia"],
    ["LY","Libya"],
    ["MA","Morocco"],
    ["MC","Monaco"],
    ["MD","Moldova"],
    ["ME","Montenegro"],
    ["MF","St Martin"],
    ["MG","Madagascar"],
    ["MH","Marshall Islands"],
    ["MK","North Macedonia"],
    ["ML","Mali"],
    ["MM","Myanmar (Burma)"],
    ["MN","Mongolia"],
    ["MO","Macao SAR China"],
    ["MP","Northern Mariana Islands"],
    ["MQ","Martinique"],
    ["MR","Mauritania"],
    ["MS","Montserrat"],
    ["MT","Malta"],
    ["MU","Mauritius"],
    ["MV","Maldives"],
    ["MW","Malawi"],
    ["MX","Mexico"],
    ["MY","Malaysia"],
    ["MZ","Mozambique"],
    ["NA","Namibia"],
    ["NC","New Caledonia"],
    ["NE","Niger"],
    ["NF","Norfolk Island"],
    ["NG","Nigeria"],
    ["NI","Nicaragua"],
    ["NL","Netherlands"],
    ["NO","Norway"],
    ["NP","Nepal"],
    ["NR","Nauru"],
    ["NU","Niue"],
    ["NZ","New Zealand"],
    ["OM","Oman"],
    ["PA","Panama"],
    ["PE","Peru"],
    ["PF","French Polynesia"],
    ["PG","Papua New Guinea"],
    ["PH","Philippines"],
    ["PK","Pakistan"],
    ["PL","Poland"],
    ["PM","St Pierre and Miquelon"],
    ["PN","Pitcairn Islands"],
    ["PR","Puerto Rico"],
    ["PS","Palestinian Territories"],
    ["PT","Portugal"],
    ["PW","Palau"],
    ["PY","Paraguay"],
    ["QA","Qatar"],
    ["RE","Réunion"],
    ["RO","Romania"],
    ["RS","Serbia"],
    ["RU","Russia"],
    ["RW","Rwanda"],
    ["SA","Saudi Arabia"],
    ["SB","Solomon Islands"],
    ["SC","Seychelles"],
    ["SD","Sudan"],
    ["SE","Sweden"],
    ["SG","Singapore"],
    ["SH","St Helena"],
    ["SI","Slovenia"],
    ["SJ","Svalbard and Jan Mayen"],
    ["SK","Slovakia"],
    ["SL","Sierra Leone"],
    ["SM","San Marino"],
    ["SN","Senegal"],
    ["SO","Somalia"],
    ["SR","Suriname"],
    ["SS","South Sudan"],
    ["ST","São Tomé and Príncipe"],
    ["SV","El Salvador"],
    ["SX","Sint Maarten"],
    ["SY","Syria"],
    ["SZ","Eswatini"],
    ["TC","Turks and Caicos Islands"],
    ["TD","Chad"],
    ["TF","French Southern Territories"],
    ["TG","Togo"],
    ["TH","Thailand"],
    ["TJ","Tajikistan"],
    ["TK","Tokelau"],
    ["TL","Timor-Leste"],
    ["TM","Turkmenistan"],
    ["TN","Tunisia"],
    ["TO","Tonga"],
    ["TR","Türkiye"],
    ["TT","Trinidad and Tobago"],
    ["TV","Tuvalu"],
    ["TW","Taiwan"],
    ["TZ","Tanzania"],
    ["UA","Ukraine"],
    ["UG","Uganda"],
    ["UM","US Outlying Islands"],
    ["US","United States"],
    ["UY","Uruguay"],
    ["UZ","Uzbekistan"],
    ["VA","Vatican City"],
    ["VC","St Vincent and the Grenadines"],
    ["VE","Venezuela"],
    ["VG","British Virgin Islands"],
    ["VI","US Virgin Islands"],
    ["VN","Vietnam"],
    ["VU","Vanuatu"],
    ["WF","Wallis and Futuna"],
    ["WS","Samoa"],
    ["YE","Yemen"],
    ["YT","Mayotte"],
    ["ZA","South Africa"],
    ["ZM","Zambia"],
    ["ZW","Zimbabwe"]
  ]);
  [...countries.values()].sort((a,b)=>a.localeCompare(b,'en-AU')).forEach(name=>country.append(new Option(name,name)));
  let requested = false, edited = false;
  for (const event of ['input','change']) country.addEventListener(event,()=>{edited=true});
  async function suggestCountry(){
    if (requested || country.value) return;
    requested = true;
    try {
      const result = await fetch('/api/launch-country',{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
      if (!result.ok) return;
      const name = countries.get((await result.json()).country);
      if (name && !edited && !country.value && document.activeElement!==country) country.value=name;
    } catch { /* No suggestion needed to join. */ }
  }
  const direct = location.pathname === '/join';
  const show = () => { if (!modal.open) { modal.showModal(); if (!find('.entry').hidden) window.dispatchEvent(new Event('launch-list-open')); } title.focus(); suggestCountry(); };
  const close = () => modal.close();
  if (landing) find('.success button').onclick=()=>location.assign('/');
  else find('.close').onclick = find('.success button').onclick = close;
  modal.addEventListener('close', () => {
    window.dispatchEvent(new Event('launch-list-close'));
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
  function started(event) {
    if (event.isTrusted && ['first','last','email','country','level'].includes(event.target.name))
      window.dispatchEvent(new Event('launch-list-start'));
  }
  form.addEventListener('input',started);
  form.addEventListener('change',started);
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
      if (landing) data.formVariant='ad-landing';
      if (window.launchAttribution) data.meta = window.launchAttribution();
      if (window.launchFormToken) data.funnel = window.launchFormToken();
      const res = await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data),signal:controller.signal,credentials:'omit',referrerPolicy:'origin'});
      if (res.status===429) {error.textContent='Please wait a few minutes before trying again.';return;}
      if (res.status===400) {error.textContent='Check your name, email, country and playing level, then try again.';return;}
      const response = res.ok && await res.json();
      if (response.ok!==true) throw Error('Unconfirmed');
      form.reset();
      window.dispatchEvent(new Event('launch-list-ready'));
      find('.entry').hidden=true;
      find('.success').hidden=false;
      title.textContent=data.first ? 'You’re on the list, '+data.first.trim()+'!' : 'You’re on the list!';
      if (landing) landing.scrollIntoView({block:'start'});
      if (modal.open) title.focus();
      window.dispatchEvent(new Event('launch-list-confirmed'));
      if (response.created === true) window.dispatchEvent(new Event('launch-list-new'));
    } catch {
      error.textContent='We couldn’t confirm your registration. Please try again or email dan@8balliq.com.';
    } finally {
      clearTimeout(timer);
      button.disabled=false;
      button.textContent='Join the launch list →';
    }
  });
  window.dispatchEvent(new Event('launch-list-ready'));
  if (landing) {
    // Inline registration must not scroll past the ad headline on small screens.
    modal.setAttribute('open','');
    window.dispatchEvent(new Event('launch-list-open'));
    suggestCountry();
  } else if(direct) show();
})();
