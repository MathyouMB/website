// The dev server's side of post review: reads a post's pending changes from
// git and accepts or rejects them.
//
// What counts as a suggestion is the difference between the file in the git
// index (staged) and the file on disk. Accepting a suggestion stages it;
// rejecting one puts the staged text back in the file. Once everything is
// accepted, the staged post is ready to commit.

import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile, realpath, rename, rm, writeFile } from "node:fs/promises";
import { isAbsolute, relative, resolve } from "node:path";
import { promisify } from "node:util";
import { acceptInto, computeSuggestions, rejectFrom } from "./suggestions.mjs";

const run = promisify(execFile);

// Paths are file names, never patterns: "foo[d].md" must not match food.md
const env = { ...process.env, GIT_LITERAL_PATHSPECS: "1" };

/** @param {string} root @param {string[]} args @param {string} [input] */
async function git(root, args, input) {
  if (input === undefined) {
    const { stdout } = await run("git", args, {
      cwd: root,
      env,
      maxBuffer: 64 * 1024 * 1024,
      encoding: "utf8",
    });
    return stdout;
  }
  // execFile can't take stdin in its promise form
  return new Promise((done, fail) => {
    const child = execFile(
      "git",
      args,
      { cwd: root, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
      (err, stdout) => (err ? fail(err) : done(stdout)),
    );
    child.stdin?.end(input);
  });
}

/** @type {Map<string, string>} */
const prefixes = new Map();
/**
 * Where the project sits inside its git repository ("" at the top, or
 * "site/"), since update-index takes paths from the top.
 * @param {string} root
 */
async function prefixOf(root) {
  let found = prefixes.get(root);
  if (found === undefined) {
    found = (await git(root, ["rev-parse", "--show-prefix"])).trim();
    prefixes.set(root, found);
  }
  return found;
}

/** @type {Map<string, Promise<unknown>>} */
const queues = new Map();
/**
 * Runs changes to one post one at a time, so two clicks can't undo each
 * other.
 * @template T
 * @param {string} key
 * @param {() => Promise<T>} job
 * @returns {Promise<T>}
 */
function oneAtATime(key, job) {
  const before = queues.get(key) ?? Promise.resolve();
  const next = before.catch(() => {}).then(job);
  queues.set(key, next);
  next.finally(() => {
    if (queues.get(key) === next) queues.delete(key);
  });
  return next;
}

/**
 * The post's path relative to the project, if it is a blog post.
 * @param {string} root
 * @param {unknown} file
 */
async function postPath(root, file) {
  if (typeof file !== "string" || !/\.mdx?$/.test(file)) return null;
  let abs, base, articles;
  try {
    base = await realpath(root);
    articles = await realpath(resolve(base, "src/content/articles"));
    abs = await realpath(resolve(base, file));
  } catch {
    return null;
  }
  const inside = relative(articles, abs);
  if (!inside || inside.startsWith("..") || isAbsolute(inside)) return null;
  return relative(base, abs);
}

/**
 * The staged version of a file, or null if git doesn't track it.
 * @param {string} root
 * @param {string} rel
 */
async function staged(root, rel) {
  const out = await git(root, [
    "ls-files",
    "--stage",
    "--full-name",
    "--",
    rel,
  ]);
  const want = (await prefixOf(root)) + rel.split("\\").join("/");
  // "<mode> <sha> <stage>\t<path>", for this exact path only
  const entries = out
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [meta, path] = line.split("\t");
      const [mode, sha, stage] = meta.split(" ");
      return { mode, sha, stage, path };
    })
    .filter((e) => e.path === want);
  if (!entries.length) return null;
  if (entries.some((e) => e.stage !== "0")) {
    throw new Error("This post has a merge conflict");
  }
  const { mode, sha } = entries[0];
  // As it would be checked out, so line endings and filters match the disk
  const text = await git(root, [
    "cat-file",
    "--filters",
    `--path=${want}`,
    sha,
  ]);
  return { mode, sha, text, path: want };
}

/** @param {string} old @param {string} now */
function versionOf(old, now) {
  return createHash("sha1").update(old).update("\0").update(now).digest("hex");
}

/** @param {string} root @param {string} rel */
async function state(root, rel) {
  const disk = await readFile(resolve(root, rel), "utf8");
  const index = await staged(root, rel);
  if (!index) {
    return { tracked: false, disk, index, suggestions: [], version: "" };
  }
  return {
    tracked: true,
    disk,
    index,
    suggestions: computeSuggestions(index.text, disk),
    version: versionOf(index.text, disk),
  };
}

/**
 * Stages new text for the post, as long as its staged copy is still the
 * one the change was worked out against.
 * @param {string} root
 * @param {string} rel
 * @param {{mode: string, sha: string, path: string}} was
 * @param {string} text
 */
async function stage(root, rel, was, text) {
  const now = await staged(root, rel);
  if (!now || now.sha !== was.sha) throw conflict();
  const sha = (
    await git(root, ["hash-object", "-w", "--stdin", `--path=${rel}`], text)
  ).trim();
  await git(root, [
    "update-index",
    "--cacheinfo",
    `${was.mode},${sha},${was.path}`,
  ]);
}

/**
 * Writes the post, as long as nothing else changed it since it was read.
 * @param {string} root
 * @param {string} rel
 * @param {string} was
 * @param {string} text
 */
async function save(root, rel, was, text) {
  const abs = resolve(root, rel);
  const tmp = `${abs}.post-review-${process.pid}.tmp`;
  await writeFile(tmp, text, "utf8");
  if ((await readFile(abs, "utf8")) !== was) {
    await rm(tmp, { force: true });
    throw conflict();
  }
  await rename(tmp, abs);
}

function conflict() {
  return Object.assign(new Error("The post changed. Reloading…"), {
    status: 409,
  });
}

/** @param {import('node:http').IncomingMessage} req */
async function readJson(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 1e6) throw new Error("Request too large");
  }
  return raw ? JSON.parse(raw) : {};
}

/**
 * Only the page itself may call these: a site open in another tab must not
 * be able to rewrite posts through the dev server.
 * @param {import('node:http').IncomingMessage} req
 */
function sameOrigin(req) {
  // Only this machine: a site that points its own name at 127.0.0.1 would
  // otherwise count as the same origin
  const host = (req.headers.host ?? "").replace(/:\d+$/, "");
  if (!["localhost", "127.0.0.1", "[::1]", "::1"].includes(host)) return false;
  const site = req.headers["sec-fetch-site"];
  if (site && site !== "same-origin") return false;
  const origin = req.headers.origin;
  if (origin) {
    try {
      if (new URL(origin).host !== req.headers.host) return false;
    } catch {
      return false;
    }
  }
  return req.headers["x-post-review"] === "1";
}

/**
 * Connect middleware for the dev server, mounted at /__post-review.
 * @param {string} root The project's folder
 */
export function reviewMiddleware(root) {
  /**
   * @param {import('node:http').IncomingMessage} req
   * @param {import('node:http').ServerResponse} res
   */
  return async (req, res) => {
    /** @param {number} code @param {unknown} body */
    const send = (code, body) => {
      res.statusCode = code;
      res.setHeader("Content-Type", "application/json");
      res.setHeader("Cache-Control", "no-store");
      res.end(JSON.stringify(body));
    };

    if (!sameOrigin(req)) return send(403, { error: "Not allowed" });

    const url = new URL(req.url ?? "/", "http://localhost");
    const action = url.pathname.replace(/^\/+|\/+$/g, "");

    try {
      if (req.method === "GET" && action === "diff") {
        const rel = await postPath(root, url.searchParams.get("file"));
        if (!rel) return send(404, { error: "Not a blog post" });
        const s = await state(root, rel);
        return send(200, {
          file: rel,
          tracked: s.tracked,
          version: s.version,
          source: s.disk,
          suggestions: s.suggestions,
        });
      }

      if (req.method !== "POST") return send(405, { error: "Use POST" });
      const body = await readJson(req);
      const rel = await postPath(root, body.file);
      if (!rel) return send(404, { error: "Not a blog post" });

      if (action !== "accept" && action !== "reject" && action !== "track") {
        return send(404, { error: "Unknown action" });
      }

      const result = await oneAtATime(rel, async () => {
        if (action === "track") {
          await git(root, ["add", "--", rel]);
          return { ok: true };
        }
        const s = await state(root, rel);
        if (!s.index) throw conflict();
        if (body.version !== s.version) throw conflict();
        const ids = body.all
          ? s.suggestions.map((x) => x.id)
          : Array.isArray(body.ids)
            ? body.ids.filter((/** @type {unknown} */ id) =>
                Number.isInteger(id),
              )
            : [];
        if (!ids.length) {
          throw Object.assign(new Error("Nothing chosen"), { status: 400 });
        }
        if (action === "accept") {
          const next = acceptInto(s.index.text, s.suggestions, ids);
          await stage(root, rel, s.index, next);
          return { ok: true, changedFile: false };
        }
        const next = rejectFrom(s.disk, s.suggestions, ids);
        await save(root, rel, s.disk, next);
        return { ok: true, changedFile: true };
      });
      return send(200, result);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const status = /** @type {{status?: number}} */ (err).status ?? 500;
      return send(status, { error: message });
    }
  };
}
