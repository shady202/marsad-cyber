<script setup>
import { useStore } from './store.js'; import { setLayer, browse, flaws, brief } from './layers.js'; import { hint } from './globe.js'; import { n0 } from './util.js'; import { ref } from 'vue';
import { DatabaseZap, Shuffle, WifiOff, Bot, Zap, Fish, Bug, Lock, KeyRound, Globe2, Mail, Phone, Radar, ShieldAlert, Newspaper, PanelLeftClose, PanelLeftOpen } from 'lucide-vue-next';
const S = useStore(), I = { DatabaseZap, Shuffle, WifiOff, Bot, Zap, Fish, Bug, Lock, KeyRound, Globe2, Mail, Phone, Radar }, wide = ref(innerWidth > 1100);
const state = l => l.locked && !S.config.cloudflare ? 'free key' : !l.on ? '' : l.error ? 'no answer' : l.busy && !l.count ? 'loading' : n0(l.count);
const flip = l => { if (!l.on) return browse(l.key); setLayer(l.key, false); if (S.card?.layer === l.key) S.card = null; }, open = (k, f) => S.card?.layer === k ? S.card = null : f().catch(e => hint(e.message));
</script>
<template><nav class="glass dock" :class="{ wide }" aria-label="Attack types">
  <button v-for="l in S.layers" :key="l.key" class="lay" :aria-pressed="l.on" :aria-label="l.label" :title="wide ? '' : l.label" :style="{ '--c': l.color }" @click="flip(l)"><span class="gl" :class="{ busy: l.on && l.busy && !l.count }"><component :is="I[l.icon]" :size="19" :stroke-width="1.8" /></span><b>{{ l.label }}</b><small :class="{ bad: l.on && l.error }">{{ state(l) }}</small></button>
  <button class="lay last" aria-label="Exploited flaws" :title="wide ? '' : 'Exploited flaws'" :aria-pressed="S.card?.layer === 'flaws'" style="--c:#f2efe6" @click="open('flaws', flaws)"><span class="gl"><ShieldAlert :size="19" :stroke-width="1.8" /></span><b>Exploited flaws</b><small>{{ S.facts.flaws || '' }}</small></button>
  <button class="lay" aria-label="Security briefing" :title="wide ? '' : 'Security briefing'" :aria-pressed="S.card?.layer === 'brief'" style="--c:#8fe3a8" @click="open('brief', brief)"><span class="gl"><Newspaper :size="19" :stroke-width="1.8" /></span><b>Security briefing</b><small></small></button>
  <button class="lay fold" :aria-label="wide ? 'Show icons only' : 'Show names'" @click="wide = !wide"><span class="gl"><PanelLeftClose v-if="wide" :size="18" /><PanelLeftOpen v-else :size="18" /></span><b>Icons only</b></button>
</nav></template>
<style>
.dock{left:18px;top:50%;translate:0 -50%;border-radius:26px;padding:7px;width:56px;transition:width .25s;max-height:calc(100dvh - 170px);overflow:hidden auto;scrollbar-width:none}.dock.wide{width:262px}
.lay{display:flex;align-items:center;gap:11px;width:100%;height:42px;border-radius:21px;padding:0;color:var(--soft);text-align:start;white-space:nowrap;transition:.15s}.lay:hover{color:var(--ivory);background:#f2efe60f}
.gl{width:40px;height:36px;border-radius:18px;display:grid;place-items:center;flex:none;transition:.2s}.lay[aria-pressed=true]{color:var(--ivory)}.lay[aria-pressed=true] .gl{background:var(--c);color:#08171d}
.lay b{flex:1;font-weight:400;overflow:hidden;text-overflow:ellipsis}.lay small{font-size:13px;padding-inline-end:12px;font-variant-numeric:tabular-nums;color:var(--soft)}.lay small.bad{color:var(--coral)}.dock:not(.wide) b,.dock:not(.wide) small{display:none}.busy{animation:blink 1s infinite}@keyframes blink{50%{opacity:.25}}.last{margin-top:9px}.last::before{content:"";position:absolute;left:18px;right:18px;margin-top:-52px;border-top:1px solid var(--line)}.fold{margin-top:4px;opacity:.7}
@media(max-width:760px){.dock,.dock.wide{left:0;right:0;top:auto;bottom:96px;translate:0;width:auto;border-radius:0;border-inline:0;display:flex;max-height:none;overflow:auto hidden;padding:5px 10px}.dock b,.dock small,.fold,.dock .last::before{display:none!important}.lay{width:auto;margin:0}}
@media(max-height:680px){.lay{height:35px}.gl{height:31px}}
</style>
