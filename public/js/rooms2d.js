/* =========================================================
   Illustrated 2D rooms (no-WebGL fallback backdrop)
   ---------------------------------------------------------
   Each room is a flat-vector pastel-pink girly-pop interior drawn
   on an 800 x 460 canvas, in the same palette as the 3D flat:
   blush-pink walls, pink-and-white floors, hot-pink bows and hearts,
   scalloped borders, white kitty plushies and a bedroom gaming corner.
   The stage renders the SVG full-bleed behind the hotspot buttons;
   ROOM2D_ANCHORS gives the centre of each interactive object as a
   percentage of that 800 x 460 viewBox (x% = px / 800 * 100).
   ========================================================= */

const ROOM_IDS = ['living', 'kitchen', 'bedroom', 'bathroom', 'park', 'music'];

/* Maplewood Park — the sunny outdoor backdrop for the no-WebGL fallback: sky, clouds, sun,
   blossom trees, a duck pond, the winding path, a bench and Mochi's little silhouette on the lawn. */
function parkRoom() {
  return `<defs>
    <linearGradient id="pk-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd0f5"/><stop offset=".55" stop-color="#c9ecff"/><stop offset="1" stop-color="#effbe4"/></linearGradient>
    <linearGradient id="pk-grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe08a"/><stop offset="1" stop-color="#5cb56a"/></linearGradient>
    <radialGradient id="pk-sun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff9c9"/><stop offset="1" stop-color="#ffe27a"/></radialGradient>
  </defs>
  <rect width="800" height="460" fill="url(#pk-sky)"/>
  <circle cx="668" cy="76" r="46" fill="url(#pk-sun)" opacity=".95"/>
  <circle cx="668" cy="76" r="70" fill="#fff3b0" opacity=".3"/>
  <g fill="#ffffff" opacity=".92">
    <ellipse cx="150" cy="72" rx="62" ry="22"/><ellipse cx="188" cy="58" rx="44" ry="24"/><ellipse cx="112" cy="62" rx="34" ry="18"/>
    <ellipse cx="430" cy="46" rx="50" ry="18"/><ellipse cx="462" cy="36" rx="34" ry="18"/>
    <ellipse cx="742" cy="140" rx="44" ry="15"/><ellipse cx="716" cy="132" rx="26" ry="14"/>
  </g>
  <path d="M0 250 Q 140 190 300 232 T 620 222 T 800 244 L800 300 L0 300 Z" fill="#a8e39a"/>
  <path d="M0 286 Q 200 252 420 280 T 800 272 L800 460 L0 460 Z" fill="url(#pk-grass)"/>
  <ellipse cx="176" cy="356" rx="112" ry="40" fill="#7fd4ea"/><ellipse cx="176" cy="352" rx="86" ry="26" fill="#b6ecf8" opacity=".7"/>
  <ellipse cx="236" cy="364" rx="15" ry="8" fill="#fff7d6"/><path d="M248 360 l10 -12 l4 12 z" fill="#fff7d6"/>
  <g fill="#7ccf86">
    <circle cx="86" cy="318" r="30"/><circle cx="330" cy="300" r="24"/><circle cx="560" cy="306" r="28"/><circle cx="724" cy="330" r="34"/>
  </g>
  <g>
    <rect x="72" y="238" width="18" height="80" rx="6" fill="#9a6b4a"/><circle cx="81" cy="216" r="48" fill="#ffb7d5"/><circle cx="48" cy="236" r="30" fill="#ffc9df"/><circle cx="114" cy="232" r="32" fill="#ffa8cc"/>
    <rect x="628" y="246" width="20" height="76" rx="6" fill="#9a6b4a"/><circle cx="638" cy="222" r="52" fill="#b9e6a2"/><circle cx="600" cy="244" r="32" fill="#c9eeae"/><circle cx="676" cy="240" r="34" fill="#a9df94"/>
  </g>
  <path d="M-20 460 C 150 400 250 420 380 372 C 470 340 560 348 640 300 C 690 274 760 280 830 262" fill="none" stroke="#f3e0b8" stroke-width="56" stroke-linecap="round"/>
  <path d="M-20 460 C 150 400 250 420 380 372 C 470 340 560 348 640 300 C 690 274 760 280 830 262" fill="none" stroke="#fbf0d6" stroke-width="34" stroke-linecap="round" stroke-dasharray="4 26" opacity=".7"/>
  <g transform="translate(486 330)">
    <rect x="-52" y="-8" width="104" height="14" rx="5" fill="#c98f5e"/><rect x="-46" y="-26" width="92" height="10" rx="4" fill="#d9a26e"/>
    <rect x="-48" y="-28" width="10" height="44" rx="4" fill="#b07a4e"/><rect x="38" y="-28" width="10" height="44" rx="4" fill="#b07a4e"/>
  </g>
  <g fill="#ffffff" opacity=".9">
    <circle cx="300" cy="408" r="5"/><circle cx="318" cy="420" r="4"/><circle cx="660" cy="392" r="5"/><circle cx="684" cy="404" r="4"/><circle cx="420" cy="400" r="4"/>
    <circle cx="286" cy="422" r="4" fill="#ffe27a"/><circle cx="672" cy="376" r="4" fill="#ffb7d5"/><circle cx="436" cy="416" r="4" fill="#ffe27a"/>
  </g>
  <g transform="translate(140 398)">
    <ellipse cx="0" cy="18" rx="30" ry="7" fill="#3f8a55" opacity=".35"/>
    <ellipse cx="0" cy="-4" rx="24" ry="17" fill="#8b8f9c"/><circle cx="22" cy="-18" r="14" fill="#9a9eab"/><path d="M12 -30 l4 -12 l8 10 z M28 -30 l6 -11 l5 11 z" fill="#9a9eab"/>
    <path d="M-22 -8 q-18 -6 -22 -22" fill="none" stroke="#9a9eab" stroke-width="8" stroke-linecap="round"/>
    <circle cx="26" cy="-20" r="2.2" fill="#2b2b33"/><circle cx="16" cy="-20" r="2.2" fill="#2b2b33"/>
  </g>`;
}

/* Lit from above, flat fills, no outlines; every gradient/pattern/clip id is
   prefixed with the room id so several rooms can live in one document. */

function livingRoom() {
  return `<rect width="800" height="322" fill="url(#living-wall)"/>
  <rect width="800" height="322" fill="url(#living-dots)" opacity=".5"/>
  <ellipse cx="190" cy="150" rx="250" ry="185" fill="#fff7fb" opacity=".42"/>
  <rect y="322" width="800" height="138" fill="url(#living-floor)"/>
  <path d="M0 350 H800 M0 380 H800 M0 412 H800 M0 444 H800" fill="none" stroke="#d98fae" stroke-width="2" opacity=".4"/>
  <path d="M90 322 V350 M240 350 V380 M520 322 V350 M660 380 V412 M150 380 V412 M380 412 V444 M610 412 V444 M270 444 V460 M720 350 V380" fill="none" stroke="#d98fae" stroke-width="2" opacity=".32"/>

  <!-- scalloped frieze + pink skirting -->
  <rect y="278" width="800" height="24" fill="url(#living-scallop)"/>
  <rect y="276" width="800" height="4" fill="#ff5fa2"/>
  <rect y="302" width="800" height="20" fill="#ff8fbd"/>
  <rect y="302" width="800" height="3" fill="#ffd1e3"/>

  <!-- soft fairy lights -->
  <path d="M292 24 Q420 84 560 30 Q650 6 792 40" fill="none" stroke="#e2a5bd" stroke-width="2.4"/>
  <path d="M336 42 v9 M392 58 v9 M452 63 v9 M512 56 v9 M600 34 v9 M676 27 v9 M750 36 v9" fill="none" stroke="#e2a5bd" stroke-width="2"/>
  <g><circle cx="336" cy="60" r="6" fill="#ffe680"/><circle cx="392" cy="76" r="6" fill="#ffb3d1"/><circle cx="452" cy="81" r="6" fill="#b8efd9"/><circle cx="512" cy="74" r="6" fill="#a9dcff"/><circle cx="600" cy="52" r="6" fill="#ffd166"/><circle cx="676" cy="45" r="6" fill="#cdb4f6"/><circle cx="750" cy="54" r="6" fill="#ff8fbd"/></g>
  <g fill="#fff7fb" opacity=".85"><circle cx="336" cy="60" r="2"/><circle cx="392" cy="76" r="2"/><circle cx="452" cy="81" r="2"/><circle cx="512" cy="74" r="2"/><circle cx="600" cy="52" r="2"/><circle cx="676" cy="45" r="2"/><circle cx="750" cy="54" r="2"/></g>

  <!-- window with pink curtains and a pastel town view -->
  <rect x="88" y="34" width="176" height="170" rx="22" fill="#ff8fbd"/>
  <rect x="98" y="44" width="156" height="150" rx="14" fill="url(#living-sky)"/>
  <circle cx="222" cy="82" r="26" fill="#ffe680" opacity=".35"/>
  <circle cx="222" cy="82" r="17" fill="#ffe680"/>
  <g fill="#fffafc" opacity=".95"><ellipse cx="134" cy="78" rx="18" ry="7"/><circle cx="126" cy="72" r="8"/><circle cx="138" cy="71" r="9"/><ellipse cx="190" cy="104" rx="14" ry="5.5"/><circle cx="184" cy="99" r="6"/><circle cx="194" cy="99" r="6"/></g>
  <path d="M98 166 Q134 142 172 160 Q212 142 254 162 V194 H98 Z" fill="#ffd1e3"/>
  <path d="M98 178 Q150 158 200 174 Q230 166 254 174 V194 H98 Z" fill="#ffb3d1"/>
  <g><rect x="142" y="150" width="26" height="22" rx="3" fill="#fffafc"/><path d="M138 152 L155 138 L172 152 Z" fill="#ff6fa5"/><rect x="151" y="160" width="8" height="12" rx="2" fill="#ffb3d1"/><rect x="196" y="156" width="20" height="16" rx="3" fill="#fffafc"/><path d="M193 158 L206 146 L219 158 Z" fill="#cdb4f6"/></g>
  <path d="M176 44 V194 M98 119 H254" fill="none" stroke="#ff8fbd" stroke-width="6"/>
  <rect x="80" y="198" width="192" height="12" rx="6" fill="#fff7fb" stroke="#ff8fbd" stroke-width="3"/>
  <path d="M62 38 H104 C102 92 96 150 78 196 H56 C60 140 62 86 62 38 Z" fill="#fff7fb" stroke="#ff8fbd" stroke-width="3"/>
  <path d="M252 38 H294 C294 86 296 140 300 196 H278 C260 150 254 92 252 38 Z" fill="#fff7fb" stroke="#ff8fbd" stroke-width="3"/>
  <g fill="#ffb3d1"><circle cx="78" cy="80" r="3"/><circle cx="72" cy="118" r="3"/><circle cx="80" cy="154" r="3"/><circle cx="278" cy="80" r="3"/><circle cx="284" cy="118" r="3"/><circle cx="276" cy="154" r="3"/></g>
  <rect x="52" y="26" width="240" height="16" rx="8" fill="#ff6fa5"/>
  <path d="M170 42 C160 30 148 35 151 43 C148 51 160 56 170 42 Z M174 42 C184 30 196 35 193 43 C196 51 184 56 174 42 Z" fill="#fff7fb" stroke="#ff5fa2" stroke-width="2.5"/>
  <circle cx="172" cy="42" r="5" fill="#fff7fb" stroke="#ff5fa2" stroke-width="2.5"/>

  <!-- gallery wall: kitty portrait, heart frame and a wall bow -->
  <rect x="352" y="88" width="88" height="90" rx="12" fill="#fff7fb" stroke="#ff8fbd" stroke-width="5"/>
  <rect x="364" y="100" width="64" height="66" rx="8" fill="#ffe3ef"/>
  <g><path d="M378 122 L382 106 L396 118 Z M414 122 L410 106 L396 118 Z" fill="#fff7fb" stroke="#5a2f4a" stroke-width="3" stroke-linejoin="round"/><ellipse cx="396" cy="134" rx="24" ry="19" fill="#fff7fb" stroke="#5a2f4a" stroke-width="3"/><ellipse cx="387" cy="132" rx="3" ry="4" fill="#3b2a3c"/><ellipse cx="405" cy="132" rx="3" ry="4" fill="#3b2a3c"/><ellipse cx="396" cy="139" rx="4" ry="2.6" fill="#ffe680"/><path d="M372 137 h9 M372 142 h9 M411 137 h9 M411 142 h9" stroke="#5a2f4a" stroke-width="2" stroke-linecap="round"/><path d="M420 114 C412 104 402 108 405 115 C402 122 412 126 420 114 Z M423 114 C431 104 441 108 438 115 C441 122 431 126 423 114 Z" fill="#ff3d6e"/><circle cx="421.5" cy="114" r="4" fill="#ff5f8f"/></g>
  <rect x="462" y="104" width="58" height="58" rx="12" fill="#fff7fb" stroke="#cdb4f6" stroke-width="5"/>
  <path d="M491 148 c-3 -12 -20 -9 -20 3 c0 9 20 17 20 17 s20 -8 20 -17 c0 -12 -17 -15 -20 -3 Z" fill="#ff8fbd"/>
  <rect x="540" y="112" width="46" height="46" rx="12" fill="#fff7fb" stroke="#ffe680" stroke-width="5"/>
  <path d="M563 122 l4.4 9.4 10.4 1.4 -7.6 7.2 1.9 10.2 -9.1 -4.9 -9.1 4.9 1.9 -10.2 -7.6 -7.2 10.4 -1.4 z" fill="#ffd166"/>
  <g><path d="M310 128 C292 106 274 114 279 128 C274 142 292 150 310 128 Z M316 128 C334 106 352 114 347 128 C352 142 334 150 316 128 Z" fill="#ff5fa2"/><path d="M306 140 l-8 16 l10 -5 Z M320 140 l8 16 l-10 -5 Z" fill="#ff5fa2"/><circle cx="313" cy="128" r="8" fill="#ff8fbd"/></g>

  <!-- heart rug in front of the sofa -->
  <ellipse cx="450" cy="432" rx="232" ry="24" fill="rgba(90,47,74,.16)"/>
  <rect x="230" y="404" width="440" height="44" rx="18" fill="#ffd1e3"/>
  <rect x="246" y="410" width="408" height="32" rx="12" fill="none" stroke="#fff7fb" stroke-width="3" stroke-dasharray="14 9"/>
  <path d="M250 426 H650" fill="none" stroke="#ff6fa5" stroke-width="6" stroke-dasharray="20 14" stroke-linecap="round"/>
  <g fill="#ff8fbd"><circle cx="318" cy="438" r="3"/><circle cx="382" cy="438" r="3"/><circle cx="446" cy="438" r="3"/><circle cx="510" cy="438" r="3"/><circle cx="574" cy="438" r="3"/></g>

  <!-- candy-pink sofa with kitty cushion, heart cushion and a polka throw -->
  <ellipse cx="450" cy="414" rx="170" ry="13" fill="rgba(90,47,74,.22)"/>
  <rect x="314" y="244" width="272" height="116" rx="30" fill="#ff8fbd"/>
  <rect x="326" y="258" width="120" height="66" rx="20" fill="#ffb3d1"/>
  <rect x="454" y="258" width="120" height="66" rx="20" fill="#ffb3d1"/>
  <rect x="306" y="326" width="288" height="38" rx="15" fill="#ffa9c9"/>
  <rect x="312" y="358" width="276" height="34" rx="11" fill="#f27fb0"/>
  <rect x="294" y="296" width="38" height="98" rx="17" fill="#f27fb0"/>
  <rect x="568" y="296" width="38" height="98" rx="17" fill="#f27fb0"/>
  <path d="M318 392 l-5 20 M582 392 l5 20 M334 392 l-3 16 M566 392 l3 16" fill="none" stroke="#fff7fb" stroke-width="7" stroke-linecap="round"/>
  <!-- heart cushion -->
  <path d="M368 290 c-4 -18 -32 -13 -32 5 c0 14 32 26 32 26 s32 -12 32 -26 c0 -18 -28 -23 -32 -5 Z" fill="#fff7fb" stroke="#ff5fa2" stroke-width="3.5"/>
  <path d="M352 296 a5 5 0 0 1 5 -4" fill="none" stroke="#ffb3d1" stroke-width="3" stroke-linecap="round"/>
  <!-- kitty plush cushion -->
  <g><path d="M514 280 L518 258 L536 274 Z M562 280 L558 258 L540 274 Z" fill="#fffafc" stroke="#5a2f4a" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="538" cy="298" rx="28" ry="23" fill="#fffafc" stroke="#5a2f4a" stroke-width="3.5"/><ellipse cx="528" cy="296" rx="3.4" ry="4.6" fill="#3b2a3c"/><ellipse cx="548" cy="296" rx="3.4" ry="4.6" fill="#3b2a3c"/><ellipse cx="538" cy="304" rx="4.6" ry="3" fill="#ffe680"/><path d="M510 302 h10 M510 308 h10 M556 302 h10 M556 308 h10" stroke="#5a2f4a" stroke-width="2.2" stroke-linecap="round"/><path d="M562 270 C553 258 541 263 544 271 C541 279 553 284 562 270 Z M566 270 C575 258 587 263 584 271 C587 279 575 284 566 270 Z" fill="#ff3d6e"/><circle cx="564" cy="270" r="4.6" fill="#ff5f8f"/></g>
  <!-- polka throw -->
  <path d="M398 332 C420 320 438 344 462 330 C484 318 502 338 522 334 L522 360 C500 364 482 346 462 356 C440 368 420 346 398 358 Z" fill="#fff7fb" opacity=".95"/>
  <path d="M398 352 C420 340 438 364 462 350 C484 338 502 358 522 354" fill="none" stroke="#ff6fa5" stroke-width="5" stroke-linecap="round"/>
  <path d="M408 360 l-4 8 M420 364 l-3 8 M432 364 l-2 8 M444 361 l-1 8" fill="none" stroke="#fff7fb" stroke-width="3" stroke-linecap="round"/>
  <g fill="#ff8fbd"><circle cx="428" cy="340" r="3"/><circle cx="452" cy="338" r="3"/><circle cx="474" cy="342" r="3"/><circle cx="494" cy="340" r="3"/></g>

  <!-- little white kitty plush sitting on the rug -->
  <g><ellipse cx="270" cy="426" rx="26" ry="6" fill="rgba(90,47,74,.22)"/><ellipse cx="270" cy="404" rx="19" ry="17" fill="#fffafc" stroke="#5a2f4a" stroke-width="3.5"/><path d="M248 386 L251 370 L265 381 Z M292 386 L289 370 L275 381 Z" fill="#fffafc" stroke="#5a2f4a" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="270" cy="390" rx="23" ry="19" fill="#fffafc" stroke="#5a2f4a" stroke-width="3.5"/><ellipse cx="262" cy="389" rx="2.8" ry="3.8" fill="#3b2a3c"/><ellipse cx="278" cy="389" rx="2.8" ry="3.8" fill="#3b2a3c"/><ellipse cx="270" cy="395" rx="3.6" ry="2.4" fill="#ffe680"/><path d="M247 393 h8 M247 398 h8 M285 393 h8 M285 398 h8" stroke="#5a2f4a" stroke-width="2" stroke-linecap="round"/><path d="M290 370 C282 360 272 364 275 371 C272 378 282 382 290 370 Z M293 370 C301 360 311 364 308 371 C311 378 301 382 293 370 Z" fill="#ff3d6e"/><circle cx="291.5" cy="370" r="4" fill="#ff5f8f"/><ellipse cx="262" cy="414" rx="6" ry="4.5" fill="#fffafc" stroke="#5a2f4a" stroke-width="2.6"/><ellipse cx="278" cy="414" rx="6" ry="4.5" fill="#fffafc" stroke="#5a2f4a" stroke-width="2.6"/></g>

  <!-- floor lamp with a butter-yellow shade -->
  <ellipse cx="648" cy="416" rx="34" ry="13" fill="#ffe680" opacity=".5"/>
  <ellipse cx="648" cy="412" rx="24" ry="7" fill="#ff8fbd"/>
  <path d="M648 160 V410" fill="none" stroke="#ff8fbd" stroke-width="6" stroke-linecap="round"/>
  <path d="M616 160 L680 160 L662 112 L634 112 Z" fill="#ffe680" stroke="#f2c94c" stroke-width="3" stroke-linejoin="round"/>
  <path d="M624 150 H672" fill="none" stroke="#f2c94c" stroke-width="4"/>

  <!-- cherry-blossom plant in a pink pot -->
  <ellipse cx="724" cy="438" rx="42" ry="9" fill="rgba(90,47,74,.2)"/>
  <path d="M698 390 h52 l-8 46 h-36 z" fill="#ff8fbd"/>
  <rect x="692" y="382" width="64" height="12" rx="6" fill="#ffb3d1"/>
  <path d="M724 382 C722 356 728 338 722 316 M722 352 C710 340 700 332 690 322 M723 334 C736 322 744 316 754 310" fill="none" stroke="#b06b93" stroke-width="6" stroke-linecap="round"/>
  <g fill="#8fd9b0"><ellipse cx="706" cy="312" rx="24" ry="15" transform="rotate(-22 706 312)"/><ellipse cx="744" cy="304" rx="24" ry="15" transform="rotate(18 744 304)"/><ellipse cx="724" cy="286" rx="26" ry="17"/></g>
  <g fill="#b8efd3"><ellipse cx="700" cy="296" rx="13" ry="9" transform="rotate(-22 700 296)"/><ellipse cx="742" cy="282" rx="14" ry="9" transform="rotate(14 742 282)"/></g>
  <g fill="#ffb3d1"><circle cx="694" cy="322" r="7"/><circle cx="712" cy="300" r="6"/><circle cx="732" cy="318" r="7"/><circle cx="748" cy="298" r="6"/><circle cx="724" cy="274" r="6"/><circle cx="760" cy="318" r="5"/></g>
  <g fill="#fff7fb"><circle cx="694" cy="322" r="2.2"/><circle cx="712" cy="300" r="2"/><circle cx="732" cy="318" r="2.2"/><circle cx="748" cy="298" r="2"/><circle cx="724" cy="274" r="2"/></g>

  <!-- soft sunbeam from the window -->
  <path d="M98 208 L254 208 L560 460 L220 460 Z" fill="#fff7fb" opacity=".2"/>`;
}

function kitchenRoom() {
  return `<rect width="800" height="322" fill="url(#kitchen-wall)"/>
  <ellipse cx="410" cy="140" rx="290" ry="165" fill="#fff7fb" opacity=".5"/>

  <!-- pastel bunting -->
  <path d="M20 20 Q200 62 400 24 Q600 62 780 20" fill="none" stroke="#e2a5bd" stroke-width="2.6"/>
  <g stroke="#ff8fbd" stroke-width="2"><path d="M60 34 v10 M130 44 v10 M200 50 v10 M270 46 v10 M530 46 v10 M600 50 v10 M670 44 v10 M740 34 v10"/></g>
  <path d="M50 46 L70 46 L60 64 Z" fill="#ff8fbd"/><path d="M120 56 L140 56 L130 74 Z" fill="#fff7fb"/><path d="M190 62 L210 62 L200 80 Z" fill="#cdb4f6"/><path d="M260 58 L280 58 L270 76 Z" fill="#ffe680"/><path d="M520 58 L540 58 L530 76 Z" fill="#b8efd9"/><path d="M590 62 L610 62 L600 80 Z" fill="#ff8fbd"/><path d="M660 56 L680 56 L670 74 Z" fill="#a9dcff"/><path d="M730 46 L750 46 L740 64 Z" fill="#fff7fb"/>

  <!-- tiled backsplash with a few pastel accent tiles -->
  <rect x="112" y="186" width="576" height="92" fill="url(#kitchen-tile)"/>
  <g opacity=".8"><rect x="180" y="186" width="34" height="28" fill="#ffd1e3"/><rect x="350" y="214" width="34" height="28" fill="#cdb4f6"/><rect x="520" y="242" width="34" height="28" fill="#ffe680"/><rect x="282" y="242" width="34" height="28" fill="#a9dcff"/><rect x="588" y="186" width="34" height="28" fill="#b8efd9"/><rect x="146" y="214" width="34" height="28" fill="#ffb3d1"/></g>

  <!-- window over the sink with potted flowers on the sill -->
  <rect x="314" y="24" width="192" height="164" rx="22" fill="#fff7fb" stroke="#ff8fbd" stroke-width="6"/>
  <rect x="328" y="38" width="164" height="136" rx="14" fill="url(#kitchen-sky)"/>
  <circle cx="458" cy="72" r="24" fill="#ffe680" opacity=".35"/>
  <circle cx="458" cy="72" r="15" fill="#ffe680"/>
  <g fill="#fffafc" opacity=".95"><ellipse cx="372" cy="70" rx="18" ry="7"/><circle cx="364" cy="64" r="8"/><circle cx="376" cy="63" r="9"/><ellipse cx="414" cy="96" rx="14" ry="5.5"/><circle cx="408" cy="91" r="6"/><circle cx="418" cy="91" r="6"/></g>
  <path d="M328 142 Q368 120 410 138 Q452 122 492 140 V174 H328 Z" fill="#ffd1e3"/>
  <path d="M328 156 Q390 136 440 152 Q470 144 492 152 V174 H328 Z" fill="#ffb3d1"/>
  <g><rect x="378" y="130" width="24" height="20" rx="3" fill="#fffafc"/><path d="M374 132 L390 119 L406 132 Z" fill="#cdb4f6"/><rect x="387" y="139" width="7" height="11" rx="2" fill="#ff8fbd"/><rect x="428" y="136" width="20" height="15" rx="3" fill="#fffafc"/><path d="M425 138 L438 126 L451 138 Z" fill="#ff6fa5"/></g>
  <path d="M410 38 V174 M328 106 H492" fill="none" stroke="#fff7fb" stroke-width="6"/>
  <path d="M300 152 H330 C328 172 322 184 310 186 H296 C298 172 300 164 300 152 Z" fill="#ff8fbd"/>
  <path d="M490 152 H520 C520 164 522 172 524 186 H510 C498 184 492 172 490 152 Z" fill="#ff8fbd"/>
  <rect x="300" y="22" width="220" height="14" rx="7" fill="#ff6fa5"/>
  <rect x="322" y="184" width="176" height="10" rx="5" fill="#fff7fb" stroke="#ff8fbd" stroke-width="3"/>
  <path d="M462 176 h18 l-3 10 h-12 z" fill="#ff8fbd"/><circle cx="466" cy="170" r="5" fill="#b8efd9"/><circle cx="476" cy="167" r="6" fill="#8fd9b0"/><circle cx="471" cy="162" r="5" fill="#ffb3d1"/>

  <!-- rail with three pastel mugs -->
  <path d="M122 36 H296" fill="none" stroke="#ff8fbd" stroke-width="6" stroke-linecap="round"/>
  <path d="M152 36 V54 M206 36 V54 M260 36 V54" fill="none" stroke="#e2a5bd" stroke-width="2.5"/>
  <g><rect x="136" y="54" width="32" height="30" rx="7" fill="#ff8fbd"/><path d="M168 62 q12 0 12 7 q0 7 -12 7" fill="none" stroke="#ff8fbd" stroke-width="5"/><path d="M142 62 h20" stroke="#fff7fb" stroke-width="3" stroke-linecap="round"/></g>
  <g><rect x="190" y="54" width="32" height="30" rx="7" fill="#b8efd9"/><path d="M222 62 q12 0 12 7 q0 7 -12 7" fill="none" stroke="#b8efd9" stroke-width="5"/><path d="M196 62 h20" stroke="#fff7fb" stroke-width="3" stroke-linecap="round"/></g>
  <g><rect x="244" y="54" width="32" height="30" rx="7" fill="#cdb4f6"/><path d="M276 62 q12 0 12 7 q0 7 -12 7" fill="none" stroke="#cdb4f6" stroke-width="5"/><path d="M250 62 h20" stroke="#fff7fb" stroke-width="3" stroke-linecap="round"/></g>

  <!-- kitty-face wall clock -->
  <g><path d="M600 52 L604 34 L618 46 Z M648 52 L644 34 L630 46 Z" fill="#fffafc" stroke="#5a2f4a" stroke-width="3.5" stroke-linejoin="round"/><circle cx="624" cy="76" r="28" fill="#fffafc" stroke="#ff5fa2" stroke-width="5"/><ellipse cx="614" cy="74" rx="3" ry="4" fill="#3b2a3c"/><ellipse cx="634" cy="74" rx="3" ry="4" fill="#3b2a3c"/><ellipse cx="624" cy="82" rx="4.4" ry="2.8" fill="#ffe680"/><path d="M600 82 h9 M600 88 h9 M639 82 h9 M639 88 h9" stroke="#5a2f4a" stroke-width="2.2" stroke-linecap="round"/><path d="M648 44 C640 34 630 38 633 45 C630 52 640 56 648 44 Z M651 44 C659 34 669 38 666 45 C669 52 659 56 651 44 Z" fill="#ff3d6e"/><circle cx="649.5" cy="44" r="4" fill="#ff5f8f"/></g>

  <!-- shelf with candy jars and a little plant -->
  <path d="M544 157 v10 M666 157 v10" fill="none" stroke="#ff8fbd" stroke-width="5" stroke-linecap="round"/>
  <rect x="522" y="149" width="166" height="9" rx="4" fill="#ff8fbd"/>
  <rect x="536" y="115" width="32" height="34" rx="6" fill="#fff7fb"/>
  <rect x="538" y="107" width="28" height="9" rx="4" fill="#ff6fa5"/>
  <rect x="539" y="131" width="26" height="16" rx="5" fill="#ffb3d1"/>
  <g fill="#ff5fa2"><circle cx="547" cy="138" r="3"/><circle cx="556" cy="135" r="3"/><circle cx="558" cy="142" r="2.6"/></g>
  <rect x="580" y="111" width="34" height="38" rx="6" fill="#fff7fb"/>
  <rect x="582" y="103" width="30" height="9" rx="4" fill="#cdb4f6"/>
  <rect x="583" y="127" width="28" height="20" rx="5" fill="#ffe680"/>
  <g fill="#e0a84e"><circle cx="592" cy="137" r="3.4"/><circle cx="602" cy="134" r="3.4"/><circle cx="601" cy="142" r="3"/></g>
  <rect x="626" y="119" width="28" height="30" rx="6" fill="#fff7fb"/>
  <rect x="628" y="111" width="24" height="9" rx="4" fill="#b8efd9"/>
  <rect x="629" y="133" width="22" height="14" rx="5" fill="#a9dcff"/>
  <g fill="#ff8fbd"><circle cx="636" cy="140" r="2.4"/><circle cx="644" cy="137" r="2.4"/><circle cx="645" cy="143" r="2"/></g>
  <path d="M662 135 h22 l-3 14 h-16 z" fill="#ff8fbd"/>
  <g fill="#8fd9b0"><circle cx="666" cy="127" r="6"/><circle cx="678" cy="123" r="7"/><circle cx="672" cy="117" r="6"/></g>
  <g fill="#ffb3d1"><circle cx="666" cy="127" r="2.4"/><circle cx="679" cy="122" r="2.6"/></g>

  <!-- pink-and-white tiled floor -->
  <rect y="322" width="800" height="138" fill="url(#kitchen-floor)"/>
  <rect y="322" width="800" height="138" fill="url(#kitchen-tiles)"/>
  <rect y="321" width="800" height="4" fill="#d63f7e" opacity=".45"/>

  <!-- counter, sink and candy-pink cabinets -->
  <ellipse cx="400" cy="366" rx="300" ry="8" fill="rgba(90,47,74,.2)"/>
  <rect x="122" y="294" width="556" height="68" rx="6" fill="#ff6fa5"/>
  <g fill="#ff8fbd"><rect x="130" y="300" width="96" height="48" rx="8"/><rect x="236" y="300" width="96" height="48" rx="8"/><rect x="342" y="300" width="96" height="48" rx="8"/><rect x="448" y="300" width="96" height="48" rx="8"/><rect x="554" y="300" width="96" height="48" rx="8"/></g>
  <g fill="#fff7fb"><circle cx="212" cy="324" r="4.5"/><circle cx="318" cy="324" r="4.5"/><circle cx="424" cy="324" r="4.5"/><circle cx="530" cy="324" r="4.5"/><circle cx="636" cy="324" r="4.5"/></g>
  <rect x="122" y="350" width="556" height="12" fill="#e8609a"/>
  <rect x="110" y="274" width="580" height="20" rx="6" fill="#fff7fb"/>
  <rect x="110" y="288" width="580" height="7" rx="3" fill="#ffd1e3"/>
  <rect x="350" y="266" width="120" height="16" rx="8" fill="#ffe3ef"/>
  <rect x="358" y="269" width="104" height="6" rx="3" fill="#ffb3d1"/>
  <path d="M410 268 V240 q0 -12 13 -12 q12 0 12 12 v5" fill="none" stroke="#ff8fbd" stroke-width="7" stroke-linecap="round"/>
  <!-- kettle -->
  <rect x="142" y="250" width="28" height="24" rx="7" fill="#ff8fbd"/>
  <path d="M170 254 l10 -4 v8 z" fill="#ff8fbd"/>
  <path d="M146 250 q10 -12 20 0" fill="none" stroke="#ff5fa2" stroke-width="4" stroke-linecap="round"/>
  <circle cx="156" cy="262" r="3" fill="#fff7fb"/>
  <!-- cupcake stand -->
  <ellipse cx="588" cy="268" rx="32" ry="8" fill="#fff7fb" stroke="#ffb3d1" stroke-width="3"/>
  <g><path d="M570 262 q8 8 16 0 z" fill="#ffe680"/><circle cx="578" cy="254" r="8" fill="#ffb3d1"/><circle cx="578" cy="247" r="3.2" fill="#ff5fa2"/><path d="M588 262 q8 8 16 0 z" fill="#ffe680"/><circle cx="596" cy="254" r="8" fill="#b8efd9"/><circle cx="596" cy="247" r="3.2" fill="#ff5fa2"/><path d="M604 262 q7 7 14 0 z" fill="#ffe680"/><circle cx="611" cy="255" r="7" fill="#cdb4f6"/><circle cx="611" cy="249" r="2.8" fill="#ff5fa2"/></g>

  <!-- heart mat with Mochi's dinner bowl and water bowl side by side -->
  <rect x="284" y="372" width="232" height="54" rx="18" fill="#ffe3ef"/>
  <rect x="296" y="379" width="208" height="40" rx="13" fill="none" stroke="#ff6fa5" stroke-width="3" stroke-dasharray="12 8"/>
  <ellipse cx="350" cy="418" rx="36" ry="7" fill="rgba(90,47,74,.22)"/>
  <path d="M314 396 h72 l-8 18 q-3 5 -10 5 h-36 q-7 0 -10 -5 z" fill="#ff5fa2"/>
  <ellipse cx="350" cy="396" rx="36" ry="9" fill="#ff8fbd"/>
  <g fill="#b98a5e"><circle cx="336" cy="393" r="4.2"/><circle cx="349" cy="389" r="4.2"/><circle cx="362" cy="393" r="4.2"/><circle cx="343" cy="385" r="4"/><circle cx="356" cy="384" r="4"/></g>
  <ellipse cx="452" cy="418" rx="36" ry="7" fill="rgba(90,47,74,.22)"/>
  <path d="M416 396 h72 l-8 18 q-3 5 -10 5 h-36 q-7 0 -10 -5 z" fill="#7cc0ec"/>
  <ellipse cx="452" cy="396" rx="36" ry="9" fill="#a9dcff"/>
  <ellipse cx="452" cy="396" rx="28" ry="6" fill="#d9f1ff"/>
  <path d="M434 396 q6 -4 12 0 q6 4 12 0 q5 -3 10 0" fill="none" stroke="#fff7fb" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M350 396 c-1 -4 -7 -3 -7 1 c0 3 7 6 7 6 s7 -3 7 -6 c0 -4 -6 -5 -7 -1 Z" fill="#fff7fb" opacity=".9"/>
  <circle cx="348" cy="406" r="3" fill="#fff7fb" opacity=".85"/><circle cx="450" cy="406" r="3" fill="#fff7fb" opacity=".85"/>`;
}

function bedroomRoom() {
  return `<rect width="800" height="322" fill="url(#bedroom-wall)"/>
  <rect width="800" height="302" fill="url(#bedroom-dots)" opacity=".5"/>
  <ellipse cx="204" cy="130" rx="230" ry="160" fill="#fff7fb" opacity=".4"/>
  <rect y="322" width="800" height="138" fill="url(#bedroom-floor)"/>
  <path d="M0 350 H800 M0 380 H800 M0 412 H800 M0 444 H800" fill="none" stroke="#d98fae" stroke-width="2" opacity=".4"/>
  <path d="M120 322 V350 M330 350 V380 M560 322 V350 M670 380 V412 M210 380 V412 M430 412 V444 M620 412 V444 M300 444 V460 M720 350 V380" fill="none" stroke="#d98fae" stroke-width="2" opacity=".32"/>
  <rect y="296" width="800" height="6" fill="#fff7fb"/>
  <rect y="302" width="800" height="20" fill="#ff8fbd"/>
  <rect y="302" width="800" height="3" fill="#ffd1e3"/>

  <!-- fairy lights across the wall -->
  <path d="M30 22 Q160 66 300 26 Q470 76 640 30 Q720 16 786 34" fill="none" stroke="#e2a5bd" stroke-width="2.4"/>
  <path d="M70 36 v9 M130 50 v9 M196 54 v9 M260 44 v9 M420 54 v9 M500 60 v9 M580 50 v9 M690 28 v9 M750 32 v9" fill="none" stroke="#e2a5bd" stroke-width="2"/>
  <g><circle cx="70" cy="54" r="5.5" fill="#ffe680"/><circle cx="130" cy="68" r="5.5" fill="#ffb3d1"/><circle cx="196" cy="72" r="5.5" fill="#b8efd9"/><circle cx="260" cy="62" r="5.5" fill="#a9dcff"/><circle cx="420" cy="72" r="5.5" fill="#ffb3d1"/><circle cx="500" cy="78" r="5.5" fill="#ffe680"/><circle cx="580" cy="68" r="5.5" fill="#cdb4f6"/><circle cx="690" cy="46" r="5.5" fill="#ff8fbd"/><circle cx="750" cy="50" r="5.5" fill="#b8efd9"/></g>

  <!-- window with pink curtains and a lavender night sky -->
  <rect x="90" y="24" width="188" height="140" rx="20" fill="#ff8fbd"/>
  <rect x="100" y="34" width="168" height="120" rx="13" fill="url(#bedroom-sky)"/>
  <path d="M242 58 a17 17 0 1 0 11 28 a13 13 0 1 1 -11 -28 z" fill="#ffe680"/>
  <g fill="#fff7fb"><circle cx="136" cy="58" r="2.4"/><circle cx="168" cy="88" r="2"/><circle cx="126" cy="104" r="2"/><circle cx="208" cy="52" r="2.2"/><circle cx="182" cy="66" r="2.6"/><circle cx="222" cy="112" r="2"/></g>
  <path d="M150 96 l2.6 6 6 2.6 -6 2.6 -2.6 6 -2.6 -6 -6 -2.6 6 -2.6 z" fill="#fff7fb"/>
  <g fill="#ffd1e3" opacity=".9"><ellipse cx="140" cy="134" rx="20" ry="8"/><circle cx="130" cy="128" r="9"/><circle cx="146" cy="127" r="10"/><ellipse cx="222" cy="136" rx="15" ry="6"/><circle cx="216" cy="130" r="6.5"/><circle cx="227" cy="130" r="6.5"/></g>
  <path d="M184 34 V154 M100 94 H268" fill="none" stroke="#ff8fbd" stroke-width="6"/>
  <path d="M64 30 H104 C102 80 96 126 82 162 H58 C62 116 64 72 64 30 Z" fill="#fff7fb" stroke="#ff8fbd" stroke-width="3"/>
  <path d="M264 30 H304 C304 72 306 116 310 162 H286 C272 126 266 80 264 30 Z" fill="#fff7fb" stroke="#ff8fbd" stroke-width="3"/>
  <g fill="#ffb3d1"><circle cx="80" cy="70" r="3"/><circle cx="76" cy="102" r="3"/><circle cx="84" cy="132" r="3"/><circle cx="288" cy="70" r="3"/><circle cx="292" cy="102" r="3"/><circle cx="284" cy="132" r="3"/></g>
  <path d="M84 116 C74 106 64 110 67 117 C64 124 74 128 84 116 Z M87 116 C97 106 107 110 104 117 C107 124 97 128 87 116 Z" fill="#ff6fa5"/><circle cx="85.5" cy="116" r="4" fill="#ff8fbd"/>
  <path d="M282 116 C272 106 262 110 265 117 C262 124 272 128 282 116 Z M285 116 C295 106 305 110 302 117 C305 124 295 128 285 116 Z" fill="#ff6fa5"/><circle cx="283.5" cy="116" r="4" fill="#ff8fbd"/>
  <rect x="80" y="160" width="202" height="9" rx="4" fill="#fff7fb" stroke="#ff8fbd" stroke-width="3"/>
  <path d="M252 160 h20 l-3 -13 h-14 z" fill="#ff8fbd"/><g fill="#8fd9b0"><ellipse cx="256" cy="140" rx="5" ry="11" transform="rotate(-24 256 140)"/><ellipse cx="267" cy="140" rx="5" ry="11" transform="rotate(24 267 140)"/><ellipse cx="261" cy="134" rx="5" ry="12"/></g><circle cx="261" cy="128" r="4.5" fill="#ffb3d1"/><circle cx="261" cy="128" r="1.8" fill="#fff7fb"/>

  <!-- gallery wall above the bed: kitty portrait and heart frame -->
  <rect x="404" y="72" width="62" height="64" rx="12" fill="#fff7fb" stroke="#ff8fbd" stroke-width="5"/>
  <g><path d="M424 100 L427 88 L437 97 Z M446 100 L443 88 L433 97 Z" fill="#fffafc" stroke="#5a2f4a" stroke-width="2.6" stroke-linejoin="round"/><ellipse cx="435" cy="108" rx="17" ry="13.5" fill="#fffafc" stroke="#5a2f4a" stroke-width="2.6"/><ellipse cx="428.5" cy="107" rx="2.2" ry="3" fill="#3b2a3c"/><ellipse cx="441.5" cy="107" rx="2.2" ry="3" fill="#3b2a3c"/><ellipse cx="435" cy="112" rx="3.2" ry="2" fill="#ffe680"/><path d="M418 111 h6 M418 115 h6 M446 111 h6 M446 115 h6" stroke="#5a2f4a" stroke-width="1.8" stroke-linecap="round"/><path d="M452 94 C446 86 438 89 440 95 C438 101 446 104 452 94 Z M455 94 C461 86 469 89 467 95 C469 101 461 104 455 94 Z" fill="#ff3d6e"/><circle cx="453.5" cy="94" r="3.4" fill="#ff5f8f"/></g>
  <rect x="482" y="84" width="50" height="50" rx="12" fill="#fff7fb" stroke="#cdb4f6" stroke-width="5"/>
  <path d="M507 121 c-2.6 -10 -17 -8 -17 2 c0 8 17 14 17 14 s17 -6 17 -14 c0 -10 -14.4 -12 -17 -2 Z" fill="#ff8fbd"/>
  <path d="M556 96 l3.6 8 8 3.6 -8 3.6 -3.6 8 -3.6 -8 -8 -3.6 8 -3.6 z" fill="#ffe680"/>

  <!-- GAMING CORNER: desk, glowing monitor, RGB tower, keyboard and pink gaming chair -->
  <ellipse cx="196" cy="420" rx="128" ry="10" fill="rgba(90,47,74,.2)"/>
  <!-- RGB glow behind the tower and monitor -->
  <ellipse cx="290" cy="222" rx="48" ry="56" fill="#cdb4f6" opacity=".35"/>
  <ellipse cx="196" cy="200" rx="92" ry="60" fill="#ff8fbd" opacity=".22"/>
  <!-- PC tower -->
  <rect x="270" y="184" width="40" height="68" rx="8" fill="#fff7fb" stroke="#ff5fa2" stroke-width="4"/>
  <rect x="276" y="192" width="20" height="52" rx="5" fill="#ffe3ef"/>
  <g><circle cx="286" cy="204" r="6.5" fill="none" stroke="#b8efd9" stroke-width="3"/><circle cx="286" cy="220" r="6.5" fill="none" stroke="#ffe680" stroke-width="3"/><circle cx="286" cy="236" r="6.5" fill="none" stroke="#cdb4f6" stroke-width="3"/></g>
  <circle cx="303" cy="196" r="2.4" fill="#ff5fa2"/>
  <!-- monitor -->
  <rect x="140" y="156" width="114" height="86" rx="12" fill="#fff7fb" stroke="#ff5fa2" stroke-width="5"/>
  <rect x="149" y="165" width="96" height="62" rx="6" fill="url(#bedroom-screen)"/>
  <g fill="#fff7fb" opacity=".55"><circle cx="160" cy="174" r="1.6"/><circle cx="232" cy="176" r="1.6"/><circle cx="224" cy="218" r="1.6"/><circle cx="164" cy="212" r="1.6"/></g>
  <path d="M193 184 c-2 -7 -12 -5 -12 2 c0 5.4 12 10 12 10 s12 -4.6 12 -10 c0 -7 -10 -9 -12 -2 Z" fill="#ff3d6e"/>
  <path d="M178 216 h4 M210 216 h4 M180 220 h12 M202 220 h8" stroke="#fff7fb" stroke-width="3" stroke-linecap="round"/>
  <circle cx="169" cy="190" r="2" fill="#ff3d6e"/><circle cx="224" cy="202" r="2" fill="#ff3d6e"/>
  <rect x="190" y="240" width="14" height="8" fill="#ff8fbd"/>
  <ellipse cx="197" cy="250" rx="30" ry="4.5" fill="#ff6fa5"/>
  <!-- desk -->
  <rect x="64" y="250" width="254" height="14" rx="7" fill="#fff7fb" stroke="#ff8fbd" stroke-width="3"/>
  <path d="M72 264 V408 M306 264 V408" fill="none" stroke="#ff8fbd" stroke-width="9" stroke-linecap="round"/>
  <rect x="252" y="266" width="56" height="56" rx="6" fill="#ffd1e3"/>
  <rect x="258" y="272" width="44" height="18" rx="4" fill="#ffb3d1"/><rect x="258" y="296" width="44" height="18" rx="4" fill="#ffb3d1"/>
  <circle cx="280" cy="281" r="3" fill="#fff7fb"/><circle cx="280" cy="305" r="3" fill="#fff7fb"/>
  <!-- keyboard, mouse and headphones -->
  <rect x="168" y="257" width="62" height="5" rx="2.5" fill="#ffd1e3"/>
  <g fill="#ff8fbd"><circle cx="176" cy="259.5" r="1.2"/><circle cx="184" cy="259.5" r="1.2"/><circle cx="192" cy="259.5" r="1.2"/><circle cx="200" cy="259.5" r="1.2"/><circle cx="208" cy="259.5" r="1.2"/><circle cx="216" cy="259.5" r="1.2"/></g>
  <ellipse cx="242" cy="258" rx="6" ry="3.6" fill="#fff7fb" stroke="#ff5fa2" stroke-width="2"/>
  <path d="M108 248 q0 -26 24 -26 q24 0 24 26" fill="none" stroke="#ff5fa2" stroke-width="5" stroke-linecap="round"/>
  <rect x="100" y="242" width="10" height="16" rx="5" fill="#ff5fa2"/><rect x="154" y="242" width="10" height="16" rx="5" fill="#ff5fa2"/>
  <!-- pink gaming chair -->
  <path d="M196 412 L180 400 M196 412 L212 400 M196 412 L196 422" fill="none" stroke="#ff5fa2" stroke-width="7" stroke-linecap="round"/>
  <circle cx="180" cy="402" r="5" fill="#5a2f4a"/><circle cx="212" cy="402" r="5" fill="#5a2f4a"/><circle cx="196" cy="424" r="5" fill="#5a2f4a"/>
  <rect x="190" y="376" width="12" height="28" rx="5" fill="#ff6fa5"/>
  <rect x="166" y="278" width="60" height="100" rx="24" fill="#ff8fbd" stroke="#5a2f4a" stroke-width="3.5"/>
  <rect x="176" y="288" width="40" height="80" rx="17" fill="#ffb3d1"/>
  <path d="M184 300 h24 M184 312 h24 M184 324 h24" stroke="#ff6fa5" stroke-width="3" stroke-linecap="round"/>
  <path d="M194 314 c-1.4 -5 -9 -3.6 -9 1.4 c0 4 9 7.6 9 7.6 s9 -3.6 9 -7.6 c0 -5 -7.6 -6.4 -9 -1.4 Z" fill="#fff7fb"/>
  <rect x="152" y="366" width="88" height="26" rx="13" fill="#ff8fbd" stroke="#5a2f4a" stroke-width="3.5"/>
  <rect x="152" y="342" width="14" height="30" rx="7" fill="#ff5fa2"/>
  <rect x="226" y="342" width="14" height="30" rx="7" fill="#ff5fa2"/>

  <!-- bed: pink headboard, pillows, pastel patchwork quilt and a kitty plush -->
  <ellipse cx="474" cy="420" rx="152" ry="12" fill="rgba(90,47,74,.2)"/>
  <rect x="334" y="196" width="32" height="190" rx="15" fill="#ff8fbd"/>
  <rect x="342" y="208" width="16" height="150" rx="8" fill="#ffb3d1"/>
  <rect x="350" y="320" width="264" height="40" rx="12" fill="#fff7fb"/>
  <rect x="344" y="354" width="276" height="30" rx="8" fill="#ff9ecb"/>
  <path d="M360 384 l-4 28 M596 384 l4 28" fill="none" stroke="#ff5fa2" stroke-width="8" stroke-linecap="round"/>
  <rect x="378" y="288" width="64" height="42" rx="19" fill="#ffb3d1" transform="rotate(5 410 309)"/>
  <rect x="356" y="290" width="64" height="42" rx="19" fill="#fff7fb" transform="rotate(-7 388 311)"/>
  <path d="M368 312 H404" fill="none" stroke="#ff8fbd" stroke-width="4" stroke-linecap="round" transform="rotate(-7 388 311)"/>
  <rect x="430" y="310" width="176" height="96" rx="14" fill="#ffd1e3"/>
  <g><rect x="436" y="320" width="26" height="26" rx="5" fill="#fff7fb"/><rect x="466" y="320" width="26" height="26" rx="5" fill="#ff8fbd"/><rect x="496" y="320" width="26" height="26" rx="5" fill="#ffe680"/><rect x="526" y="320" width="26" height="26" rx="5" fill="#cdb4f6"/><rect x="556" y="320" width="26" height="26" rx="5" fill="#b8efd9"/><rect x="584" y="320" width="20" height="26" rx="5" fill="#fff7fb"/><rect x="436" y="350" width="26" height="26" rx="5" fill="#a9dcff"/><rect x="466" y="350" width="26" height="26" rx="5" fill="#fff7fb"/><rect x="496" y="350" width="26" height="26" rx="5" fill="#ffb3d1"/><rect x="526" y="350" width="26" height="26" rx="5" fill="#ffe680"/><rect x="556" y="350" width="26" height="26" rx="5" fill="#ff8fbd"/><rect x="584" y="350" width="20" height="26" rx="5" fill="#b8efd9"/><rect x="436" y="380" width="26" height="26" rx="5" fill="#cdb4f6"/><rect x="466" y="380" width="26" height="26" rx="5" fill="#ffb3d1"/><rect x="496" y="380" width="26" height="26" rx="5" fill="#fff7fb"/><rect x="526" y="380" width="26" height="26" rx="5" fill="#b8efd9"/><rect x="556" y="380" width="26" height="26" rx="5" fill="#a9dcff"/><rect x="584" y="380" width="20" height="26" rx="5" fill="#fff7fb"/></g>
  <rect x="430" y="310" width="176" height="24" rx="11" fill="#ff8fbd"/>
  <g fill="#fff7fb"><path d="M452 320 c-1.2 -4 -7 -3 -7 1 c0 3 7 6 7 6 s7 -3 7 -6 c0 -4 -5.8 -5 -7 -1 Z"/><path d="M482 320 c-1.2 -4 -7 -3 -7 1 c0 3 7 6 7 6 s7 -3 7 -6 c0 -4 -5.8 -5 -7 -1 Z"/><path d="M512 320 c-1.2 -4 -7 -3 -7 1 c0 3 7 6 7 6 s7 -3 7 -6 c0 -4 -5.8 -5 -7 -1 Z"/></g>
  <!-- kitty plush tucked onto the quilt -->
  <g><path d="M536 292 L540 270 L556 285 Z M580 292 L576 270 L560 285 Z" fill="#fffafc" stroke="#5a2f4a" stroke-width="3.4" stroke-linejoin="round"/><ellipse cx="558" cy="304" rx="26" ry="21" fill="#fffafc" stroke="#5a2f4a" stroke-width="3.4"/><ellipse cx="549" cy="303" rx="3.2" ry="4.2" fill="#3b2a3c"/><ellipse cx="567" cy="303" rx="3.2" ry="4.2" fill="#3b2a3c"/><ellipse cx="558" cy="310" rx="4.2" ry="2.8" fill="#ffe680"/><path d="M532 308 h9 M532 314 h9 M575 308 h9 M575 314 h9" stroke="#5a2f4a" stroke-width="2" stroke-linecap="round"/><path d="M578 278 C570 268 560 272 563 279 C560 286 570 290 578 278 Z M581 278 C589 268 599 272 596 279 C599 286 589 290 581 278 Z" fill="#ff3d6e"/><circle cx="579.5" cy="278" r="4.2" fill="#ff5f8f"/><ellipse cx="546" cy="322" rx="7" ry="5" fill="#fffafc" stroke="#5a2f4a" stroke-width="2.6"/><ellipse cx="570" cy="322" rx="7" ry="5" fill="#fffafc" stroke="#5a2f4a" stroke-width="2.6"/></g>

  <!-- bedside table with a butter lamp and pastel books -->
  <ellipse cx="644" cy="420" rx="40" ry="8" fill="rgba(90,47,74,.2)"/>
  <rect x="622" y="362" width="46" height="52" rx="7" fill="#ff8fbd"/>
  <rect x="628" y="368" width="34" height="16" rx="5" fill="#ffb3d1"/>
  <rect x="628" y="388" width="34" height="20" rx="5" fill="#ffb3d1"/>
  <circle cx="645" cy="376" r="3" fill="#fff7fb"/>
  <circle cx="645" cy="398" r="3" fill="#fff7fb"/>
  <path d="M628 414 l-3 8 M662 414 l3 8" fill="none" stroke="#ff5fa2" stroke-width="5" stroke-linecap="round"/>
  <rect x="616" y="356" width="58" height="8" rx="4" fill="#fff7fb"/>
  <ellipse cx="650" cy="316" rx="28" ry="20" fill="#ffe680" opacity=".4"/>
  <ellipse cx="650" cy="354" rx="11" ry="4" fill="#ff6fa5"/>
  <path d="M650 354 V324" fill="none" stroke="#ff6fa5" stroke-width="4"/>
  <path d="M634 324 L666 324 L659 298 L641 298 Z" fill="#ffe680" stroke="#f2c94c" stroke-width="2.5" stroke-linejoin="round"/>
  <rect x="618" y="350" width="24" height="6" rx="3" fill="#ff8fbd"/>
  <rect x="616" y="344" width="22" height="6" rx="3" fill="#b8efd9"/>
  <rect x="621" y="338" width="18" height="6" rx="3" fill="#cdb4f6"/>`;
}

function bathroomRoom() {
  return `<rect width="800" height="190" fill="url(#bath-wall)"/>
  <ellipse cx="420" cy="90" rx="320" ry="120" fill="#ffffff" opacity=".45"/>
  <rect y="190" width="800" height="132" fill="url(#bath-walltiles)"/>
  <rect y="182" width="800" height="10" fill="#ff8fbd"/>
  <path d="M0 182 H800" fill="none" stroke="#ff5fa2" stroke-width="4" stroke-dasharray="3 17" stroke-linecap="round"/>

  <!-- pink-and-white checker floor -->
  <rect y="322" width="800" height="138" fill="url(#bath-floor)"/>
  <rect y="322" width="800" height="5" fill="#d63f7e" opacity=".4"/>

  <!-- round mirror with a bow over the washstand -->
  <g><path d="M156 68 C138 48 120 56 125 68 C120 80 138 88 156 68 Z M162 68 C180 48 198 56 193 68 C198 80 180 88 162 68 Z" fill="#ff3d6e" stroke="#5a2f4a" stroke-width="3.5" stroke-linejoin="round"/><circle cx="159" cy="68" r="8" fill="#ff5f8f" stroke="#5a2f4a" stroke-width="3.5"/><circle cx="138" cy="66" r="2.4" fill="#ffd1e3"/><circle cx="180" cy="66" r="2.4" fill="#ffd1e3"/></g>
  <circle cx="176" cy="112" r="46" fill="#ff8fbd"/>
  <circle cx="176" cy="112" r="38" fill="url(#bath-mirror)"/>
  <path d="M152 108 q10 -20 34 -24 M160 124 q6 -8 14 -10" fill="none" stroke="#fff7fb" stroke-width="5" stroke-linecap="round" opacity=".85"/>
  <circle cx="176" cy="164" r="5" fill="#fff7fb"/>

  <!-- towel rail -->
  <path d="M258 132 H326" fill="none" stroke="#ff8fbd" stroke-width="6" stroke-linecap="round"/>
  <rect x="264" y="134" width="24" height="76" rx="7" fill="#fff7fb"/>
  <path d="M264 190 H288 M264 199 H288" fill="none" stroke="#ff6fa5" stroke-width="4"/>
  <rect x="292" y="134" width="24" height="60" rx="7" fill="#ff8fbd"/>
  <path d="M292 180 H316" fill="none" stroke="#fff7fb" stroke-width="4"/>

  <!-- washstand with a vessel basin -->
  <ellipse cx="176" cy="374" rx="80" ry="9" fill="rgba(90,47,74,.2)"/>
  <rect x="112" y="228" width="128" height="118" rx="10" fill="#ff6fa5"/>
  <rect x="120" y="238" width="54" height="96" rx="8" fill="#ff8fbd"/>
  <rect x="178" y="238" width="54" height="96" rx="8" fill="#ff8fbd"/>
  <circle cx="166" cy="290" r="4" fill="#fff7fb"/>
  <circle cx="186" cy="290" r="4" fill="#fff7fb"/>
  <path d="M137 262 c-1 -4 -6.6 -2.8 -6.6 1.2 c0 2.8 6.6 5.2 6.6 5.2 s6.6 -2.4 6.6 -5.2 c0 -4 -5.6 -5.2 -6.6 -1.2 Z M209 262 c-1 -4 -6.6 -2.8 -6.6 1.2 c0 2.8 6.6 5.2 6.6 5.2 s6.6 -2.4 6.6 -5.2 c0 -4 -5.6 -5.2 -6.6 -1.2 Z" fill="#ffd1e3"/>
  <rect x="112" y="336" width="128" height="12" rx="4" fill="#e8609a"/>
  <rect x="102" y="210" width="148" height="20" rx="8" fill="#fff7fb"/>
  <path d="M114 220 q14 -6 28 0 t30 0 M160 225 q14 -5 28 0 t28 0 M204 218 q10 -5 20 0 t18 0" fill="none" stroke="#ffd1e3" stroke-width="2.5"/>
  <ellipse cx="176" cy="194" rx="36" ry="9" fill="#fff7fb"/>
  <path d="M140 194 h72 l-9 18 h-54 z" fill="#fff7fb"/>
  <ellipse cx="176" cy="194" rx="27" ry="5.5" fill="#ffd1e3"/>
  <path d="M214 210 V182 q0 -10 10 -10 q10 0 10 10 v6" fill="none" stroke="#ff8fbd" stroke-width="6" stroke-linecap="round"/>
  <rect x="122" y="198" width="14" height="12" rx="5" fill="#b8efd9"/>
  <rect x="126" y="189" width="6" height="10" rx="2" fill="#ff6fa5"/>

  <!-- candy-pink bathtub overflowing with bubbles -->
  <ellipse cx="445" cy="420" rx="130" ry="12" fill="rgba(90,47,74,.2)"/>
  <path d="M364 406 v10 M526 406 v10" fill="none" stroke="#ffd166" stroke-width="12" stroke-linecap="round"/>
  <path d="M330 342 H560 V350 q0 58 -58 58 H388 q-58 0 -58 -58 Z" fill="url(#bath-tub)"/>
  <path d="M332 378 H558" fill="none" stroke="#fff7fb" stroke-width="6" opacity=".95"/>
  <g fill="#ff6fa5"><path d="M352 394 c-1.2 -4.4 -7.4 -3.2 -7.4 1.4 c0 3.2 7.4 5.8 7.4 5.8 s7.4 -2.6 7.4 -5.8 c0 -4.6 -6.2 -5.8 -7.4 -1.4 Z"/><path d="M433 398 c-1.2 -4.4 -7.4 -3.2 -7.4 1.4 c0 3.2 7.4 5.8 7.4 5.8 s7.4 -2.6 7.4 -5.8 c0 -4.6 -6.2 -5.8 -7.4 -1.4 Z"/><path d="M514 394 c-1.2 -4.4 -7.4 -3.2 -7.4 1.4 c0 3.2 7.4 5.8 7.4 5.8 s7.4 -2.6 7.4 -5.8 c0 -4.6 -6.2 -5.8 -7.4 -1.4 Z"/></g>
  <path d="M340 342 q4 -16 20 -18 M552 342 q-4 -16 -20 -18" fill="none" stroke="#ff5fa2" stroke-width="10" stroke-linecap="round"/>
  <g fill="#fffafc"><circle cx="356" cy="326" r="18"/><circle cx="384" cy="312" r="22"/><circle cx="418" cy="306" r="24"/><circle cx="454" cy="304" r="26"/><circle cx="490" cy="310" r="24"/><circle cx="522" cy="320" r="20"/><circle cx="540" cy="330" r="14"/><circle cx="340" cy="332" r="12"/><circle cx="436" cy="292" r="18"/><circle cx="472" cy="290" r="18"/></g>
  <g fill="#ffe3ef"><circle cx="386" cy="318" r="10"/><circle cx="426" cy="300" r="12"/><circle cx="464" cy="300" r="12"/><circle cx="500" cy="316" r="10"/><circle cx="360" cy="330" r="7"/><circle cx="524" cy="330" r="7"/></g>
  <g fill="#ffffff"><circle cx="380" cy="304" r="5"/><circle cx="420" cy="290" r="6"/><circle cx="458" cy="290" r="6"/><circle cx="494" cy="304" r="5"/><circle cx="352" cy="320" r="4"/><circle cx="518" cy="322" r="4"/></g>
  <rect x="322" y="334" width="246" height="16" rx="8" fill="#ff5fa2"/>
  <g fill="#ffd1e3" stroke="#fff7fb" stroke-width="2.5"><circle cx="372" cy="264" r="9"/><circle cx="408" cy="246" r="12"/><circle cx="446" cy="230" r="8"/><circle cx="482" cy="252" r="11"/><circle cx="518" cy="266" r="7"/><circle cx="546" cy="238" r="5"/><circle cx="336" cy="294" r="6"/><circle cx="558" cy="300" r="6"/></g>
  <!-- butter-yellow rubber duck -->
  <g><ellipse cx="544" cy="318" rx="17" ry="12" fill="#ffe680" stroke="#f2c94c" stroke-width="2.5"/><circle cx="538" cy="302" r="10" fill="#ffe680" stroke="#f2c94c" stroke-width="2.5"/><path d="M529 304 l-9 3 l9 3 z" fill="#ff9a5c"/><circle cx="535" cy="300" r="1.8" fill="#5a2f4a"/></g>

  <!-- hooded pink litter tray in the corner with a little scoop -->
  <ellipse cx="652" cy="440" rx="70" ry="9" fill="rgba(90,47,74,.22)"/>
  <path d="M598 404 q0 -50 54 -50 q54 0 54 50 z" fill="#ff8fbd"/>
  <path d="M604 386 q10 -22 30 -26" fill="none" stroke="#ffb3d1" stroke-width="5" stroke-linecap="round" opacity=".85"/>
  <path d="M652 362 c-1.4 -5 -8.4 -3.6 -8.4 1.6 c0 3.6 8.4 6.6 8.4 6.6 s8.4 -3 8.4 -6.6 c0 -5.2 -7 -6.6 -8.4 -1.6 Z" fill="#fff7fb"/>
  <path d="M588 400 h128 l-8 34 q-2 6 -8 6 h-96 q-6 0 -8 -6 z" fill="#ff5fa2"/>
  <path d="M624 402 q0 -28 28 -28 q28 0 28 28 z" fill="#8a3f66"/>
  <path d="M632 400 q8 -6 16 0 q8 6 16 0 q5 -4 10 -1 v3 h-42 z" fill="#ffeedd"/>
  <path d="M722 366 l12 34" fill="none" stroke="#ff5fa2" stroke-width="6" stroke-linecap="round"/>
  <path d="M726 396 l16 6 l-5 13 l-15 -6 z" fill="#ff8fbd"/>`;
}

/* Secret Room — the hidden band room in flat vector: deep plum walls, a glowing SECRET ROOM sign,
   Kuromi / My Melody bunting and posters, the black Kuromi guitar on its stand, the drum kit on a
   little riser, amps, a mirror ball, three party lights and the animal rug with Mochi and friends. */
function musicRoom() {
  return `
  <!-- back wall + floor -->
  <rect width="800" height="460" fill="url(#music-wall)"/>
  <rect y="318" width="800" height="142" fill="url(#music-floor)"/>
  <rect y="314" width="800" height="8" fill="#1d1330"/>
  <!-- party light beams -->
  <g opacity=".5">
    <path d="M150 46 L40 400 L250 400 Z" fill="#ff4f9a" opacity=".28"/>
    <path d="M400 40 L270 420 L540 420 Z" fill="#9a6bff" opacity=".24"/>
    <path d="M650 46 L560 400 L780 400 Z" fill="#35c8ff" opacity=".24"/>
  </g>
  <!-- truss + three coloured spot cans -->
  <rect x="60" y="30" width="680" height="10" rx="5" fill="#2a2238"/>
  <g>
    <rect x="132" y="38" width="36" height="26" rx="6" fill="#1c1628"/><circle cx="150" cy="64" r="11" fill="#ff7fb8"/>
    <rect x="382" y="38" width="36" height="26" rx="6" fill="#1c1628"/><circle cx="400" cy="64" r="11" fill="#b794f6"/>
    <rect x="632" y="38" width="36" height="26" rx="6" fill="#1c1628"/><circle cx="650" cy="64" r="11" fill="#8fe0ff"/>
  </g>
  <!-- neon RIN AND FRIENDS CONCERT sign -->
  <g>
    <rect x="262" y="72" width="276" height="74" rx="18" fill="#1b1029" stroke="#ff7fb8" stroke-width="4"/>
    <text x="400" y="100" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="23" letter-spacing="1" fill="#ffe3f0" stroke="#ff4f9a" stroke-width="1.1">RIN AND FRIENDS</text>
    <text x="400" y="130" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-weight="900" font-size="21" letter-spacing="4" fill="#fff0fa" stroke="#9a6bff" stroke-width="1">CONCERT</text>
    <path d="M291 114 c-1.4 -5.2 -8.4 -3.4 -8.4 1.8 c0 3.5 8.4 6.6 8.4 6.6 s8.4 -3.1 8.4 -6.6 c0 -5.2 -7 -7 -8.4 -1.8 Z" fill="#ff7fb8"/>
    <path d="M509 114 c-1.4 -5.2 -8.4 -3.4 -8.4 1.8 c0 3.5 8.4 6.6 8.4 6.6 s8.4 -3.1 8.4 -6.6 c0 -5.2 -7 -7 -8.4 -1.8 Z" fill="#ff7fb8"/>
  </g>
  <!-- Kuromi / My Melody bunting -->
  <path d="M40 96 Q 170 142 300 104" fill="none" stroke="#3a2c55" stroke-width="2.5"/>
  <g>
    <path d="M62 102 l12 34 l14 -28 z" fill="#2b2233"/><path d="M98 114 l13 33 l13 -28 z" fill="#ff6fa5"/><path d="M134 120 l14 31 l12 -29 z" fill="#fff5fa"/><path d="M170 120 l14 28 l11 -30 z" fill="#b794f6"/><path d="M204 116 l14 26 l11 -29 z" fill="#2b2233"/><path d="M239 110 l13 25 l12 -28 z" fill="#ffd1e3"/>
  </g>
  <path d="M500 104 Q 620 146 760 98" fill="none" stroke="#3a2c55" stroke-width="2.5"/>
  <g>
    <path d="M522 110 l12 30 l13 -27 z" fill="#ff9ccb"/><path d="M556 121 l13 30 l12 -28 z" fill="#fff5fa"/><path d="M590 126 l13 30 l12 -30 z" fill="#2b2233"/><path d="M624 124 l13 28 l12 -30 z" fill="#ffd1e3"/><path d="M658 118 l13 27 l12 -29 z" fill="#c9a0ff"/><path d="M692 110 l12 26 l13 -28 z" fill="#ff9ccb"/>
  </g>
  <!-- character posters on the right wall -->
  <g>
    <rect x="506" y="168" width="56" height="74" rx="4" fill="#241a33" stroke="#0f0a18" stroke-width="4"/>
    <path d="M518 196 l-8 -18 l16 8 z M550 196 l8 -18 l-16 8 z" fill="#16121f" stroke="#ff9ccb" stroke-width="2"/>
    <ellipse cx="534" cy="204" rx="17" ry="14" fill="#16121f" stroke="#ff9ccb" stroke-width="2"/><ellipse cx="534" cy="207" rx="11" ry="8" fill="#fff7fb"/>
    <circle cx="530" cy="206" r="1.8" fill="#1b1624"/><circle cx="538" cy="206" r="1.8" fill="#1b1624"/><path d="M528 216 h12 v-4 h-12 z" fill="#ff5fa2"/>
    <rect x="576" y="172" width="56" height="74" rx="4" fill="#ffd9ea" stroke="#e88ab6" stroke-width="4"/>
    <ellipse cx="604" cy="206" rx="17" ry="16" fill="#ff8fbd" stroke="#fff" stroke-width="2"/><ellipse cx="588" cy="194" rx="6" ry="12" fill="#ff8fbd" stroke="#fff" stroke-width="2" transform="rotate(-24 588 194)"/><ellipse cx="620" cy="194" rx="6" ry="12" fill="#ff8fbd" stroke="#fff" stroke-width="2" transform="rotate(24 620 194)"/>
    <ellipse cx="604" cy="210" rx="11" ry="9" fill="#fff7fb"/><circle cx="599" cy="209" r="1.8" fill="#1b1624"/><circle cx="609" cy="209" r="1.8" fill="#1b1624"/><ellipse cx="604" cy="215" rx="3" ry="2" fill="#ffd34d"/>
    <rect x="646" y="170" width="56" height="74" rx="4" fill="#ffe9f2" stroke="#f28ab4" stroke-width="4"/>
    <ellipse cx="674" cy="208" rx="17" ry="14" fill="#fff" stroke="#1b1624" stroke-width="2"/><ellipse cx="674" cy="212" rx="4" ry="3" fill="#ffd34d"/>
    <circle cx="667" cy="206" r="1.9" fill="#1b1624"/><circle cx="681" cy="206" r="1.9" fill="#1b1624"/>
    <path d="M674 196 l12 -8 v16 z M674 196 l-12 -8 v16 z" fill="#ff3d6e" stroke="#fff" stroke-width="1.5"/><circle cx="674" cy="196" r="3.4" fill="#fff"/>
  </g>
  <!-- mirror ball -->
  <line x1="404" y1="0" x2="404" y2="150" stroke="#463a5e" stroke-width="2"/>
  <circle cx="404" cy="168" r="19" fill="#cfd3ea" stroke="#8a86b8" stroke-width="2"/>
  <path d="M388 162 h32 M386 170 h36 M390 177 h28 M404 150 v36" stroke="#9a97c6" stroke-width="1.6" fill="none"/>
  <circle cx="398" cy="161" r="3" fill="#fff" opacity=".9"/>
  <!-- amp half-stack, left corner -->
  <g>
    <rect x="64" y="262" width="108" height="78" rx="6" fill="#17141f" stroke="#0b0910" stroke-width="3"/>
    <rect x="74" y="286" width="88" height="46" rx="4" fill="#2f2939"/>
    <path d="M74 292 h88 M74 298 h88 M74 304 h88 M74 310 h88 M74 316 h88 M74 322 h88 M74 328 h88" stroke="#453c58" stroke-width="1.4"/>
    <rect x="74" y="268" width="88" height="12" rx="3" fill="#cfc6b4"/><circle cx="86" cy="274" r="3" fill="#18161c"/><circle cx="98" cy="274" r="3" fill="#18161c"/><circle cx="110" cy="274" r="3" fill="#18161c"/>
    <rect x="64" y="214" width="108" height="50" rx="6" fill="#17141f" stroke="#0b0910" stroke-width="3"/>
    <rect x="74" y="232" width="88" height="26" rx="4" fill="#2f2939"/>
    <rect x="74" y="219" width="88" height="10" rx="3" fill="#cfc6b4"/><circle cx="86" cy="224" r="2.6" fill="#18161c"/><circle cx="98" cy="224" r="2.6" fill="#18161c"/>
  </g>
  <!-- the Kuromi guitar on its stand -->
  <g transform="translate(232 286) rotate(16)">
    <path d="M-6 36 L-46 24 M6 36 L46 24" stroke="#231f2c" stroke-width="6" stroke-linecap="round"/>
    <path d="M-18 6 C -34 2 -36 -22 -18 -30 C -30 -40 -22 -56 -10 -52 L -10 -40 L 10 -40 L 10 -52 C 22 -56 30 -40 18 -30 C 36 -22 34 2 18 6 Z" fill="#0e0d13" stroke="#2c2a3a" stroke-width="2"/>
    <ellipse cx="0" cy="-22" rx="17" ry="21" fill="#17161d" stroke="#34323f" stroke-width="1.5"/>
    <rect x="-4" y="-150" width="8" height="118" fill="#35261e"/><rect x="-5.5" y="-150" width="11" height="20" rx="3" fill="#0e0d13"/>
    <g fill="#d8dce6"><rect x="-5" y="-140" width="1.6" height="304" transform="rotate(0)" opacity="0"/><rect x="-4" y="-2" width="8" height="4" fill="#d8dce6"/><rect x="-4" y="-46" width="8" height="4" fill="#d8dce6"/><circle cx="-11" cy="-127" r="2.6"/><circle cx="-11" cy="-139" r="2.6"/><circle cx="11" cy="-127" r="2.6"/><circle cx="11" cy="-139" r="2.6"/></g>
    <g fill="#fff3e2"><rect x="-10" y="-34" width="20" height="6" rx="2"/><rect x="-10" y="-22" width="20" height="6" rx="2"/><rect x="-10" y="-10" width="20" height="6" rx="2"/></g>
    <circle cx="11" cy="0" r="3.4" fill="#fff8ee"/><circle cx="12" cy="-7" r="3.4" fill="#fff8ee"/><circle cx="8" cy="-13" r="3.4" fill="#fff8ee"/>
    <circle cx="0" cy="-24" r="7.5" fill="#ff7fb8"/><circle cx="-2.4" cy="-24.6" r="1.4" fill="#221a2c"/><circle cx="2.4" cy="-24.6" r="1.4" fill="#221a2c"/>
    <path d="M-10 -38 l-4 -8 l8 4 z M10 -38 l4 -8 l-8 4 z" fill="#221a2c" stroke="#ff9ccb" stroke-width="1.4"/>
  </g>
  <!-- riser with LED strip -->
  <rect x="262" y="356" width="228" height="34" rx="6" fill="#241a36" stroke="#17102a" stroke-width="3"/>
  <g><circle cx="280" cy="373" r="5" fill="#ff6fa5"/><circle cx="316" cy="373" r="5" fill="#b794f6"/><circle cx="352" cy="373" r="5" fill="#fff0a8"/><circle cx="388" cy="373" r="5" fill="#8fe0ff"/><circle cx="424" cy="373" r="5" fill="#ff6fa5"/><circle cx="460" cy="373" r="5" fill="#b794f6"/></g>
  <!-- the drum kit on the riser -->
  <g>
    <line x1="286" y1="352" x2="286" y2="268" stroke="#d8dce6" stroke-width="3"/><ellipse cx="286" cy="266" rx="24" ry="6" fill="#e9c15a"/><ellipse cx="286" cy="272" rx="24" ry="6" fill="#c99f3e"/>
    <line x1="470" y1="352" x2="470" y2="252" stroke="#d8dce6" stroke-width="3"/><ellipse cx="470" cy="250" rx="30" ry="7" fill="#e9c15a" transform="rotate(10 470 250)"/>
    <line x1="452" y1="352" x2="452" y2="268" stroke="#d8dce6" stroke-width="3"/><ellipse cx="452" cy="262" rx="22" ry="5.5" fill="#e9c15a"/><ellipse cx="452" cy="268" rx="22" ry="5.5" fill="#c99f3e"/>
    <rect x="316" y="316" width="86" height="42" rx="8" fill="#17141f" stroke="#0b0910" stroke-width="3"/>
    <circle cx="360" cy="320" r="40" fill="#17141f" stroke="#d8dce6" stroke-width="4"/>
    <circle cx="360" cy="320" r="34" fill="#ff9ccb"/>
    <circle cx="360" cy="320" r="34" fill="url(#music-kick)"/>
    <path d="M344 312 l-9 -20 l18 9 z M376 312 l9 -20 l-18 9 z" fill="#1c1624" stroke="#fff" stroke-width="2"/>
    <ellipse cx="360" cy="318" rx="20" ry="15" fill="#1c1624" stroke="#fff" stroke-width="2"/><ellipse cx="360" cy="322" rx="14" ry="10" fill="#fff7fb"/>
    <circle cx="355" cy="321" r="2.2" fill="#1c1624"/><circle cx="365" cy="321" r="2.2" fill="#1c1624"/><ellipse cx="360" cy="306" rx="4.6" ry="4.2" fill="#ff5fa2"/><rect x="355" y="308" width="10" height="5" rx="2" fill="#ff5fa2"/>
    <rect x="336" y="270" width="22" height="24" rx="4" fill="#17141f" stroke="#d8dce6" stroke-width="2"/><ellipse cx="347" cy="270" rx="11" ry="4" fill="#fff2e2"/>
    <rect x="362" y="266" width="24" height="26" rx="4" fill="#ff8fbd" stroke="#d8dce6" stroke-width="2"/><ellipse cx="374" cy="266" rx="12" ry="4" fill="#fff2e2"/>
    <rect x="408" y="338" width="46" height="20" rx="5" fill="#fff6fa" stroke="#d8dce6" stroke-width="2.5"/><ellipse cx="431" cy="338" rx="23" ry="5" fill="#fff2e2"/>
    <path d="M431 332 l-10 -8 v16 z M431 332 l10 -8 v16 z" fill="#ff8fbd"/><circle cx="431" cy="332" r="3" fill="#fff"/>
    <ellipse cx="300" cy="352" rx="15" ry="12" fill="#17141f" stroke="#d8dce6" stroke-width="2.5"/><ellipse cx="300" cy="352" rx="10.5" ry="8" fill="#ffb3d1"/><path d="M300 346 l3 -7 l4 6 z" fill="#ff8fbd"/>
    <!-- cymbal stands -->
    <line x1="300" y1="340" x2="300" y2="240" stroke="#d8dce6" stroke-width="3"/><ellipse cx="300" cy="238" rx="26" ry="6" fill="#e9c15a" transform="rotate(-10 300 238)"/>
  </g>
  <!-- the animal rug with Mochi and friends (Biscuit, Zippy, Peggy) -->
  <ellipse cx="640" cy="404" rx="108" ry="27" fill="#ff9ccb" stroke="#fff2f8" stroke-width="4"/>
  <ellipse cx="640" cy="404" rx="86" ry="19" fill="none" stroke="#ffd1e3" stroke-width="2.5" stroke-dasharray="6 6"/>
  <g>
    <!-- Biscuit the husky -->
    <ellipse cx="598" cy="400" rx="19" ry="13" fill="#8b8f9c"/><circle cx="580" cy="386" r="12" fill="#9a9eab"/><path d="M572 377 l2 -10 l6 8 z M588 377 l3 -10 l4 9 z" fill="#9a9eab"/><ellipse cx="581" cy="390" rx="7" ry="5" fill="#fff"/>
    <circle cx="578" cy="386" r="1.7" fill="#2b2b33"/><circle cx="584" cy="386" r="1.7" fill="#2b2b33"/><path d="M577 391 q4 3 8 0" fill="none" stroke="#2b2b33" stroke-width="1.4" stroke-linecap="round"/><path d="M617 398 q10 -8 12 -18" fill="none" stroke="#8b8f9c" stroke-width="5" stroke-linecap="round"/>
    <!-- Zippy the cheetah -->
    <ellipse cx="648" cy="404" rx="20" ry="12" fill="#f2c66a"/><circle cx="668" cy="390" r="11" fill="#f6cf7c"/>
    <g fill="#7a5326"><circle cx="642" cy="400" r="1.8"/><circle cx="650" cy="404" r="1.8"/><circle cx="655" cy="398" r="1.6"/><circle cx="644" cy="406" r="1.5"/><circle cx="664" cy="386" r="1.3"/><circle cx="671" cy="392" r="1.2"/></g>
    <circle cx="672" cy="389" r="1.5" fill="#2b2b33"/><circle cx="666" cy="389" r="1.5" fill="#2b2b33"/><path d="M627 402 q-10 -6 -14 -16" fill="none" stroke="#f2c66a" stroke-width="4.6" stroke-linecap="round"/><circle cx="613" cy="386" r="3.4" fill="#f2c66a"/>
    <!-- Peggy the calico -->
    <ellipse cx="684" cy="410" rx="16" ry="11" fill="#fff6ee"/><circle cx="694" cy="392" r="10" fill="#fff6ee"/>
    <path d="M685 390 q4 -9 9 0 z" fill="#f0a04b"/><path d="M686 398 q6 5 11 0 q-5 2 -11 0 z" fill="#6d5a52"/>
    <path d="M687 384 l1 -7 l5 6 z M693 384 l3 -7 l3 7 z" fill="#f0a04b"/><circle cx="691" cy="392" r="1.5" fill="#2b2b33"/><circle cx="697" cy="392" r="1.5" fill="#2b2b33"/><path d="M670 412 q-9 -4 -11 -14" fill="none" stroke="#f0a04b" stroke-width="4" stroke-linecap="round"/>
    <!-- Mochi -->
    <ellipse cx="640" cy="410" rx="17" ry="12" fill="#9a9eab"/><circle cx="634" cy="390" r="12" fill="#a8acb9"/><path d="M624 382 l2 -9 l6 7 z M638 382 l3 -9 l5 8 z" fill="#a8acb9"/>
    <circle cx="630" cy="390" r="2.2" fill="#6ef07a"/><circle cx="638" cy="390" r="2.2" fill="#6ef07a"/><ellipse cx="634" cy="394" rx="7" ry="4.4" fill="#c9ccd6"/><path d="M634 396 q0 3 -2 4 M634 396 q0 3 2 4" fill="none" stroke="#3b3b46" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M656 410 q12 -6 12 -20" fill="none" stroke="#9a9eab" stroke-width="5" stroke-linecap="round"/>
    <path d="M640 384 c-1.2 -4.4 -7 -3.2 -7 1.4 c0 3 7 5.6 7 5.6 s7 -2.6 7 -5.6 c0 -4.6 -5.8 -5.8 -7 -1.4 Z" fill="#ff6fa5" transform="translate(8 -22) scale(0.8)"/>
  </g>
  <!-- sparkles -->
  <g fill="#ffe9a8"><path d="M104 150 l3 8 l8 3 l-8 3 l-3 8 l-3 -8 l-8 -3 l8 -3 z"/><path d="M498 236 l2.4 6 l6 2.4 l-6 2.4 l-2.4 6 l-2.4 -6 l-6 -2.4 l6 -2.4 z"/><path d="M726 196 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 z"/></g>`;
}

/* Hotspot anchors for the 2D fallback (same actions as the 3D anchors; the bedroom's
   gaming corner is decorative here because 2D anchors are clickable action buttons). */
export const ROOM2D_ANCHORS = {
  living: [
    { action: 'window', label: 'Watch the world go by', icon: 'sun', x: 22, y: 26 },
    { action: 'cuddle', label: 'Sofa snuggles', icon: 'heart', x: 56, y: 75 },
  ],
  kitchen: [
    { action: 'feed', label: 'Serve dinner', icon: 'bowl', x: 44, y: 88 },
    { action: 'water', label: 'Fresh water', icon: 'drop', x: 56, y: 88 },
  ],
  bedroom: [
    { action: 'nap', label: 'Tuck in for a nap', icon: 'moon', x: 49, y: 68 },
    { action: 'story', label: 'Bedtime story', icon: 'cloud', x: 50, y: 89 },
    { action: 'gaming', label: "Rin's gaming corner", icon: 'sparkle', x: 80, y: 58 },
  ],
  bathroom: [
    { action: 'wash', label: 'Bubble bath for Mochi', icon: 'drop', x: 56, y: 67 },
    { action: 'scoop', label: 'Scoop the litter tray', icon: 'sponge', x: 81, y: 86 },
  ],
  park: [],
  music: [
    { action: 'band', label: 'Start the song', icon: 'music', x: 45, y: 56 },
    { action: 'pet', label: 'Pet Mochi & friends', icon: 'paw', x: 80, y: 86 },
  ],
};

const ROOM_DEFS = {
  living: `<defs>
    <linearGradient id="living-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9f3"/><stop offset="1" stop-color="#ffd1e3"/></linearGradient>
    <linearGradient id="living-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9cfe0"/><stop offset="1" stop-color="#efb2cc"/></linearGradient>
    <linearGradient id="living-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc7e0"/><stop offset=".6" stop-color="#ffe3ef"/><stop offset="1" stop-color="#fff0c9"/></linearGradient>
    <pattern id="living-scallop" width="40" height="24" patternUnits="userSpaceOnUse"><rect width="40" height="24" fill="#ff6fa5"/><path d="M0 24 A10 10 0 0 1 20 24 A10 10 0 0 1 40 24 Z" fill="#fff7fb"/><circle cx="20" cy="6" r="2.6" fill="#ffd1e3"/></pattern>
    <pattern id="living-dots" width="46" height="46" patternUnits="userSpaceOnUse"><circle cx="10" cy="10" r="2.6" fill="#ffb3d1"/><circle cx="33" cy="33" r="2.6" fill="#ffd1e3"/></pattern>
  </defs>`,
  kitchen: `<defs>
    <linearGradient id="kitchen-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3f8"/><stop offset="1" stop-color="#ffe0ee"/></linearGradient>
    <linearGradient id="kitchen-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd1e3"/><stop offset="1" stop-color="#ffb8d4"/></linearGradient>
    <linearGradient id="kitchen-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc7e0"/><stop offset=".65" stop-color="#ffe9f3"/><stop offset="1" stop-color="#fff2cf"/></linearGradient>
    <pattern id="kitchen-tile" width="34" height="28" patternUnits="userSpaceOnUse"><rect width="34" height="28" fill="#fff7fb"/><path d="M0 0 H34 V28" fill="none" stroke="#ffc4dd" stroke-width="2"/></pattern>
    <pattern id="kitchen-tiles" width="56" height="44" patternUnits="userSpaceOnUse"><rect width="56" height="44" fill="#fff7fb"/><rect x="28" width="28" height="22" fill="#ffb8d4"/><rect y="22" width="28" height="22" fill="#ffb8d4"/></pattern>
  </defs>`,
  bedroom: `<defs>
    <linearGradient id="bedroom-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9f3"/><stop offset="1" stop-color="#ffd6e6"/></linearGradient>
    <linearGradient id="bedroom-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c9dd"/><stop offset="1" stop-color="#eeb0ca"/></linearGradient>
    <linearGradient id="bedroom-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9a2f2"/><stop offset=".6" stop-color="#e3a7e6"/><stop offset="1" stop-color="#ffc7e0"/></linearGradient>
    <linearGradient id="bedroom-screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9c86ea"/><stop offset="1" stop-color="#ff8fbd"/></linearGradient>
    <pattern id="bedroom-dots" width="52" height="52" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="2.4" fill="#ffb3d1"/><circle cx="38" cy="38" r="2.4" fill="#ffe3ef"/></pattern>
  </defs>`,
  bathroom: `<defs>
    <linearGradient id="bath-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3f8"/><stop offset="1" stop-color="#ffe3ef"/></linearGradient>
    <linearGradient id="bath-mirror" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff7fb"/><stop offset="1" stop-color="#ffb3d1"/></linearGradient>
    <linearGradient id="bath-tub" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb3d1"/><stop offset="1" stop-color="#ff8fbd"/></linearGradient>
    <pattern id="bath-walltiles" width="48" height="48" patternUnits="userSpaceOnUse"><rect width="48" height="48" fill="#fff7fb"/><rect width="24" height="24" fill="#ffd1e3"/><rect x="24" y="24" width="24" height="24" fill="#ffd1e3"/></pattern>
    <pattern id="bath-floor" width="88" height="68" patternUnits="userSpaceOnUse"><rect width="88" height="68" fill="#fff7fb"/><rect width="44" height="34" fill="#ff9ecb"/><rect x="44" y="34" width="44" height="34" fill="#ff9ecb"/></pattern>
  </defs>`,
  park: '',
  music: `<defs>
    <linearGradient id="music-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#463368"/><stop offset="1" stop-color="#2c1f47"/></linearGradient>
    <linearGradient id="music-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#573a63"/><stop offset="1" stop-color="#3a2750"/></linearGradient>
    <radialGradient id="music-kick" cx=".42" cy=".38" r=".62"><stop offset="0" stop-color="#ffd1e3"/><stop offset=".7" stop-color="#ff8fbd"/><stop offset="1" stop-color="#e05a98"/></radialGradient>
    <pattern id="music-stars" width="64" height="64" patternUnits="userSpaceOnUse"><circle cx="14" cy="18" r="1.6" fill="#ffd678" opacity=".55"/><circle cx="46" cy="42" r="1.4" fill="#ff8fbd" opacity=".5"/><circle cx="38" cy="10" r="1.1" fill="#c9a0ff" opacity=".6"/></pattern>
  </defs>`,
};

const ROOM_BODY = {
  living: livingRoom,
  kitchen: kitchenRoom,
  bedroom: bedroomRoom,
  bathroom: bathroomRoom,
  park: parkRoom,
  music: musicRoom,
};

/* Full-bleed 800 x 460 backdrop for a room id; unknown ids fall back to the living room. */
export function roomBackdropSvg(room) {
  const id = ROOM_IDS.includes(room) ? room : 'living';
  return `<svg class="room2d-svg" viewBox="0 0 800 460" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Rin's Cozy Flat — the ${id} room"><title>Rin's Cozy Flat — the ${id} room</title>${ROOM_DEFS[id]}${ROOM_BODY[id]()}</svg>`;
}
