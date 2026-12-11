import { defineConfig } from 'astro/config';
import rehypeImageSize from './src/lib/rehypeImageSize.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://matthewmacraebovell.com',
  // The engineering page used to live here
  redirects: {
    '/software-engineer': '/engineering',
  },
  markdown: {
    rehypePlugins: [rehypeImageSize],
  },
  devToolbar: {
    enabled: false, 
  }
});
