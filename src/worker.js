/* =====================================================================
   Rin's Cozy Flat — static site Worker + secure GitHub mirror.

   Public routes: everything in public/ through the ASSETS binding.
   Private sync route: GET/POST <SYNC_PATH> mirrors the bundled project to
   qdxnnyq/rin (main) and enables GitHub Pages (source: GitHub Actions).
   The GITHUB_TOKEN secret is only ever sent to api.github.com.
   ===================================================================== */

import { FILES, REPO } from "./repo-bundle.js";

const API = "https://api.github.com";
const DEFAULT_SYNC_PATH = "/api/github-sync-7c1f4a9e2b6d8f03a5c7";
const REPO_PATH = `/repos/${REPO.owner}/${REPO.name}`;
const REPO_URL = `https://github.com/${REPO.owner}/${REPO.name}`;
const LIVE_URL = `https://${REPO.owner}.github.io/${REPO.name}/`;
const TOKEN_HELP =
  "Use a fine-grained token limited to qdxnnyq/rin with Contents, Workflows and Pages set to Read and write " +
  "(or a classic token with repo + workflow). Save it in the secure GITHUB_TOKEN card, then Publish again.";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });

class GitHubError extends Error {
  constructor(step, res) {
    const message = res.data?.message || `GitHub returned HTTP ${res.status}.`;
    super(message);
    this.step = step;
    this.status = res.status;
    this.details = explain(step, res);
  }
}

function explain(step, res) {
  const message = res.data?.message || "";
  const hint = [];
  if (res.status === 401) hint.push("The GitHub token is invalid or has expired. Replace it in the secure card.");
  else if (res.status === 403 && /workflow/i.test(message)) hint.push("The token needs Workflows: Read and write so the Pages workflow can be added.");
  else if (res.status === 403) hint.push(TOKEN_HELP);
  else if (res.status === 404) hint.push("Check the token is limited to qdxnnyq/rin and has Contents: Read and write.");
  else if (res.status === 422 && step === "update branch") hint.push("The branch changed while syncing. Open this sync link again.");
  else if (res.status === 409 || res.status === 422) hint.push("The repository may be empty or protected. Check that main is the default branch and has no branch protection.");
  return {
    step,
    status: res.status,
    message,
    hint: hint.join(" ") || "Open the sync link again; if it keeps failing, send this JSON back to Freecode.",
    documentation: res.data?.documentation_url || null,
  };
}

async function gh(token, method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "rin-cozy-flat-sync",
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  return { ok: res.ok, status: res.status, data };
}

async function ensureWorkflowPages(token) {
  const pagesPath = `${REPO_PATH}/pages`;
  const current = await gh(token, "GET", pagesPath);
  if (current.ok) {
    if (current.data?.build_type === "workflow") {
      return { ready: true, note: "GitHub Pages already builds with GitHub Actions." };
    }
    const updated = await gh(token, "PUT", pagesPath, { build_type: "workflow" });
    if (updated.ok) return { ready: true, note: "GitHub Pages switched to GitHub Actions." };
    return { ready: false, note: explain("enable Pages", updated).hint };
  }
  if (current.status !== 404) return { ready: false, note: explain("read Pages settings", current).hint };

  const created = await gh(token, "POST", pagesPath, { build_type: "workflow" });
  if (created.ok || created.status === 409 || created.status === 422) {
    const check = await gh(token, "GET", pagesPath);
    if (check.ok && check.data?.build_type === "workflow") {
      return { ready: true, note: "GitHub Pages enabled with GitHub Actions." };
    }
    return { ready: false, note: explain("enable Pages", created).hint };
  }
  return { ready: false, note: explain("enable Pages", created).hint };
}

async function syncToGitHub(env) {
  const token = String(env.GITHUB_TOKEN || "").trim();
  if (!token) {
    return json(
      {
        ok: false,
        error: "GITHUB_TOKEN is not set for this Worker yet.",
        hint: "Enter the token in the secure card in Project Secrets, then Publish the site and reload this link.",
      },
      503,
    );
  }

  const tripped = (err) =>
    json(
      { ok: false, error: err.message, details: err.details || null },
      err.status === 401 || err.status === 403 || err.status === 404 || err.status === 409 || err.status === 422 ? err.status : 502,
    );

  try {
    const repo = await gh(token, "GET", REPO_PATH);
    if (!repo.ok) throw new GitHubError("read repository", repo);
    const branch = repo.data?.default_branch || REPO.branch;

    // Enable Pages before pushing, so the workflow triggered by the push can deploy straight away.
    const pages = await ensureWorkflowPages(token);

    const ref = await gh(token, "GET", `${REPO_PATH}/git/ref/heads/${branch}`);
    if (!ref.ok && ref.status !== 404 && ref.status !== 409) throw new GitHubError("read branch", ref);

    let parentSha = null;
    let baseTreeSha = null;
    const existing = new Set();
    if (ref.ok && ref.data?.object?.sha) {
      parentSha = ref.data.object.sha;
      const parent = await gh(token, "GET", `${REPO_PATH}/git/commits/${parentSha}`);
      if (!parent.ok) throw new GitHubError("read latest commit", parent);
      baseTreeSha = parent.data.tree.sha;
      const oldTree = await gh(token, "GET", `${REPO_PATH}/git/trees/${baseTreeSha}?recursive=1`);
      if (!oldTree.ok) throw new GitHubError("read repository tree", oldTree);
      for (const item of oldTree.data?.tree || []) {
        if (item.type === "blob") existing.add(item.path);
      }
    }

    const wanted = Object.keys(FILES);
    const tree = [];
    const batchSize = 6;
    for (let i = 0; i < wanted.length; i += batchSize) {
      const batch = wanted.slice(i, i + batchSize);
      const blobs = await Promise.all(
        batch.map(async (path) => {
          const blob = await gh(token, "POST", `${REPO_PATH}/git/blobs`, {
            content: FILES[path],
            encoding: "base64",
          });
          if (!blob.ok) throw new GitHubError(`upload ${path}`, blob);
          return { path, mode: "100644", type: "blob", sha: blob.data.sha };
        }),
      );
      tree.push(...blobs);
    }

    const wantedSet = new Set(wanted);
    const removed = [...existing].filter((path) => !wantedSet.has(path));
    for (const path of removed) tree.push({ path, mode: "100644", type: "blob", sha: null });

    const newTree = await gh(token, "POST", `${REPO_PATH}/git/trees`, {
      ...(baseTreeSha ? { base_tree: baseTreeSha } : {}),
      tree,
    });
    if (!newTree.ok) throw new GitHubError("build new tree", newTree);

    if (baseTreeSha && newTree.data.sha === baseTreeSha) {
      return json({
        ok: true,
        pushed: false,
        message: "GitHub already has the latest project files. No new commit was needed.",
        repository: REPO_URL,
        liveUrl: LIVE_URL,
        actionsUrl: `${REPO_URL}/actions`,
        pages,
      });
    }

    const commit = await gh(token, "POST", `${REPO_PATH}/git/commits`, {
      message: "Publish Rin's Cozy Flat from Freecode",
      tree: newTree.data.sha,
      parents: parentSha ? [parentSha] : [],
    });
    if (!commit.ok) throw new GitHubError("create commit", commit);

    let update;
    if (parentSha) {
      update = await gh(token, "PATCH", `${REPO_PATH}/git/refs/heads/${branch}`, {
        sha: commit.data.sha,
        force: false,
      });
    } else {
      update = await gh(token, "POST", `${REPO_PATH}/git/refs`, {
        ref: `refs/heads/${branch}`,
        sha: commit.data.sha,
      });
    }
    if (!update.ok) throw new GitHubError("update branch", update);

    return json({
      ok: true,
      pushed: true,
      message: pages.ready
        ? "Pushed the complete project to GitHub. GitHub Actions is deploying the game now — the link below should work in about a minute."
        : "Pushed the complete project to GitHub, but Pages could not be enabled automatically. See pages.note, or check the Actions tab.",
      commit: `${REPO_URL}/commit/${commit.data.sha}`,
      filesUploaded: wanted.length,
      filesRemoved: removed,
      repository: REPO_URL,
      liveUrl: LIVE_URL,
      actionsUrl: `${REPO_URL}/actions`,
      pages,
    });
  } catch (err) {
    if (err instanceof GitHubError) return tripped(err);
    return json(
      {
        ok: false,
        error: `Could not reach GitHub: ${err?.message || "unknown error"}`,
        hint: "Make sure the site has been published (Preview cannot make outbound requests), then open this sync link again.",
      },
      502,
    );
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const syncPath = env.SYNC_PATH || DEFAULT_SYNC_PATH;

    if (url.pathname === syncPath) {
      if (request.method !== "GET" && request.method !== "POST") {
        return json({ ok: false, error: "Use GET or POST on this sync link." }, 405);
      }
      return syncToGitHub(env);
    }

    if (!env.ASSETS) return new Response("Assets are not configured.", { status: 500 });
    return env.ASSETS.fetch(request);
  },
};
