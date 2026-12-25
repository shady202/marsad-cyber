// Plain commands, typed or spoken.
import { feed, n0 } from './util.js'; import * as globe from './globe.js'; import { L, setLayer, need, browse, overview, country, inCountry, compare, world, flaws, brief, select, TIP } from './layers.js'; import { find, info } from './countries.js';
let S; export const useCommands = s => { S = s; }; const { flyTo, hint } = globe;
const WORDS = [['ai', /\ba\.? ?i\b|artificial intelligence|deep ?fake|chatbot|chat ?gpt|voice clon/], ['ddos', /d\s?dos|dee dos|denial of service|flood/], ['breaches', /breach|leaked|data leak|stolen data/], ['hijacks', /hijack|\bbgp\b|\broutes?\b/], ['outages', /outage|black ?out|internet (is )?(down|cut|shut)|shut ?downs?\b/], ['phishing', /phish|fishing|fake (site|page)/], ['malware', /malware|botnet|virus|command and control|c2/], ['ransomware', /ransom/], ['logins', /password|brute|log ?in|ssh/], ['websites', /web ?site|web attack/], ['spam', /spam|e-?mail/], ['voip', /phone|voip|call/], ['scanners', /scan/]];
const layerIn = t => WORDS.find(([, re]) => re.test(t))?.[0];
async function spot(q) { const [p] = await feed('place', { q }); if (!p) throw new Error(`I could not find ${q}.`); return p; }
export const acts = {
  async go({ place }) { const p = await spot(place), [s, n, w, e] = p.box, size = p.type === 'country' ? Math.min(6e6, Math.max(6e5, Math.abs(n - s) * 1.6e5)) : 1.5e5; flyTo(p.lat, p.lon, size); if (p.cc) return country(p.cc); return `Going to ${p.name}.`; },
  async country({ cc }) { const i = info(cc); flyTo(i.lat, i.lon, i.range); return country(cc); }, inCountry({ name, cc }) { return inCountry(name, cc); }, compare({ ccs }) { return compare(ccs); }, async world() { await world(); return null; },
  async layer({ name, on }) { if (!on) { await setLayer(name, false); return `${L[name].label} off.`; } const l = await need(name); overview(l); return `${l.label}: ${n0(l.total)} ${l.unit[1]}.`; },
  async only({ name }) { for (const k in L) if (k !== name) setLayer(k, false); return acts.layer({ name, on: true }); },
  async all() { await Promise.allSettled(Object.keys(L).filter(k => !L[k].locked || S.config.cloudflare).map(k => setLayer(k, true))); return 'Showing every attack type.'; },
  async biggest({ name }) { const l = await need(name), o = l.items.reduce((a, b) => (b.share || b.n) > (a.share || a.n) ? b : a); flyTo(o.lat, o.lon, 1.5e6); select(l, o); return null; },
  async flaws() { await flaws(); return null; }, async brief() { await brief(); return null; },
  tip({ name }) { return name ? TIP[name] : 'Use a different password everywhere, turn on two-step login, and install updates.'; },
  level() { const w = { green: 'normal', yellow: 'raised', orange: 'high', red: 'severe' }[S.facts.level]; return w ? `The internet threat level is ${w}, according to the SANS Internet Storm Center.` : 'The threat level is not available right now.'; },
  home() { globe.flyHome(); return 'Here is the whole world.'; }, stop() { globe.release(); globe.still(); window.speechSynthesis?.cancel(); return 'Stopped.'; }, zoom({ k }) { globe.zoom(k); return null; },
};
export function parse(raw) { const t = raw.toLowerCase().replace(/[.?!,]+$/g, '').replace(/^(please |can you |could you |now )+/, '').trim(); let m; const k = layerIn(t);
  if (/^(stop|cancel|quiet)\b/.test(t)) return ['stop', {}]; if (/^zoom (in|closer)|^closer$/.test(t)) return ['zoom', { k: 1 }]; if (/^zoom out$/.test(t)) return ['zoom', { k: -1 }];
  if (/overview of the world|world overview|top countries|which countr/.test(t)) return ['world', {}];
  const ccs = /^(turn off|hide|remove|switch off)|protect|stay safe/.test(t) ? [] : find(raw); if (ccs.length > 1) return ['compare', { ccs: ccs.slice(0, 5) }]; if (ccs.length) return k ? ['inCountry', { name: k, cc: ccs[0] }] : ['country', { cc: ccs[0] }];
  if (/whole (world|globe|earth)|^reset/.test(t)) return ['home', {}]; if (/threat level|how bad/.test(t)) return ['level', {}]; if (/protect|stay safe|how (do|can) i (avoid|stop)/.test(t)) return ['tip', { name: k }];
  if (/\bnews\b|briefing|headlines|official alerts/.test(t)) return ['brief', {}];
  if (/flaw|vulnerabilit|cve|exploit/.test(t)) return ['flaws', {}]; if (/(all|every) (attack|type|layer)|show (all|everything)/.test(t)) return ['all', {}];
  if (k && /biggest|most|top|worst|largest/.test(t)) return ['biggest', { name: k }]; if (k && /^(turn off|hide|remove|switch off)|\boff$/.test(t)) return ['layer', { name: k, on: false }]; if (k && /\bonly\b/.test(t)) return ['only', { name: k }];
  if (m = t.match(/(?:attacks?|threats?) (?:in|on|from|against) (?:the )?(.+)$/)) return ['go', { place: m[1] }]; if (k) return ['layer', { name: k, on: true }];
  if (m = t.match(/^(?:go|fly|take me|show me|show)(?: to)?(?: the)? (.+)/)) return ['go', { place: m[1] }]; return null; }
export async function run(text, speak = hint) { text = text.trim(); if (!text) return; S.heard = text; let say; try { const c = parse(text); say = c ? await acts[c[0]](c[1]) : text.split(/\s+/).length <= 4 ? await acts.go({ place: text }) : 'I did not catch that. Open the question mark for examples.'; } catch (e) { say = e.message || 'That did not work.'; } if (say) speak(say); return say; }
export const EXAMPLES = ['Show phishing', 'AI attacks', 'Only ransomware', 'Egypt', 'Phishing in Malaysia', 'Compare China and India', 'World overview', 'Data breaches', 'Internet outages', 'Biggest password attacks', 'Latest flaws', 'Latest news', 'Threat level', 'How do I protect against phishing', 'Show all attacks', 'Whole world']; export { browse };
