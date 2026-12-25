<script setup>
import { onMounted, ref } from 'vue'; import { useStore } from './store.js'; import * as globe from './globe.js'; import { init, setLayer, L } from './layers.js'; import { useCommands, run, parse } from './commands.js'; import { useVoice } from './voice.js'; import { feed } from './util.js';
import Astrolabe from './Astrolabe.vue'; import Dock from './Dock.vue'; import Inspector from './Inspector.vue'; import CommandBar from './CommandBar.vue'; import TopBar from './TopBar.vue';
const S = useStore(), stage = ref();
onMounted(async () => { useCommands(S); useVoice(S);
  try { await globe.start(stage.value, S); } catch (e) { S.hint = 'The 3D globe could not start. Turn on hardware acceleration in your browser settings.'; throw e; }
  init(S); S.booted = true; if (import.meta.env.DEV || location.search === '?test') window.M = { S, L, globe, run, parse, setLayer };
  globe.flyHome(1.8); [...(S.config.cloudflare ? ['ddos'] : []), 'ai', 'phishing', 'malware', 'ransomware', 'logins'].forEach(k => setLayer(k, true));
  feed('level').then(r => S.facts.level = r.level, () => {}); feed('flaws').then(r => S.facts.flaws = r.month, () => {}); });
</script>
<template><div ref="stage" class="stage"></div><div class="shade"></div><Astrolabe v-if="S.booted" />
  <div v-if="S.hover" class="tip" :style="{ left: S.hover.x + 'px', top: S.hover.y + 'px', '--c': S.hover.color }"><b>{{ S.hover.name }}</b><small>{{ S.hover.line }}</small></div><TopBar /><Dock /><Inspector /><CommandBar /></template>
<style>
.stage{position:fixed;inset:0}.shade{position:fixed;inset:0;pointer-events:none;background:radial-gradient(120% 95% at 50% 46%,#0000 58%,#03090dcc)}
.tip{position:fixed;z-index:4;pointer-events:none;translate:16px -50%;background:var(--ink);border-radius:10px;padding:7px 12px;max-width:280px}.tip b{display:block;font-weight:550}.tip small{color:var(--soft);font-size:13px}.tip::before{content:"";position:absolute;left:-16px;top:50%;width:12px;border-top:2px solid var(--c)}
</style>
