<script setup>
// Marsad's signature: a brass-age instrument ring that fits itself around the Earth and turns with the view.
import { ref, onMounted, onUnmounted } from 'vue'; import { ring } from './globe.js'; import { useStore } from './store.js';
const S = useStore(), root = ref(), dial = ref(), ticks = Array.from({ length: 120 }, (_, i) => i), names = ['N', 'E', 'S', 'W']; let raf;
onMounted(() => { const f = () => { raf = requestAnimationFrame(f); const e = root.value; if (!e) return; e.style.opacity = ring.on; if (!ring.on) return; const s = (ring.r * 1.075) / 440; e.style.transform = `translate(${ring.x}px,${ring.y}px) scale(${s})`; dial.value.setAttribute('transform', `rotate(${-S.view.heading})`); }; f(); }); onUnmounted(() => cancelAnimationFrame(raf));
</script>
<template><svg ref="root" class="astro" viewBox="-500 -500 1000 1000" aria-hidden="true">
  <circle r="440" class="a" /><circle r="478" class="b" />
  <g ref="dial"><path v-for="i in ticks" :key="i" v-memo="[]" :d="`M0 ${-(i % 10 ? 446 : 440)}V${-(i % 10 ? (i % 5 ? 454 : 460) : 478)}`" :transform="`rotate(${i * 3})`" :class="{ m: i % 10 === 0 }" />
    <g v-for="(n, i) in names" :key="n" :transform="`rotate(${i * 90}) translate(0 -478) rotate(${S.view.heading - i * 90})`"><circle r="15" class="k" /><text y="5" :class="{ n: !i }">{{ n }}</text></g></g>
  <path d="M0-432l-7-12h14z" class="p" />
</svg></template>
<style>
.astro{position:fixed;left:-500px;top:-500px;width:1000px;height:1000px;overflow:visible;pointer-events:none;z-index:1;transform-origin:500px 500px;will-change:transform}
.astro circle{fill:none;stroke:#f2efe6;vector-effect:non-scaling-stroke}.astro .a{stroke-opacity:.22}.astro .b{stroke-opacity:.42;stroke-width:1.4}.astro path{stroke:#f2efe6;stroke-opacity:.42;vector-effect:non-scaling-stroke}.astro path.m{stroke-opacity:.8}.astro .k{fill:#08171d;stroke-opacity:.7}.astro text{fill:#f2efe6;font:600 15px "Readex Pro Variable";text-anchor:middle}.astro text.n{fill:#ff6b5e}.astro .p{fill:#ff6b5e;stroke:none}
</style>
