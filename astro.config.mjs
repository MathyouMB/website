import rehypeImageSize from './src/lib/rehypeImageSize.mjs';
import remarkReferences from './src/lib/remarkReferences.mjs';
import { defineConfig } from 'astro/config';
import postReview from './src/integrations/post-review/index.mjs';
import sitemap from '@astrojs/sitemap';
import { draftSlugs, isHidden } from './src/lib/seo.mjs';
import { showBlog } from './src/lib/flags.mjs';

// Draft posts and test pages stay published, but out of the sitemap
const drafts = draftSlugs().map((slug) => `/blog/${slug}/`);
const unlisted = (path) =>
  isHidden(path) || drafts.includes(path) || (!showBlog && path === '/blog/');

// https://astro.build/config
export default defineConfig({
  site: 'https://matthewmacraebovell.com',
  // The engineering page used to live here
  redirects: {
    '/software-engineer': '/engineering/',
    // The activity feed moved onto the home page
    '/activity': '/#activity',
  },
  integrations: [
    sitemap({
      filter: (page) => {
        const path = new URL(page).pathname;
        return !unlisted(path) && path !== '/software-engineer/';
      },
    }),
    // Shows a post's uncommitted edits as suggestions, in `astro dev` only
    postReview(),
  ],
  devToolbar: {
    enabled: false, 
  },
  markdown: {
    // A post's sources, from its frontmatter, cited as [@id]
    remarkPlugins: [remarkReferences],
    rehypePlugins: [rehypeImageSize],
  },
});
