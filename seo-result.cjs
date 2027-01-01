'use strict';

// The 06:00 Perth email covers yesterday. Today's check is scheduled for 06:17.
const workflow = '.github/workflows/public-seo.yml';
const repo = '8BallIQ/8balliq-public';
const history = 'https://github.com/' + repo + '/actions/workflows/public-seo.yml';

function summarise(day, runs) {
  const start = Date.parse(day + 'T00:00:00+08:00');
  const checks = runs.filter(r => r.path === workflow && r.head_branch === 'main' &&
    ['schedule', 'push', 'workflow_dispatch'].includes(r.event) &&
    Date.parse(r.created_at) >= start && Date.parse(r.created_at) < start + 86400000)
    .sort((a,b) => Date.parse(a.updated_at) - Date.parse(b.updated_at) || a.id - b.id);
  const scheduled = checks.filter(r => r.event === 'schedule').at(-1);
  const latest = checks.at(-1);
  if (!latest) return {label:'No check recorded', note:'No SEO run was recorded for this Perth day.', url:history};
  const time = r => {
    const stamp = new Date(Date.parse(r.updated_at) + 8*3600000).toISOString();
    return (stamp.slice(0,10) === day ? '' : stamp.slice(0,10) + ' ') + stamp.slice(11,16) + ' AWST';
  };
  const ref = r => {
    if (!Number.isSafeInteger(r.id) || !Number.isSafeInteger(r.run_number)) throw Error('Invalid run');
    return '#' + r.run_number + ' at ' + time(r);
  };
  const result = r => {
    if (r.status !== 'completed') return 'pending';
    if (r.conclusion === 'success') return 'passed';
    if (['failure','timed_out','startup_failure'].includes(r.conclusion)) return 'failed';
    if (r.conclusion === 'cancelled') return 'cancelled';
    return 'inconclusive';
  };
  const state = result(latest);
  const recovered = state === 'passed' && checks.some(r => result(r) === 'failed');
  const label = recovered ? 'Passed after an earlier failure' :
    ({passed:'Passed',failed:'Failed',pending:'Pending',cancelled:'Cancelled',inconclusive:'Inconclusive'})[state];
  const notes = [scheduled ? 'Scheduled check ' + ref(scheduled) + ' ' + result(scheduled) + '.' :
    'No scheduled check was recorded.'];
  if (latest !== scheduled) notes.push('Latest check ' + ref(latest) + ' ' + state + '.');
  if (latest.run_attempt > 1) notes.push('Latest attempt ' + Number(latest.run_attempt) + '.');
  return {label, note:notes.join(' '), url:'https://github.com/' + repo + '/actions/runs/' + latest.id,
    colour:state === 'failed' ? '#af2433' : state === 'passed' && scheduled ? '#04745c' : '#925600'};
}

async function readSEO(day, request = fetch) {
  try {
    const start = Date.parse(day + 'T00:00:00+08:00');
    const iso = ms => new Date(ms).toISOString().replace('.000Z','Z');
    const query = new URLSearchParams({branch:'main', created:iso(start)+'..'+iso(start+86399000),
      per_page:'100', exclude_pull_requests:'true'});
    const response = await request('https://api.github.com/repos/' + repo + '/actions/runs?' + query, {
      headers:{Accept:'application/vnd.github+json','User-Agent':'8BallIQ-Marketing-Report'},
      signal:AbortSignal.timeout(3000), redirect:'error'
    });
    if (!response.ok) throw Error('GitHub unavailable');
    const {workflow_runs:runs,total_count:count} = await response.json();
    if (!Array.isArray(runs) || count !== runs.length) throw Error('Incomplete results');
    return summarise(day,runs);
  } catch {
    console.warn('Marketing report could not retrieve complete SEO results');
    return {label:'Result unavailable', note:'Check GitHub for the latest result.', url:history};
  }
}
module.exports = {readSEO};
