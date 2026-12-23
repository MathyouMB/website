import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";
import { renderPostCard } from "../../../lib/shareCard";
import {
  longDate,
  readMinutes,
  sectionOf,
} from "../../../components/Writing/sections";

/** Each blog post's share card, made at build time */
export const getStaticPaths = (async () =>
  (await getCollection("articles")).map((post) => ({
    params: { slug: post.slug },
    props: { post },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: CollectionEntry<"articles"> }> = async ({
  props: { post },
}) =>
  new Response(
    await renderPostCard({
      title: post.data.title,
      crumbs: ((s) =>
        s.href === "/writing/" ? ["Writing"] : ["Writing", s.name])(
        sectionOf(post.data.sections),
      ),
      meta: `${longDate(post.data.date)}  ·  ${readMinutes(post.body)} min read`,
      cover: post.data.image,
    }),
    { headers: { "Content-Type": "image/jpeg" } },
  );
