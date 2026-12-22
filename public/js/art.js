/* =========================================================
   Hand-built SVG art for Rin's Cozy Flat: Mochi the cat,
   Rin, UI icons and item / toy illustrations.
   Palette: pastel pink + white kitty pop, deep plum ink.
   ========================================================= */

import { CAT_FUR, CAT_EYES, CAT_NOSE, CAT_DEFAULT_LOOK, CAT_LOOKS, catLookValue } from './data.js';

export const INK = '#5a2f4a';

/* ---------- Mochi (default look from data.js: grey coat, bright green eyes, rose nose).
   `look` is { fur, eyes, nose } using ids from CAT_LOOKS; anything missing or
   unknown falls back to CAT_DEFAULT_LOOK, so catSvg() still draws Mochi. ---------- */

const lookName = (group, id) => (CAT_LOOKS[group] || []).find((o) => o.id === id)?.name || '';

export function catSvg(look = {}) {
  const furId = catLookValue('fur', look && look.fur);
  const eyeId = catLookValue('eyes', look && look.eyes);
  const noseId = catLookValue('nose', look && look.nose);
  const f = CAT_FUR[furId] || CAT_FUR[CAT_DEFAULT_LOOK.fur] || Object.values(CAT_FUR)[0];
  const e = CAT_EYES[eyeId] || CAT_EYES[CAT_DEFAULT_LOOK.eyes] || Object.values(CAT_EYES)[0];
  const n = CAT_NOSE[noseId] || CAT_NOSE[CAT_DEFAULT_LOOK.nose] || Object.values(CAT_NOSE)[0];
  const furName = (lookName('fur', furId) || 'Mochi grey').toLowerCase();
  const eyeName = (lookName('eyes', eyeId) || 'Bright green').toLowerCase();
  const noseName = (lookName('nose', noseId) || 'Rose pink').toLowerCase();
  const article = /^[aeiou]/i.test(noseName) ? 'an' : 'a';
  const ariaLabel = `Mochi, a cat with ${furName} fur, ${eyeName} eyes and ${article} ${noseName} nose`;
  return `
<svg viewBox="0 0 220 232" role="img" aria-label="${ariaLabel}">
  <ellipse cx="112" cy="219" rx="76" ry="10" fill="rgba(90,47,74,.22)"/>

  <g class="cat-body-wrap">
    <!-- tail -->
    <g class="cat-tail">
      <path d="M152 198 C194 204 214 180 202 154 C194 137 172 140 176 158" fill="none" stroke="${INK}" stroke-width="21" stroke-linecap="round"/>
      <path d="M152 198 C194 204 214 180 202 154 C194 137 172 140 176 158" fill="none" stroke="${f.body}" stroke-width="14" stroke-linecap="round"/>
      <path d="M184 196 l8 -9 M198 176 l-2 -11 M190 148 l-8 8" fill="none" stroke="${f.dark}" stroke-width="5" stroke-linecap="round"/>
    </g>

    <!-- body -->
    <path d="M74 122 C48 140 36 176 44 204 C50 222 78 228 110 228 C142 228 172 222 178 204 C186 176 174 140 148 122 Z" fill="${f.body}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M82 134 C72 160 74 190 84 212 C94 222 128 222 138 212 C148 190 148 160 140 134 Z" fill="${f.chest}" opacity=".94"/>
    <g fill="none" stroke="${f.stripe}" stroke-width="6" stroke-linecap="round" opacity=".88">
      <path d="M57 166 q11 5 22 2"/><path d="M53 184 q13 5 27 1"/><path d="M60 202 q11 4 22 1"/>
      <path d="M165 166 q-11 5 -22 2"/><path d="M169 184 q-13 5 -27 1"/><path d="M162 202 q-11 4 -22 1"/>
    </g>

    <!-- front legs -->
    <path d="M82 172 C80 192 80 208 84 218 C88 227 104 227 107 218 C109 204 107 184 104 168 Z" fill="${f.body}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M116 168 C114 184 112 204 114 218 C117 227 133 227 137 218 C140 208 140 192 138 172 Z" fill="${f.body}" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <g fill="none" stroke="${f.dark}" stroke-width="4.5" stroke-linecap="round">
      <path d="M86 192 h15"/><path d="M86 203 h14"/><path d="M120 192 h15"/><path d="M120 203 h14"/>
    </g>
    <g fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round">
      <path d="M91 216 v8"/><path d="M100 216 v8"/><path d="M121 216 v8"/><path d="M130 216 v8"/>
    </g>
  </g>

  <g class="cat-head">
    <!-- ears (inner ear colour comes from the fur palette so it stays pink on grey fur) -->
    <path d="M60 64 L41 15 C39 8 46 6 52 10 L98 42 Z" fill="${f.earBack}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M68 55 L52 23 L86 43 Z" fill="${f.earIn}"/>
    <path d="M160 64 L179 15 C181 8 174 6 168 10 L122 42 Z" fill="${f.earBack}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M152 55 L168 23 L134 43 Z" fill="${f.earIn}"/>
    <path d="M46 16 l4 12 M50 13 l6 9 M174 16 l-4 12 M170 13 l-6 9" stroke="${f.earTuft}" stroke-width="2.5" stroke-linecap="round" fill="none" opacity=".8"/>

    <!-- head -->
    <path d="M52 88 C50 54 78 34 110 34 C142 34 170 54 168 88 C170 120 146 142 110 142 C74 142 50 120 52 88 Z" fill="${f.head}" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>

    <!-- soft coat markings -->
    <path d="M86 50 q3 8 8 14 M134 50 q-3 8 -8 14" fill="none" stroke="${f.stripe}" stroke-width="5" stroke-linecap="round" opacity=".75"/>
    <path d="M97 41 l3 20 M110 37 v22 M123 41 l-3 20" fill="none" stroke="${f.farStripe}" stroke-width="6" stroke-linecap="round"/>
    <path d="M57 93 l15 4 M55 107 l15 2 M61 120 l13 -2 M163 93 l-15 4 M165 107 l-15 2 M159 120 l-13 -2" fill="none" stroke="${f.dark}" stroke-width="5" stroke-linecap="round" opacity=".85"/>
    <ellipse cx="86" cy="78" rx="13" ry="7" fill="${f.eyePatch}" opacity=".55" transform="rotate(-10 86 78)"/>
    <ellipse cx="134" cy="78" rx="13" ry="7" fill="${f.eyePatch}" opacity=".55" transform="rotate(10 134 78)"/>

    <!-- eyes open -->
    <g class="eyes-open">
      <g class="eyes-blink">
        <ellipse cx="86" cy="92" rx="17" ry="18.5" fill="${e.iris}" stroke="${INK}" stroke-width="4.5"/>
        <ellipse cx="134" cy="92" rx="17" ry="18.5" fill="${e.iris}" stroke="${INK}" stroke-width="4.5"/>
        <ellipse cx="87" cy="92" rx="8" ry="13.5" fill="#2a1a2e"/>
        <ellipse cx="133" cy="92" rx="8" ry="13.5" fill="#2a1a2e"/>
        <circle cx="82" cy="85" r="4.2" fill="#fffdf4"/>
        <circle cx="128" cy="85" r="4.2" fill="#fffdf4"/>
        <circle cx="92" cy="99" r="2" fill="#fffdf4" opacity=".7"/>
        <circle cx="138" cy="99" r="2" fill="#fffdf4" opacity=".7"/>
      </g>
    </g>
    <!-- happy / sleepy closed eyes -->
    <g class="eyes-closed">
      <path d="M71 94 q15 -16 30 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
      <path d="M119 94 q15 -16 30 0" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
    </g>

    <!-- muzzle -->
    <ellipse cx="99" cy="116" rx="17" ry="14.5" fill="${f.muzzle}"/>
    <ellipse cx="121" cy="116" rx="17" ry="14.5" fill="${f.muzzle}"/>
    <ellipse cx="110" cy="130" rx="17" ry="11.5" fill="${f.chin}"/>
    <!-- nose -->
    <path d="M103 106 Q110 102 117 106 L111.5 113 Q110 114.5 108.5 113 Z" fill="${n.hex}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <!-- mouth (little pink kitty smile) -->
    <g class="mouth-rest" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round">
      <path d="M110 114 v5"/>
      <path d="M110 119 q-8 8 -14 1"/>
      <path d="M110 119 q8 8 14 1"/>
    </g>
    <g class="mouth-open">
      <ellipse cx="110" cy="124" rx="7.5" ry="6.5" fill="#e87a9c" stroke="${INK}" stroke-width="2.8"/>
      <ellipse cx="110" cy="127.5" rx="4.2" ry="2.6" fill="#ffb3c9"/>
    </g>

    <!-- whiskers -->
    <g fill="none" stroke="${f.whisker}" stroke-width="2.4" stroke-linecap="round" opacity=".95">
      <path d="M90 114 Q62 104 30 106"/><path d="M88 120 Q58 118 24 122"/><path d="M92 124 Q64 128 36 134"/>
      <path d="M130 114 Q158 104 190 106"/><path d="M132 120 Q162 118 196 122"/><path d="M128 124 Q156 128 184 134"/>
      <path d="M94 70 Q82 60 68 62"/><path d="M126 70 Q138 60 152 62"/>
    </g>

  </g>
</svg>`;
}

/* ---------- Rin (default look: long soft-black hair, big pink bow, candy-pink cardigan,
   white top, pink pleated skirt, white socks, pink shoes). Export name kept for app.js. ---------- */

export function danaiSvg() {
  return `
<svg viewBox="0 0 150 276" role="img" aria-label="Rin, a cheerful girl with long soft-black hair and a big pink bow">
  <ellipse cx="75" cy="267" rx="46" ry="7.5" fill="rgba(90,47,74,.22)"/>
  <g class="danai-body">
    <!-- long soft-black hair behind the body -->
    <path d="M29 92 C22 42 46 22 75 22 C104 22 128 42 121 92 C127 128 133 166 127 202 C117 212 106 206 102 196 L48 196 C44 206 33 212 23 202 C17 166 23 128 29 92 Z" fill="#2a2228" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M33 120 C30 148 30 172 28 194 M117 120 C120 148 120 172 122 194" fill="none" stroke="#5a4a55" stroke-width="3" stroke-linecap="round" opacity=".65"/>

    <!-- legs: white socks with a pink stripe -->
    <path d="M57 208 L71 208 L70 248 L56 248 Z" fill="#fffafc" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M79 208 L93 208 L94 248 L80 248 Z" fill="#fffafc" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M56 234 h15 M80 234 h14" fill="none" stroke="#ff8fbd" stroke-width="3.5" stroke-linecap="round"/>
    <!-- pink shoes -->
    <ellipse cx="62" cy="256" rx="17" ry="8.5" fill="#ff5fa2" stroke="${INK}" stroke-width="4.5"/>
    <ellipse cx="93" cy="256" rx="17" ry="8.5" fill="#ff5fa2" stroke="${INK}" stroke-width="4.5"/>
    <path d="M53 253 q9 -6 18 0 M84 253 q9 -6 18 0" fill="none" stroke="#ffd1e3" stroke-width="3" stroke-linecap="round"/>

    <!-- pink pleated skirt -->
    <path d="M55 168 L95 168 L110 216 Q75 228 40 216 Z" fill="#ff9ecb" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M63 172 L55 219 M75 172 V223 M87 172 L95 219" fill="none" stroke="#fff5fa" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M40 216 Q75 228 110 216" fill="none" stroke="#ff5fa2" stroke-width="4" stroke-linecap="round"/>
    <rect x="55" y="164" width="40" height="9" rx="4" fill="#ff5fa2" stroke="${INK}" stroke-width="3.5"/>

    <!-- torso: white top under an open candy-pink cardigan -->
    <path d="M63 120 L87 120 L92 170 L58 170 Z" fill="#fff7fb" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M70 120 Q75 132 80 120" fill="#ffd1e3" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M64 121 Q46 124 40 144 L36 172 Q48 182 62 174 L66 140 Z" fill="#ff8fbd" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M86 121 Q104 124 110 144 L114 172 Q102 182 88 174 L84 140 Z" fill="#ff8fbd" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M43 162 q8 4 16 1 M107 163 q-8 3 -14 -1" fill="none" stroke="#ff5fa2" stroke-width="3.5" stroke-linecap="round"/>
    <!-- little heart buttons -->
    <path d="M49 146 c-1.6 -2.4 -5 -1.2 -4.2 1.6 c.6 2.2 4.2 4 4.2 4 s3.6 -1.8 4.2 -4 c.8 -2.8 -2.6 -4 -4.2 -1.6 Z" fill="#fff7fb" stroke="${INK}" stroke-width="1.6"/>

    <!-- left arm (down) -->
    <g class="d-arm-l">
      <path d="M42 136 Q28 158 36 178" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>
      <path d="M42 136 Q28 158 36 178" fill="none" stroke="#ff8fbd" stroke-width="12" stroke-linecap="round"/>
      <circle cx="38" cy="184" r="8.5" fill="#ffe1d4" stroke="${INK}" stroke-width="4"/>
    </g>

    <!-- right arm (waving hello) -->
    <g class="d-arm-r">
      <path d="M108 136 Q124 130 127 112" fill="none" stroke="${INK}" stroke-width="20" stroke-linecap="round"/>
      <path d="M108 136 Q124 130 127 112" fill="none" stroke="#ff8fbd" stroke-width="12" stroke-linecap="round"/>
      <circle cx="128" cy="106" r="8.5" fill="#ffe1d4" stroke="${INK}" stroke-width="4"/>
    </g>

    <!-- neck -->
    <rect x="68" y="102" width="14" height="20" rx="5" fill="#ffe1d4" stroke="${INK}" stroke-width="4"/>

    <!-- head -->
    <g class="danai-head">
      <ellipse cx="75" cy="80" rx="35" ry="33" fill="#ffe1d4" stroke="${INK}" stroke-width="4.5"/>
      <!-- fringe + face-framing locks -->
      <path d="M40 82 C38 46 55 33 75 33 C96 33 112 46 110 82 C106 62 96 54 84 52 C68 58 52 56 46 76 Z" fill="#2a2228" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
      <path d="M42 74 C35 98 36 126 44 148 C48 128 46 106 51 84 Z" fill="#2a2228" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M108 74 C115 98 114 126 106 148 C102 128 104 106 99 84 Z" fill="#2a2228" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M56 50 q8 6 18 3 M88 50 q-4 5 -10 5" fill="none" stroke="#5a4a55" stroke-width="3" stroke-linecap="round"/>

      <!-- big kitty bow -->
      <g class="d-bow">
        <path d="M97 42 C84 26 70 32 73 42 C70 52 84 58 97 42 Z" fill="#ff5fa2" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M101 42 C114 26 128 32 125 42 C128 52 114 58 101 42 Z" fill="#ff5fa2" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
        <path d="M90 50 l-6 11 l7 -3 Z M108 50 l6 11 l-7 -3 Z" fill="#ff5fa2" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
        <circle cx="99" cy="42" r="7.5" fill="#ff8fbd" stroke="${INK}" stroke-width="4"/>
        <circle cx="82" cy="42" r="2.4" fill="#ffd1e3"/><circle cx="116" cy="42" r="2.4" fill="#ffd1e3"/>
      </g>

      <!-- big sparkly eyes -->
      <g class="d-eyes">
        <ellipse cx="61" cy="82" rx="8.6" ry="10.2" fill="#fffafc" stroke="${INK}" stroke-width="3.2"/>
        <ellipse cx="89" cy="82" rx="8.6" ry="10.2" fill="#fffafc" stroke="${INK}" stroke-width="3.2"/>
        <ellipse cx="61.5" cy="83" rx="6.6" ry="8.4" fill="#6b3a5e"/>
        <ellipse cx="88.5" cy="83" rx="6.6" ry="8.4" fill="#6b3a5e"/>
        <ellipse cx="61.5" cy="86.5" rx="4.4" ry="4.4" fill="#ff8fbd" opacity=".85"/>
        <ellipse cx="88.5" cy="86.5" rx="4.4" ry="4.4" fill="#ff8fbd" opacity=".85"/>
        <circle cx="58.4" cy="78.6" r="2.9" fill="#ffffff"/>
        <circle cx="85.4" cy="78.6" r="2.9" fill="#ffffff"/>
        <circle cx="64.6" cy="87.6" r="1.4" fill="#ffffff" opacity=".85"/>
        <circle cx="91.6" cy="87.6" r="1.4" fill="#ffffff" opacity=".85"/>
        <path d="M51 74 q9 -7 19 -2 M99 74 q-9 -7 -19 -2" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
      </g>

      <!-- rosy blush, tiny nose, happy smile -->
      <ellipse cx="49" cy="95" rx="6.4" ry="3.6" fill="#ff8fbd" opacity=".65"/>
      <ellipse cx="101" cy="95" rx="6.4" ry="3.6" fill="#ff8fbd" opacity=".65"/>
      <path d="M75 91 q-1.6 2.4 0.8 3.2" fill="none" stroke="#e08a9a" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M67 99 q8 8 16 0" fill="none" stroke="#c14a78" stroke-width="3.2" stroke-linecap="round"/>
      <!-- sparkle clip in the hair -->
      <path d="M48 44 l2.4 5 5 2.4 -5 2.4 -2.4 5 -2.4 -5 -5 -2.4 5 -2.4 z" fill="#ffd1e3" stroke="${INK}" stroke-width="2"/>
    </g>
  </g>
</svg>`;
}

/* ---------- Danny (day-1 visitor: slim young man with straight, centre-parted dark
   hair lying flat to about ear/jaw length in two curtains, round glasses, light
   moustache and stubble, a charcoal tee with a pink bubble print, blue-grey jeans and
   white sneakers). Same 150x276 portrait as Rin. ---------- */

export function dannySvg() {
  return `
<svg viewBox="0 0 150 276" role="img" aria-label="Danny, a friendly young man with straight dark centre-parted hair falling to his ears, round glasses, a light moustache and a charcoal tee with a pink print">
  <ellipse cx="75" cy="267" rx="47" ry="7.5" fill="rgba(90,47,74,.22)"/>
  <g class="danny-body">
    <!-- back of the hair: a straight, ear/jaw-length bob silhouette with a little crown volume -->
    <path d="M29 92 C23 62 34 36 52 29 C62 25 88 25 98 29 C116 36 127 62 121 92 C120 102 118 110 113 116 C110 112 108 106 108 100 L42 100 C42 106 40 112 37 116 C32 110 30 102 29 92 Z" fill="#2f2428" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M33 96 C32 103 31 109 30 113 M117 96 C118 103 119 109 120 113" fill="none" stroke="#4a3a3c" stroke-width="3" stroke-linecap="round" opacity=".85"/>

    <!-- dark blue-grey jeans -->
    <path d="M56 170 L73 170 L69 246 L54 246 Z" fill="#46546e" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M77 170 L94 170 L96 246 L81 246 Z" fill="#46546e" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M58 179 L56.5 239 M92 179 L93.5 239" fill="none" stroke="#63728e" stroke-width="2.4" stroke-linecap="round" opacity=".85"/>

    <!-- white sneakers with dark soles and laces -->
    <ellipse cx="60" cy="254" rx="17" ry="8.5" fill="#fbf8fb" stroke="${INK}" stroke-width="4.5"/>
    <ellipse cx="91" cy="254" rx="17" ry="8.5" fill="#fbf8fb" stroke="${INK}" stroke-width="4.5"/>
    <path d="M46 258 Q60 264 74.5 258 M76.5 258 Q91 264 105 258" fill="none" stroke="#2b2b33" stroke-width="4" stroke-linecap="round"/>
    <path d="M55 250 h9 M54 253.5 h11 M87 250 h9 M86 253.5 h11" fill="none" stroke="#2b2b33" stroke-width="2.4" stroke-linecap="round"/>

    <!-- left arm (down) and right arm (raised in a small wave) -->
    <g class="danny-arm-l">
      <path d="M48 140 Q35 158 36 179" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>
      <path d="M48 140 Q35 158 36 179" fill="none" stroke="#ffe1d4" stroke-width="9.5" stroke-linecap="round"/>
      <circle cx="36" cy="185.5" r="7.8" fill="#ffe1d4" stroke="${INK}" stroke-width="4"/>
    </g>
    <g class="danny-arm-r">
      <path d="M102 140 Q119 131 126 113" fill="none" stroke="${INK}" stroke-width="17" stroke-linecap="round"/>
      <path d="M102 140 Q119 131 126 113" fill="none" stroke="#ffe1d4" stroke-width="9.5" stroke-linecap="round"/>
      <circle cx="127.5" cy="106.5" r="8" fill="#ffe1d4" stroke="${INK}" stroke-width="4"/>
      <path d="M123.2 102.6 q-2.2 4 -.4 8 M128 100.4 q2.2 4 .8 8.6" fill="none" stroke="#d99b8c" stroke-width="1.8" stroke-linecap="round"/>
    </g>

    <!-- neck (the tee neckline is drawn over its base) -->
    <rect x="68.5" y="101" width="13" height="25" rx="5" fill="#ffe1d4" stroke="${INK}" stroke-width="4"/>

    <!-- charcoal tee with short sleeves -->
    <path d="M57 121 Q64 116 67 117 Q75 129 83 117 Q86 116 93 121 L97 175 Q75 183 53 175 Z" fill="#2b2b33" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M57 121 Q44 124 38 143 L51 149 L61 136 Z" fill="#2b2b33" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M93 121 Q106 124 112 143 L99 149 L89 136 Z" fill="#2b2b33" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M61 130 Q57 144 57 164 M89 130 Q93 144 93 164" fill="none" stroke="#3d3d4a" stroke-width="2.4" stroke-linecap="round"/>

    <!-- pink bubble-graffiti chest print: chunky bubble "R", dots, star and a swoosh -->
    <g class="danny-print">
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="M68 141 V 161 M68 141 H76 Q84 141 84 148 Q84 155 76 155 H68 M75 155 L84 163" stroke="#ff8fbd" stroke-width="11.5"/>
        <path d="M68 141 V 161 M68 141 H76 Q84 141 84 148 Q84 155 76 155 H68 M75 155 L84 163" stroke="#ff5fa2" stroke-width="8.2"/>
        <path d="M65.5 143.5 V 148.5 M73 141.2 H76.2 Q80.5 142 81.2 145.8 M79.4 159.4 L82.2 162" stroke="#ffd1e3" stroke-width="2.1"/>
        <path d="M59 169 Q66 166 72 170 Q79 173 89 167.5" stroke="#ff8fbd" stroke-width="2.8"/>
      </g>
      <circle cx="60.5" cy="160" r="3.2" fill="#ff8fbd"/>
      <circle cx="90" cy="140.5" r="2.5" fill="#ff8fbd"/>
      <circle cx="60.5" cy="151.5" r="1.8" fill="#ffd1e3"/>
      <path d="M60.5 138.2 l1.1 2.5 2.5 1.1 -2.5 1.1 -1.1 2.5 -1.1 -2.5 -2.5 -1.1 2.5 -1.1 z" fill="#ffd1e3"/>
    </g>

    <!-- head, ears and face -->
    <g class="danny-head">
      <ellipse cx="43" cy="84" rx="5" ry="7.5" fill="#ffe1d4" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="107" cy="84" rx="5" ry="7.5" fill="#ffe1d4" stroke="${INK}" stroke-width="4"/>
      <ellipse cx="75" cy="81" rx="33" ry="35" fill="#ffe1d4" stroke="${INK}" stroke-width="4.5"/>

      <!-- light stubble along the jaw and chin -->
      <g fill="none" stroke="#2f2428" stroke-width="3.6" stroke-linecap="round" opacity=".35">
        <path d="M48 96 C51 108 62 115 75 116 C88 115 99 108 102 96"/>
        <path d="M54 103 q4 6 10 8 M96 103 q-4 6 -10 8 M61 110 q4 2.2 8 2.6 M89 110 q-4 2.2 -8 2.6 M68 113 q3.5 1.2 7 1.2 M65.8 96.2 q1.7 1.4 3 1.7 M84.2 96.2 q-1.7 1.4 -3 1.7"/>
      </g>

      <!-- straight centre-parted curtains: two flat sections falling from the middle part
           past the temples, over the ears, with rounded ends at ear/jaw level -->
      <g class="danny-hair">
        <!-- viewer's left curtain -->
        <path d="M74.8 32.5 C69 29.6 58 31.6 49 41 C39 51 31.4 68 30 86 C29.2 98 32.5 111 41.5 115.4 C45.4 117.3 48.4 114.6 47.6 110.2 C45.6 102.5 46 92 47.8 83 C49.4 73 54.4 65.6 61.2 59.6 C67.4 54.4 71.6 44.6 74.8 32.5 Z" fill="#2f2428" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
        <!-- viewer's right curtain -->
        <path d="M75.2 32.5 C81 29.6 92 31.6 101 41 C111 51 118.6 68 120 86 C120.8 98 117.5 111 108.5 115.4 C104.6 117.3 101.6 114.6 102.4 110.2 C104.4 102.5 104 92 102.2 83 C100.6 73 95.6 65.6 88.8 59.6 C82.6 54.4 78.4 44.6 75.2 32.5 Z" fill="#2f2428" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>

        <!-- a sliver of scalp along the centre part so the parting reads clearly -->
        <path d="M75 30.4 Q72.5 34.2 73.4 39.6 Q75 42.2 76.6 39.6 Q77.5 34.2 75 30.4 Z" fill="#ecc0b2"/>

        <!-- thin lighter-brown strand lines following the fall of the hair -->
        <g fill="none" stroke="#4a3a3c" stroke-linecap="round" opacity=".9">
          <path d="M71.4 36.5 C68 46 63 54.5 56.5 61.5" stroke-width="2.6"/>
          <path d="M64 37 C54 44 46 56 42 72 C39.5 84 39 98 42 110.5" stroke-width="2.6"/>
          <path d="M56 45 C46 54 38 68 35.5 84" stroke-width="2.4"/>
          <path d="M78.6 36.5 C82 46 87 54.5 93.5 61.5" stroke-width="2.6"/>
          <path d="M86 37 C96 44 104 56 108 72 C110.5 84 111 98 108 110.5" stroke-width="2.6"/>
          <path d="M94 45 C104 54 112 68 114.5 84" stroke-width="2.4"/>
        </g>
      </g>

      <!-- soft brows, eyes and nose -->
      <path d="M55.5 73.5 Q62 70.5 68.5 73 M81.5 73 Q88 70.5 94.5 73.5" fill="none" stroke="#3a2b2e" stroke-width="3.4" stroke-linecap="round"/>
      <ellipse cx="62.5" cy="82.5" rx="2.7" ry="3.3" fill="#2f2428"/>
      <ellipse cx="87.5" cy="82.5" rx="2.7" ry="3.3" fill="#2f2428"/>
      <circle cx="61.7" cy="81.4" r=".9" fill="#ffffff"/>
      <circle cx="86.7" cy="81.4" r=".9" fill="#ffffff"/>
      <path d="M75 86.5 q-2 4.2 .4 5.8 q1.6 1 3.2 -.2" fill="none" stroke="#d99b8c" stroke-width="2.5" stroke-linecap="round"/>

      <!-- thin round glasses with a bridge and temple arms -->
      <g stroke="#f4f1f6" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="62.5" cy="82.5" r="10.2" fill="rgba(255,255,255,.28)"/>
        <circle cx="87.5" cy="82.5" r="10.2" fill="rgba(255,255,255,.28)"/>
        <path d="M72.7 81.4 Q75 79.4 77.3 81.4" fill="none"/>
        <path d="M52.3 81.2 L46.4 79.4 M97.7 81.2 L103.6 79.4" fill="none"/>
      </g>
      <path d="M56.3 76.6 q3 -2.6 7 -2.8 M81.3 73.8 q4 .2 7 2.8" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.6" stroke-linecap="round"/>

      <!-- light moustache, shy smile and a hint of blush -->
      <path d="M67.5 97.4 Q71.5 94.2 75 96.4 Q78.5 94.2 82.5 97.4 Q78 99 75 97.6 Q72 99 67.5 97.4 Z" fill="#3a2b2e" stroke="#3a2b2e" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M68.5 101 Q75 106.2 81.5 101" fill="none" stroke="#b95c6e" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M73 105 q2 1 4 0" fill="none" stroke="#d99b8c" stroke-width="1.8" stroke-linecap="round" opacity=".8"/>
      <ellipse cx="54" cy="96" rx="5.4" ry="3.2" fill="#ff8fbd" opacity=".3"/>
      <ellipse cx="96" cy="96" rx="5.4" ry="3.2" fill="#ff8fbd" opacity=".3"/>
    </g>
  </g>
</svg>`;
}

/* ---------- Collectible figurines (90x110): bold shapes that stay readable at 70-90px. ---------- */

export function kuromiFigSvg() {
  return `
<svg viewBox="0 0 90 110" role="img" aria-label="Kuromi-style collectible figurine with a black jester hood, pink skull and pink cape">
  <ellipse cx="45" cy="105.5" rx="31" ry="4" fill="rgba(90,47,74,.22)"/>

  <!-- round dark-purple base with a hot-pink ring -->
  <ellipse cx="45" cy="96" rx="29" ry="8.5" fill="#3a2c48" stroke="${INK}" stroke-width="3.4"/>
  <ellipse cx="45" cy="94.2" rx="20" ry="4.8" fill="none" stroke="#ff5fa2" stroke-width="3.2"/>
  <path d="M23 94 Q27 91 34 90.4" fill="none" stroke="#9d6c9d" stroke-width="2.2" stroke-linecap="round"/>

  <!-- thin devil tail curling out to the right with a spade tip -->
  <g class="k-tail">
    <path d="M57 86 C70 94 88 88 80 79" fill="none" stroke="${INK}" stroke-width="6.2" stroke-linecap="round"/>
    <path d="M57 86 C70 94 88 88 80 79" fill="none" stroke="#2a2230" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M80 64 C82 68 87 71 86 76 C85 80 81 80 80 78 C79 80 75 80 74 76 C73 71 78 68 80 64 Z" fill="#2a2230" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M78 69 Q76.5 72 77 74.5" fill="none" stroke="#9d6c9d" stroke-width="1.6" stroke-linecap="round"/>
  </g>

  <!-- pink cape / collar with deeper pink trim (sits behind the head) -->
  <path d="M33 65 C24 68 19 76 18 84 Q27 89 36 82 Q45 89 54 82 Q63 89 72 84 C71 76 66 68 57 65 Z" fill="#ff5fa2" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
  <ellipse cx="29" cy="73" rx="5.2" ry="2.5" fill="#ffd1e3" opacity=".75" transform="rotate(-25 29 73)"/>
  <path d="M22 82 Q27 86 34 80 M40 81 Q45 86 50 81 M56 80 Q63 86 68 82" fill="none" stroke="#d6337a" stroke-width="2.8" stroke-linecap="round"/>

  <!-- white body and little feet -->
  <ellipse cx="37" cy="94" rx="6.2" ry="3.6" fill="#fbf8fb" stroke="${INK}" stroke-width="3"/>
  <ellipse cx="53" cy="94" rx="6.2" ry="3.6" fill="#fbf8fb" stroke="${INK}" stroke-width="3"/>
  <path d="M33 67 C29 76 30 87 37 93 Q45 97 53 93 C60 87 61 76 57 67 Z" fill="#fbf8fb" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
  <ellipse cx="38.5" cy="82" rx="3.4" ry="5.4" fill="#ffffff" opacity=".9" transform="rotate(14 38.5 82)"/>

  <!-- two long jester points ending in pink pom-pom balls -->
  <path d="M23 45 C12 39 7 25 10 9 L19 11 C21 24 28 32 38 37 Z" fill="#2a2230" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M67 45 C78 39 83 25 80 9 L71 11 C69 24 62 32 52 37 Z" fill="#2a2230" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M21 39 Q14 29 14.5 16 M69 39 Q76 29 75.5 16" fill="none" stroke="#4a3a58" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="14.5" cy="9.5" r="5.6" fill="#ff5fa2" stroke="${INK}" stroke-width="3"/>
  <circle cx="75.5" cy="9.5" r="5.6" fill="#ff5fa2" stroke="${INK}" stroke-width="3"/>
  <ellipse cx="12.8" cy="7.6" rx="1.9" ry="1.1" fill="#ffd1e3" transform="rotate(-30 12.8 7.6)"/>
  <ellipse cx="73.8" cy="7.6" rx="1.9" ry="1.1" fill="#ffd1e3" transform="rotate(-30 73.8 7.6)"/>

  <!-- black hood and white face -->
  <path d="M19 49 C18 32 29 23 45 23 C61 23 72 32 71 49 C72 61 61 71 45 71 C29 71 18 61 19 49 Z" fill="#2a2230" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M25 43 Q27 32 36 28" fill="none" stroke="#4a3a58" stroke-width="2.4" stroke-linecap="round"/>
  <ellipse cx="29" cy="38" rx="6.4" ry="2.8" fill="#9d6c9d" opacity=".45" transform="rotate(-54 29 38)"/>
  <ellipse cx="45" cy="53.5" rx="18.5" ry="15.5" fill="#fbf8fb" stroke="${INK}" stroke-width="3.2"/>

  <!-- hot-pink skull on the forehead -->
  <g class="k-skull">
    <path d="M45 26.4 C40 26.4 36.8 29.6 36.8 33.8 C36.8 36.4 38 38.2 40.2 39.2 L40.2 42.4 Q40.2 43.8 41.6 43.8 H48.4 Q49.8 43.8 49.8 42.4 L49.8 39.2 C52 38.2 53.2 36.4 53.2 33.8 C53.2 29.6 50 26.4 45 26.4 Z" fill="#ff5fa2" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
    <ellipse cx="42.2" cy="34.2" rx="1.8" ry="2.2" fill="#2a2230"/>
    <ellipse cx="47.8" cy="34.2" rx="1.8" ry="2.2" fill="#2a2230"/>
    <ellipse cx="42.4" cy="30.4" rx="2.2" ry="1" fill="#ffd1e3" opacity=".8" transform="rotate(-28 42.4 30.4)"/>
  </g>

  <!-- oval black eyes, small pink nose and cheeky fanged grin -->
  <ellipse cx="36.8" cy="52" rx="2.6" ry="3.5" fill="#2a2230"/>
  <ellipse cx="53.2" cy="52" rx="2.6" ry="3.5" fill="#2a2230"/>
  <ellipse cx="38.1" cy="56.2" rx="2.6" ry="1.9" fill="#ff8fbd" opacity=".7"/>
  <ellipse cx="51.9" cy="56.2" rx="2.6" ry="1.9" fill="#ff8fbd" opacity=".7"/>
  <ellipse cx="45" cy="55.6" rx="2.3" ry="1.7" fill="#ff5fa2" stroke="${INK}" stroke-width="1.2"/>
  <path d="M38.2 58.6 Q45 61 51.8 58.6 Q50.8 65.4 45 65.4 Q39.2 65.4 38.2 58.6 Z" fill="#2a2230" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
  <path d="M42.6 60.6 L44.6 60.9 L43.4 63.7 Z" fill="#fbf8fb"/>
  <ellipse cx="47.4" cy="63.2" rx="2.4" ry="1.1" fill="#ff5fa2" opacity=".9"/>
</svg>`;
}

export function melodyFigSvg() {
  return `
<svg viewBox="0 0 90 110" role="img" aria-label="My Melody-style collectible figurine in a pink rabbit-ear hood with a red bow">
  <ellipse cx="45" cy="105.5" rx="31" ry="4" fill="rgba(90,47,74,.22)"/>

  <!-- round pale-pink base with a deeper pink ring -->
  <ellipse cx="45" cy="96" rx="29" ry="8.5" fill="#ffd3e8" stroke="${INK}" stroke-width="3.4"/>
  <ellipse cx="45" cy="94.2" rx="20" ry="4.8" fill="none" stroke="#ff7fb3" stroke-width="3.2"/>
  <path d="M23 94 Q27 91 34 90.4" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" opacity=".9"/>

  <!-- round white tail peeking out on the left, below the hand -->
  <circle cx="24" cy="88" r="5.6" fill="#fbf8fb" stroke="${INK}" stroke-width="3.2"/>
  <ellipse cx="21.6" cy="89.8" rx="1.9" ry="1.1" fill="#ffffff" stroke="none" transform="rotate(-20 21.6 89.8)"/>

  <!-- dress with a white hem, white arms and feet -->
  <ellipse cx="37.5" cy="94" rx="6.2" ry="3.6" fill="#fbf8fb" stroke="${INK}" stroke-width="3"/>
  <ellipse cx="52.5" cy="94" rx="6.2" ry="3.6" fill="#fbf8fb" stroke="${INK}" stroke-width="3"/>
  <path d="M39 65 Q30 76 32 82 L57.5 82 Q60 76 51 65 Z" fill="#fbf8fb" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"/>
  <path d="M36 63 Q25 69 23 80" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
  <path d="M36 63 Q25 69 23 80" fill="none" stroke="#fbf8fb" stroke-width="5.4" stroke-linecap="round"/>
  <circle cx="22.5" cy="82" r="4" fill="#fbf8fb" stroke="${INK}" stroke-width="2.8"/>
  <path d="M54 63 Q65 69 67 80" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/>
  <path d="M54 63 Q65 69 67 80" fill="none" stroke="#fbf8fb" stroke-width="5.4" stroke-linecap="round"/>
  <circle cx="67.5" cy="82" r="4" fill="#fbf8fb" stroke="${INK}" stroke-width="2.8"/>
  <path d="M34 67 Q25.5 80 30 90 Q45 96 60 90 Q64.5 80 56 67 Z" fill="#ffb3d6" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/>
  <path d="M29.5 89.8 Q45 95.2 60.5 89.8" fill="none" stroke="${INK}" stroke-width="5.6" stroke-linecap="round"/>
  <path d="M29.5 89.8 Q45 95.2 60.5 89.8" fill="none" stroke="#fbf8fb" stroke-width="2.6" stroke-linecap="round"/>
  <ellipse cx="38" cy="79" rx="3.2" ry="5.2" fill="#ffffff" opacity=".5" transform="rotate(14 38 79)"/>

  <!-- right ear upright (viewer's LEFT) with a red-pink bow; left ear flopped to viewer's right -->
  <path d="M37 40 C28 31 22 18 25 6 C28 2 38 2 42 7 C46 18 46 31 47 40 Z" fill="#ff9ccb" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M33 35 C28 26 26 17 27.5 10 C29.5 8 35 8 37 11.5 C39.5 19 39.5 28 40 35 Z" fill="#ffd3e8" opacity=".85"/>
  <path d="M51 39 C57 27 67 23 76 28 C82 33 81 43 74 46 C67 47 61 43 56 51 C53 49 51 45 51 39 Z" fill="#ff9ccb" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M57 41 C62 33 69 31 75 34.5 C78 38 77 42 72.5 43.2 C67.5 43.5 63.5 41.5 60 46 Z" fill="#ffd3e8" opacity=".85"/>

  <!-- round pink hood covering the head -->
  <path d="M19.5 51 C19.5 34 31 24 45 24 C59 24 70.5 34 70.5 51 C70.5 64 60 72 45 72 C30 72 19.5 64 19.5 51 Z" fill="#ff9ccb" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
  <path d="M27 40 Q32 30 43 28" fill="none" stroke="#ffd3e8" stroke-width="3.2" stroke-linecap="round" opacity=".9"/>

  <!-- white face with oval black eyes, yellow nose and a gentle smile -->
  <ellipse cx="45" cy="54.5" rx="18.5" ry="13.2" fill="#fbf8fb" stroke="${INK}" stroke-width="3.2"/>
  <ellipse cx="36.8" cy="52.2" rx="2.7" ry="3.6" fill="#2a2230"/>
  <ellipse cx="53.2" cy="52.2" rx="2.7" ry="3.6" fill="#2a2230"/>
  <circle cx="35.8" cy="50.9" r=".9" fill="#ffffff"/>
  <circle cx="52.2" cy="50.9" r=".9" fill="#ffffff"/>
  <ellipse cx="31" cy="58.2" rx="3.2" ry="2" fill="#ff8fbd" opacity=".6"/>
  <ellipse cx="59" cy="58.2" rx="3.2" ry="2" fill="#ff8fbd" opacity=".6"/>
  <ellipse cx="45" cy="55.6" rx="2.6" ry="1.9" fill="#ffcf3a" stroke="${INK}" stroke-width="1.3"/>
  <path d="M39.6 60 Q45 64.8 50.4 60" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>

  <!-- red-pink bow at the base of the upright ear -->
  <g class="m-bow">
    <path d="M36 34.5 C32 28.5 23.5 28.5 23 33.5 C23 38.5 31 40 36 36.5 Z" fill="#ff3d7a" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M38.5 34.5 C42.5 28.5 51 28.5 51.5 33.5 C51.5 38.5 43.5 40 38.5 36.5 Z" fill="#ff3d7a" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>
    <path d="M34 39 l-3.5 6 l5 -1.6 Z M41 39 l3.5 6 l-5 -1.6 Z" fill="#ff3d7a" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <circle cx="37.3" cy="35.5" r="4" fill="#ff6b98" stroke="${INK}" stroke-width="2.8"/>
    <ellipse cx="28.6" cy="32" rx="2" ry="1" fill="#ffd1e3" opacity=".85" transform="rotate(-20 28.6 32)"/>
  </g>
</svg>`;
}

/* ---------- icons ---------- */

const svg = (inner, viewBox = '0 0 24 24', extra = '') =>
  `<svg viewBox="${viewBox}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${inner}</svg>`;

export const ICONS = {
  paw: `<svg viewBox="0 0 32 32" aria-hidden="true"><ellipse cx="16" cy="21" rx="8.4" ry="6.8" fill="#ffffff"/><ellipse cx="7.2" cy="13.5" rx="3.5" ry="4.4" fill="#ffffff" transform="rotate(-22 7.2 13.5)"/><ellipse cx="13" cy="8.6" rx="3.6" ry="4.7" fill="#ffe3ef"/><ellipse cx="19.8" cy="8.8" rx="3.6" ry="4.7" fill="#ffe3ef"/><ellipse cx="25.2" cy="13.9" rx="3.5" ry="4.4" fill="#ffd1e3" transform="rotate(22 25.2 13.9)"/><ellipse cx="16" cy="21" rx="3.6" ry="2.8" fill="#ff8fbd"/></svg>`,

  living: svg('<path d="M5 11V8.2A2.2 2.2 0 0 1 7.2 6h9.6A2.2 2.2 0 0 1 19 8.2V11"/><path d="M3.5 12.2a2 2 0 0 1 4 0V15h9v-2.8a2 2 0 0 1 4 0v5.3H3.5z"/><path d="M5.5 18v2M18.5 18v2"/>'),
  call: svg('<path d="M4 10.2v3.6h3.2l6.3 4.2V6L7.2 10.2z"/><path d="M16.6 9.2a4 4 0 0 1 0 5.6M18.8 7a7 7 0 0 1 0 10"/><path d="M7.2 13.8l1.1 4.2h2.2l-.9-3.6"/>'),
  park: svg('<path d="M12 21v-5.5"/><path d="M6.3 15.5a4.1 4.1 0 0 1 .5-8 5.2 5.2 0 0 1 10-.9 4.4 4.4 0 0 1 1 8.9z"/><path d="M9.6 21h4.8"/>'),
  phone: svg('<rect x="6.6" y="2.6" width="10.8" height="18.8" rx="2.6"/><path d="M10.2 5.2h3.6"/><circle cx="12" cy="18" r=".9" fill="currentColor" stroke="none"/>'),
  gift: svg('<rect x="3.6" y="9.2" width="16.8" height="11.4" rx="2"/><path d="M3.6 13h16.8M12 9.2v11.4"/><path d="M12 9.2c-1.4-3-4.6-3.4-5-1.6-.4 1.6 2.2 2 5 1.6zM12 9.2c1.4-3 4.6-3.4 5-1.6.4 1.6-2.2 2-5 1.6z"/>'),
  kitchen: svg('<path d="M4 10h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M20 11h1.2a2.3 2.3 0 0 1 0 4.6H20"/><path d="M9 6.5c0-1.2 1-1.6 1-2.8M13 6.5c0-1.2 1-1.6 1-2.8"/>'),
  bedroom: svg('<path d="M3 18V7"/><path d="M3 15h18v3"/><path d="M21 15v-2.5a2.5 2.5 0 0 0-2.5-2.5H11V15"/><circle cx="7.3" cy="11.6" r="1.8"/>'),
  clock: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'),
  album: svg('<rect x="3.5" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.7"/><path d="M4.5 17l5-4.5 3.5 3 3-2.5 3.5 4"/>'),
  shop: svg('<path d="M5 8h14l1 11.5H4z"/><path d="M8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/>'),
  camera: svg('<path d="M4 8.5h3l1.2-2h7.6l1.2 2h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18V10A1.5 1.5 0 0 1 4 8.5z"/><circle cx="12" cy="13.8" r="3.6"/>'),
  soundOn: svg('<path d="M4 9.5h3l4-3.5v12l-4-3.5H4z"/><path d="M15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11"/>'),
  soundOff: svg('<path d="M4 9.5h3l4-3.5v12l-4-3.5H4z"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>'),
  heart: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.3S4 15.7 4 9.9A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.9c0 5.8-8 10.4-8 10.4z" fill="#ff6fa5" stroke="#fff0f7" stroke-width="1.4"/><path d="M8.2 9.6a1.8 1.8 0 0 1 1.6 -1.4" fill="none" stroke="#ffd1e3" stroke-width="1.3" stroke-linecap="round"/></svg>`,
  bowl: svg('<path d="M3.5 11h17l-1.8 4.8a3.5 3.5 0 0 1-3.3 2.2H8.6a3.5 3.5 0 0 1-3.3-2.2z"/><path d="M7 11c0-1.7 1.7-2.4 2.5-3.5M11.5 11c0-1.7 1.7-2.4 2.5-3.5M15.5 10.6c.2-1 .9-1.6 1.7-2.1"/>'),
  drop: svg('<path d="M12 3.5S5.8 10.6 5.8 14.6a6.2 6.2 0 0 0 12.4 0C18.2 10.6 12 3.5 12 3.5z"/><path d="M9.2 14.8a2.8 2.8 0 0 0 2.6 2.8"/>'),
  fish: svg('<path d="M3 12c2.8-4 8-4.5 11.5 0-3.5 4.5-8.7 4-11.5 0z"/><path d="M14.5 12l6-4v8z"/><circle cx="7" cy="11" r=".7" fill="currentColor"/>'),
  brush: svg('<path d="M4.5 19.5l3-1 9.8-9.8-2-2L5.5 16.5z"/><path d="M14.2 5.8l2 2 2.2-2.2a1.4 1.4 0 0 0-2-2z"/><path d="M5.5 15.5l1 3M8 15l.8 2.4M10.2 13l.7 2"/>'),
  moon: svg('<path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8.2 8.2 0 1 0 10 10z"/><path d="M17 5.5l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6z"/>'),
  sparkle: svg('<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'),
  feather: svg('<path d="M19.5 4.5c-5.5.5-10 4-11.8 10.2L5 19.5l4.8-2.7C16 15 19.2 10.2 19.5 4.5z"/><path d="M5 19.5L14 10M9.5 15.5l-.5-3.5M12.5 12.5l-.5-3.5"/>'),
  bowlEmpty: svg('<path d="M3.5 11h17l-1.8 4.8a3.5 3.5 0 0 1-3.3 2.2H8.6a3.5 3.5 0 0 1-3.3-2.2z"/><path d="M8 8l8 0"/>'),
  sun: svg('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5L7 7M17 17l1.5 1.5M18.5 5.5L17 7M7 17l-1.5 1.5"/>'),
  cloud: svg('<path d="M7 18h10a4 4 0 0 0 .6-8 6 6 0 0 0-11.4 1.6A3.3 3.3 0 0 0 7 18z"/>'),
  check: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  home: svg('<path d="M4 11l8-7 8 7v8.5H4z"/><path d="M9.5 19.5V14h5v5.5"/>'),
  bathroom: svg('<path d="M3.5 12h17v2.5a4.5 4.5 0 0 1-4.5 4.5H8a4.5 4.5 0 0 1-4.5-4.5z"/><path d="M6 12V6.2A2.2 2.2 0 0 1 8.2 4a2.2 2.2 0 0 1 2.2 2.2"/><path d="M6.5 19.5L5.8 21M17.5 19.5l.7 1.5"/><circle cx="11" cy="7.2" r=".9" fill="currentColor" stroke="none"/><circle cx="14.2" cy="9" r=".7" fill="currentColor" stroke="none"/>'),
  settings: svg('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
  music: svg('<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.6"/><circle cx="16.5" cy="16" r="2.6"/>'),
  wardrobe: svg('<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M12 4v16"/><path d="M9.6 11.5v2.2M14.4 11.5v2.2"/>'),
  sponge: svg('<path d="M4.5 13.5c0-3 2.4-5.2 5.4-5.2 2.2 0 3.6.9 4.6 2.1 2.9.1 5 1.9 5 4.3 0 2.4-2.2 4.3-5.2 4.3H9.2c-2.7 0-4.7-2.2-4.7-5.5z"/><circle cx="9" cy="13" r="1"/><circle cx="13.5" cy="15.5" r=".8"/><circle cx="15.5" cy="11.5" r=".6"/>'),
  bubbles: svg('<circle cx="8" cy="15" r="4"/><circle cx="15" cy="9" r="5"/><circle cx="18" cy="17" r="2.2"/><path d="M13 7a2 2 0 0 1 2-2"/>'),
};

/* ---------- item emoji / art (pastel pop: pinks, lilac, butter, mint, kitty red, plum ink) ---------- */

export const ITEM_EMOJI = {
  kibble: '🥣', salmon: '🐟', broth: '🍲', tuna: '🥫', medley: '🥕', roast: '🍗',
  paper: '🧶', feather: '🪶', mouse: '🐭', laser: '🔴', banana: '🍌', puzzle: '🧩', bubbles: '🫧',
  'cat-tree': '🪜', perch: '🪟', vinyl: '🎵', fiddle: '🪴',
  'treat-jar': '🍪', fountain: '⛲', feeder: '⚙️', herbs: '🌿',
  'cloud-bed': '☁️', fairy: '✨', 'moon-lamp': '🌙', nook: '📚',
  'kitty-plush': '🧸',
  'wear-bandana': '🎀', 'wear-bowtie': '🎀', 'wear-flower': '🌸', 'wear-sailor': '🧢', 'wear-sweater': '🧶', 'wear-party': '🎉',
  'wear-bell': '🔔', 'wear-scarf': '🧣', 'wear-glasses': '💖', 'wear-crown': '👑',
  'wear-bee': '🐝', 'wear-berry': '🍓', 'wear-nightcap': '🌙', 'wear-daisy': '🌼',
};

export const ITEM_ART = {
  feather: `<svg viewBox="0 0 64 64"><path d="M50 8C30 10 18 24 14 46l-5 10 11-6c18-2 29-16 30-42z" fill="#ffb3d1" stroke="#5a2f4a" stroke-width="3.5" stroke-linejoin="round"/><path d="M13 54C22 38 34 24 48 12" stroke="#5a2f4a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M24 36l-2-9M31 29l-2-9M22 40l9 2M30 32l8 2" stroke="#ff5fa2" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`,
  mouse: `<svg viewBox="0 0 64 64"><ellipse cx="30" cy="38" rx="20" ry="14" fill="#cdb4f6" stroke="#5a2f4a" stroke-width="3.5"/><circle cx="20" cy="27" r="8" fill="#e3d4ff" stroke="#5a2f4a" stroke-width="3.5"/><circle cx="33" cy="25" r="7" fill="#e3d4ff" stroke="#5a2f4a" stroke-width="3.5"/><circle cx="21" cy="28" r="3" fill="#ff9ecb"/><circle cx="32" cy="26" r="2.6" fill="#ff9ecb"/><circle cx="44" cy="36" r="2.2" fill="#5a2f4a"/><path d="M49 40c5 2 7 7 4 10s-8 1-8-3" stroke="#ff6fa5" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M14 34l-6-2M14 40l-7 2" stroke="#5a2f4a" stroke-width="2.4" stroke-linecap="round"/></svg>`,
  laser: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="22" fill="rgba(255,61,110,.18)"/><circle cx="32" cy="32" r="13" fill="rgba(255,61,110,.3)"/><circle cx="32" cy="32" r="6.5" fill="#ff3d6e"/><circle cx="30" cy="30" r="2" fill="#fff0f7"/></svg>`,
  banana: `<svg viewBox="0 0 64 64"><path d="M12 20c2 22 15 34 38 28 3-1 4-5 0-6-16 2-26-6-30-22-1-4-9-4-8 0z" fill="#ffe680" stroke="#5a2f4a" stroke-width="3.5" stroke-linejoin="round"/><path d="M14 18l-2-6 6 2z" fill="#b98a3e" stroke="#5a2f4a" stroke-width="3" stroke-linejoin="round"/><path d="M22 28c3 9 11 15 22 16" stroke="#e0b84e" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  puzzle: `<svg viewBox="0 0 64 64"><rect x="12" y="14" width="40" height="36" rx="7" fill="#cdb4f6" stroke="#5a2f4a" stroke-width="3.5"/><rect x="19" y="21" width="26" height="22" rx="4" fill="#ff8fbd"/><circle cx="26" cy="29" r="4" fill="#ffe680"/><circle cx="38" cy="29" r="4" fill="#fff7fb"/><circle cx="32" cy="37" r="4" fill="#ff3d6e"/><path d="M12 26H8M52 38h4" stroke="#5a2f4a" stroke-width="3.5" stroke-linecap="round"/></svg>`,
  bubbles: `<svg viewBox="0 0 64 64"><circle cx="22" cy="24" r="11" fill="rgba(255,143,189,.55)" stroke="#5a2f4a" stroke-width="3"/><circle cx="43" cy="18" r="6" fill="rgba(255,230,128,.75)" stroke="#5a2f4a" stroke-width="3"/><circle cx="42" cy="40" r="13" fill="rgba(169,220,255,.5)" stroke="#5a2f4a" stroke-width="3"/><circle cx="20" cy="45" r="6" fill="rgba(205,180,246,.7)" stroke="#5a2f4a" stroke-width="3"/><path d="M18 20a4 4 0 0 1 4-4M38 37a5 5 0 0 1 4-3" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`,
};

export const TOY_ART = {
  paper: `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="24" fill="#ffb3d1" stroke="#5a2f4a" stroke-width="3.5"/><path d="M22 30c14 0 28 10 34 24M25 50c10-16 24-22 36-20M40 16c-4 14 0 32 8 46" fill="none" stroke="#ff5fa2" stroke-width="3" stroke-linecap="round"/><path d="M58 26c6-6 12-2 8 4s-10 6-10 0" fill="none" stroke="#5a2f4a" stroke-width="3"/></svg>`,
  feather: `<svg viewBox="0 0 80 80"><path d="M66 8C38 10 22 28 18 56L8 72l17-8c26-4 40-24 41-56z" fill="#ffb3d1" stroke="#5a2f4a" stroke-width="4" stroke-linejoin="round"/><path d="M14 70C28 50 44 32 62 14" stroke="#5a2f4a" stroke-width="3.2" fill="none" stroke-linecap="round"/><path d="M32 44l-3-11M40 36l-3-11M31 48l12 2M40 38l10 2" stroke="#ff5fa2" stroke-width="3.2" stroke-linecap="round" fill="none"/><circle cx="46" cy="22" r="5" fill="#ffd1e3" opacity=".9"/></svg>`,
  mouse: `<svg viewBox="0 0 80 80"><ellipse cx="36" cy="46" rx="25" ry="17" fill="#cdb4f6" stroke="#5a2f4a" stroke-width="4"/><circle cx="24" cy="32" r="10" fill="#e3d4ff" stroke="#5a2f4a" stroke-width="4"/><circle cx="41" cy="29" r="9" fill="#e3d4ff" stroke="#5a2f4a" stroke-width="4"/><circle cx="25" cy="33" r="3.6" fill="#ff9ecb"/><circle cx="40" cy="30" r="3.2" fill="#ff9ecb"/><circle cx="53" cy="44" r="2.8" fill="#5a2f4a"/><path d="M60 49c6 3 8 9 4 12s-9 1-9-4" stroke="#ff6fa5" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M16 41l-8-2M16 49l-8 3" stroke="#5a2f4a" stroke-width="3" stroke-linecap="round"/><path d="M34 20l14-8" stroke="#5a2f4a" stroke-width="3" stroke-linecap="round"/><path d="M48 12l5 6M52 16l7-1" stroke="#ffd166" stroke-width="3" stroke-linecap="round"/></svg>`,
  laser: `<svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="30" fill="rgba(255,61,110,.16)"/><circle cx="40" cy="40" r="18" fill="rgba(255,61,110,.3)"/><circle cx="40" cy="40" r="9" fill="#ff3d6e"/><circle cx="37" cy="37" r="2.8" fill="#fff0f7"/></svg>`,
  banana: `<svg viewBox="0 0 80 80"><path d="M14 22c3 28 19 43 48 36 4-1 5-6 0-7-20 2-33-8-38-28-1-5-11-5-10-1z" fill="#ffe680" stroke="#5a2f4a" stroke-width="4" stroke-linejoin="round"/><path d="M16 20l-2-8 8 2z" fill="#b98a3e" stroke="#5a2f4a" stroke-width="3.5" stroke-linejoin="round"/><path d="M26 33c4 11 14 19 28 20" stroke="#e0b84e" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>`,
  puzzle: `<svg viewBox="0 0 80 80"><rect x="14" y="18" width="52" height="46" rx="9" fill="#cdb4f6" stroke="#5a2f4a" stroke-width="4"/><rect x="23" y="27" width="34" height="28" rx="5" fill="#ff8fbd"/><circle cx="32" cy="37" r="5" fill="#ffe680"/><circle cx="48" cy="37" r="5" fill="#fff7fb"/><circle cx="40" cy="47" r="5" fill="#ff3d6e"/><path d="M14 32H9M66 48h5" stroke="#5a2f4a" stroke-width="4" stroke-linecap="round"/><path d="M28 14l6-5M52 14l-6-5" stroke="#ffd166" stroke-width="4" stroke-linecap="round"/></svg>`,
  bubbles: `<svg viewBox="0 0 80 80"><circle cx="28" cy="30" r="14" fill="rgba(255,143,189,.55)" stroke="#5a2f4a" stroke-width="3.5"/><circle cx="54" cy="22" r="8" fill="rgba(255,230,128,.78)" stroke="#5a2f4a" stroke-width="3.5"/><circle cx="52" cy="50" r="16" fill="rgba(169,220,255,.5)" stroke="#5a2f4a" stroke-width="3.5"/><circle cx="26" cy="56" r="8" fill="rgba(205,180,246,.75)" stroke="#5a2f4a" stroke-width="3.5"/><path d="M23 25a5 5 0 0 1 5-5M47 46a6 6 0 0 1 5-4" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
};

/* ---------- Noya (day-2 visitor: cute girl in a Kuromi-style black and purple hood with a
   pink skull, long jester tips with pom-poms, lilac-pink hair, purple dress, striped stockings,
   pink boots and a ribboned box of heart chocolates). Same 150x276 portrait as Rin. ---------- */

export function noyaSvg() {
  return `
<svg viewBox="0 0 150 276" role="img" aria-label="Noya, a cheerful girl in a cute Kuromi-style black and purple hood with a pink skull and pom-pom jester tips, a purple dress and pink boots, holding a box of heart chocolates">
  <ellipse cx="75" cy="267" rx="46" ry="7.5" fill="rgba(90,47,74,.22)"/>
  <g class="noya-body">
    <!-- jester tips with pink pom-poms -->
    <path d="M50 56 C32 48 20 30 17 12 C31 16 46 28 58 44 Z" fill="#241b2e" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M100 56 C118 48 130 30 133 12 C119 16 104 28 92 44 Z" fill="#241b2e" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <circle cx="17" cy="12" r="10" fill="#ff79b8" stroke="${INK}" stroke-width="4.2"/>
    <circle cx="133" cy="12" r="10" fill="#ff79b8" stroke="${INK}" stroke-width="4.2"/>
    <circle cx="14" cy="9" r="3" fill="#ffd1e6"/>
    <circle cx="130" cy="9" r="3" fill="#ffd1e6"/>

    <!-- striped stockings -->
    <path d="M56 206 L56 240 M94 206 L94 240" stroke="#2c2139" stroke-width="17" stroke-linecap="round"/>
    <path d="M56 217 L56 221 M56 229 L56 233 M94 217 L94 221 M94 229 L94 233" stroke="#7f51c9" stroke-width="17" stroke-linecap="round"/>
    <!-- pink boots -->
    <path d="M45 238 h22 v14 c8 2 12 6 11 11 H43 c-3 0-4 -3 -3 -7 z" fill="#ff79b8" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M83 238 h22 l5 18 c1 4 0 7 -3 7 H82 c-1 -5 3 -9 11 -11 z" fill="#ff79b8" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M42 258 h38 M80 258 h38" stroke="#fff6fb" stroke-width="4" stroke-linecap="round"/>

    <!-- purple skirt with black peplum and pink frill -->
    <path d="M52 170 C44 184 34 198 29 213 C48 221 102 221 121 213 C116 198 106 184 98 170 Z" fill="#7f51c9" stroke="${INK}" stroke-width="4.8" stroke-linejoin="round"/>
    <path d="M38 198 C34 203 31 208 29 213 C48 221 102 221 121 213 C119 208 116 203 112 198 C96 206 54 206 38 198 Z" fill="#241b2e" stroke="${INK}" stroke-width="4.5" stroke-linejoin="round"/>
    <path d="M31 212 C50 220 100 220 119 212" fill="none" stroke="#ff9ecb" stroke-width="5" stroke-linecap="round"/>
    <path d="M75 174 L75 214" stroke="#ffc2de" stroke-width="4" stroke-linecap="round" opacity=".85"/>
    <path d="M64 176 L58 214 M86 176 L92 214" stroke="#ffc2de" stroke-width="2.5" stroke-linecap="round" opacity=".65"/>

    <!-- black bodice with purple panel and collar bow -->
    <path d="M54 140 C52 156 52 166 52 172 C62 178 88 178 98 172 C98 166 98 156 96 140 Z" fill="#241b2e" stroke="${INK}" stroke-width="4.8" stroke-linejoin="round"/>
    <path d="M67 146 C66 156 66 168 67 174 C72 176 78 176 83 174 C84 168 84 156 83 146 Z" fill="#7f51c9"/>
    <circle cx="75" cy="157" r="2.6" fill="#ffc2de"/><circle cx="75" cy="166" r="2.6" fill="#ffc2de"/>
    <path d="M75 143 C67 135 56 136 57 143 C58 150 68 148 75 143 Z" fill="#ff79b8" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
    <path d="M75 143 C83 135 94 136 93 143 C92 150 82 148 75 143 Z" fill="#ff79b8" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
    <circle cx="75" cy="143" r="4.4" fill="#f24f9c" stroke="${INK}" stroke-width="3"/>

    <!-- arms: puffed sleeves and long black gloves with pink cuffs -->
    <path d="M54 148 C42 152 36 166 38 180" fill="none" stroke="#241b2e" stroke-width="16" stroke-linecap="round"/>
    <path d="M38 180 C36 190 36 198 38 206" fill="none" stroke="#241b2e" stroke-width="14" stroke-linecap="round"/>
    <path d="M34 194 L42 195" stroke="#ff79b8" stroke-width="7" stroke-linecap="round"/>
    <circle cx="38" cy="210" r="7.5" fill="#ffe3d4" stroke="${INK}" stroke-width="3.8"/>
    <path d="M96 148 C110 146 120 136 124 122" fill="none" stroke="#241b2e" stroke-width="16" stroke-linecap="round"/>
    <path d="M114 136 L121 141" stroke="#ff79b8" stroke-width="7" stroke-linecap="round"/>
    <circle cx="127" cy="117" r="8" fill="#ffe3d4" stroke="${INK}" stroke-width="3.8"/>
    <path d="M116 116 l8 -3 M120 108 l-2 8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>

    <!-- heart chocolate box held in her hand -->
    <g transform="rotate(-8 52 206)">
      <rect x="30" y="198" width="46" height="25" rx="4" fill="#7f51c9" stroke="${INK}" stroke-width="4"/>
      <rect x="34" y="194" width="38" height="8" rx="3" fill="#fff1f7" stroke="${INK}" stroke-width="3.4"/>
      <path d="M47 204 c-5 -5 -11 0 -6 4 l6 5 l6 -5 c5 -4 -1 -9 -6 -4 z" fill="#ff79b8" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M64 204 c-3.4 -3.4 -7.4 0 -4 2.6 l4 3.4 l4 -3.4 c3.4 -2.6 -0.6 -6 -4 -2.6 z" fill="#7a4632" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M53 197 c-4 -6 6 -6 2 1 M55 197 c5 -5 8 3 1 1" fill="none" stroke="#ffc2de" stroke-width="3.2" stroke-linecap="round"/>
    </g>

    <!-- Kuromi hood back -->
    <path d="M34 104 C27 70 44 42 75 42 C106 42 123 70 116 104 C114 118 110 128 103 136 C99 124 97 112 98 100 L52 100 C53 112 51 124 47 136 C40 128 36 118 34 104 Z" fill="#241b2e" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
    <!-- lilac-pink side locks -->
    <path d="M49 104 C44 118 44 132 48 146 C55 138 56 122 56 108 Z" fill="#f4b3e0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <path d="M101 104 C106 118 106 132 102 146 C95 138 94 122 94 108 Z" fill="#f4b3e0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <!-- face -->
    <ellipse cx="75" cy="110" rx="29" ry="32" fill="#ffe3d4" stroke="${INK}" stroke-width="4.8"/>
    <!-- fringe -->
    <path d="M49 100 C50 86 60 80 75 82 C90 80 100 86 101 100 C94 94 86 92 80 94 C72 90 58 92 49 100 Z" fill="#f4b3e0" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
    <!-- big sparkly violet eyes -->
    <ellipse cx="62" cy="113" rx="7.6" ry="9.6" fill="#fff8fc" stroke="${INK}" stroke-width="3"/>
    <circle cx="62.6" cy="114" r="6.4" fill="#8f52da"/><circle cx="62.6" cy="115" r="3.4" fill="#2a1440"/>
    <circle cx="60" cy="110.6" r="2.4" fill="#fff"/><circle cx="65" cy="117" r="1.2" fill="#fff"/>
    <ellipse cx="88" cy="113" rx="7.6" ry="9.6" fill="#fff8fc" stroke="${INK}" stroke-width="3"/>
    <circle cx="87.4" cy="114" r="6.4" fill="#8f52da"/><circle cx="87.4" cy="115" r="3.4" fill="#2a1440"/>
    <circle cx="84.8" cy="110.6" r="2.4" fill="#fff"/><circle cx="89.8" cy="117" r="1.2" fill="#fff"/>
    <path d="M53 105 Q62 98 71 105 M79 105 Q88 98 97 105" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M69 104 l-2 -4 M81 104 l2 -4" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
    <!-- blush, nose, happy smile -->
    <ellipse cx="52" cy="125" rx="6" ry="3.6" fill="#ff8fb6" opacity=".55"/>
    <ellipse cx="98" cy="125" rx="6" ry="3.6" fill="#ff8fb6" opacity=".55"/>
    <path d="M73 127 Q75 129 77 127" fill="none" stroke="#cf8686" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M67 132 Q75 133 83 132 Q80 142 75 142 Q70 142 67 132 Z" fill="#b8496c" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M71 139 Q75 136 79 139" fill="none" stroke="#ff9ab8" stroke-width="3" stroke-linecap="round"/>

    <!-- scalloped trim framing the face -->
    <path d="M48 96 C52 86 60 82 68 84 M82 84 C90 82 98 86 102 96" fill="none" stroke="#7f51c9" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>
    <!-- pink skull emblem on the hood -->
    <g transform="translate(75 62)">
      <path d="M-11 1 C-11 -8 -5 -12 0 -12 C5 -12 11 -8 11 1 C11 6 8 8 6 9 L6 13 L-6 13 L-6 9 C-8 8 -11 6 -11 1 Z" fill="#ff79b8" stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"/>
      <ellipse cx="-4.2" cy="0" rx="2.8" ry="3.4" fill="#241b2e"/><ellipse cx="4.2" cy="0" rx="2.8" ry="3.4" fill="#241b2e"/>
      <path d="M0 4 l-1.8 3 h3.6 Z" fill="#241b2e"/>
      <path d="M-3 10 v3 M0 10 v3 M3 10 v3" stroke="#241b2e" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M-15 -1 c-5 -5 -10 -1 -6 3 c-4 2 -1 6 3 3 M15 -1 c5 -5 10 -1 6 3 c4 2 1 6 -3 3" fill="none" stroke="#f24f9c" stroke-width="3" stroke-linecap="round"/>
    </g>
  </g>
</svg>`;
}

/* ---------- Noya's gift: an open lilac box of heart chocolates with a ribbon ---------- */

export function heartChocolatesSvg() {
  return `
<svg viewBox="0 0 140 122" role="img" aria-label="An open lilac gift box filled with pink, milk and white heart chocolates, tied with a bow">
  <ellipse cx="70" cy="110" rx="52" ry="8" fill="rgba(90,47,74,.18)"/>
  <!-- open lid tilted behind -->
  <g transform="rotate(-9 70 30)">
    <rect x="34" y="8" width="72" height="30" rx="7" fill="#f24f9c" stroke="${INK}" stroke-width="4.5"/>
    <rect x="40" y="14" width="60" height="18" rx="4" fill="none" stroke="#ffc2de" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/>
    <path d="M70 8 v30" stroke="#ffc2de" stroke-width="7"/>
    <path d="M70 26 c-12 -12 -24 0 -10 7 M70 26 c12 -12 24 0 10 7" fill="none" stroke="#ffc2de" stroke-width="5" stroke-linecap="round"/>
  </g>
  <!-- box tray -->
  <rect x="22" y="48" width="96" height="20" rx="6" fill="#fff1f7" stroke="${INK}" stroke-width="4.5"/>
  <rect x="22" y="58" width="96" height="44" rx="8" fill="#7f51c9" stroke="${INK}" stroke-width="4.5"/>
  <rect x="22" y="58" width="96" height="12" fill="#9a6ee0"/>
  <path d="M22 62 h96" stroke="${INK}" stroke-width="3.5"/>
  <!-- ribbon and bow on the front -->
  <path d="M70 70 v32" stroke="#ff79b8" stroke-width="10"/>
  <path d="M70 70 v32" stroke="#ffc2de" stroke-width="3" stroke-dasharray="3 5"/>
  <path d="M70 74 c-16 -14 -30 2 -12 8 M70 74 c16 -14 30 2 12 8" fill="#ff79b8" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="70" cy="76" r="6" fill="#f24f9c" stroke="${INK}" stroke-width="3.5"/>
  <!-- heart chocolates -->
  ${[
    [42, 47, '#7a4632', -12], [66, 43, '#ff8fc0', 4], [90, 47, '#fff2f6', 14],
    [54, 54, '#a968d6', -4], [79, 54, '#7a4632', 8], [100, 54, '#ff8fc0', -16],
  ].map(([x, y, fill, rot]) => `<g transform="rotate(${rot} ${x} ${y})"><path d="M${x} ${y + 8} c-12 -9 -10 -17 -3 -17 c2 0 3 1 3 2 c0 -1 1 -2 3 -2 c7 0 9 8 -3 17 z" fill="${fill}" stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"/><ellipse cx="${x - 3.5}" cy="${y - 4}" rx="2" ry="3" fill="rgba(255,255,255,.55)"/></g>`).join('')}
  <!-- sparkles -->
  <path d="M118 20 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3 z" fill="#ffe680"/>
  <path d="M16 34 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z" fill="#ff9ecb"/>
  <path d="M124 78 l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2 z" fill="#ffc2de"/>
</svg>`;
}

/* one heart chocolate, used by the eating animation in the 2D view */
export function chocolateSvg() {
  return `<svg viewBox="0 0 64 64" aria-hidden="true">
    <defs>
      <radialGradient id="chocG" cx="38%" cy="30%" r="80%">
        <stop offset="0" stop-color="#9a5c3f"/><stop offset="0.55" stop-color="#6b3a26"/><stop offset="1" stop-color="#43200f"/>
      </radialGradient>
    </defs>
    <path d="M32 60C18 50 6 41 6 25.5 6 15.5 13.5 8 22.5 8c4.3 0 8 2 9.5 5.6C33.5 10 37.2 8 41.5 8 50.5 8 58 15.5 58 25.5 58 41 46 50 32 60z" fill="url(#chocG)" stroke="#2e140a" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M15 22c1.6-5 5.4-8 10-8.2" fill="none" stroke="#f5c9a8" stroke-width="3.2" stroke-linecap="round" opacity=".75"/>
    <path d="M23 14c5 5 3 13 8 18s9 2 12 9" fill="none" stroke="#ff9ecb" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M44 15c-2 4-1 7 1 10" fill="none" stroke="#ffe3f0" stroke-width="2.4" stroke-linecap="round" opacity=".9"/>
    <circle cx="19" cy="35" r="2.2" fill="#ffe680"/><circle cx="40" cy="46" r="1.8" fill="#ffe680"/>
  </svg>`;
}
