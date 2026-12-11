import rehypeImageSize from './src/lib/rehypeImageSize.mjs';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
  site: 'https://matthewmacraebovell.com',
  // The engineering page used to live here
  redirects: {
    '/software-engineer': '/engineering',
  },
  devToolbar: {
    enabled: false, 
  },
  markdown: {
    rehypePlugins: [rehypeImageSize],
  },
});
