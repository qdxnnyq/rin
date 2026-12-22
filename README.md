# Rin's Cozy Flat

*a sweet little home for Mochi*

A cozy 3D browser game set in a pastel-pink, girly-pop flat. **Rin** — a cheerful girl with soft black hair, a big pink kitty bow and a candy-pink cardigan — shares four cute rooms with **Mochi**, a fluffy grey cat with bright green eyes and a rose-pink nose. Explore the living room, kitchen, bedroom and bathroom from above, help Rin look after Mochi, play with him, scoop his litter tray, beat her high score in Kuromi Match, meet Danny the neighbour, and fill the flat with bows, hearts, fairy lights and cute figurines.

## Play

The game is a set of static files in `public/` — no build step. Progress is saved in each visitor's own browser (`rin-cozy-flat-v1`), so every player gets their own home.

- **On the web:** release it once with [GitHub Pages](#release-it-on-github-pages) (free) — after that every push updates the live site automatically.
- **Locally:** serve the `public/` folder with any static file server, for example:

  ```bash
  npx serve public
  ```

  ES modules need `http://`, so don't open `public/index.html` directly from `file://`.

## What's in the game

- **Living room** — candy-pink sofa with a kitty cushion and heart cushion, scalloped frieze, pink curtains, fairy lights, cherry-blossom plant, cute figurines and a gallery wall of bows, hearts and stars.
- **Kitchen** — pink-and-white checker floor and tiled backsplash, candy-pink cabinets, oven and stove, fridge with stickers and magnets, bunting, pastel mugs, candy jars, cupcakes on the counter, and Mochi's food and water bowls on a heart mat.
- **Bedroom** — pink bed with a pastel patchwork quilt, crescent-moon window, starry night light, AND **Rin's gaming corner** on the far side of the room: a desk with a glowing monitor, pink PC tower with RGB, keyboard and a pink gaming chair. Clicking it starts **Kuromi Match**. When Rin has nothing else to do she settles in for a long gaming session, and now and then Mochi hops up onto the desk to supervise.
- **Bathroom** — bubblegum-and-white tiled walls, round mirror with a bow, pink washstand, shower stall, bubble-filled pink tub with a rubber duck, and a hooded pink litter tray.
- **Decor** — the flat mixes cute white-cat-bow, black-jester-hood (Kuromi-style) and pink-rabbit-hood (My Melody-style) figurines, stickers and fridge magnets across all four rooms.
- **Mochi** — always named Mochi. Default look: soft grey coat, bright green eyes, rose-pink nose. Click him for a fuss; he gets hungry, thirsty, bored, sleepy and scruffy, and he pads between rooms through the pink door.
- **Rin** — walks around on her own: she sweeps and mops, wipes the counters, cooks at the stove, washes dishes, waters the plants, serves and refills Mochi's bowls, reads, stretches, takes a shower or pops to the bathroom, games at her PC in the bedroom, scrolls her purple Kuromi-cased phone in bed or on the living-room sofa, and comes over to pet or brush Mochi. She walks to each chore instead of teleporting. When you feed, water, treat, brush, tuck in, read a story or watch the window, she walks over and does it with you.
- **Danny** — a friendly neighbour who rings the doorbell a few seconds into a new game. Invite him in and he hangs out in the living room, pets Mochi and waves when clicked. While he's waiting to chat, a pulsing **"Talk to Danny"** chip sits over him and a blinking **Talk to Danny** button leads the action bar in every room. Chat with him and he hands over a **Kuromi figurine**; place her on the floor of any room, and move her again any time with **Move Kuromi** in the dock (or by tapping her). About an in-game hour after the gift he says goodbye and heads home.
- **Pause & restart** — the ⏸ button freezes the clock, Mochi's needs, the bowls and naps (and resumes them exactly where they stopped); the ↺ button, also in Help → "Restart the game…", shows a warning listing everything that gets erased and only resets when you confirm.
- **Mochi's care** — needs drop on one shared scale; when one falls into the red, its row in the care panel, its bar and icon, the matching action-bar button and the hotspot badge all blink, and a reminder toast fires once per dip. A full bubble bath, brushing, fresh water and a clean scoop each give a little more relief than before.
- **Rin lives her own life** — when nothing is asked of her she finishes a task and wanders off through the door to another room; the view swaps rooms with her and the camera follows her around the flat. Tapping a room tab still takes her (and the camera) there straight away.
- **Mochi uses the furniture** — sofa cuddles happen on the sofa, window-watching up on the perch, naps and bedtime stories on the bed with Rin reading beside it, and the reading chair, cat tree and kitty plushie pile are all part of his world.
- **Clickable furniture in 3D** — sofa (snuggle), bed / daybed (nap), window perch, reading chair, cat tree (climb and swat the pom-pom), pastel record player (spins and plays a tune), water fountain (toggle the jet), treat jar, lamps and fairy lights (toggle), pink blossom plant and fiddle-leaf fig, plus Rin's gaming desk. New furniture bought in the market is placed in the room and becomes clickable straight away.
- **Wardrobe** — two tabs: **Rin's look** (skin, hair colour, hairstyle, top — including the kitty white top with a kitty bow — skirt and accessory such as the big pink kitty bow, heart glasses or flower clip) and **Mochi's look** (coat, eyes and nose, plus outfits). Rin's default is porcelain skin, long soft black hair, candy-pink top, pink pleated skirt and the big pink kitty bow; Mochi's default is grey fur, bright green eyes and a rose nose.
- **Play** — 3D toy chase (feather wand, crinkle ball, catnip mouse, laser dot, banana, puzzle box, bubbles), Mouse Hunt, treat toss, couch cuddles, bedtime stories, mini-games (scoop the litter tray, a bubble bath for Mochi and **Kuromi Match**, a memory-pairs game on Rin's PC), daily quests, a market with furniture/cat outfits/foods/toys, a photo album with snapshots, and saving in the browser.
- **No WebGL?** A friendly illustrated 2D fallback paints each pastel room and the whole game still works there: every care button, hotspot, mini-game, Danny's visit and placing the Kuromi figurine.

## Tech

- Plain ES modules, no build step.
- [three.js](https://threejs.org/) 0.160.0, vendored at `public/vendor/three.module.min.js` (no network needed at runtime).
- All art is drawn in code (Canvas textures and inline SVG) — no external images, fonts or trackers.
- `src/worker.js` is a Cloudflare Worker that serves `public/` as static assets through the `ASSETS` binding, plus one private sync route that mirrors the project to GitHub when the `GITHUB_TOKEN` secret is set (needed only to publish from Freecode; GitHub Pages itself needs no secrets).

## Project layout

```
public/            the game (index.html, css/, js/, vendor/)
  js/scene3d.js    three.js diorama: rooms, Mochi, Rin, Danny, the Kuromi figurine, activities and the gaming corner
  js/app.js        game logic, UI, saving, Mouse Hunt, toy chase, Danny's visit
  js/data.js       rooms, foods, toys, furniture, looks, lines, tips
  js/art.js        inline SVG icons, Mochi, Rin and Danny avatars, figurine art, item art
  js/rooms2d.js    painted pastel fallback rooms when WebGL is unavailable
  js/minigames.js  Scoop the Litter Tray, Bubble Bath and Kuromi Match mini-games
src/worker.js      Cloudflare Worker: static site + private GitHub sync route (not needed for GitHub Pages)
src/repo-bundle.js generated snapshot of the files mirrored to GitHub (run scripts/bundle-repo.mjs)
scripts/bundle-repo.mjs     rebuilds src/repo-bundle.js; run it after changing project files
scripts/smoke3d.mjs         headless 3D smoke test (stubbed WebGL)
scripts/publish-github.sh   optional local release: checks, commit, GitHub repo, Pages deploy
.github/workflows/pages.yml GitHub Pages deploy on every push to main
```

## Checks

```bash
node --check public/js/*.js     # syntax check
node scripts/smoke3d.mjs        # builds every room and ticks the 3D engine against a stubbed WebGL context
```

`scripts/publish-github.sh` runs both for you before it publishes anything.

## Release it on GitHub Pages

GitHub Pages hosts the game as a free website. The included workflow (`.github/workflows/pages.yml`) publishes **`public/`** on every push to the **`main`** branch, so once it is set up the game lives at

```
https://<your-github-username>.github.io/<repo-name>/
```

and every later `git push` updates the live site on its own (about a minute). The repository needs to be **Public** on the free plan; nothing in the project needs secrets or a server.

The live repository for this copy is [qdxnnyq/rin](https://github.com/qdxnnyq/rin), published at **https://qdxnnyq.github.io/rin/**. From a published Freecode Worker, opening the private `SYNC_PATH` link (see `wrangler.jsonc`) with `GITHUB_TOKEN` saved in Project Secrets pushes the whole bundled project there and enables Pages automatically. Run `node scripts/bundle-repo.mjs` and Publish the Worker again after changing project files.

### Option A — one command (recommended)

Needs [git](https://git-scm.com/downloads) and the [GitHub CLI](https://cli.github.com), logged in once with `gh auth login`.

```bash
bash scripts/publish-github.sh                # creates the public repo "rin-cozy-flat"
bash scripts/publish-github.sh my-repo-name   # or pick your own repo name
```

The script:

1. runs the syntax check and the 3D smoke test and stops if anything fails;
2. starts a git repository on `main` (if there isn't one yet) and commits everything;
3. creates the public GitHub repository and pushes to it (skipped when an `origin` remote already exists — then it just pushes);
4. switches GitHub Pages to **GitHub Actions**, enables and starts the deploy workflow;
5. waits for the deploy and prints your live link.

On Windows, run it in **Git Bash**. It is safe to run again later: it only commits and pushes what changed.

### Option B — by hand

1. On GitHub click **New repository**, pick a name (for example `rin-cozy-flat`), keep it **Public**, and don't tick "Add a README" — you want an empty repo.
2. In this folder (the one with `README.md` and `public/`):

   ```bash
   git init -b main
   git add .
   git commit -m "Rin's Cozy Flat: a pastel pink home for Rin and Mochi"
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```

3. Open the repository on GitHub → **Settings → Pages** → set **Source** to **GitHub Actions**.
4. Open the **Actions** tab → **Deploy to GitHub Pages** → wait for the green tick (re-run it if it ran before step 3).
5. Your game is at `https://<your-username>.github.io/<repo-name>/`.

### After the first release

```bash
git add -A && git commit -m "what changed" && git push
```

GitHub Pages re-publishes on every push to `main`. Watch progress under the repository's **Actions** tab.

What does **not** go into the repo: `uploads/` (reference photos), `*.zip` archives, `node_modules/`, `.wrangler/` and `.DS_Store` — see `.gitignore`.

### Cloudflare Workers (optional alternative)

```bash
npx wrangler deploy
```

`wrangler.jsonc` serves `public/` through the `ASSETS` binding. No secrets are needed. This is separate from GitHub Pages — pick one host for the public game, or use both.
