// Voice through the browser's own speech recognition. No key and no cost.
import { run } from './commands.js'; import { hint } from './globe.js'; let S, ear = null, on = false, speaking = false; export const useVoice = s => { S = s; }; export const toggle = () => on ? stop() : (on = true, listen());
export function stop(msg) { on = false; S.voice = 'off'; ear?.abort(); window.speechSynthesis?.cancel(); if (msg) hint(msg); }
const open = () => { if (on && !speaking) try { ear.start(); } catch {} };
function listen() { const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return stop('Voice needs Chrome or Edge. Typing works everywhere.');
  if (!ear) { ear = new SR(); ear.lang = 'en-US'; ear.interimResults = true; ear.onspeechstart = () => S.voice = 'hearing'; ear.onresult = e => { const r = e.results[e.results.length - 1]; S.heard = r[0].transcript; if (r.isFinal) run(r[0].transcript, speak); };
    ear.onerror = e => { if (['not-allowed', 'service-not-allowed', 'audio-capture'].includes(e.error)) stop('The microphone is blocked. Allow it beside the address bar, then try again.'); if (e.error === 'network') stop('This browser cannot reach its speech service. Use Chrome or Edge, or type.'); }; ear.onend = () => { if (on && !speaking) { S.voice = 'listening'; setTimeout(open, 200); } }; }
  S.voice = 'listening'; open(); hint('Listening. Try "show phishing".'); }
function speak(t) { hint(t, 8000); if (!on || !window.speechSynthesis) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-GB'; speaking = true; ear.abort(); u.onend = u.onerror = () => { speaking = false; open(); }; speechSynthesis.speak(u); }
