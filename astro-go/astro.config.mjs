import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://go.openaa.com',
  output: 'static',
  publicDir: './empty-public',
  compressHTML: false,
  build: { format: 'directory' },
  devToolbar: { enabled: false },
});
