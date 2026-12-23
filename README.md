# Rin's Cozy Flat

*a sweet little home for Mochi*

A cozy 3D browser game set in a pastel-pink, girly-pop flat. **Rin** — a cheerful girl with soft black hair, a big pink kitty bow and a candy-pink cardigan — shares four cute rooms with **Mochi**, a fluffy grey cat with bright green eyes and a rose-pink nose. Explore the living room, kitchen, bedroom and bathroom from above, help Rin look after Mochi, play with him, scoop his litter tray, beat her high score in Kuromi Match, welcome Danny on Day 1 and Noya on Day 2, and fill the flat with bows, hearts, fairy lights and cute figurines.

## Play

The game is a set of static files in `public/` — no build step. Progress is saved in each visitor's own browser (`rin-cozy-flat-v1`), so every player gets their own home.

- **On the web:** release it once with [GitHub Pages](#release-it-on-github-pages) (free) — after that every push updates the live site automatically.
- **Locally:** serve the `public/` folder with any static file server, for example:

  ```bash
  npx serve public
  ```

  ES modules need `http://`, so don't open `public/index.html` directly from `file://`.

## What's in the game

- **Maplewood Park** — a daytime-only (09:00–18:00) **3D park** tab with Rin and Mochi together: ducks and a duckling on the pond, blossom trees, flower beds, bunting, butterflies, a dancing kite and drifting clouds. There is one encounter per day — the very first visit is always grumpy **Harry** & Gravy; after that it is a daily roll of nine neighbours with their animals (Danny & Biscuit, Noya & Zippy, Bram & Peggy, Greta & Bandit, Tank & Snappy, Callum & Sprout, Winnie & Tornado, Marv & Boo, Priya & Mango), each with their own hello, chat, pet and animal lines. Neighbours kneel down to pet their animals, wave, and chatter with lively gestures while hearts float up and their pets hop along; Mochi still gets to play with them. About one day in twenty a pickpocket turns up instead and steals up to 30 treat tokens.
- **Heart chocolates** — eating one from Noya shows Rin lifting and nibbling a heart chocolate (3D pose + DOM animation).
- **Rin and Friends Concert** (the hidden violet band room, tab "Rin & Friends") — Sanrio-band style with Kuromi / My Melody / Hello Kitty posters and bunting, a neon **RIN AND FRIENDS CONCERT** sign, mirror ball, amp stack, a black Kuromi-style electric guitar on its stand, a pastel drum kit on a little riser and an animal rug for Mochi, Biscuit the husky, Zippy the cheetah and Peggy the calico. It is always a night-time venue: the sky, lighting and the phase pill stay on **Night** while you are in the room, whatever the real clock says (the clock keeps running). **Start the song** plays *Hello Kitty Acoustic Metal* (bundled at `public/audio/secret-room.mp3`, no network needed): the beat and instrument accents are worked out in the browser from the decoded audio, and everything on stage follows the actual music clock — Rin plays the guitar, Danny drums, Noya dances in front and the pets bop on the rug while the party lights spin. The room is band-only: Rin never wanders off or starts chores, and there is no click-to-walk or auto-roam. When the song finishes the cast holds a relaxed after-show pose and the dock offers **Exit**, which packs the stage away and returns you to the room you came from. Without WebGL the 2D Secret Room still paints with its Start and pet buttons.

- **Living room** — candy-pink sofa with a kitty cushion and heart cushion, scalloped frieze, pink curtains, fairy lights, cherry-blossom plant, cute figurines and a gallery wall of bows, hearts and stars.
- **Kitchen** — pink-and-white checker floor and tiled backsplash, candy-pink cabinets, oven and stove, fridge with stickers and magnets, bunting, pastel mugs, candy jars, cupcakes on the counter, and Mochi's food and water bowls on a heart mat.
- **Bedroom** — pink bed with a pastel patchwork quilt, crescent-moon window, starry night light, AND **Rin's gaming corner** on the far side of the room: a desk with a glowing monitor, pink PC tower with RGB, keyboard and a pink gaming chair. Clicking it starts **Kuromi Match** — a goth-cute memory game with 3D card flips, combo streaks, a 75-second clock, a golden Lucky star pair, Kuromi's reactions and Peek / Hint / Shuffle powers (3–15 coin tips). When Rin has nothing else to do she settles in for a long gaming session, and now and then Mochi hops up onto the desk to supervise.
- **Bathroom** — bubblegum-and-white tiled walls, round mirror with a bow, pink washstand, shower stall, bubble-filled pink tub with a rubber duck, and a hooded pink litter tray.
- **Decor** — the flat mixes cute white-cat-bow, black-jester-hood (Kuromi-style) and pink-rabbit-hood (My Melody-style) figurines, stickers and fridge magnets across all four rooms.
- **Mochi** — always named Mochi. Default look: soft grey coat, bright green eyes, rose-pink nose. Click him for a fuss; he gets hungry, thirsty, bored, sleepy and scruffy, and he pads between rooms through the pink door.
- **Rin** — walks around on her own: she sweeps and mops, wipes the counters, cooks at the stove, washes dishes, waters the plants, serves and refills Mochi's bowls, reads, stretches, takes a shower or pops to the bathroom, games at her PC in the bedroom, scrolls her purple Kuromi-cased phone in bed or on the living-room sofa, and comes over to pet or brush Mochi. She walks to each chore instead of teleporting. When you feed, water, treat, brush, tuck in, read a story or watch the window, she walks over and does it with you.
- **Danny (from Day 1)** — a friendly neighbour who rings the doorbell from Day 1 onwards until he has been welcomed. Invite him in and he hangs out in the living room, pets Mochi and waves when clicked. While he's waiting to chat, a pulsing **"Talk to Danny"** chip sits over him and a blinking **Talk to Danny** button leads the action bar in every room. Chat with him and he hands over a **Kuromi figurine**; place her on the floor of any room, and move her again any time with **Move Kuromi** in the dock (or by tapping her). About an in-game hour after the gift he says goodbye and heads home — and he never rings again once welcomed.
- **Noya (from Day 2)** — your League buddy drops by in a very cute **Kuromi outfit**: lilac jester hood with a pink skull and pom-poms, purple bell skirt, striped stockings and pink boots. She rings from Day 2 onwards until welcomed — so even a save that is already past Day 2 still gets her visit (Danny knocks first if he never visited). Invite her in and she pets Mochi, tells you how much she missed you and asks to play **some League together soon** (duo queue!). Her gift is a box of **heart chocolates** — eat them from the dock's **Eat a chocolate** button for a little joy and bond. She stays about two in-game hours after the gift, then waves her pom-poms and heads home.
- **Rin's phone, friendship & keepsakes** — the phone button in the top bar pulls out Rin's phone. Chat with a park friend on **3 different days** and they become a good friend you can **invite round** from Contacts; they come to the living room with their animal for about an hour and a half while it plays with Mochi. The first time Bram, Greta, Tank, Winnie or Priya visit they bring a housewarming keepsake (Lucky Clover Jar, Patchwork Tote, Snappy the Plush, Ribbon Bow Set or Maplewood Posy) that appears along the front of the living room and is listed in the phone's Keepsakes app. Danny and Noya already brought Kuromi and the chocolates.
- **Phone in first person & camera** — opening the phone in 3D eases the view into Rin's eyes while she holds her phone up in her hand, and the phone app sits right on the phone's screen with the case, pom-poms and her fingers around it (the app is clipped to the 3D stage). Rin and Mochi hold still for as long as the phone is out, and time pauses (the clock, Mochi's needs and naps wait until you put it away; if you had already paused by hand it stays paused). The camera button pulls the phone out as a real camera: its screen shows a **live preview** of what it is filming — the room ahead for the rear camera (drag to look around, snap Mochi or whatever is in front of you), or Rin herself when you switch to the **selfie camera**, where her raised phone shows the selfie preview too. The shutter flashes and saves the shot to the album. Putting the phone away eases the camera back out to the room view.
- **Mochi shows how he feels** — his brows, mouth, ears, tail and a little thought bubble above his head follow whichever need is most urgent: a fish bowl when hungry, a water drop when thirsty, Zz when sleepy, sparkles when scruffy, a yarn ball when bored, and a heart while he's being fussed over. His food and water bowls sit on the feeding mat in the middle of the kitchen rug, the bedside table stands on the bedroom rug, and the litter tray is tucked right against the bathroom's right-hand edge.
- **Time controls** — four buttons in the top bar: wind back a **whole day**, back an hour, forward an hour, and skip to next morning (08:30). They work even while time is paused. Winding back a day returns to the same park encounter and chats you had that day; a visitor who was only ringing or invited on the later day is forgotten, while welcomed visitors' gifts and keepsakes stay yours.
- **Pause & restart** — the ⏸ button freezes the clock, Mochi's needs, the bowls and naps (and resumes them exactly where they stopped; the hour-back, hour-forward and skip-day buttons still work while paused); the ↺ button, also in Help → "Restart the game…", shows a warning listing everything that gets erased and only resets when you confirm.
- **Mochi's care** — needs drop on one shared scale; when one falls into the red, its row in the care panel, its bar and icon, the matching action-bar button and the hotspot badge all blink, and a reminder toast fires once per dip. A full bubble bath, brushing, fresh water and a clean scoop each give a little more relief than before.
- **Rin lives her own life** — when nothing is asked of her she finishes a task and wanders off through the door to another room; the view swaps rooms with her and the camera follows her around the flat. Tapping a room tab still takes her (and the camera) there straight away.
- **Mochi uses the furniture** — sofa cuddles happen on the sofa, window-watching up on the perch, naps and bedtime stories on the bed with Rin reading beside it, and the reading chair, cat tree and kitty plushie pile are all part of his world.
- **Clickable furniture in 3D** — sofa (snuggle), bed / daybed (nap), window perch, reading chair, cat tree (climb and swat the pom-pom), pastel record player (spins and plays a tune), water fountain (toggle the jet), treat jar, lamps and fairy lights (toggle), pink blossom plant and fiddle-leaf fig, plus Rin's gaming desk. New furniture bought in the market is placed in the room and becomes clickable straight away. Rin also has her own **idle-only props** — the bookcase and beanbag, tea table, kettle corner, oven and cookie plate, diary desk, yoga mat, toothbrush cup, skincare bottles and the shower stall: she uses them on her own schedule (and the shower on demand, see below), but they are not hotspots, so hovering or tapping them does nothing.
- **Gibberish voices** — characters chatter in cute, wordless Simlish-style voices synthesised in the browser (a higher bright voice for Rin and Noya, deeper or gruffer voices for the park men, gentle voices for the women, little chirps for Mochi), following the sound setting.
- **Shower** — wait for Rin to pop into the shower by herself (the stall has no hotspot); the curtain is drawn, she slips into modest shower wear with a frothy steam censor cloud, lathers up, sways under the water and wraps up in a towel. To watch it on demand, add `?shower=1` (or `?demo=shower`) to the game's address — Rin skips the welcome screen, goes to the bathroom and replays her shower every few seconds until you leave the room.
- **Wardrobe** — two tabs: **Rin's look** (skin, hair colour, hairstyle, top — including the kitty white top with a kitty bow, navy sailor top and strawberry print — skirt, **shoes** — pink Mary Janes, sneakers, bunny slippers, pastel rain boots, ballet flats, chunky platforms, sandals — **socks** — white knee socks, frilly ankle socks, black tights, striped thigh-highs or bare legs — and accessory such as the big pink kitty bow, heart glasses, beanie, star clips or flower clip) and **Mochi's look** (coat, eyes and nose, plus outfits). Rin's default is porcelain skin, long soft black hair, candy-pink top, pink pleated skirt, pink Mary Janes, white knee socks and the big pink kitty bow; Mochi's default is grey fur, bright green eyes and a rose nose.
- **Play** — 3D toy chase (feather wand, crinkle ball, catnip mouse, laser dot, banana, puzzle box, bubbles), Mouse Hunt, treat toss, couch cuddles, bedtime stories, mini-games (scoop the litter tray, a bubble bath for Mochi and **Kuromi Match**, a memory-pairs game on Rin's PC), daily quests, a market with furniture/cat outfits/foods/toys, a photo album with snapshots, and saving in the browser.
- **No WebGL?** A friendly illustrated 2D fallback paints each pastel room (and the park and the Secret Room) and the whole game still works there: every care button, hotspot, mini-game, both doorbell visitors' chats, the phone, park friendships, eating chocolates and placing the Kuromi figurine. The keepsake gifts are shown in the phone's Keepsakes list; their little 3D props only appear in the WebGL living room.

## Tech

- Plain ES modules, no build step.
- [three.js](https://threejs.org/) 0.160.0, vendored at `public/vendor/three.module.min.js` (no network needed at runtime).
- All art is drawn in code (Canvas textures and inline SVG) — no external images, fonts or trackers.
- `src/worker.js` is a Cloudflare Worker that serves `public/` as static assets through the `ASSETS` binding, plus one private sync route that mirrors the project to GitHub when the `GITHUB_TOKEN` secret is set (needed only to publish from Freecode; GitHub Pages itself needs no secrets).

## Project layout

```
public/            the game (index.html, css/, js/, vendor/, audio/)
  audio/secret-room.mp3  the Secret Room band song (bundled, played with Web Audio)
  js/scene3d.js    three.js diorama: rooms, the 3D park, Mochi, Rin, chibi neighbours & pets, Danny & Noya rigs, park keepsakes, the Kuromi figurine, activities and the gaming corner
  js/app.js        game logic, UI, saving, Mouse Hunt, toy chase, doorbell visitors (Danny & Noya), park glue, Rin's phone, keepsakes, time controls
  js/park.js       park neighbours, dialogue, keepsake gifts and friendship/encounter rules
  js/bandbeat.js   Secret Room song clock: beat grid (BAND_SONG), in-browser accent analysis (analyzeBand) and bandAt()
  js/voice.js      procedural Simlish-style gibberish voices (pure WebAudio, no audio files)
  js/data.js       rooms, foods, toys, furniture, looks, lines, tips
  js/art.js        inline SVG icons, Mochi, Rin, Danny and Noya avatars, figurine & chocolate box art, item art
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
