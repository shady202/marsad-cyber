import { defineStore } from 'pinia';
export const useStore = defineStore('cyber', { state: () => ({ layers: {}, card: null, hint: '', hover: null, view: { lat: 0, lon: 0, h: 1e7, heading: 0 }, config: { home: { lat: 24, lon: 20 }, cloudflare: false }, facts: { level: '', machines: 0, victims: 0, flaws: 0 }, voice: 'off', heard: '', booted: false, settings: false }) });
