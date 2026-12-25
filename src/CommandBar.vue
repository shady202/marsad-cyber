<script setup>
import { ref, watch } from 'vue'; import { useStore } from './store.js'; import { run, EXAMPLES } from './commands.js'; import { toggle } from './voice.js'; import { Mic, ArrowUp, CircleHelp } from 'lucide-vue-next';
const S = useStore(), text = ref(''), help = ref(false), past = []; let at = 0;
const go = t => { help.value = false; if (t.trim()) { past.push(t); at = past.length; } text.value = ''; run(t); }; watch(() => S.heard, h => { if (S.voice !== 'off') text.value = h; });
const hist = d => { at = Math.max(0, Math.min(past.length, at + d)); text.value = past[at] || ''; };
</script>
<template><div class="dockbar">
  <Transition name="fade"><p v-if="S.hint" class="say" role="status">{{ S.hint }}</p></Transition>
  <Transition name="fade"><div v-if="help" class="glass help"><button v-for="e in EXAMPLES" :key="e" class="btn" @click="go(e)">{{ e }}</button></div></Transition>
  <form class="glass bar" @submit.prevent="go(text)">
    <button type="button" class="orb" :class="S.voice" :aria-pressed="S.voice !== 'off'" aria-label="Talk to the globe" @click="toggle()"><Mic :size="22" /></button>
    <input v-model="text" maxlength="300" autocomplete="off" aria-label="Command" :placeholder="S.voice === 'off' ? 'Ask about an attack or a country' : 'Listening'" @keydown.up.prevent="hist(-1)" @keydown.down.prevent="hist(1)">
    <button type="button" class="ic" aria-label="What can I say?" :aria-pressed="help" @click="help = !help"><CircleHelp :size="20" /></button><button class="ic send" aria-label="Go"><ArrowUp :size="20" /></button>
  </form></div></template>
<style>
.dockbar{position:fixed;z-index:4;left:50%;bottom:24px;translate:-50%;width:min(560px,calc(100vw - 24px))}.bar{position:static;display:flex;align-items:center;gap:6px;border-radius:33px;padding:6px 10px 6px 6px}.bar input{flex:1;height:52px;font-size:17px;padding:0 10px;outline:none}.bar:focus-within{border-color:#f2efe666}.bar input::placeholder{color:var(--soft)}
.orb{width:52px;height:52px;border-radius:50%;flex:none;display:grid;place-items:center;background:var(--coral);color:#230805;box-shadow:0 0 0 0 #ff6b5e88}.orb.starting{animation:blink .8s infinite}.orb.listening{animation:rip 2s infinite}.orb.hearing{background:var(--ivory);animation:rip .7s infinite}@keyframes rip{to{box-shadow:0 0 0 18px #ff6b5e00}}.send{background:#f2efe616;color:var(--ivory)}
.say{width:fit-content;max-width:100%;margin:0 auto 14px;padding:9px 18px;border-radius:20px;background:var(--ivory);color:#0a1d25;font-weight:450;text-align:center}.help{position:static;border-radius:24px;padding:14px;margin-bottom:10px;display:flex;flex-wrap:wrap;gap:7px;justify-content:center}
</style>
