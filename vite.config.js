import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { audioFiles } from './src/data/combatSounds.js';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const { hosting } = JSON.parse(readFileSync('firebase.json', 'utf8'));
const trialHeaders = Object.fromEntries(hosting.headers.find(rule => rule.source === '**')
  .headers.map(({ key, value }) => [key, value]));

export default defineConfig(({ mode }) => ({
  base: mode === 'online' ? '/online/' : '/',
  experimental: {
    renderBuiltUrl(filename, { type }) {
      if (mode === 'online' && type === 'public') return '/' + filename;
    },
  },
  envPrefix: [],
  plugins: [react(), {
    name: 'offline-ten-stages',
    apply: 'build',
    writeBundle({ dir }, bundle) {
      if (mode === 'online') return;
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== 'chunk') continue;
        const privateModule = Object.keys(chunk.modules).find(id =>
          /\/src\/(Spaces\.jsx|battleApi\.js|spaceExport\.js)|\/node_modules\/(@?firebase)\//.test(id));
        if (privateModule) this.error('Public build unexpectedly includes event services.');
      }
      const assets = Object.keys(bundle).filter(path =>
        /\.(js|css)$/.test(path) || /^assets\/(card_(0[1-9]|10)_|forge-)/.test(path)).sort();
      mkdirSync(join(dir, 'audio'), { recursive: true });
      const media = ['/manifest.webmanifest', ...audioFiles.map(name => '/audio/' + name), '/forge-cover.webp', '/medals.webp', '/office.jpg', '/gate.jpg', '/bridge.jpg',
        '/incident.jpg', '/cloud.jpg', '/core.jpg', ...[180,192,512,'maskable'].map(size => '/icon-' + size + '.png')];
      for (const file of media) copyFileSync(join('public', file), join(dir, file));
      const files = ['/', ...media, ...assets.map(path => '/' + path)];
      const template = readFileSync('src/worker.js', 'utf8');
      const hash = createHash('sha256').update(template);
      for (const file of files) hash.update(readFileSync(join(dir, file === '/' ? 'index.html' : file)));
      writeFileSync(join(dir, 'sw.js'), template.replace('__VERSION__', hash.digest('hex').slice(0,16))
        .replace('__FILES__', JSON.stringify(files)));
    },
  }],
  build: {
    copyPublicDir: false,
    outDir: mode === 'online' ? 'dist/online' : 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ['phaser'],
        },
      },
    },
  },
  server: {
    port: 5173,
  },
  preview: {
    port: 4173,
    headers: trialHeaders,
  },
}));
