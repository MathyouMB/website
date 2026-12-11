import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";
import { renderPostCard } from "../../../lib/shareCard";
import {
  homeOf,
  longDate,
  readMinutes,
} from "../../../components/Writing/series";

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
      crumbs: ["Writing", (await homeOf(post.slug)).name],
      meta: `${longDate(post.data.date)}  ·  ${readMinutes(post.body)} min read`,
      cover: post.data.image,
    }),
    { headers: { "Content-Type": "image/jpeg" } },
  );
