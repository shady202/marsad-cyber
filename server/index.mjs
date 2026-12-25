// Marsad Cyber server: collects public threat feeds, puts them on the map, caches them, and serves the page to this computer only.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import net from 'node:net'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module'; import maxmind from 'maxmind';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), DEV = process.argv.includes('--dev'), require = createRequire(import.meta.url);
try { process.loadEnvFile(path.join(ROOT, '.env')); } catch {}
const PORT = +process.env.PORT || 4700, UA = 'MarsadCyber/1.0 (personal local globe)', env = k => (process.env[k] || '').trim();
const CACHE = path.join(ROOT, '.cache'); fs.mkdirSync(CACHE, { recursive: true });
const COUNTRY = JSON.parse(fs.readFileSync(path.join(ROOT, 'server/countries.json'), 'utf8'));

// ---------- cached fetching: a source that fails keeps showing its last good answer ----------
const mem = new Map(), failed = new Map(), busy = new Map(), disk = k => path.join(CACHE, crypto.createHash('sha1').update(k).digest('hex') + '.json');
async function cached(key, seconds, make, keep = false) {
  let hit = mem.get(key);
  if (!hit && keep) try { hit = JSON.parse(fs.readFileSync(disk(key), 'utf8')); mem.set(key, hit); } catch {}
  if (hit && Date.now() - (hit.tried || hit.at) < seconds * 1000) return hit;
  if (busy.has(key)) return busy.get(key); const f = failed.get(key); if (f && Date.now() < f.until) throw f.e; // do not hammer a source that just said no, and wait as long as it asks
  const job = (async () => { try { const fresh = { at: Date.now(), data: await make() }; mem.set(key, fresh); failed.delete(key); if (keep) fs.writeFileSync(disk(key), JSON.stringify(fresh)); if (mem.size > 2000) mem.delete(mem.keys().next().value); return fresh; }
    catch (e) { if (hit) { hit.tried = Date.now() - seconds * 1000 + Math.max(seconds * 500, (e.wait || 0) * 1000); return { ...hit, stale: true }; } if (!key.startsWith('dns')) failed.set(key, { until: Date.now() + Math.max(300, e.wait || 0) * 1000, e }); throw e; } finally { busy.delete(key); } })();
  busy.set(key, job); return job;
}
async function get(url, type = 'json', headers = {}, ms = 45000) { const r = await fetch(url, { headers: { 'User-Agent': UA, ...headers }, signal: AbortSignal.timeout(ms) }); if (!r.ok) throw Object.assign(new Error(`${new URL(url).host} answered ${r.status}`), { wait: Math.min(86400, +r.headers.get('retry-after') || 0) }); return r[type](); }
const clean = (v, n = 80) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n), httpsOnly = u => /^https:\/\//.test(u || '') ? u : '';
const top = (o, n = 3) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);

// ---------- where an address is: looked up in a file on this computer, so no address is sent anywhere ----------
const geoDir = path.dirname(require.resolve('@ip-location-db/dbip-city-mmdb/package.json')), v4 = await maxmind.open(path.join(geoDir, 'dbip-city-ipv4.mmdb')); let v6 = null;
async function locate(ip) {
  const v = net.isIP(ip); if (!v) return null; if (v === 6) v6 ||= await maxmind.open(path.join(geoDir, 'dbip-city-ipv6.mmdb'));
  const g = (v === 6 ? v6 : v4).get(ip); if (!g || !Number.isFinite(+g.latitude) || !Number.isFinite(+g.longitude)) return null;
  return { lat: +g.latitude, lon: +g.longitude, city: clean(g.city, 60), cc: g.country_code || '', country: COUNTRY[g.country_code]?.[0] || g.country_code || '' };
}
// Thousands of addresses share a data centre, so they are drawn as one spot per place, sized by how many there are.
// Worldwide networks answer from everywhere at once, so a machine behind one has no single place. These are counted, not drawn.
const shared = new net.BlockList(); for (const r of ('173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18 108.162.192.0/18 190.93.240.0/20 188.114.96.0/20 197.234.240.0/22 198.41.128.0/17 162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22 ' // Cloudflare
  + '23.235.32.0/20 151.101.0.0/16 146.75.0.0/17 199.232.0.0/16 185.199.108.0/22 ' // Fastly, GitHub Pages
  + '216.198.79.0/24 64.29.17.0/24 76.76.21.0/24 66.33.60.0/24 142.250.0.0/15 172.217.0.0/16 216.58.192.0/19 216.239.32.0/19').split(' ')) { const [a, n] = r.split('/'); shared.addSubnet(a, +n); } // Vercel, Google
async function spots(rows) { // rows: { ip, weight?, what? }
  const by = new Map(), seen = new Set(); let total = 0, hidden = 0;
  for (const r of rows) { const once = r.ip + '|' + (r.what || ''); if (seen.has(once)) continue; seen.add(once); if (net.isIPv4(r.ip) && shared.check(r.ip)) { hidden++; continue; } const g = await locate(r.ip); if (!g) continue; total++;
    const id = `${g.lat.toFixed(1)},${g.lon.toFixed(1)}`, s = by.get(id) || by.set(id, { id, ...g, n: 0, hits: 0, seen: [] }).get(id); s.n++; s.hits += r.weight || 0; if (s.seen.length < 6) s.seen.push({ ip: r.ip, what: r.what || '' }); }
  if (!total) throw new Error('The source sent an empty list'); return { total, hidden, items: [...by.values()] };
}
const ips = t => t.split(/\r?\n/).map(l => l.trim()).filter(l => net.isIP(l)), list = async name => ips(await get(`https://lists.blocklist.de/lists/${name}.txt`, 'text'));
const lists = (...names) => async () => spots([...new Set((await Promise.all(names.map(list))).flat())].map(ip => ({ ip })));

// ---------- phishing: the site names are looked up, the sites themselves are never opened ----------
const defang = u => clean(u.replace(/^http/i, 'hxxp').replace(/\./g, '[.]'), 110);
const resolve = host => net.isIP(host) ? host : cached('dns' + host, 86400, async () => (await get('https://dns.google/resolve?' + new URLSearchParams({ name: host, type: 'A' }), 'json', {}, 8000)).Answer?.find(a => a.type === 1)?.data || '').then(r => r.data);
async function phishing() {
  const urls = (await get('https://raw.githubusercontent.com/openphish/public_feed/refs/heads/main/feed.txt', 'text')).split(/\r?\n/).filter(u => /^https?:\/\//.test(u)).slice(0, 500), hosts = new Map();
  for (const u of urls) try { const h = new URL(u).hostname; if (!hosts.has(h)) hosts.set(h, u); } catch {}
  const all = [...hosts], rows = []; let i = 0;
  await Promise.all(Array.from({ length: 24 }, async () => { while (i < all.length) { const [h, u] = all[i++], ip = await resolve(h).catch(() => ''); if (ip) rows.push({ ip, what: defang(u) }); } }));
  if (!rows.length && all.length) throw new Error('The phishing sites could not be placed'); return spots(rows);
}
async function malware() {
  const got = await Promise.allSettled([get('https://raw.githubusercontent.com/drb-ra/C2IntelFeeds/master/feeds/IPC2s-30day.csv', 'text').then(t => t.split(/\r?\n/).map(l => l.split(',')).filter(([ip]) => net.isIP(ip)).map(([ip, w]) => ({ ip, what: clean(w.replace(/^Possible | C2 IP$/g, '').replace(/^Cobaltstrike$/i, 'Cobalt Strike'), 40) }))),
    get('https://feodotracker.abuse.ch/downloads/ipblocklist.json').then(a => a.filter(x => x.status === 'online' || Date.now() - Date.parse(x.last_online) < 90 * 864e5).map(x => ({ ip: x.ip_address, what: clean(x.malware, 40) })))]);
  if (got.every(r => r.status === 'rejected')) throw got[0].reason; return spots(got.flatMap(r => r.value || []));
}
// Only the country, the industry and the gang are kept. The victims' names are the criminals' own claims, so they are left out.
async function ransomware() {
  const by = {}, since = Date.now() - 30 * 864e5; let total = 0, day = 0, unplaced = 0;
  for (const p of await get('https://data.ransomware.live/posts.json', 'json', {}, 90000)) { const t = Date.parse(p.discovered); if (!(t > since)) continue; total++; if (Date.now() - t < 864e5) day++;
    const c = COUNTRY[p.country]; if (!c) { unplaced++; continue; } const s = by[p.country] ||= { id: p.country, cc: p.country, country: c[0], city: '', lat: c[1], lon: c[2], n: 0, last: 0, gangs: {}, trades: {} };
    s.n++; s.last = Math.max(s.last, t); const g = clean(p.group_name, 30) || 'unknown', a = clean(p.activity, 40); s.gangs[g] = (s.gangs[g] || 0) + 1; if (a && !/^(not found|other)$/i.test(a)) s.trades[a] = (s.trades[a] || 0) + 1; }
  return { total, day, unplaced, items: Object.values(by).map(s => ({ ...s, gangs: top(s.gangs), trades: top(s.trades) })) };
}
// The only free source that really knows both ends of an attack. It needs a free token.
async function radar(path) {
  const token = env('CLOUDFLARE_RADAR_TOKEN'); if (!token) throw new Error('needs a free key');
  const j = await get('https://api.cloudflare.com/client/v4/radar/' + path + '&format=json', 'json', { Authorization: 'Bearer ' + token }).catch(e => { throw /answered 40[0-3]/.test(e.message) ? new Error('Cloudflare refused the key') : e; }); if (!j.success) throw new Error('Cloudflare refused the key'); return j.result;
}
async function ddos() {
  const ask = l => radar(`attacks/layer${l}/top/attacks?dateRange=1d&limit=60`).then(r => (r.top_0 || []).map(a => ({ l, a })));
  const got = await Promise.allSettled([ask(3), ask(7)]); if (got.every(r => r.status === 'rejected')) throw got[0].reason;
  const items = got.flatMap(r => r.value || []).map(({ l, a }) => { const f = COUNTRY[a.originCountryAlpha2], t = COUNTRY[a.targetCountryAlpha2]; return f && t && { id: `${l}${a.originCountryAlpha2}${a.targetCountryAlpha2}`, kind: l === 3 ? 'network' : 'website', from: { cc: a.originCountryAlpha2, country: f[0], lat: f[1], lon: f[2] }, to: { cc: a.targetCountryAlpha2, country: t[0], lat: t[1], lon: t[2] }, cc: a.targetCountryAlpha2, country: t[0], lat: t[1], lon: t[2], share: +a.value || 0, n: 1 }; }).filter(Boolean);
  return { total: items.length, items };
}
const HALF = 1800;
const layers = {
  ddos: () => cached('ddos', HALF, ddos), phishing: () => cached('phishing', 4 * 3600, phishing, true), malware: () => cached('malware', 6 * 3600, malware, true), ransomware: () => cached('ransomware', 3 * 3600, ransomware, true),
  logins: () => cached('logins', HALF, lists('ssh', 'bruteforcelogin'), true), websites: () => cached('websites', HALF, lists('apache'), true), spam: () => cached('spam', HALF, lists('mail', 'imap'), true), voip: () => cached('voip', HALF, lists('sip'), true),
  scanners: () => cached('scanners', 3600, async () => spots((await get('https://isc.sans.edu/api/sources/attacks/500?json')).map(x => ({ ip: x.ip, weight: +x.count || 0 }))), true),
};
const entity = s => s.replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
// Only these are allowed to appear as news: government cyber agencies, established research teams, and established press.
const FEEDS = {
  alerts: [['CISA (US)', 'https://www.cisa.gov/cybersecurity-advisories/all.xml'], ['NCSC (UK)', 'https://www.ncsc.gov.uk/api/1/services/v1/all-rss-feed.xml'], ['CERT-EU', 'https://cert.europa.eu/publications/security-advisories-rss'], ['Cyber Centre (Canada)', 'https://www.cyber.gc.ca/api/cccs/rss/v1/get?feed=alerts_advisories&lang=en'], ['JPCERT (Japan)', 'https://www.jpcert.or.jp/english/rss/jpcert-en.rdf']],
  news: [['BleepingComputer', 'https://www.bleepingcomputer.com/feed/'], ['The Hacker News', 'https://feeds.feedburner.com/TheHackersNews'], ['Krebs on Security', 'https://krebsonsecurity.com/feed/'], ['Dark Reading', 'https://www.darkreading.com/rss.xml'], ['The Record', 'https://therecord.media/feed'], ['SecurityWeek', 'https://www.securityweek.com/feed/'], ['CyberScoop', 'https://cyberscoop.com/feed/']],
  research: [['SANS Internet Storm Center', 'https://isc.sans.edu/rssfeed_full.xml'], ['Cisco Talos', 'https://blog.talosintelligence.com/rss/'], ['Palo Alto Unit 42', 'https://unit42.paloaltonetworks.com/feed/'], ['Microsoft Security', 'https://www.microsoft.com/en-us/security/blog/feed/'], ['Google Threat Intelligence', 'https://cloudblog.withgoogle.com/topics/threat-intelligence/rss/']],
};
const PRESS = ['bleepingcomputer.com', 'thehackernews.com', 'krebsonsecurity.com', 'darkreading.com', 'therecord.media', 'securityweek.com', 'cyberscoop.com', 'helpnetsecurity.com', 'infosecurity-magazine.com', 'csoonline.com', 'reuters.com', 'apnews.com', 'bbc.com', 'bbc.co.uk', 'cisa.gov', 'ncsc.gov.uk'];
const trusted = u => { try { const h = new URL(u).hostname; return PRESS.some(p => h === p || h.endsWith('.' + p)); } catch { return false; } };
const field = (x, n) => entity(x.match(new RegExp('<' + n + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + n + '>'))?.[1] || '').trim();
const headlines = (xml, from) => [...xml.matchAll(/<(item|entry)[\s>][\s\S]*?<\/\1>/g)].map(([x]) => ({ title: clean(field(x, 'title').replace(/<[^>]+>/g, ''), 180), from, url: httpsOnly((field(x, 'link') || x.match(/<link[^>]*href="([^"]+)"/)?.[1] || '').replace(/&amp;/g, '&')), t: Date.parse((field(x, 'pubDate') || field(x, 'dc:date') || field(x, 'updated') || field(x, 'published')).replace(/ CET$/, ' +0100').replace(/ CEST$/, ' +0200')) || 0 })).filter(n => n.title && n.url && n.t && n.t < Date.now() + 864e5);
// One busy source must not push the others out, so each gives at most a few.
const group = async k => { const got = await Promise.allSettled(FEEDS[k].map(([from, url]) => cached('rss' + url, HALF, async () => { const h = headlines(await get(url, 'text', {}, 15000), from).sort((a, b) => b.t - a.t).slice(0, 4); if (!h.length) throw new Error(from + ' sent nothing'); return h; }, true)));
  return { ok: got.filter(r => r.status === 'fulfilled').length, of: got.length, items: got.flatMap(r => (r.value?.data || []).slice(0, 2)).filter(n => Date.now() - n.t < 45 * 864e5).sort((a, b) => b.t - a.t).slice(0, 10) }; };
// ---------- AI attacks: nobody publishes a free list of them by place, so this counts headlines from the trusted publishers that name a country ----------
const AI_ASK = ['deepfake scam', 'deepfake fraud', 'deepfake arrested', 'AI voice cloning scam', 'AI-powered cyberattack', 'AI-assisted attack', 'AI-generated malware', 'AI agent hack', 'hackers use AI', 'AI phishing campaign', 'prompt injection attack', 'ChatGPT OR Claude OR Gemini hackers'];
const AI_WORD = /\b(A\.?I\.?|AI-\w+|deep ?fakes?|chatbots?|LLMs?|ChatGPT|Claude|Gemini|OpenAI|Copilot|voice[- ]clon\w+|prompt injection|artificial intelligence)\b/i;
const AI_HARM = /attack|hack|scam|fraud|malware|phish|ransomware|exploit|breach|steal|stole|theft|\bspy|espionage|backdoor|injection|threat actor|extort|impersonat|deep ?fake|jailbreak|poison|hijack|stealer|\bworm|intrusion|zero-day/i;
const AI_SKIP = /\bwarns?\b|will face|\bcould\b|how to|readiness|defen[cs]es?\b(?! industr)|recap|threatsday|weekly|webinar|summit|\bguide\b|strategy|\bbill\b|csam|sexual|porn|intimate|regulator|\bfunding\b|\bnudes?\b|\?$|search results/i;
// "French" also belongs to some small territories, so a word goes to the largest country that uses it.
const NAMES = (() => { const m = new Map(); for (const [cc, c] of Object.entries(COUNTRY)) for (const n of c[3] || []) if (!m.has(n) || COUNTRY[m.get(n)][6] < c[6]) m.set(n, cc); return [...m].map(([n, cc]) => [cc, new RegExp('(?:^|[^\\p{L}])' + n.replace(/[.]/g, '\\.') + '(?!\\p{L})(.{0,40})', 'u')]); })();
const SUSPECT = /^(-(linked|nexus|based|speaking|backed|aligned|affiliated|sponsored)|\s+(state|hackers?|threat|spies|apt|actors?|espionage|cybercriminals?|gangs?|group|smishing|phishing|network)\b|[’']s\s.*(operation|campaign|hackers?|group|spies))/i;
async function aiAttacks() {
  const found = new Map(), since = Date.now() - 365 * 864e5, after = new Date(since).toISOString().slice(0, 10); let i = 0, ok = 0;
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < AI_ASK.length) { const q = AI_ASK[i++]; try { const xml = await get('https://news.google.com/rss/search?' + new URLSearchParams({ q: `${q} (${PRESS.map(p => 'site:' + p).join(' OR ')}) after:${after}`, hl: 'en-US', gl: 'US', ceid: 'US:en' }), 'text', {}, 20000); ok++;
    for (const [, x] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) { if (!trusted(x.match(/<source url="([^"]+)"/)?.[1])) continue; const from = field(x, 'source'), full = field(x, 'title'), title = clean(full.endsWith(' - ' + from) ? full.slice(0, -from.length - 3) : full, 180), t = Date.parse(field(x, 'pubDate')) || 0, url = httpsOnly(field(x, 'link'));
      if (t > since && url && AI_WORD.test(title) && AI_HARM.test(title) && !AI_SKIP.test(title)) found.set(title.toLowerCase(), { title, from: clean(from, 60), url, t }); } } catch {} } }));
  if (!ok || !found.size) throw new Error('The news search is not answering');
  const stories = [...found.values()].sort((a, b) => b.t - a.t), by = {}; let placed = 0;
  for (const n of stories) { const here = new Map(); for (const [cc, re] of NAMES) { const m = n.title.match(re); if (m) here.set(cc, here.get(cc) || SUSPECT.test(m[1])); } if (here.size) placed++;
    for (const [cc, suspect] of here) { const c = COUNTRY[cc], off = Math.sqrt(c[6]) * .0016, o = by[cc] ||= { id: cc, cc, country: c[0], city: '', lat: c[1] + off, lon: c[2] + off, n: 0, suspect: 0, stories: [] }; o.n++; if (suspect) o.suspect++; o.stories.push(n); } } // a little off centre, beside the ransomware ring
  return { total: placed, elsewhere: stories.length - placed, latest: stories.slice(0, 6), items: Object.values(by).map(o => ({ ...o, stories: o.stories.slice(0, 8) })) };
}
// Reports that belong to a whole country: one ring per country, a little off its centre so the types do not cover each other.
function reports(rows, north, east) { // rows: { ccs, title, from, url, t }
  const by = {}; let placed = 0; rows.sort((a, b) => b.t - a.t);
  for (const { ccs, ...n } of rows) { const here = [...new Set(ccs)].filter(cc => Object.hasOwn(COUNTRY, cc)); if (here.length) placed++; for (const cc of here) { const c = COUNTRY[cc], off = Math.sqrt(c[6]) * .0016, o = by[cc] ||= { id: cc, cc, country: c[0], city: '', lat: c[1] + off * north, lon: c[2] + off * east, n: 0, stories: [] }; o.n++; if (o.stories.length < 8) o.stories.push(n); } }
  return { total: placed, elsewhere: rows.length - placed, latest: rows.slice(0, 8).map(({ ccs, ...n }) => n), items: Object.values(by) };
}
const CAUSE = { POWER_OUTAGE: 'power cut', CABLE_CUT: 'cable cut', CYBERATTACK: 'cyber attack', GOVERNMENT_DIRECTED: 'government shutdown', WEATHER: 'weather', MILITARY_ACTION: 'military action', NETWORK_PROBLEM: 'network problem', SOFTWARE: 'software problem', TECHNICAL_PROBLEM: 'technical problem', MAINTENANCE: 'maintenance', FIRE: 'fire', EARTHQUAKE: 'earthquake' };
async function outages() {
  const [known, drops] = await Promise.all([radar('annotations/outages?dateRange=28d&limit=100'), radar('traffic_anomalies?dateRange=7d&limit=100&status=VERIFIED').catch(() => ({}))]), url = 'https://radar.cloudflare.com/outage-center';
  return reports([...(known.annotations || []).map(a => ({ ccs: [...(a.locations || []), ...(a.asnsDetails || []).map(x => x.location?.code)], title: clean(a.description, 180), from: 'Cause: ' + (CAUSE[a.outage?.outageCause] || 'not known'), url, t: Date.parse(a.startDate) })),
    ...(drops.trafficAnomalies || []).filter(a => !a.outageId).map(a => { const cc = a.locationDetails?.code || a.asnDetails?.location?.code; return { ccs: [cc], title: clean(`Internet traffic dropped ${a.type === 'AS' && a.asnDetails ? 'at ' + a.asnDetails.name : 'across ' + (COUNTRY[cc]?.[0] || 'a region')}${a.endDate ? '' : ', still going on'}`, 180), from: 'Cause: not known', url, t: Date.parse(a.startDate) }; })].filter(r => r.title && r.t), -1, 1);
}
async function hijacks() {
  const r = await radar('bgp/hijacks/events?dateRange=1d&minConfidence=8&per_page=100&sort=TIME&sortOrder=DESC'), who = new Map((r.asn_info || []).map(a => [a.asn, a.org_name])), name = n => clean(who.get(n) || 'AS' + n, 50);
  return reports((r.events || []).filter(e => e.confidence_score >= 8 && e.victim_asns?.length).map(e => ({ ccs: e.victim_countries || [], title: `${name(e.victim_asns[0])}: ${clean(e.prefixes?.[0], 45)}${e.prefixes?.length > 1 ? ` and ${e.prefixes.length - 1} more` : ''} announced by network AS${Number(e.hijacker_asn)}`, from: e.is_stale ? 'Ended' : 'May still be active', url: 'https://radar.cloudflare.com/routing/as' + Number(e.victim_asns[0]), t: Date.parse(e.min_hijack_ts + 'Z') })).filter(x => x.t), -1, -1);
}
async function breaches() {
  const all = await get('https://haveibeenpwned.com/api/v3/breaches'), since = Date.now() - 365 * 864e5;
  return reports(all.filter(b => Date.parse(b.AddedDate) > since && b.IsVerified && !b.IsSensitive && !b.IsFabricated && !b.IsSpamList && !b.IsMalware && !b.IsStealerLog && !b.IsRetired).map(b => { const first = entity(b.Description || '').replace(/<[^>]+>/g, '').split(/[.](?=\s|$)/)[0], hit = NAMES.map(([cc, re]) => [cc, first.match(re)?.index ?? -1]).filter(x => x[1] >= 0).sort((a, b) => a[1] - b[1])[0];
    return { ccs: hit ? [hit[0]] : [], title: `${clean(b.Title, 80)}: ${(+b.PwnCount || 0).toLocaleString('en')} accounts`, from: clean((b.DataClasses || []).slice(0, 4).join(', '), 90), url: 'https://haveibeenpwned.com/Breach/' + encodeURIComponent(b.Name), t: Date.parse(b.AddedDate) }; }), 1, -1);
}
Object.assign(layers, { outages: () => cached('outages', HALF, outages, true), hijacks: () => cached('hijacks', HALF, hijacks, true), breaches: () => cached('breaches', 6 * 3600, breaches, true) });
const atlas = () => cached('atlas', 7 * 86400, async () => { const text = (await get('https://raw.githubusercontent.com/mitre-atlas/atlas-data/main/dist/ATLAS.yaml', 'text')).split('\ncase-studies:')[1] || '';
  const all = text.split(/\n- id: /).map(x => { const id = x.match(/AML\.CS\d+/)?.[0], name = x.match(/\n  name: ([\s\S]*?)\n  \S/)?.[1].replace(/\s+/g, ' ').replace(/^['"]|['"]$/g, ''), t = Date.parse(x.match(/\n  incident-date: '?([\d-]+)/)?.[1]); return id && name && t && { title: clean(name, 160), from: 'MITRE ATLAS', url: 'https://atlas.mitre.org/studies/' + id, t }; }).filter(Boolean);
  if (!all.length) throw new Error('MITRE ATLAS sent nothing'); return { count: all.length, items: all.sort((a, b) => b.t - a.t).slice(0, 5) }; }, true);
layers.ai = () => cached('ai', 6 * 3600, aiAttacks, true);
let lastNom = Promise.resolve(); const nominatim = p => { const run = lastNom.then(() => get('https://nominatim.openstreetmap.org/' + p)); lastNom = run.catch(() => {}).then(() => new Promise(r => setTimeout(r, 1100))); return run; }; // their rule: one request a second
const api = {
  config: async () => ({ at: Date.now(), data: { cloudflare: !!env('CLOUDFLARE_RADAR_TOKEN'), home: { lat: +env('HOME_LAT') || 24, lon: +env('HOME_LON') || 20 } } }),
  layer: async q => { const k = q.get('k'); if (!Object.hasOwn(layers, k)) throw new Error('Unknown layer'); return layers[k](); },
  atlas,
  flaws: () => cached('kev3', 6 * 3600, async () => { const a = (await get('https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json')).vulnerabilities, since = Date.now() - 30 * 864e5; a.sort((x, y) => y.dateAdded.localeCompare(x.dateAdded));
    const odds = await get('https://api.first.org/data/v1/epss?cve=' + a.slice(0, 25).map(v => encodeURIComponent(v.cveID)).join(','), 'json', {}, 10000).then(j => Object.fromEntries(j.data.map(d => [d.cve, +d.epss])), () => ({}));
    const ai = a.filter(v => /\b(AI|LLM|langflow|langchain|litellm|ollama|mlflow|vllm|gradio|flowise|comfyui)\b|^ray\b/i.test(`${v.product} ${v.vulnerabilityName}`)).slice(0, 5).map(v => ({ title: clean(`${v.product}: ${v.shortDescription}`, 150), from: 'CISA, ' + clean(v.cveID, 24), url: 'https://nvd.nist.gov/vuln/detail/' + encodeURIComponent(v.cveID), t: Date.parse(v.dateAdded) }));
    return { ai, month: a.filter(v => Date.parse(v.dateAdded) > since).length, items: a.slice(0, 25).map(v => ({ id: clean(v.cveID, 24), name: clean(v.vulnerabilityName, 140), maker: clean(v.vendorProject, 40), product: clean(v.product, 60), t: Date.parse(v.dateAdded), about: clean(v.shortDescription, 420), fix: clean(v.requiredAction, 260), ransom: v.knownRansomwareCampaignUse === 'Known', due: Date.parse(v.dueDate) || 0, odds: odds[v.cveID] ?? null })) }; }, true),
  level: () => cached('level', HALF, async () => { const s = (await get('https://isc.sans.edu/api/infocon?json')).status; return { level: ['green', 'yellow', 'orange', 'red'].includes(s) ? s : '' }; }),
  brief: async () => { const [alerts, news, research] = await Promise.all(['alerts', 'news', 'research'].map(group)); if (!alerts.ok && !news.ok && !research.ok) throw new Error('The news sources are not answering'); return { at: Date.now(), data: { alerts, news, research } }; },
  news: q => { const s = clean(q.get('q'), 160), names = COUNTRY[q.get('cc')]?.[3]; if (!s) throw new Error('Nothing to look up');
    // For a country, the headline has to name it. Otherwise the search returns loosely related stories.
    const about = t => !names || names.some(n => new RegExp('(^|[^\\p{L}])' + n.replace(/[.]/g, '\\.') + '(?!\\p{L})', 'u').test(t));
    return cached('nw' + (names ? q.get('cc') : '') + s.toLowerCase(), HALF, async () => [...(await get('https://news.google.com/rss/search?' + new URLSearchParams({ q: `${s} (${PRESS.map(p => 'site:' + p).join(' OR ')}) after:${new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10)}`, hl: 'en-US', gl: 'US', ceid: 'US:en' }), 'text')).matchAll(/<item>([\s\S]*?)<\/item>/g)].filter(([, x]) => trusted(x.match(/<source url="([^"]+)"/)?.[1])).map(([, x]) => { const f = n => entity(x.match(new RegExp('<' + n + '[^>]*>([\\s\\S]*?)</' + n + '>'))?.[1] || ''), from = f('source'), t = f('title');
      return { title: clean(from && t.endsWith(' - ' + from) ? t.slice(0, -from.length - 3) : t, 180), from: clean(from, 60), url: httpsOnly(f('link')), t: Date.parse(f('pubDate')) || 0 }; }).filter(n => n.url && n.title && !/^search results/i.test(n.title) && Date.now() - n.t < 180 * 864e5 && about(n.title)).sort((a, b) => b.t - a.t).slice(0, 4)); },
  about: q => { const cc = q.get('cc'), c = Object.hasOwn(COUNTRY, cc) && COUNTRY[cc]; if (!c) throw new Error('Unknown country'); const page = { GE: 'Georgia (country)', IE: 'Republic of Ireland', FM: 'Federated States of Micronesia', CD: 'Democratic Republic of the Congo', CG: 'Republic of the Congo' }[cc] || c[0];
    return cached('ab' + cc, 30 * 86400, async () => { const j = await get('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(page.replace(/ /g, '_')), 'json', {}, 10000); if (j.type !== 'standard') throw new Error('No summary'); return { text: clean((j.extract || '').match(/^.*?[.](?=\s+[A-Z]|$)/s)?.[0] || j.extract, 320), url: httpsOnly(j.content_urls?.desktop?.page) }; }, true); },
  place: q => { const s = clean(q.get('q'), 120); if (!s) throw new Error('Nothing to look up'); return cached('p' + s.toLowerCase(), 7 * 86400, async () => (await nominatim('search?' + new URLSearchParams({ format: 'jsonv2', limit: 1, addressdetails: 1, 'accept-language': 'en', q: s }))).map(p => ({ name: p.name || p.display_name.split(',')[0], cc: (p.address?.country_code || '').toUpperCase(), type: p.addresstype, lat: +p.lat, lon: +p.lon, box: p.boundingbox.map(Number) }))); },
};
const post = {
  key: async b => { // saved in .env on this computer
    const v = String(b.cloudflare ?? '').trim(); if (!/^[\w-]{0,200}$/.test(v)) throw new Error('That key has characters a key never has');
    const f = path.join(ROOT, '.env'), line = 'CLOUDFLARE_RADAR_TOKEN=' + v; let text = ''; try { text = fs.readFileSync(f, 'utf8'); } catch {}
    fs.writeFileSync(f, /^CLOUDFLARE_RADAR_TOKEN=.*$/m.test(text) ? text.replace(/^CLOUDFLARE_RADAR_TOKEN=.*$/m, () => line) : text.replace(/\n*$/, text ? '\n' : '') + line + '\n', { mode: 0o600 }); process.env.CLOUDFLARE_RADAR_TOKEN = v; for (const k of ['ddos', 'outages', 'hijacks']) { mem.delete(k); failed.delete(k); } return { saved: true }; },
};

// ---------- web server, this computer only ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.wasm': 'application/wasm', '.woff2': 'font/woff2' };
const DIST = path.join(ROOT, 'dist'), vite = DEV ? await (await import('vite')).createServer({ root: ROOT, server: { middlewareMode: true }, appType: 'spa' }) : null, okHost = h => [`localhost:${PORT}`, `127.0.0.1:${PORT}`].includes(h);
const HEAD = { 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "frame-ancestors 'none'; object-src 'none'; base-uri 'self'", 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Content-Type-Options': 'nosniff' };
http.createServer(async (req, res) => {
  for (const [k, v] of Object.entries(HEAD)) res.setHeader(k, v);
  const send = (code, body) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(body)); };
  if (!okHost(req.headers.host) || (req.headers.origin && !okHost(req.headers.origin.replace(/^http:\/\//, '')))) return send(403, { error: 'Local use only' });
  try {
    const u = new URL(req.url, 'http://localhost'), name = u.pathname.startsWith('/api/') ? u.pathname.slice(5) : null;
    if (req.method === 'POST' && name !== null) { if (!Object.hasOwn(post, name)) return send(404, { error: 'Unknown action' }); if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(415, { error: 'JSON only' });
      let raw = ''; for await (const c of req) { raw += c; if (raw.length > 5000) return send(413, { error: 'Too long' }); } return send(200, await post[name](JSON.parse(raw || '{}'))); }
    if (req.method !== 'GET') return send(405, { error: 'GET only' });
    if (name !== null) { if (!Object.hasOwn(api, name)) return send(404, { error: 'Unknown feed' }); const r = await api[name](u.searchParams); return send(200, { at: r.at, stale: !!r.stale, data: r.data }); }
    if (vite) return vite.middlewares(req, res);
    const file = path.resolve(DIST, './' + (decodeURIComponent(u.pathname).slice(1) || 'index.html')); if (!file.startsWith(DIST + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return send(404, { error: 'Not found' });
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': file.endsWith('.html') ? 'no-cache' : 'max-age=86400' }); fs.createReadStream(file).pipe(res);
  } catch (e) { send(502, { error: e.message }); }
}).on('error', e => { console.log(e.code === 'EADDRINUSE' ? `\n  Marsad Cyber is already running. Open http://localhost:${PORT}\n` : e.message); process.exit(1); }).listen(PORT, '127.0.0.1', () => console.log(`\n  Marsad Cyber is running. Open http://localhost:${PORT} in Chrome or Edge.\n  Keep this window open. Press Ctrl+C to stop.\n`));
