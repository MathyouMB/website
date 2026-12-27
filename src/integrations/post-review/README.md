# Post review

Review edits to a blog post the way Google Docs shows suggestions. Run
`npm run dev`, open a post, and every uncommitted change to its markdown shows
in place: added words underlined in green, removed words struck through in
red, and a card in the right margin for each change with ✓ (accept) and ✕
(reject).

It only runs under `astro dev`. `astro build` leaves it out entirely, so the
live site never sees it.

## How it decides what's a suggestion

A suggestion is a difference between the post in the **git index** (staged)
and the post **on disk**.

- **Accept** stages that change (`git add` for just that part).
- **Reject** puts the staged text back in the file on disk.
- **Accept all / Reject all** do every suggestion at once.

When every suggestion is accepted, the post is fully staged and ready to
commit. A new post that git doesn't know yet shows a **Start reviewing**
button, which stages it as it is so later edits show as suggestions.

## Having an agent edit a post

Tell the agent to edit the markdown file in `src/content/articles/` directly
and **not to stage or commit** its changes, since staged changes count as
already accepted. Then open the post in the dev server. The page reloads by
itself whenever the file changes.

Other bits:

- **👁 Preview** shows the post as plain text, without any suggestion marks, as it would read with every suggestion accepted. **Show suggestions** brings them back.
- ↑ / ↓ step through the suggestions.
- Clicking a change in the text brings up its card.
- On phones, the cards are in a list above the bar (**List**).
- Accept and reject only answer requests to `localhost`, so they don't work
  from another device on the network (`astro dev --host`).

## Files

- `index.mjs`: the Astro integration. Only active for `astro dev`.
- `rehype.mjs`: tags the rendered post with where each piece came from in
  the markdown file.
- `suggestions.mjs`: turns two versions of a post into suggestions, and
  applies accepted or rejected ones. Tests: `node --test src/integrations/post-review/`
- `server.mjs`: the dev server endpoints under `/__post-review/` that talk
  to git.
- `client.ts` and `review.css`: the overlay on the page.
