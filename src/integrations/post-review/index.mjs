// Post review: while `astro dev` runs, a blog post with uncommitted edits
// shows them as suggestions, Google Docs style, each with a comment in the
// margin to accept or reject. Nothing here runs in `astro build`, so the
// live site never sees it. See README.md in this folder.

import { fileURLToPath } from "node:url";
import { rehypeSourcePositions } from "./rehype.mjs";
import { reviewMiddleware } from "./server.mjs";

/** @returns {import('astro').AstroIntegration} */
export default function postReview() {
  return {
    name: "post-review",
    hooks: {
      "astro:config:setup": ({ command, updateConfig, injectScript }) => {
        if (command !== "dev") return;
        updateConfig({
          markdown: { rehypePlugins: [rehypeSourcePositions] },
          // Bundled up front, so the first post opened doesn't reload
          vite: { optimizeDeps: { include: ["diff"] } },
        });
        // The overlay checks for a post to review and does nothing otherwise
        injectScript(
          "page",
          `import ${JSON.stringify(fileURLToPath(new URL("./client.ts", import.meta.url)))};`,
        );
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use(
          "/__post-review",
          reviewMiddleware(server.config.root),
        );
      },
    },
  };
}
