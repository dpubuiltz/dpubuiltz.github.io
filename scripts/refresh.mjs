// Fetches live numbers into live.json, and keeps the page's title and description in step with content.json.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const c = JSON.parse(readFileSync('content.json', 'utf8')), old = existsSync('live.json') ? JSON.parse(readFileSync('live.json', 'utf8')) : {}, out = { ...old };
const post = async (url, query, variables, headers = {}) => { const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': 'portfolio-refresh', ...headers }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error(`${url} said ${r.status}`); const j = await r.json(); if (!j.data) throw Error(`${url} sent no data`); return j.data; };
const day = d => new Date(d).toISOString().slice(0, 10);

const gh = c.live?.github;
if (gh && process.env.GH_TOKEN) try {
  const { user } = await post('https://api.github.com/graphql', 'query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}', { u: gh }, { Authorization: `bearer ${process.env.GH_TOKEN}` });
  const repos = await fetch(`https://api.github.com/users/${encodeURIComponent(gh)}/repos?sort=pushed&per_page=30`, { headers: { Authorization: `bearer ${process.env.GH_TOKEN}` } }).then(r => r.json());
  out.github = { user: gh, days: user.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays.map(d => [d.date, d.contributionCount])), repos: repos.filter(r => !r.fork).map(({ name, html_url, description, language, stargazers_count, pushed_at, fork }) => ({ name, html_url, description, language, stargazers_count, pushed_at, fork })) };
} catch (e) { console.log('GitHub skipped:', e.message); }

const lc = c.live?.leetcode;
if (!lc) delete out.leetcode;
else if (/^[\w-]{1,40}$/.test(lc)) try {
  const d = await post('https://leetcode.com/graphql', `query($u:String!){matchedUser(username:$u){submitStatsGlobal{acSubmissionNum{difficulty count}} userCalendar{submissionCalendar}} recentAcSubmissionList(username:$u,limit:5){title titleSlug timestamp}}`, { u: lc }, { Referer: 'https://leetcode.com/' });
  if (!d.matchedUser) throw Error(`nobody called ${lc}`);
  const n = Object.fromEntries(d.matchedUser.submitStatsGlobal.acSubmissionNum.map(x => [x.difficulty, x.count])), cal = Object.fromEntries(Object.entries(JSON.parse(d.matchedUser.userCalendar?.submissionCalendar || '{}')).map(([s, k]) => [day(s * 1000), k]));
  const days = Array.from({ length: 365 }, (_, i) => { const k = day(Date.now() - (364 - i) * 864e5); return [k, cal[k] || 0]; });
  let streak = 0; for (let i = 364 - (days[364][1] ? 0 : 1); i >= 0 && days[i][1]; i--) streak++;
  out.leetcode = { user: lc, solved: n.All || 0, easy: n.Easy || 0, medium: n.Medium || 0, hard: n.Hard || 0, streak, days, recent: (d.recentAcSubmissionList || []).map(x => ({ title: x.title, slug: x.titleSlug })) };
} catch (e) { console.log('LeetCode skipped:', e.message); if (out.leetcode?.user !== lc) delete out.leetcode; }

const put = (f, s) => { if (!existsSync(f) || readFileSync(f, 'utf8') !== s) { writeFileSync(f, s); console.log('updated', f); } };
put('live.json', JSON.stringify(out) + '\n');
const esc = s => String(s ?? '').replace(/[&<>"]/g, x => `&#${x.charCodeAt()};`), hero = c.sections.find(s => s.type === 'hero') || {};
put('index.html', readFileSync('index.html', 'utf8')
  .replace(/<title>.*?<\/title>/s, () => `<title>${esc(c.site.title)}</title>`)
  .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(c.site.description)).replace(/(<meta property="og:title" content=")[^"]*/, (_, a) => a + esc(c.site.title)).replace(/(<meta property="og:description" content=")[^"]*/, (_, a) => a + esc(c.site.description))
  .replace(/<section class="hero">.*?<\/section>/s, () => `<section class="hero"><h1>${esc(hero.title)}</h1><div class="foot"><p>${esc(hero.left)}</p><p>${esc(hero.right)}</p></div></section>`));
