/* =========================================================
   Rin's Cozy Flat — game data: rooms, pantry, toys, furniture,
   Mochi's looks, Rin's looks, moments and voice lines.
   ========================================================= */

/* The kitty's name. He is always Mochi. */
export const CAT_NAME = 'Mochi';

export const ROOMS = {
  living: {
    id: 'living',
    name: 'Living room',
    short: 'Living',
    tagline: 'Blush sofa, bow wall and kitty plushies',
    blurb: 'A plush blush-pink sofa buried in cushions and kitty plushies, a pastel bow wall, a pink blossom tree and a big window with a padded perch for watching the clouds drift by.',
    danai: [
      'This flat was love at first sight. Mochi claimed the window perch on day one.',
      'The blush sofa is technically mine. Mochi disagrees, loudly, and brings a plushie.',
      'I water the blossom tree every morning and fluff the plushies twice. Mochi leaves paw prints on purpose.',
    ],
  },
  kitchen: {
    id: 'kitchen',
    name: 'Kitchen',
    short: 'Kitchen',
    tagline: 'Candy-pink tiles, cupcakes and dinner opinions',
    blurb: 'A candy-pink tiled kitchen with cupcakes under a glass dome, strawberries on the windowsill, two bowls on their heart mat and a kitty who is definitely not hungry.',
    danai: [
      'The vet says fresh water every day. Mochi says the bowl is a personal insult.',
      'I bake for one girl and one very picky kitty. Guess who gets the better treats.',
      'Shh. I hid the kitty cookies in the pink jar. Actually, I hid them in the cupboard.',
    ],
  },
  bedroom: {
    id: 'bedroom',
    name: 'Bedroom',
    short: 'Bedroom',
    tagline: 'Rin\'s gaming corner, plushies and big cozy naps',
    blurb: 'A pink-and-white bed with a scalloped headboard, heart fairy lights, a shelf of kitty plushies, Rin\'s gaming corner with her PC and pink chair, and a little wardrobe for dress-up.',
    danai: [
      'I drew those pictures on the wall myself. Mochi pretends not to be flattered.',
      'My gaming corner is right there: PC, pink chair, headphones. Mochi hops up on the desk to watch.',
      'A warm lamp, a bedtime story and a purring cat. That is the whole evening plan.',
    ],
  },
  bathroom: {
    id: 'bathroom',
    name: 'Bathroom',
    short: 'Bath',
    tagline: 'Bubblegum tiles, bubbles and one soggy, offended kitty',
    blurb: 'A bubblegum-pink tiled bathroom with a heart-shaped tub overflowing with bubbles, a pastel washstand, fluffy towels on a ladder rail and a wicker basket of freshly aired linen. Washing Mochi here keeps his coat snowy-soft and his dignity only slightly hurt.',
    danai: [
      'Washing Mochi takes two fluffy towels, warm water and a great deal of negotiation.',
      'I scrub these bubblegum tiles every week. They are pink so the bubbles never show.',
      'He sulks for ten minutes after a bath, then falls asleep in the warm towel. Every single time.',
    ],
  },
  park: {
    id: 'park',
    name: 'Maplewood Park',
    short: 'Park',
    tagline: 'Sunny grass, a duck pond and whoever is out for a walk today',
    blurb: 'A sunny little park around the corner: soft grass, a winding path, blossom trees, a duck pond, a bench and Mochi trotting along on his harness. Whoever you meet today is a roll of the dice.',
    danai: [
      'Maplewood Park in the daytime is the best. Mochi walks the path like he owns it.',
      'I bring Mochi here to meet the neighbours. Everyone has an animal and a story.',
      'If you chat with someone on a few different days you become friends — then you can invite them home!',
    ],
  },
  music: {
    id: 'music',
    name: 'Rin and Friends Concert',
    short: 'Rin & Friends',
    tagline: 'Rin and friends live in concert: a Kuromi guitar, a full drum kit, dancing and party lights under a night sky',
    blurb: 'Behind the pink door is a room that isn\u2019t on any floor plan: deep plum walls, Kuromi and My Melody bunting, a black Strat with Kuromi stickers on its stand, a whole drum kit in Kuromi and My Melody colours, amps, a disco ball \u2014 and a big pink START button. Press it and Rin plays guitar, Danny drums, Noya dances out front and the animals bop along on the side.',
    danai: [
      'I found this room by accident. Danny took one look at the drum kit and hasn\u2019t left.',
      'The black guitar with the Kuromi stickers is my favourite thing in the flat. Don\u2019t tell the sofa.',
      'When the lights start spinning, Noya dances, the animals bop on the side, and Mochi judges everyone\u2019s timing.',
    ],
  },
};

export const ROOM_ORDER = ['living', 'kitchen', 'bedroom', 'bathroom', 'music'];

/* ---------- Needs ---------- */

export const NEEDS = [
  { key: 'hunger', label: 'Hunger', icon: 'bowl', room: 'kitchen', low: 'Hungry', empty: 'Bowl is empty' },
  { key: 'water', label: 'Water', icon: 'drop', room: 'kitchen', low: 'Thirsty', empty: 'Needs a drink' },
  { key: 'joy', label: 'Play & joy', icon: 'feather', room: 'living', low: 'Bored', empty: 'Needs playtime' },
  { key: 'energy', label: 'Energy', icon: 'moon', room: 'bedroom', low: 'Sleepy', empty: 'Ready for a nap' },
  { key: 'coat', label: 'Coat', icon: 'brush', room: 'bedroom', low: 'A bit scruffy', empty: 'Needs a brush' },
  { key: 'clean', label: 'Cleanliness', icon: 'drop', room: 'bathroom', low: 'A bit dusty', empty: 'Needs a wash' },
  { key: 'litter', label: 'Litter tray', icon: 'sponge', room: 'bathroom', low: 'Getting smelly', empty: 'Needs scooping' },
];

/* ---------- Food ---------- */

export const FOODS = [
  { id: 'kibble', name: 'Kitty crunch', price: 0, hunger: 26, water: 0, joy: 2, note: 'Crunchy, dependable, kitty-approved.', tone: 'food', effect: ['+26 hunger'] },
  { id: 'salmon', name: 'Salmon mousse cup', price: 34, hunger: 38, water: 0, joy: 6, note: 'Whipped soft and pink, and gone in about four seconds.', tone: 'food', effect: ['+38 hunger', '+6 joy'] },
  { id: 'broth', name: 'Cozy chicken soup', price: 52, hunger: 32, water: 14, joy: 5, note: 'Warm, slurpable and sneaks in a little water.', tone: 'food', effect: ['+32 hunger', '+14 water'] },
  { id: 'tuna', name: 'Tuna flake cup', price: 70, hunger: 46, water: 2, joy: 9, note: 'The pop of the little cup opening is a household event.', tone: 'food', effect: ['+46 hunger', '+9 joy'] },
  { id: 'medley', name: 'Berry patch bowl', price: 92, hunger: 50, water: 6, joy: 11, note: 'A colourful bowl of cat-safe greens and berries with a little gravy.', tone: 'food', effect: ['+50 hunger', '+11 joy'] },
  { id: 'roast', name: 'Sunday roast bowl', price: 130, hunger: 62, water: 4, joy: 17, note: 'A tiny roast dinner for a very good kitty. Reserved for best days.', tone: 'food', effect: ['+62 hunger', '+17 joy'] },
];

/* ---------- Toys ---------- */

export const TOYS = [
  { id: 'feather', name: 'Pink feather wand', price: 0, joyMul: 1, coinBonus: 0, note: 'A fluttering wand with a fluffy pink feather. Classic for a reason.', tone: 'toy', effect: ['Starting toy'] },
  { id: 'paper', name: 'Crinkle paper ball', price: 22, joyMul: 1.12, coinBonus: 0, note: 'Costs almost nothing. Somehow better than the expensive things.', tone: 'toy', effect: ['+12% play joy'] },
  { id: 'mouse', name: 'Cupcake catnip mouse', price: 46, joyMul: 1.26, coinBonus: 1, note: 'Squishy, jingly, shaped like a cupcake and suspiciously good-smelling.', tone: 'toy', effect: ['+26% play joy', '+1 coin per round'] },
  { id: 'laser', name: 'Rainbow laser dot', price: 68, joyMul: 1.42, coinBonus: 1, note: 'A tiny sparkling dot with a big personality. Always end on a catch.', tone: 'toy', effect: ['+42% play joy', '+1 coin per round'] },
  { id: 'banana', name: 'Catnip banana', price: 92, joyMul: 1.56, coinBonus: 2, note: 'A yellow crescent of chaos. Kick, bite, repeat.', tone: 'toy', effect: ['+56% play joy', '+2 coins per round'] },
  { id: 'puzzle', name: 'Heart treat puzzle box', price: 118, joyMul: 1.72, coinBonus: 2, note: 'Paws and brains required. The kitty has both, when it suits.', tone: 'toy', effect: ['+72% play joy', '+2 coins per round'] },
  { id: 'bubbles', name: 'Bubblegum bubbles', price: 140, joyMul: 1.9, coinBonus: 3, note: 'Floating, wobbly, poppable, pastel-pink. Mochi goes wild for them.', tone: 'toy', effect: ['+90% play joy', '+3 coins per round'] },
];

/* ---------- Furniture ---------- */

export const FURNITURE = [
  {
    id: 'perch', name: 'Bow window perch', price: 42, room: 'living', tone: 'furniture',
    note: 'A padded pink balcony on the sill with a tiny bow. The best seat for watching clouds and judging the street.',
    effect: ['Needs drift 8% slower'], fx: { slowDecay: 0.08 },
  },
  {
    id: 'cat-tree', name: 'Pink dream cat tree', price: 62, room: 'living', tone: 'furniture',
    note: 'Three pastel platforms, a heart-shaped cubby and one dangling pom-pom of destiny.',
    effect: ['+15% joy from play'], fx: { playBonus: 0.15 },
  },
  {
    id: 'vinyl', name: 'Pastel record player', price: 70, room: 'living', tone: 'furniture',
    note: 'Rin plays cute pop records while tidying. The whole flat wiggles along.',
    effect: ['Needs drift 10% slower'], fx: { slowDecay: 0.10 },
  },
  {
    id: 'fiddle', name: 'Pink blossom plant', price: 48, room: 'living', tone: 'furniture',
    note: 'A big, blossom-covered roommate in a pink pot. Rin checked: it is cat-safe, and also very photogenic.',
    effect: ['Photos earn +2 coins'], fx: { photoBonus: 2 },
  },
  {
    id: 'kitty-plush', name: 'Kitty plushie pile', price: 40, room: 'living', tone: 'furniture',
    note: 'A cuddly heap of white bow-wearing kitty plushies in the corner of the sofa. Mochi pretends not to love them.',
    effect: ['Needs drift 6% slower'], fx: { slowDecay: 0.06 },
  },
  {
    id: 'treat-jar', name: 'Kitty cookie jar', price: 38, room: 'kitchen', tone: 'furniture',
    note: 'Little heart-shaped kitty cookies in a glass jar with a bow on the lid. The rustle is unmistakable.',
    effect: ['Treats give +8 joy'], fx: { treatBonus: 8 },
  },
  {
    id: 'fountain', name: 'Bubblegum water fountain', price: 56, room: 'kitchen', tone: 'furniture',
    note: 'A pastel-pink fountain with a gentle burble. Running water is irresistible: the kitty drinks more and Rin worries less.',
    effect: ['Water refills +30% hydration'], fx: { waterBonus: 0.30 },
  },
  {
    id: 'feeder', name: 'Heart auto-feeder', price: 74, room: 'kitchen', tone: 'furniture',
    note: 'A gentle top-up between meals. A crunchy snack drops at breakfast and dinner like a little gift.',
    effect: ['+10% from meals', 'Hunger drifts 5% slower'], fx: { feedBonus: 0.10, slowDecay: 0.05 },
  },
  {
    id: 'herbs', name: 'Windowsill strawberry pots', price: 46, room: 'kitchen', tone: 'furniture',
    note: 'A row of strawberry pots with little pink flowers, plus a pot of cat grass. Fresh garnish, happy kitty.',
    effect: ['Every meal earns +1 coin'], fx: { mealCoins: 1 },
  },
  {
    id: 'moon-lamp', name: 'Starry night light', price: 36, room: 'bedroom', tone: 'furniture',
    note: 'A warm little star projector beside the bed. Naps feel deeper and sweeter.',
    effect: ['Naps restore +15% energy'], fx: { napBonus: 0.15 },
  },
  {
    id: 'fairy', name: 'Heart fairy lights', price: 44, room: 'bedroom', tone: 'furniture',
    note: 'A loop of tiny glowing hearts above the bed. Instant soft-evening mood.',
    effect: ['Needs drift 8% slower'], fx: { slowDecay: 0.08 },
  },
  {
    id: 'cloud-bed', name: 'Cloud dream daybed', price: 64, room: 'bedroom', tone: 'furniture',
    note: 'A plump pink-and-white daybed with a cloud-soft bolster and a dangling lucky bow. Naps happen up here now.',
    effect: ['Naps restore +35% energy', 'Needs drift 5% slower'], fx: { napBonus: 0.35, slowDecay: 0.05 },
  },
  {
    id: 'nook', name: 'Cozy corner chair', price: 68, room: 'bedroom', tone: 'furniture',
    note: 'Rin curls up here with her headphones; Mochi supervises. Bond and playtime both feel richer.',
    effect: ['+10% bond from care', '+10% joy from play'], fx: { xpBonus: 0.10, playBonus: 0.10 },
  },
  {
    id: 'bath-sponge', name: 'Bubble bath sponge basket', price: 36, room: 'bathroom', tone: 'furniture',
    note: 'A pink basket of fluffy pastel sponges. Somehow Mochi minds bath time a lot less with these.',
    effect: ['Washing gives +8 joy'], fx: { washJoy: 8 },
  },
  {
    id: 'hamam-towels', name: 'Fluffy towel ladder', price: 42, room: 'bathroom', tone: 'furniture',
    note: 'Cloud-soft pink and white towels airing on a little ladder. Warm, fluffy and very cozy.',
    effect: ['Washing gives +8 joy', 'Needs drift 5% slower'], fx: { washJoy: 8, slowDecay: 0.05 },
  },
  {
    id: 'bath-shelf', name: 'Strawberry soap shelf', price: 50, room: 'bathroom', tone: 'furniture',
    note: 'Pastel bottles of strawberry soap and rosewater bubbles on a white shelf. Bath time earns extra coins.',
    effect: ['Washing earns +3 coins'], fx: { washCoins: 3 },
  },
  {
    id: 'wear-bandana', name: 'Pink gingham bandana', price: 22, tone: 'wear', catWear: true,
    note: 'A little pink gingham bandana for Mochi, tied at the back of his neck. One click and he is dressed.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-bowtie', name: 'Red kitty bow tie', price: 26, tone: 'wear', catWear: true,
    note: 'A smart cherry-red bow tie on a white collar. For kitties who take dinner very seriously.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-flower', name: 'Cherry blossom collar', price: 34, tone: 'wear', catWear: true,
    note: 'A collar threaded with soft pink cherry blossoms. Very spring, very sweet.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-sailor', name: 'Pastel sailor cap', price: 38, tone: 'wear', catWear: true,
    note: 'A jaunty white sailor cap with a pastel-pink brim. Mochi will pretend he does not like it.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-sweater', name: 'Pink knitted jumper', price: 46, tone: 'wear', catWear: true,
    note: 'A cosy pink-and-cream knit that wraps round his middle on breezy evenings.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-party', name: 'Cupcake party hat', price: 20, tone: 'wear', catWear: true,
    note: 'A stripy pink cone hat with a pom-pom on top. Strictly for birthdays and good catch days.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-bell', name: 'Bell collar', price: 16, tone: 'wear', catWear: true,
    note: 'A slim pink collar with a shiny golden bell. You will always hear him coming down the corridor.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-scarf', name: 'Pastel winter scarf', price: 28, tone: 'wear', catWear: true,
    note: 'A long knitted scarf in pastel pink and cream, wound twice round his neck with a tail down his chest.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-glasses', name: 'Heart glasses', price: 30, tone: 'wear', catWear: true,
    note: 'Tiny pink heart-shaped spectacles that make him look like a very earnest little professor.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-crown', name: 'Princess tiara', price: 40, tone: 'wear', catWear: true,
    note: 'A sparkly little tiara for the undisputed ruler of the flat.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-bee', name: 'Bumblebee costume', price: 44, tone: 'wear', catWear: true,
    note: 'Butter-yellow and chocolate stripes, see-through wings, bobbing antennae and the tiniest stinger.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-berry', name: 'Strawberry beret', price: 36, tone: 'wear', catWear: true,
    note: 'A berry-red beret scattered with golden seeds and topped with a crown of little green leaves.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-nightcap', name: 'Starry nightcap', price: 32, tone: 'wear', catWear: true,
    note: 'A lilac sleeping cap that flops back behind his ears, trimmed in cream fluff with a pom-pom and golden stars.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
  {
    id: 'wear-daisy', name: 'Daisy crown', price: 42, tone: 'wear', catWear: true,
    note: 'A ring of seven hand-made daisies with sunny centres and tiny leaves. Mochi, king of the meadow.',
    effect: ['Dress-up outfit', 'Wear it from the wardrobe'],
  },
];

/* ---------- outfits Mochi can wear (bought in the market, put on at the wardrobe) ---------- */

export const CAT_WEAR = [
  { id: 'none', name: 'Everyday coat' },
  { id: 'wear-bandana', name: 'Pink gingham bandana' },
  { id: 'wear-bowtie', name: 'Red kitty bow tie' },
  { id: 'wear-flower', name: 'Cherry blossom collar' },
  { id: 'wear-sailor', name: 'Pastel sailor cap' },
  { id: 'wear-sweater', name: 'Pink knitted jumper' },
  { id: 'wear-party', name: 'Cupcake party hat' },
  { id: 'wear-bell', name: 'Bell collar' },
  { id: 'wear-scarf', name: 'Pastel winter scarf' },
  { id: 'wear-glasses', name: 'Heart glasses' },
  { id: 'wear-crown', name: 'Princess tiara' },
  { id: 'wear-bee', name: 'Bumblebee costume' },
  { id: 'wear-berry', name: 'Strawberry beret' },
  { id: 'wear-nightcap', name: 'Starry nightcap' },
  { id: 'wear-daisy', name: 'Daisy crown' },
];

/* ---------- Mochi's look (fur, eyes and nose, chosen at Rin's wardrobe) ----------
   `CAT_FUR` holds the full palette for both the 3D cat (scene3d.js) and the SVG cat (art.js)
   so the wardrobe preview, the bubble bath and the room always match. 'grey' is Mochi's
   own everyday coat: soft silver-blue grey with bright green eyes and a rose nose. */
export const CAT_LOOKS = {
  fur: [
    { id: 'grey', name: 'Mochi grey', swatch: '#99a3b3', swatch2: '#cfd6e2' },
    { id: 'snow', name: 'Snow cream', swatch: '#e6e1d6', swatch2: '#f7f4ee' },
    { id: 'seamist', name: 'Misty blue-grey', swatch: '#96a9ab', swatch2: '#cfdedd' },
    { id: 'charcoal', name: 'Charcoal', swatch: '#605c66', swatch2: '#8d8794' },
    { id: 'cinnamon', name: 'Cinnamon', swatch: '#b87c45', swatch2: '#d9a878' },
    { id: 'honey', name: 'Honey ginger', swatch: '#d6934a', swatch2: '#f0c690' },
    { id: 'midnight', name: 'Midnight tuxedo', swatch: '#33303a', swatch2: '#f6f2ec' },
  ],
  eyes: [
    { id: 'green', name: 'Bright green', swatch: '#5fd08d' },
    { id: 'jade', name: 'Emerald', swatch: '#46a56e' },
    { id: 'sea', name: 'Sky blue', swatch: '#5ba8da' },
    { id: 'amber', name: 'Amber gold', swatch: '#e2a232' },
    { id: 'copper', name: 'Copper', swatch: '#cf6a2c' },
  ],
  nose: [
    { id: 'rose', name: 'Rose pink', swatch: '#e88f9a' },
    { id: 'terracotta', name: 'Peach', swatch: '#e8a184' },
    { id: 'charcoal', name: 'Charcoal', swatch: '#4a4a52' },
  ],
};
export const CAT_DEFAULT_LOOK = { fur: 'grey', eyes: 'green', nose: 'rose' };

export const CAT_FUR = {
  grey: {
    body: '#99a3b3', head: '#a7b1c0', paw: '#7e899c', dark: '#3f4b5e', earBack: '#6f7c91', earIn: '#f0b9c8', earTuft: '#d7dde7',
    chest: '#d7dde7', muzzle: '#dfe4ec', chin: '#f7f9fc', stripe: '#66738a', farStripe: '#6c7990', cheekLine: '#4d5a70',
    eyePatch: '#b6c1d0', whisker: '#f8fbff',
    coat: { base: '#99a3b3', flank: 'rgba(168,180,198,.22)', belly: 'rgba(214,222,234,.58)', spine: 'rgba(62,76,98,.44)', tickDark: '42,54,74', tickLight: '220,228,240', stripe: '48,60,82' },
  },
  cinnamon: {
    body: '#b87c45', head: '#c58c52', paw: '#94592b', dark: '#45260f', earBack: '#7a4a22', earIn: '#e3a18d', earTuft: '#f0d9bd',
    chest: '#d9a878', muzzle: '#e3bb8e', chin: '#fbf7ef', stripe: '#5d3618', farStripe: '#5c3927', cheekLine: '#45260f',
    eyePatch: '#c99365', whisker: '#fff8ea',
    coat: { base: '#b87c45', flank: 'rgba(190,130,78,.20)', belly: 'rgba(224,172,114,.58)', spine: 'rgba(92,54,26,.42)', tickDark: '58,34,16', tickLight: '238,200,146', stripe: '46,26,12' },
  },
  honey: {
    body: '#d6934a', head: '#e0a258', paw: '#b06e2c', dark: '#6b3a12', earBack: '#a15f26', earIn: '#f0b19b', earTuft: '#f7e2c4',
    chest: '#f0c690', muzzle: '#f2cc9c', chin: '#fdf8ef', stripe: '#8a4a1c', farStripe: '#8a4a1c', cheekLine: '#6b3a12',
    eyePatch: '#e8b070', whisker: '#fffaf0',
    coat: { base: '#d6934a', flank: 'rgba(214,150,82,.22)', belly: 'rgba(244,202,146,.60)', spine: 'rgba(120,66,22,.44)', tickDark: '100,54,16', tickLight: '252,218,160', stripe: '92,48,16' },
  },
  charcoal: {
    body: '#605c66', head: '#6f6a76', paw: '#45414c', dark: '#1f1c24', earBack: '#3c3942', earIn: '#c99aa6', earTuft: '#d9d4de',
    chest: '#8d8794', muzzle: '#a09aa6', chin: '#f4f1ee', stripe: '#2c2932', farStripe: '#2e2b30', cheekLine: '#1f1c24',
    eyePatch: '#7a7482', whisker: '#f5f2f8',
    coat: { base: '#605c66', flank: 'rgba(110,105,118,.22)', belly: 'rgba(150,144,158,.55)', spine: 'rgba(30,28,36,.48)', tickDark: '26,24,32', tickLight: '196,190,204', stripe: '22,20,28' },
  },
  seamist: {
    body: '#96a9ab', head: '#a6b8ba', paw: '#74888b', dark: '#3e4e54', earBack: '#5f7478', earIn: '#d7a8a8', earTuft: '#dbe7e7',
    chest: '#cfdedd', muzzle: '#dbe7e6', chin: '#f8fbfa', stripe: '#55707a', farStripe: '#56727a', cheekLine: '#465a60',
    eyePatch: '#b4c6c6', whisker: '#f7fcfc',
    coat: { base: '#96a9ab', flank: 'rgba(166,186,188,.24)', belly: 'rgba(214,228,228,.58)', spine: 'rgba(58,78,86,.46)', tickDark: '46,62,68', tickLight: '232,242,242', stripe: '42,58,66' },
  },
  snow: {
    body: '#e6e1d6', head: '#efebe2', paw: '#c9c2b5', dark: '#8b857c', earBack: '#b7b0a5', earIn: '#f0b5ad', earTuft: '#ffffff',
    chest: '#f7f4ee', muzzle: '#f7f4ee', chin: '#ffffff', stripe: '#a59e92', farStripe: '#a59e92', cheekLine: '#9a948a',
    eyePatch: '#ece8df', whisker: '#ffffff',
    coat: { base: '#e6e1d6', flank: 'rgba(244,240,232,.26)', belly: 'rgba(255,253,248,.62)', spine: 'rgba(150,143,132,.42)', tickDark: '132,124,112', tickLight: '255,255,250', stripe: '136,128,116' },
  },
  midnight: {
    body: '#33303a', head: '#3c3844', paw: '#26232c', dark: '#141218', earBack: '#2a2730', earIn: '#c59aa6', earTuft: '#b9b4c2',
    chest: '#f6f2ec', muzzle: '#f6f2ec', chin: '#ffffff', stripe: '#1a1720', farStripe: '#1a1720', cheekLine: '#16141a',
    eyePatch: '#4a4654', whisker: '#fbf9ff',
    coat: { base: '#33303a', flank: 'rgba(70,66,80,.24)', belly: 'rgba(96,90,110,.50)', spine: 'rgba(10,8,14,.50)', tickDark: '10,8,14', tickLight: '128,122,142', stripe: '8,6,12' },
  },
};

export const CAT_EYES = {
  green: { iris: '#5fd08d', sclera: '#b9f0ce', glow: '#93f3b3', emissive: 0x0c3a1e },
  olive: { iris: '#a9b24e', sclera: '#cfd08e', glow: '#c8c96a', emissive: 0x3c3d0c },
  amber: { iris: '#e2a232', sclera: '#f0cf8a', glow: '#f0b84a', emissive: 0x4a3208 },
  sea: { iris: '#5ba8da', sclera: '#a9d2ee', glow: '#7cc0ec', emissive: 0x0c3048 },
  jade: { iris: '#46a56e', sclera: '#a6d8b6', glow: '#6ccb92', emissive: 0x0c3a24 },
  copper: { iris: '#cf6a2c', sclera: '#eab183', glow: '#e88a4a', emissive: 0x441c08 },
};

export const CAT_NOSE = {
  rose: { hex: '#e88f9a', dark: '#c06b7c' },
  terracotta: { hex: '#e8a184', dark: '#c27b62' },
  charcoal: { hex: '#4a4a52', dark: '#2e2e36' },
};

/* Safe lookup for one group of Mochi's look; falls back to the default look for anything unknown. */
export function catLookValue(group, id) {
  const list = CAT_LOOKS[group] || [];
  return (list.find((o) => o.id === id) || list.find((o) => o.id === CAT_DEFAULT_LOOK[group]) || list[0] || { id: '' }).id;
}

/* ---------- Rin's look (chosen on the welcome card or at the bedroom wardrobe) ----------
   Group ids stay stable (skin, hairColor, hair, top, bottom, shoes, socks, accessory).
   Defaults: porcelain skin, soft-black long wavy hair, candy-pink top, pink pleated skirt,
   pink Mary Janes, white knee socks and a big pink kitty bow.
   Newer groups may carry extra colour hints (hex2 / accent / stripe) for the 3D wardrobe; they are optional. */

export const DANAI_LOOKS = {
  skin: [
    { id: 'porcelain', name: 'Porcelain', hex: '#ffe1d4' },
    { id: 'fair', name: 'Rosy fair', hex: '#ffd3c2' },
    { id: 'peach', name: 'Peach', hex: '#f9bd9f' },
    { id: 'honey', name: 'Warm honey', hex: '#e8aa7c' },
    { id: 'cocoa', name: 'Cocoa', hex: '#b57751' },
    { id: 'deep', name: 'Deep umber', hex: '#8a5436' },
  ],
  hairColor: [
    { id: 'black', name: 'Soft black', hex: '#2a2228' },
    { id: 'bubblegum', name: 'Bubblegum pink', hex: '#ff9ecb' },
    { id: 'sakura', name: 'Sakura pastel', hex: '#ffc7e0' },
    { id: 'lavender', name: 'Lavender', hex: '#c9a7ff' },
    { id: 'honey', name: 'Honey blonde', hex: '#ffd98a' },
    { id: 'cocoa', name: 'Cocoa brown', hex: '#8a5a44' },
    { id: 'midnight', name: 'Midnight', hex: '#3f3356' },
    { id: 'aqua', name: 'Mint aqua', hex: '#9fe8e0' },
  ],
  hair: [
    { id: 'long', name: 'Long & wavy' },
    { id: 'ponytail', name: 'High ponytail' },
    { id: 'bun', name: 'Sweet bun' },
    { id: 'bob', name: 'Cute bob' },
    { id: 'braid', name: 'Heart braids' },
    { id: 'pixie', name: 'Pixie cut' },
  ],
  top: [
    { id: 'pink', name: 'Candy pink', hex: '#ff8fbd' },
    { id: 'kitty', name: 'Kitty white + red bow', hex: '#fff4fa' },
    { id: 'lavender', name: 'Lavender dream', hex: '#c9a7ff' },
    { id: 'mint', name: 'Mint cream', hex: '#a8ead0' },
    { id: 'sky', name: 'Baby blue', hex: '#a9dcff' },
    { id: 'lemon', name: 'Butter yellow', hex: '#ffe98a' },
    { id: 'cherry', name: 'Cherry red', hex: '#ff5f8f' },
    { id: 'cream', name: 'Vanilla cream', hex: '#fff0e0' },
    { id: 'sailor', name: 'Navy sailor top', hex: '#2f3a66', accent: '#ffffff' },
    { id: 'strawberry', name: 'Strawberry print', hex: '#ff5f7a', accent: '#fff5fa' },
  ],
  bottom: [
    { id: 'pinkSkirt', name: 'Pink pleated skirt', hex: '#ff9ecb', stripe: '#fff5fa' },
    { id: 'white', name: 'White frilly skirt', hex: '#fff7fb', stripe: '#ffc4dd' },
    { id: 'lavender', name: 'Lavender skirt', hex: '#c9a7ff', stripe: '#fff5fa' },
    { id: 'mint', name: 'Mint skirt', hex: '#a8ead0', stripe: '#ffffff' },
    { id: 'red', name: 'Cherry skirt', hex: '#e8324a', stripe: '#fff5fa' },
    { id: 'sky', name: 'Sky skirt', hex: '#9cc9f2', stripe: '#ffffff' },
  ],
  shoes: [
    { id: 'maryJanes', name: 'Pink Mary Janes', hex: '#ff7eb3', hex2: '#fff5fa' },
    { id: 'pinkSneakers', name: 'Pink sneakers', hex: '#ff9ecb', hex2: '#ffffff' },
    { id: 'bunnySlippers', name: 'Bunny slippers', hex: '#fff4fa', hex2: '#ffb3d1' },
    { id: 'rainBoots', name: 'Pastel rain boots', hex: '#a9dcff', hex2: '#fff5fa' },
    { id: 'balletFlats', name: 'Ballet flats', hex: '#ffc4dd', hex2: '#ff8fbd' },
    { id: 'platforms', name: 'Chunky platforms', hex: '#ff9ecb', hex2: '#3a2e3a' },
    { id: 'sandals', name: 'Pink sandals', hex: '#ff8fbd', hex2: '#ffd1e3' },
  ],
  socks: [
    { id: 'whiteKnee', name: 'White knee socks', hex: '#fffafc', hex2: '#ffd1e3' },
    { id: 'pinkFrilly', name: 'Frilly ankle socks', hex: '#ffc4dd', hex2: '#ffffff' },
    { id: 'blackTights', name: 'Black tights', hex: '#2a2228', hex2: '#2a2228' },
    { id: 'striped', name: 'Striped thigh-highs', hex: '#fff5fa', hex2: '#ff8fbd' },
    { id: 'bare', name: 'Bare legs', hex: '#ffd9c7', hex2: '#ffd9c7' },
  ],
  accessory: [
    { id: 'bow', name: 'Big pink kitty bow', hex: '#ff5fa2' },
    { id: 'scarfBlue', name: 'Pink bandana', hex: '#ff8fbd' },
    { id: 'scarfRed', name: 'Cherry bandana', hex: '#ff5f8f' },
    { id: 'glasses', name: 'Heart glasses', hex: '#ff6fa5' },
    { id: 'flower', name: 'Cherry blossom clip', hex: '#ffb3d1' },
    { id: 'headscarf', name: 'Pastel headscarf', hex: '#ffd1e3' },
    { id: 'sunhat', name: 'Sunny straw hat', hex: '#ffe2a8' },
    { id: 'hoops', name: 'Hoop earrings', hex: '#ffcf7a' },
    { id: 'beanie', name: 'Pastel knit beanie', hex: '#ffc4dd', hex2: '#fff5fa' },
    { id: 'starClips', name: 'Star hair clips', hex: '#ffe98a', hex2: '#ffb3d1' },
    { id: 'none', name: 'No accessory', hex: '#ff9ecb' },
  ],
};

export const DANAI_DEFAULT_LOOK = { skin: 'porcelain', hair: 'long', hairColor: 'black', top: 'pink', bottom: 'pinkSkirt', shoes: 'maryJanes', socks: 'whiteKnee', accessory: 'bow' };

export function danaiLookValue(group, id) {
  const list = DANAI_LOOKS[group] || [];
  return list.find((o) => o.id === id) || list[0] || { id, name: '', hex: '#888888' };
}

/* ---------- Music packs for the record player ---------- */

export const MUSIC_PACKS = [
  { id: 'kalami', name: 'Bubblegum pop bounce', note: 'A bouncy, sparkly pop tune with twinkly synth bells.', bpm: 152 },
  { id: 'lullaby', name: 'Pink cloud lullaby', note: 'Slow, warm and sleepy — perfect for a grey kitty on the windowsill.', bpm: 76 },
  { id: 'taverna', name: 'Slumber party night', note: 'Cute chiptune beeps, a cheerful bounce and a little tambourine.', bpm: 118 },
];

export const ALL_ITEMS = [...FOODS, ...TOYS, ...FURNITURE];
export const ITEM_BY_ID = Object.fromEntries(ALL_ITEMS.map((item) => [item.id, item]));

/* ---------- Daily moments ---------- */

export const QUEST_POOL = [
  { id: 'breakfast', metric: 'feeds', goal: 2, reward: 12, title: 'Breakfast club', desc: 'Serve two meals', icon: 'bowl' },
  { id: 'fresh-pour', metric: 'waters', goal: 2, reward: 10, title: 'Fresh pour', desc: 'Refill the water twice', icon: 'drop' },
  { id: 'play-date', metric: 'catches', goal: 8, reward: 14, title: 'Play date', desc: 'Catch the toy 8 times in feather chase', icon: 'feather' },
  { id: 'snuggle', metric: 'pets', goal: 3, reward: 10, title: 'Snuggle bug', desc: 'Pet or cuddle Mochi 3 times', icon: 'heart' },
  { id: 'spa-day', metric: 'brushes', goal: 1, reward: 10, title: 'Spa day', desc: 'Give Mochi\'s coat a good brush', icon: 'brush' },
  { id: 'sweet-tooth', metric: 'treats', goal: 1, reward: 8, title: 'Sweet tooth', desc: 'Hand out a treat', icon: 'sparkle' },
  { id: 'bedtime', metric: 'naps', goal: 1, reward: 12, title: 'Cozy nap', desc: 'Tuck Mochi in for a nap', icon: 'moon' },
  { id: 'story-time', metric: 'stories', goal: 1, reward: 10, title: 'Story time', desc: 'Read Mochi a bedtime story', icon: 'cloud' },
  { id: 'treat-toss', metric: 'tosses', goal: 2, reward: 10, title: 'Treat toss', desc: 'Toss Mochi a treat and watch it land', icon: 'sparkle' },
  { id: 'say-cheese', metric: 'photos', goal: 1, reward: 10, title: 'Say cheese', desc: 'Take a snapshot in the 3D room', icon: 'camera' },
  { id: 'little-treat', metric: 'buys', goal: 1, reward: 10, title: 'A little something', desc: 'Buy anything from the market', icon: 'shop' },
  { id: 'explorer', metric: 'rooms', goal: 4, reward: 8, title: 'Room tour', desc: 'Visit all four rooms today', icon: 'home' },
];

/* ---------- Memories ---------- */

export const MEMORIES = [
  { id: 'first-feed', icon: '🍽️', title: 'First dinner served', desc: 'The food bowl has officially been christened.' },
  { id: 'first-play', icon: '🪶', title: 'First pounce', desc: 'Toy chase in the living room, one very determined grey kitty.' },
  { id: 'first-photo', icon: '📸', title: 'First snapshot', desc: 'A 3D snapshot saved to the album.' },
  { id: 'bond-3', icon: '💗', title: 'Best buds', desc: 'Reached Bond level 3 with Mochi.' },
  { id: 'decor-3', icon: '🛋️', title: 'Nesting', desc: 'Placed three pieces of furniture in the flat.' },
  { id: 'combo-10', icon: '⭐', title: 'Ten-catch streak', desc: 'Caught the toy ten times in a single game.' },
  { id: 'big-spend', icon: '🛍️', title: 'Spoiled rotten', desc: 'Bought a Sunday roast bowl from the market.' },
  { id: 'night-owl', icon: '🌙', title: 'Midnight snack', desc: 'Served a meal after 10pm. We won\'t tell.' },
];

/* ---------- Mochi & Rin voice ---------- */

export const LINES = {
  idle: [
    'Mrrp?',
    'Mochi surveys his kingdom from the middle of the room.',
    'Tail flick. Slow blink. You are forgiven.',
    'A very small chirp, just for Rin.',
    'Judging the plushies. Approves, mostly.',
  ],
  pet: [
    'Purrrr. Mochi leans into your hand.',
    'Slow blink. That is cat for "you may stay".',
    'A rumble like a tiny engine starts up.',
    'Chin up, eyes closed. Perfect spot found under that soft grey chin.',
  ],
  hungry: [
    'Mochi is staring at the food bowl. Loudly.',
    'A pointed look toward the kitchen. Dinner is late, apparently.',
  ],
  thirsty: [
    'The water bowl is looking a bit empty. A tiny paw taps it.',
  ],
  bored: [
    'Mochi is bored and has started looking at the curtains.',
  ],
  sleepy: [
    'A big yawn. Somebody needs a soft pink bed and a warm lamp.',
  ],
  scruffy: [
    'A bit of grey floof is out of place. Brush o\'clock?',
  ],
  full: [
    'Belly full. Mochi is now too heavy to move.',
    'One happy lick of the lips. Dinner was a success.',
  ],
  waterFull: [
    'A delicate sip. Fresh water really does taste better.',
  ],
  waterDone: [
    'Water bowl is fresh and full.',
  ],
  treatFull: [
    'Not hungry enough for a treat right now. The look of betrayal is immense.',
  ],
  treat: [
    'Crunch crunch crunch. Best. Day. Ever.',
  ],
  toss: [
    'Tossed, bounced, pounced. Mochi has decided this is the greatest game ever invented.',
    'Mochi trots after the treat, tail high, and catches it with both paws.',
    'One perfect arc, one very pleased grey kitty.',
  ],
  tossCatch: [
    'Got it! Mochi crunches happily and looks around for another.',
    'Snatched out of the air. Extremely athletic. Slightly show-offy.',
  ],
  storyStart: [
    'Rin opens the storybook and Mochi settles in, ears swivelling toward the page.',
    'Once upon a time, a grey kitty with bright green eyes ruled a small pink flat with an iron paw…',
    'Mochi listens to the bedtime story with eyes half closed and one paw on Rin\'s slipper.',
  ],
  storyEnd: [
    'The end. Mochi is asleep before the bookmark is in. Well — almost.',
    'And they all lived cozily ever after. Especially the cat.',
    'Rin closes the book. Mochi pretends to have been awake the whole time.',
  ],
  brush: [
    'Fur flying, purrs rolling. The grey coat is glossy again.',
  ],
  brushDone: [
    'Already silky smooth. A second brushing would just be showing off.',
  ],
  napStart: [
    'Tucked in. Eyes closing. Purring like a little radiator.',
  ],
  napDone: [
    'A big stretch. Fully recharged and ready to supervise.',
  ],
  napFull: [
    'Not sleepy yet! Energy is still high.',
  ],
  tooSoon: [
    'Still finishing the last bite. Give it a moment.',
  ],
  playTired: [
    'Too sleepy to chase anything right now. A nap first?',
  ],
  photo: [
    'Click! A new favourite snapshot of Mochi.',
  ],
  window: [
    'Birds, cherry blossoms, a delivery bike. Fascinating television.',
  ],
  danai: {
    living: [
      'Rin: "This was my flat before Mochi. Now I just pay the rent."',
      'Rin: "See that window? Best sunbeam in the building, and it belongs to Mochi."',
      'Rin: "I think the sofa is 60% cat hair now. I am weirdly proud."',
    ],
    kitchen: [
      'Rin: "Mochi has a whole pantry and still acts like dinner is a surprise."',
      'Rin: "Fresh water, little bowls, a clean mat. I read the cat-care books."',
      'Rin: "If you find a treat missing, it was absolutely not me. Probably Mochi."',
    ],
    bedroom: [
      'Rin: "I drew all the cute wall art myself. Mochi inspects it every night."',
      'Rin: "My gaming corner is my favourite spot — Mochi hops onto the desk to cheer me on."',
      'Rin: "Warm lamp, soft blanket, purring cat. My favourite corner."',
    ],
  },
  welcomeBack: [
    'Rin: "You\'re back! Mochi has been waiting by the pink door."',
    'Rin: "Perfect timing. I think somebody is ready for a snack."',
    'Rin: "Welcome home. The flat is much livelier with you here."',
  ],
};

export const TIPS = [
  'Every room has its own jobs: the kitchen feeds, the living room plays, the bedroom rests.',
  'Click Mochi to give a fuss, or click Rin for a chat. The room sways a little as you move your pointer.',
  'Finished daily moments can be collected in the care panel for extra treat coins.',
  'Try Treat toss in the living room or kitchen, then click a spot on the floor to throw one.',
  'The bedroom has Bedtime stories: a cozy way to earn joy, bond and a few coins.',
  'The camera button in the corner of the room saves a 3D snapshot to the album.',
  'Furniture is more than pretty: each piece makes caring for Mochi a little easier.',
  'Your home saves by itself in this browser, even if you close the tab.',
  'Rin never sits still: she fetches dinner from the counter, fills her pink watering can at the sink, tidies by the pink door and stops to pet Mochi.',
  'Rin loves her pink gaming corner in the bedroom. Tap it and she curls up to play a cozy game — Mochi often hops onto the desk beside her to watch.',
  'Mochi is always Mochi — a fluffy grey cat with bright green eyes and a rose nose. You can restyle his coat, eyes, nose and outfits at the wardrobe.',
  'Open the wardrobe in the bedroom to restyle Rin too: hair, top, skirt, skin and accessories — her big kitty bow is the default.',
];
