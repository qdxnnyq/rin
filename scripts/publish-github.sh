#!/usr/bin/env bash
# =========================================================
#  Rin's Cozy Flat — one-command GitHub Pages release
#
#  What it does
#    1. runs the checks (JS syntax + the headless 3D smoke test) when Node is installed
#    2. makes this folder a git repo on the `main` branch and commits everything
#    3. creates a public GitHub repo with the GitHub CLI (`gh`) — unless `origin` already exists
#    4. pushes the code, switches GitHub Pages to "GitHub Actions" and starts the deploy
#    5. waits for the deploy and prints the live link
#
#  Usage
#    bash scripts/publish-github.sh                 # repo name: rin-cozy-flat
#    bash scripts/publish-github.sh my-repo-name    # pick your own repo name
#    bash scripts/publish-github.sh --msg "..."     # custom first-commit message (also fine later: plain `git commit`)
#
#  Needs: git, and the GitHub CLI (https://cli.github.com) logged in once with `gh auth login`.
#  On Windows run it in Git Bash. No `gh`? Follow "Release it on GitHub Pages → By hand" in README.md.
# =========================================================
set -euo pipefail

REPO_NAME="rin"
COMMIT_MSG="Rin's Cozy Flat: a pastel pink home for Rin and Mochi"
while [ $# -gt 0 ]; do
  case "$1" in
    --msg) COMMIT_MSG="${2:-$COMMIT_MSG}"; shift 2 ;;
    -h|--help) sed -n '2,20p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) echo "Unknown option: $1" >&2; exit 2 ;;
    *) REPO_NAME="$1"; shift ;;
  esac
done

cd "$(dirname "$0")/.."

say()  { printf '\n\033[1;35m▸ %s\033[0m\n' "$*"; }
note() { printf '   %s\n' "$*"; }
fail() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }

command -v git >/dev/null 2>&1 || fail "git is not installed. Get it from https://git-scm.com/downloads and run this again."

# 1. checks -----------------------------------------------------------------
if command -v node >/dev/null 2>&1; then
  say "Checking every script (node --check)"
  for f in public/js/*.js scripts/smoke3d.mjs src/worker.js; do
    node --check "$f" || fail "Syntax error in $f — fix it before publishing."
  done
  say "Running the 3D smoke test"
  LOG="$(mktemp)"
  if ! node scripts/smoke3d.mjs >"$LOG" 2>&1; then
    tail -n 25 "$LOG" >&2
    rm -f "$LOG"
    fail "The 3D smoke test failed — not publishing broken code."
  fi
  rm -f "$LOG"
  note "checks passed"
else
  note "Node.js not found — skipping the checks (they are optional here)"
fi

# 2. git repo ---------------------------------------------------------------
say "Preparing the git repository"
if [ ! -d .git ]; then
  git init -q
  git symbolic-ref HEAD refs/heads/main 2>/dev/null || git checkout -q -b main 2>/dev/null || true
  note "started a new repository on branch main"
fi
BRANCH="$(git symbolic-ref --short HEAD 2>/dev/null || true)"
[ -n "$BRANCH" ] || fail "This repository is on a detached HEAD. Run: git checkout main"

# A commit needs an author. If git doesn't know one yet and the GitHub CLI is logged in, borrow
# the GitHub account's name and noreply e-mail so the commits show up on the profile.
if [ -z "$(git config user.email || true)" ] && command -v gh >/dev/null 2>&1; then
  GH_LOGIN="$(gh api user --jq .login 2>/dev/null || true)"
  GH_ID="$(gh api user --jq .id 2>/dev/null || true)"
  if [ -n "$GH_LOGIN" ]; then
    git config user.name "$GH_LOGIN"
    git config user.email "${GH_ID}+${GH_LOGIN}@users.noreply.github.com"
    note "commit author set from your GitHub account: $GH_LOGIN"
  fi
fi
[ -n "$(git config user.email || true)" ] || fail "Tell git who you are first:
   git config --global user.name \"Your Name\"
   git config --global user.email \"you@example.com\"
   then run this script again."

git add -A
if ! git diff --cached --quiet; then
  git commit -qm "$COMMIT_MSG"
  note "committed the latest files"
else
  note "nothing new to commit"
fi

# 3. GitHub repo ------------------------------------------------------------
if git remote get-url origin >/dev/null 2>&1; then
  note "origin is already set: $(git remote get-url origin)"
else
  command -v gh >/dev/null 2>&1 || fail "No git remote yet, and the GitHub CLI (gh) is not installed.
   Either install it (https://cli.github.com, then: gh auth login) or follow
   README.md → \"Release it on GitHub Pages → By hand\"."
  gh auth status >/dev/null 2>&1 || fail "The GitHub CLI is not logged in yet. Run: gh auth login   (then run this script again)"
  say "Creating the public GitHub repository \"$REPO_NAME\""
  gh repo create "$REPO_NAME" --public --source=. --remote=origin \
    --description "Rin's Cozy Flat — a sweet little home for Mochi (three.js game)" \
    || fail "Could not create \"$REPO_NAME\" (the name may already be taken). Try another one: bash scripts/publish-github.sh my-other-name"
  note "created"
fi

say "Pushing branch $BRANCH"
git push -u origin "$BRANCH" || fail "Push failed — check that you are logged in (gh auth login) and that the repository is yours."
note "pushed"

# 4. GitHub Pages -----------------------------------------------------------
REPO_SLUG=""
GH_OK=0
if command -v gh >/dev/null 2>&1 && gh auth status >/dev/null 2>&1; then
  REPO_SLUG="$(gh repo view --json nameWithOwner -q .nameWithOwner 2>/dev/null || true)"
fi

if [ -n "$REPO_SLUG" ]; then
  GH_OK=1
  say "Switching on GitHub Pages (source: GitHub Actions)"
  if gh api "repos/$REPO_SLUG/pages" >/dev/null 2>&1; then
    gh api -X PUT "repos/$REPO_SLUG/pages" -f build_type=workflow >/dev/null 2>&1 || true
  else
    gh api -X POST "repos/$REPO_SLUG/pages" -f build_type=workflow >/dev/null 2>&1 || true
  fi
  gh workflow enable pages.yml --repo "$REPO_SLUG" >/dev/null 2>&1 || true
  # the deploy workflow also has a manual trigger, so kick off a run now that Pages is on
  gh workflow run pages.yml --repo "$REPO_SLUG" >/dev/null 2>&1 || true

  OWNER="${REPO_SLUG%%/*}"
  NAME="${REPO_SLUG##*/}"
  if [ "$NAME" = "${OWNER}.github.io" ]; then URL="https://${OWNER}.github.io/"; else URL="https://${OWNER}.github.io/${NAME}/"; fi

  say "Waiting for the first deploy (usually 30–90 seconds)"
  STATE=""
  for _ in $(seq 1 24); do
    sleep 5
    STATE="$(gh run list --repo "$REPO_SLUG" --workflow pages.yml --limit 1 --json status,conclusion -q '.[0] | .status + " " + (.conclusion // "")' 2>/dev/null || true)"
    case "$STATE" in
      "completed success"*) break ;;
      "completed "*) break ;;
    esac
  done
  case "$STATE" in
    "completed success"*)
      printf '\n\033[1;32m✔ Published!\033[0m\n   Your game is live at: \033[1m%s\033[0m\n   It can take a minute for the link to start working the first time.\n' "$URL" ;;
    *)
      printf '\n\033[1;33m… The deploy is still running (or needs a look).\033[0m\n   Check: https://github.com/%s/actions\n   Your game will be at: %s\n' "$REPO_SLUG" "$URL" ;;
  esac
  printf '   Share that link with friends — every player gets their own saved home in their browser.\n'
else
  printf '\n\033[1;32m✔ Code pushed.\033[0m\n'
  printf '   Turn on the website once on GitHub:\n     1. open your repository → Settings → Pages\n     2. set Source to "GitHub Actions"\n     3. open the Actions tab and re-run "Deploy to GitHub Pages" if no deploy is running\n   The game will be at https://<your-username>.github.io/%s/\n' "$REPO_NAME"
  exit 0
fi

# 5. What next ---------------------------------------------------------------
say "From now on"
note "change anything in the project, then:"
note "  git add -A && git commit -m \"what changed\" && git push"
note "GitHub Pages re-publishes automatically on every push to $BRANCH (about a minute)."
note "Repository: https://github.com/$REPO_SLUG"
