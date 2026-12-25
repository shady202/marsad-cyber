import vue from '@vitejs/plugin-vue';
export default { plugins: [vue()], build: { chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 } };
