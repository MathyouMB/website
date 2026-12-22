# CCSS poster art

The talks Matthew gave for the Carleton Computer Science Society (CCSS) each
had an event poster. On the Activity wall and the Talks page, a talk's card
shows that poster's **illustration only**, "zoomed out" onto a made-up backdrop
in the poster's style, instead of the whole poster with its title, date and
room text.

Everything here is made by [`scripts/poster-art.mjs`](../scripts/poster-art.mjs):

```sh
npm run poster-art
```

It reads the original posters in `brand/posters/ccss/` and writes
`public/images/presentations/posters/<poster>-art.webp`, 1080×900 (6:5). It is
deterministic: running it again gives the same files.

## Adding a new CCSS talk

1. **Get the poster.** CCSS event pages are at
   `https://ccss.carleton.ca/events/<year>-<year>/<date>-<slug>/`. The poster is
   the page's `og:image`, under
   `https://ccss.carleton.ca/images/event_posters/<year>-<year>/`. Older years
   are also in the public repo `CarletonComputerScienceSociety/website` under
   `static/images/event_posters/` (useful when the live page has moved on to a
   newer year, as Week of Awesome's has). Save the original, full size, into
   `brand/posters/ccss/<talk-slug>.png` (or `.jpg`).

2. **Add a line to `posters` in the script:**

   ```js
   ["<talk-slug>.png", x0, y0, x1, y1, "#accent", tint],
   ```

   - **Crop** (`x0 y0 x1 y1`): fractions of the poster, just the
     illustration. CCSS posters stack the logo, title, blurb and a coloured date
     line at the top, with the art below, so `y0` is usually 0.42–0.53. Start
     the crop **below the date line**: an earlier pass left the bottom edge of
     the date showing on several posters. Check the top edge of the result up
     close (see "Checking" below). If the art is mostly text (speaker headshots),
     crop to a picture somewhere else on the poster instead, such as the
     buildings in the corner of _Careers in Computer Science_.
   - **Accent**: the poster's own colour, **sampled from the poster, not
     guessed**. Most CCSS posters have a coloured ribbon in the top-right corner
     ("Week of Awesome", "Jobuary"): sample a pixel about 12 px in from that
     corner. Posters without a ribbon use their coloured date line's colour.
     This is how Matthew wants the colours picked; don't choose your own.
   - **Tint** (optional, default `0.72`): how far the blob is mixed toward
     white. Higher is fainter; use about `0.86` if the colour is too strong
     (Matthew found the 2023 green too much at 0.72).

3. **Point the talk at it** in `src/content/presentations/<year>/<talk>.md`:

   ```yaml
   host: CCSS
   poster: /images/presentations/posters/<talk-slug>-art.webp
   ```

   `host: CCSS` puts the CCSS hexagon badge in the card's corner. A poster
   whose file ends in `-art.webp` is drawn as near-square card art (not a
   pinned poster) on the Activity wall, and fills its square on the Talks page.

4. Run `npm run poster-art` and look at the result.

## How the image is built

1. **Crop** the poster to the illustration and flatten it on white.
2. **Read the paper colour** from the crop's corners. CCSS posters are printed
   on white or near-white; one (Battlesnake) is dark navy and keeps its own
   dark ground. Everything else sits on pure white.
3. **Draw the backdrop** as SVG: the ground; one soft organic blob in a light
   tint of the accent; and about a dozen dots and four-point sparkles in the
   accent colour, kept around the edges, like the confetti on the posters.
4. **Lift off-white paper to pure white** (a brightness multiply of up to
   1.12). Without this, posters printed on 245–249 grey leave a faint box on
   the blob.
5. **Shrink** the art to 74% of the card and centre it a little low.
6. **Fade the crop's edges** into the ground with a blurred rounded-rectangle
   mask, so no straight cut line shows.
7. **Multiply** it onto the backdrop. Multiply makes the poster's white
   disappear into the blob while the illustration's colours stay as they are.

## What didn't work (don't repeat these)

- **A dark blob behind the art.** Multiply on a dark colour darkens the whole
  illustration. Matthew asked for no dark backdrops: "stop with the dark
  colours".
- **Cutting the illustration out of its white** (flood-filling the white from
  the edges) to lay it on a dark colour. White objects with no outline, such as
  the flying sheets of paper in _Find Your First Tech Job 2024_, got deleted or
  torn. It looked broken.
- **The art on a white rounded card** sitting inside a dark blob. Rejected.
- **Picking pastel colours from the illustration's average colour.** Several
  came out wrong (Matthew wanted dark blue, green, light blue). Sample the
  poster's own accent instead.
- **Cropping tight to the art and filling the card with it.** Matthew wanted it
  zoomed out, with space made up around it.
- **Big two-column cards** for these talks: too big. They stay one column.

## Checking

Look at every result before committing. To check that no title or date text is
left along the top edge of a crop, render just the top 60 px of each `-art`
image side by side at full width; any fleck of coloured text shows up clearly.
Then look at the cards in the activity feed on the home page (`/#activity`) and the Talks page
(`/presentations/`).

The Week of Awesome 2022 event shows only its banner. Its individual event
posters were tried and removed.
