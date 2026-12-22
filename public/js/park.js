/* =========================================================
   Maplewood Park — the people you can meet there, what they say, the keepsakes
   they bring when they visit, and the rules for encounters (one per day, Harry
   first, a 1-in-20 robber) and for making friends. The park itself is a real 3D
   room built in scene3d.js; this module only holds data and small pure helpers
   so it is easy to test.
   ========================================================= */

export const PARK_OPEN_HOUR = 9;
export const PARK_CLOSE_HOUR = 18;
export const FRIEND_DAYS_NEEDED = 3;
export const ROBBER_CHANCE = 1 / 20;
export const ROBBER_STEAL = 30;
export const FIRST_ENCOUNTER = 'harry';
export const GUEST_STAY_MINUTES = 90;
export const MAX_REMEMBERED_DAYS = 60;

/** Is the park open at this hour of the day (0–24)? Daytime only: 09:00–18:00. */
export function parkOpenAt(hour) {
  const h = Number(hour);
  return Number.isFinite(h) && h >= PARK_OPEN_HOUR && h < PARK_CLOSE_HOUR;
}

/* ---------------- the neighbours ----------------
   kind: 'friend' — chat on 3 different days, then invite them home from the phone.
         'oneoff' — a chance meeting you won't get again.
   gift: what they bring the first time they visit Rin's flat (Danny and Noya already gave
         her Kuromi and the heart chocolates, so they have none here). The `prop` name matches
         a keepsake model placed in the living room in scene3d.js. */

export const PARK_NEIGHBOURS = {
  danny: {
    name: 'Danny', role: 'the neighbour from down the hall', kind: 'friend',
    pet: { name: 'Biscuit', kind: 'husky', species: 'husky', line: 'Biscuit the husky is doing his best impression of a very fluffy wolf, and the ducks are not buying it.' },
    hello: 'Danny is crouched by the pond with both hands out, bargaining. \u201cAlright, Rin? Biscuit\u2019s decided the ducks are his new pack. It\u2019s going\u2026 loudly.\u201d',
    again: [
      '\u201cBiscuit has officially declared the pond his. I\u2019ve not had the heart to tell him it\u2019s a public park.\u201d',
      '\u201cHe\u2019s been carrying that stick round for twenty minutes. It\u2019s not even a good stick. I\u2019ve never been prouder.\u201d',
      '\u201cYou know what this park needs? A bacon-scented bench. I\u2019ll write to the council.\u201d',
      '\u201cMochi\u2019s got Biscuit wrapped round his little paw already. Look at them \u2014 thick as thieves.\u201d',
    ],
    chat: [
      '\u201cI bring Biscuit down here every morning before my shift. He has to sniff every single tree, in order. It\u2019s a whole ritual.\u201d',
      '\u201cHe\u2019s already decided Mochi is his best friend, by the way. He doesn\u2019t make friends quickly, so you should feel honoured.\u201d',
      '\u201cBiscuit once ate an entire birthday cake off a picnic table while I was tying my shoe. Best day of his life, I reckon.\u201d',
    ],
    petSay: 'Danny laughs: \u201cCareful \u2014 he\u2019ll follow you home if you keep doing that. That\u2019s a threat and a promise.\u201d',
    petReact: 'Biscuit\u2019s tail thumps so hard his whole back end wobbles, and he licks Mochi right on the ear.',
    inviteYes: '\u201cUs? At yours? Biscuit, we\u2019ve been invited! Give us five minutes and we\u2019ll be at your door.\u201d',
    guestHi: 'Danny and Biscuit have come round! Biscuit is already sniffing out Mochi\u2019s toy basket.',
    gift: null,
  },
  noya: {
    name: 'Noya', role: 'your League buddy', kind: 'friend',
    pet: { name: 'Zippy', kind: 'cheetah', species: 'cheetah', line: 'Zippy the cheetah is wearing a very serious walking harness and a very unserious daisy chain.' },
    hello: '\u201cRin!! Look at Zippy go \u2014 she does one lap of the pond and she\u2019s back before I\u2019ve finished waving! Watch, watch, watch!\u201d',
    again: [
      '\u201cZippy says hi! She says it by zooming past your knees at forty miles an hour.\u201d',
      '\u201cI\u2019m teaching Zippy to sit. Zippy is teaching me to keep up. I think she\u2019s winning.\u201d',
      '\u201cShe\u2019s worn herself out. This is her \u2018I\u2019m resting my eyes\u2019 face. She is absolutely not resting her eyes.\u201d',
      '\u201cZippy made a friend! It\u2019s Mochi. She\u2019s decided it\u2019s Mochi. I don\u2019t get a say.\u201d',
    ],
    chat: [
      '\u201cZippy was a rescue from the shelter at the end of Maplewood Road. Nobody else wanted a cheetah in a flat, can you believe it?\u201d',
      '\u201cShe only zooms in short bursts, I promise. Then she naps for four hours. Honestly, she\u2019s a bit of a mood.\u201d',
      '\u201cI taught her to high-five! Well. She hits my hand at high speed on her way past. I\u2019m counting it.\u201d',
    ],
    petSay: '\u201cCareful, she purrs like a motorbike when she\u2019s happy!\u201d',
    petReact: 'Zippy flops onto her side, purring like a tiny engine, and Mochi cautiously sniffs her ear.',
    inviteYes: '\u201cA cheetah in your living room? Yes. Absolutely. Zippy, we\u2019re going to Rin\u2019s!\u201d',
    guestHi: 'Noya and Zippy are here! Zippy has claimed the rug and is \u201cguarding\u201d it from Mochi.',
    gift: null,
  },
  harry: {
    name: 'Harry', role: 'the rudest man in Maplewood', kind: 'oneoff',
    pet: { name: 'Gravy', kind: 'uglydog', species: 'dog', line: 'Gravy looks like he was assembled from spare parts, all of them slightly the wrong shape. He is, somehow, extremely pleased with himself.' },
    hello: '\u201cWhat are you looking at? No, you can\u2019t pet him. No, he doesn\u2019t want to play with your cat. And no, I\u2019m not moving off this path \u2014 fuck off.\u201d',
    again: [
      '\u201cStill here? Fuck off.\u201d',
      '\u201cGravy, stop looking at them. They\u2019ll get ideas. They\u2019ll want things. Fuck off.\u201d',
      '\u201cThis is my bench. That is my dog. That is my path. The grass is negotiable. Fuck off.\u201d',
    ],
    chat: [
      '\u201cI come here for the peace and quiet. Every single day. And every day, someone turns up with a cat.\u201d',
      '\u201cGravy\u2019s got one eye on the ducks and one eye on your cat. That\u2019s two more eyes than you deserve. Fuck off.\u201d',
      '\u201cYou\u2019re still here. You\u2019ve got some nerve, I\u2019ll give you that. The nerve! Fuck off.\u201d',
      'Gravy lets out a long, wet snort and sits on Harry\u2019s foot, looking delighted with himself.',
    ],
    petSay: '\u201cOi! Don\u2019t touch the dog. He bites. Well \u2014 he gums. But he\u2019s rude about it.\u201d',
    petReact: 'Gravy wags his crooked little stump of a tail and sneezes on your shoes. Harry pretends not to notice.',
  },
  bram: {
    name: 'Bram', role: 'retired postman, cat fancier', kind: 'friend',
    pet: { name: 'Peggy', kind: 'calico', species: 'calico cat', line: 'Peggy is a calico cat with a smug little face, one orange paw, and opinions about everyone who walks past her bench.' },
    hello: '\u201cAh, hello there! Mind Peggy \u2014 she\u2019s decided she lives on this bench now. I just bring her snacks and get told off for sitting down.\u201d',
    again: [
      '\u201cPeggy has inspected three benches today. This one passed. The one by the pond failed on \u2018smell\u2019.\u201d',
      '\u201cForty years of post and I\u2019ve never met a cat as nosy as Peggy. She reads the birds\u2019 letters, I\u2019m sure of it.\u201d',
      '\u201cShe\u2019s got a little fan club, you know. The ducks. They queue up. She ignores them. It\u2019s all very political.\u201d',
      '\u201cYou know what the trick is with a calico? You don\u2019t own them. You are simply on their staff.\u201d',
    ],
    chat: [
      '\u201cI had a calico just like her when I was a boy. Sassy little thing. Peggy\u2019s the same \u2014 sits where she likes and expects the world to move round her.\u201d',
      '\u201cYou\u2019ve got a good one there, with Mochi. A cat picks you, you know. You don\u2019t pick them. Peggy picked this bench, and I happened to be on it.\u201d',
      '\u201cForty years delivering letters round here. I know every cat on this street by name and most of the dogs by their bark. Peggy sorts the rest out.\u201d',
    ],
    petSay: '\u201cCareful \u2014 once you fuss her, you\u2019re hired for life. No pension, either.\u201d',
    petReact: 'Peggy leans into your hand and closes her eyes. Mochi sits up very straight, pretending not to be jealous.',
    inviteYes: '\u201cPeggy and me would be delighted. I\u2019ll bring the good biscuits \u2014 the ones for the humans and the ones for the cat.\u201d',
    guestHi: 'Bram and Peggy are visiting! Peggy has already found the sunniest patch of floor in the flat and is not moving.',
    gift: { id: 'lucky-clover', prop: 'clover', name: 'Lucky Clover Jar', desc: 'a glass jam jar with a four-leaf clover Bram found on his old post round \u2014 \u201cfor the girl with the lucky cat\u201d.' },
  },
  greta: {
    name: 'Greta', role: 'runs the zero-waste shop', kind: 'friend',
    pet: { name: 'Bandit', kind: 'raccoon', species: 'raccoon', line: 'Bandit the raccoon is washing something in a puddle. It is not his something.' },
    hello: '\u201cDon\u2019t let Bandit near your pockets \u2014 ah. Too late. He\u2019s very efficient, my Bandit.\u201d',
    again: [
      '\u201cBandit \u2018found\u2019 a shiny wrapper. He\u2019s recycling it. In his mouth.\u201d',
      '\u201cEvery time he washes something in the pond, I count my fingers afterwards. So far, so good.\u201d',
      '\u201cHe\u2019s got a little stash under that bench. Don\u2019t tell the council \u2014 it\u2019s all recyclable. Mostly.\u201d',
      '\u201cBandit\u2019s got the face of a creature who has never worked a day in his life. I love him so much.\u201d',
    ],
    chat: [
      '\u201cI found Bandit going through the shop bins two winters ago. He looked at me like I was the one trespassing. I respected it.\u201d',
      '\u201cHe\u2019s actually a brilliant helper. He sorts the recycling. Mostly by size. Mostly into his mouth.\u201d',
      '\u201cThe shop\u2019s all jars and refills and broken things mended. Bandit thinks it\u2019s a museum. He points at things.\u201d',
    ],
    petSay: '\u201cHe\u2019ll take your hand if it\u2019s shiny, so it\u2019s your own fault.\u201d',
    petReact: 'Bandit pats your fingers with both paws like he\u2019s checking a parcel for valuables, then chirrs happily.',
    inviteYes: '\u201cUs? Oh, Bandit would love that. Give me a minute to get his little harness on \u2014 he\u2019s got a nose for your kitchen.\u201d',
    guestHi: 'Greta and Bandit have arrived! Bandit is checking under the sofa for \u201clost\u201d treasures.',
    gift: { id: 'patchwork-tote', prop: 'tote', name: 'Patchwork Tote Bag', desc: 'a roomy tote sewn from offcuts of her shop\u2019s leftover fabric \u2014 pink gingham, mint stripes and a little embroidered heart.' },
  },
  tank: {
    name: 'Tank', role: 'walks a \u201cvery big lizard\u201d', kind: 'friend',
    pet: { name: 'Snappy', kind: 'crocodile', species: 'crocodile', line: 'Snappy is a small crocodile in a pink harness with a little bow on the back. He is grinning.' },
    hello: '\u201cHe\u2019s harmless! He\u2019s happy! That\u2019s his happy face, I promise. Snappy, stop grinning at the nice lady.\u201d',
    again: [
      '\u201cThe council says I can\u2019t call him a pet. He\u2019s a \u2018companion reptile\u2019. Same thing, he still eats all my sausages.\u201d',
      '\u201cLook at him go. Slow and steady. He\u2019s been crossing this path since Tuesday.\u201d',
      '\u201cHe\u2019s posing. He knows he\u2019s got the bow on. He\u2019s a very vain crocodile.\u201d',
      '\u201cSnappy\u2019s got a favourite duck. It\u2019s the loud one. They have a thing.\u201d',
    ],
    chat: [
      '\u201cMy mate saw a crocodile in his tea and nobody believed him. So I got Snappy to prove a point.\u201d',
      '\u201cHe\u2019s actually very soppy. He likes a scratch under the chin. Mind your sleeves.\u201d',
      '\u201cHe\u2019s got a little paddling pool at home with a rubber ring in it. Pink. He sulks if it\u2019s the wrong temperature.\u201d',
    ],
    petSay: '\u201cChin scratches! He loves chin scratches!\u201d',
    petReact: 'Snappy closes his eyes and stretches his neck out like a cat. Mochi keeps a dignified distance, watching.',
    inviteYes: '\u201cSnappy would love a house visit. He\u2019ll bring his own towel. It\u2019s pink, to match the harness.\u201d',
    guestHi: 'Tank and Snappy are here! Snappy has taken up a comfortable spot on the rug and is grinning at Mochi.',
    gift: { id: 'snappy-plush', prop: 'crocplush', name: 'Snappy the Plush', desc: 'a little hand-sewn crocodile plushie in a pink harness, made by Tank\u2019s nan \u2014 \u201cso your Mochi\u2019s got something to boss around\u201d.' },
  },
  callum: {
    name: 'Callum', role: 'the park\u2019s self-appointed dog coach', kind: 'oneoff',
    pet: { name: 'Sprout', kind: 'retriever', species: 'golden retriever', line: 'Sprout is a golden retriever wearing Kevin the traffic cone as a hat. He is very proud of Kevin.' },
    hello: '\u201cYES! Look at the energy! Sprout, sit. NO \u2014 don\u2019t sit, we\u2019re in motion! Eyes up, Kevin on head, BE the cone!\u201d',
    again: [
      '\u201cEvery morning I ask Sprout: are you a good boy? And every morning he says yes. Through the cone. \u201cI\u2019m the cone now, Callum!\u201d',
      '\u201cWe\u2019re training for the Maplewood Retriever Triathlon. Event one: fetch. Event two: cone. Event three: fetch the cone.\u201d',
      '\u201cMovement is a language, and the cone is the accent! Say it with me, Sprout! WOOF! No \u2014 with the cone!\u201d',
    ],
    chat: [
      '\u201cKevin\u2019s not just a hat, he\u2019s a mindset. Sprout\u2019s been wearing him for three weeks straight. Kevin goes where Sprout goes!\u201d',
      '\u201cYou can\u2019t rush the cone, though. Kevin takes time. That\u2019s the secret. It\u2019s always been Kevin.\u201d',
      '\u201cPeople ask me why. Why the cone? And I say: why not the cone? And they go quiet. Because they know. They know.\u201d',
      'Sprout sits, finally, and the traffic cone slides down over his eyes. He stays sitting. He is a good boy.',
    ],
    petSay: '\u201cWhat a good boy! Sprout, show Kevin the love!\u201d',
    petReact: 'Sprout leans his whole weight into your leg, cone and all, and gazes up at you like you invented fetch.',
  },
  winnie: {
    name: 'Winnie', role: 'small dog, big opinions', kind: 'friend',
    pet: { name: 'Tornado', kind: 'chihuahua', species: 'chihuahua', line: 'Tornado the chihuahua is the size of a loaf of bread and twice as angry.' },
    hello: '\u201cTornado! Tornado, no! \u2014 Sorry, he\u2019s decided he\u2019s a wolf today. He\u2019s the size of a croissant, but he\u2019s a wolf.\u201d',
    again: [
      '\u201cTornado has barked at three pigeons and a leaf. Winnie: 0, Tornado: 4.\u201d',
      '\u201cHe\u2019s got the soul of a husky. He\u2019s just been squeezed into a very small dog.\u201d',
      '\u201cHe\u2019s seeing off that squirrel. The squirrel could eat him. The squirrel knows it. Tornado does not.\u201d',
      '\u201cLook at him sitting so tall. That\u2019s his \u2018I am a king\u2019 posture. He\u2019s on a bench.\u201d',
    ],
    chat: [
      '\u201cI carry him in my handbag. He thinks it\u2019s a tank. Honestly, with the prices in that shop, it might as well be.\u201d',
      '\u201cHe\u2019s a total sweetheart really. He just needs everyone to be very quiet and very impressed.\u201d',
      '\u201cHe\u2019s got two jumpers and a tiny raincoat. He hates the raincoat. He tolerates it for the walk.\u201d',
    ],
    petSay: '\u201cAww, he likes you! He\u2019s only shaking with excitement. I think.\u201d',
    petReact: 'Tornado\u2019s whole tiny body wags as he licks the tip of your thumb. Mochi blinks, deeply unimpressed.',
    inviteYes: '\u201cUs? At yours? Tornado, we\u2019re going to Rin\u2019s! Best behaviour, please!\u201d',
    guestHi: 'Winnie and Tornado are here! Tornado has claimed the biggest cushion and is guarding it with his life.',
    gift: { id: 'ribbon-bows', prop: 'bows', name: 'Ribbon Bow Set', desc: 'three silky bows in cherry pink, lavender and cream on a ribbon card \u2014 \u201cTornado helped pick them. He barked at the pink one, so it\u2019s definitely the right one.\u201d' },
  },
  marv: {
    name: 'Marv', role: 'mostly here', kind: 'oneoff',
    pet: { name: 'Boo', kind: 'ghostcat', species: 'ghost cat', line: 'Boo is a slightly see-through cat who hovers a hand\u2019s width above the grass and casts no shadow.' },
    hello: '\u201cOh \u2014 you can see me? Marvelous. Most people walk right through. Is this Maplewood? I\u2019m looking for number 14\u2026\u201d',
    again: [
      '\u201cNumber 14 used to be just past the pond. They put a bench where my front door was. I do like the bench.\u201d',
      '\u201cBoo keeps walking through the bench. He\u2019s showing off. He\u2019s always showing off.\u201d',
      '\u201cIn my day this was all hedge. Lovely hedge. Now it\u2019s a path and a bench and I\u2019m the one who\u2019s out of place.\u201d',
      '\u201cYou\u2019re very solid. I mean that as a compliment. It\u2019s lovely to talk to someone solid.\u201d',
    ],
    chat: [
      '\u201cBoo and I have been taking this walk since 1974. It\u2019s lovely to finally have someone to talk to. People get so spooked.\u201d',
      '\u201cWe only come out in the sunshine, funnily enough. Too many other ghosts about at night.\u201d',
      '\u201cBoo chased a pigeon once, in 1981. He went straight through it. The pigeon was fine. Boo sulked for a week.\u201d',
      'Boo drifts straight through Mochi, who shivers, then decides he doesn\u2019t mind at all.',
    ],
    petSay: '\u201cOh, you\u2019re a brave one. He\u2019s cold, I\u2019m afraid.\u201d',
    petReact: 'Your hand passes through Boo with a faint chill, then he purrs anyway \u2014 you can hear it from somewhere inside your sleeve.',
  },
  priya: {
    name: 'Priya', role: 'the park gardener', kind: 'friend',
    pet: { name: 'Mango', kind: 'parrot', species: 'parrot', line: 'Mango the parrot is perched on a T-stand, admiring the flowerbeds and critiquing everyone\u2019s hats.' },
    hello: '\u201cHello, hello! \u2014 no, that\u2019s Mango. I\u2019m Priya. He does the talking, I do the weeding.\u201d',
    again: [
      '\u201cMango\u2019s been calling the pigeons \u201cGreg\u201d all morning. None of them are Greg.\u201d',
      '\u201cCareful what you say near him. He repeats everything. Everything.\u201d',
      '\u201cHe\u2019s telling the marigolds a secret. I dread to think. Last week it was the recipe for his seed cake.\u201d',
      '\u201cHe loves your Mochi. He\u2019s been saying \u2018pretty kitty\u2019 for ten minutes straight.\u201d',
    ],
    chat: [
      '\u201cMango helps me look after the flowerbeds. He shouts at anyone who steps on the marigolds.\u201d',
      '\u201cHe\u2019s picked up a few words from a rude gentleman on the bench. We won\u2019t repeat those.\u201d',
      '\u201cThe daisies are late this year, the roses are showing off, and Mango takes all the credit. Honestly, he\u2019s got a future in management.\u201d',
      'Mango squawks: \u201cRin! Rin! Pretty kitty!\u201d and bobs his head at Mochi.',
    ],
    petSay: '\u201cHe\u2019ll say \u2018thank you\u2019. Or \u2018sausages\u2019. Hard to tell.\u201d',
    petReact: 'Mango fluffs his chest, bows solemnly, and announces: \u201cFuck off, Harry!\u201d Priya hides her face.',
    inviteYes: '\u201cOh, Mango would adore a visit! He\u2019s been talking about your windowsill all week.\u201d',
    guestHi: 'Priya and Mango are here! Mango is critiquing the curtains and has already learned the word \u201csnack\u201d.',
    gift: { id: 'maplewood-posy', prop: 'posy', name: 'Maplewood Posy', desc: 'a jam-jar posy of marigolds, daisies and one pink rose cut from the park beds this morning \u2014 \u201cso you\u2019ve always got a bit of the park at home.\u201d' },
  },
};

export const NEIGHBOUR_IDS = ['danny', 'noya', 'harry', 'bram', 'greta', 'tank', 'callum', 'winnie', 'marv', 'priya'];
export const FRIEND_IDS = NEIGHBOUR_IDS.filter((id) => PARK_NEIGHBOURS[id].kind === 'friend');

/* ---------------- the robber ---------------- */

export const PARK_ROBBER = {
  key: 'robber', name: 'The Maplewood Mugger', role: 'suspiciously quick on his feet',
  hello: 'A bloke in a striped jumper and a coat with far too many pockets bumps right into you. \u201cWhoa, sorry, love \u2014 mind your bag.\u201d',
  lines: [
    'He\u2019s gone before you can say \u201chey!\u201d. Your treat-token pouch feels noticeably lighter.',
    'By the time you look up, he\u2019s already vaulted the fence. Mochi boos at him from the path, which is the most Mochi can do.',
    'A pigeon watches him run. Even the pigeon looks disappointed in him.',
    'He ducks behind the bench and comes out the other side in a completely different hat. You decide not to follow.',
    'He drops one (1) button as he runs. You keep it. It feels like a small victory.',
  ],
};

/* ---------------- keepsakes: what friends bring the first time they visit ---------------- */

export function parkGiftFor(key) {
  const def = PARK_NEIGHBOURS[key];
  return (def && def.gift) || null;
}

export function parkHasGift(state, key) {
  return !!(state.park && state.park.gifts && state.park.gifts[key]);
}

/** Marks the friend's house-warming gift as given. Returns the gift if this is the first time, else null. */
export function parkGiveGift(state, key) {
  const gift = parkGiftFor(key);
  if (!gift) return null;
  const p = ensureParkState(state);
  if (p.gifts[key]) return null;
  p.gifts[key] = gift.id;
  return gift;
}

/* ---------------- encounter + friendship rules ---------------- */

/** Small deterministic PRNG so the day's encounter can be re-rolled identically for the same day. */
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Who is in the park on a given day. Deterministic for the day: a 1-in-20 chance of the robber,
 * otherwise one of the ten neighbours (never the same one twice in a row when that is known).
 */
export function rollParkEncounter(day, lastKey = null) {
  const rnd = mulberry(((Number(day) || 1) * 2654435761) ^ 0x51ed270b);
  if (rnd() < ROBBER_CHANCE) return 'robber';
  const pool = NEIGHBOUR_IDS.slice();
  let i = Math.floor(rnd() * pool.length);
  if (pool[i] === lastKey) i = (i + 1) % pool.length;
  return pool[i];
}

function ensureParkState(state) {
  if (!state.park || typeof state.park !== 'object') {
    state.park = { visitedEver: false, lastKey: null, days: {}, friends: {}, guest: null, gifts: {} };
  }
  const p = state.park;
  if (typeof p.visitedEver !== 'boolean') p.visitedEver = false;
  if (!p.friends || typeof p.friends !== 'object') p.friends = {};
  if (!p.days || typeof p.days !== 'object') p.days = {};
  if (!p.gifts || typeof p.gifts !== 'object') p.gifts = {};
  if (!('lastKey' in p)) p.lastKey = null;
  if (!('guest' in p)) p.guest = null;
  return p;
}

export function parkState(state) { return ensureParkState(state); }

/**
 * The park encounter for `day` (remembered per day, so pressing "day back" and returning to a day
 * you already visited brings back the same neighbour, with your chats and robberies intact).
 * The first ever visit is always Harry; every later day is rolled once.
 * rec = { day, key, chatted, robbed, stolen, met: null | { day, lines, petLine, chats, dayCount, friend } }
 */
export function parkDayEncounter(state, day) {
  const p = ensureParkState(state);
  const d = Number(day) || 1;
  if (p.days[d]) return p.days[d];
  const prevDay = d - 1;
  const lastKey = (p.days[prevDay] && p.days[prevDay].key !== 'robber') ? p.days[prevDay].key : p.lastKey;
  const key = p.visitedEver ? rollParkEncounter(d, lastKey) : FIRST_ENCOUNTER;
  const rec = { day: d, key, chatted: false, robbed: false, stolen: 0, met: null };
  p.days[d] = rec;
  p.lastKey = key;
  p.visitedEver = true;
  // remember only the most recent days so the save stays small
  const keys = Object.keys(p.days).map(Number).sort((a, b) => a - b);
  while (keys.length > MAX_REMEMBERED_DAYS) { const old = keys.shift(); delete p.days[old]; }
  return rec;
}

export function parkKind(key) {
  if (key === 'robber') return 'robber';
  return PARK_NEIGHBOURS[key] ? PARK_NEIGHBOURS[key].kind : 'oneoff';
}

/** Sorted list of distinct days on which Rin has chatted with this neighbour. */
export function parkFriendDays(state, key) {
  const p = ensureParkState(state);
  const days = Array.isArray(p.friends[key]) ? p.friends[key] : [];
  return days.slice().sort((a, b) => a - b);
}

export function parkIsFriend(state, key) {
  if (parkKind(key) !== 'friend') return false;
  return parkFriendDays(state, key).length >= FRIEND_DAYS_NEEDED;
}

/** How many more different days of chatting are needed before this neighbour becomes a friend. */
export function parkFriendDaysLeft(state, key) {
  if (parkKind(key) !== 'friend') return Infinity;
  return Math.max(0, FRIEND_DAYS_NEEDED - parkFriendDays(state, key).length);
}

/**
 * Chat with the day's neighbour. The first chat of the day is their proper chat (and, for friend
 * types, marks today as one of the days you've spent together). Returns what the card should show.
 */
export function parkChatWith(state, key, day) {
  const rec = parkDayEncounter(state, day);
  if (rec.key !== key || key === 'robber' || !PARK_NEIGHBOURS[key]) return null;
  const def = PARK_NEIGHBOURS[key];
  const p = ensureParkState(state);
  const firstToday = !rec.chatted;
  rec.chatted = true;
  if (!rec.met) rec.met = { day: rec.day, lines: [def.hello], petLine: def.pet ? def.pet.line : '', chats: 0, dayCount: 0, friend: false };
  let lines;
  if (firstToday) { lines = def.chat.slice(); rec.met.chats = 1; }
  else {
    // rotate through their shorter lines, starting at a spot that depends on the day and how often
    // you've already chatted with them in the park
    const seen = Object.keys(p.days).reduce((n, d) => n + (p.days[d] && p.days[d].key === key && p.days[d].chatted ? 1 : 0), 0);
    const idx = (seen + rec.met.chats) % def.again.length;
    lines = def.again.slice(idx, idx + 1);
    rec.met.chats++;
  }
  if (def.kind === 'friend') {
    const days = Array.isArray(p.friends[key]) ? p.friends[key] : [];
    if (!days.includes(day)) days.push(day);
    p.friends[key] = days;
  }
  const days = parkFriendDays(state, key);
  const friend = parkIsFriend(state, key);
  rec.met.day = rec.day;
  rec.met.lines = lines;
  rec.met.dayCount = days.length;
  rec.met.friend = friend;
  return { rec, def, days: days.length, friend, firstToday, lines: rec.met.lines };
}

/** Petting the animal: swaps the card's pet line for what the animal actually does. */
export function parkPetWith(state, key, day) {
  const rec = parkDayEncounter(state, day);
  if (rec.key !== key || key === 'robber' || !PARK_NEIGHBOURS[key]) return null;
  const def = PARK_NEIGHBOURS[key];
  if (!rec.met) rec.met = { day: rec.day, lines: [def.hello], petLine: '', chats: 0, dayCount: parkFriendDays(state, key).length, friend: parkIsFriend(state, key) };
  rec.met.petLine = def.petReact || (def.pet && def.pet.line) || '';
  return def;
}

/** The robber's haul: 30 treat tokens (or whatever is left if you have less). */
export function parkRobberSteal(coins) {
  const have = Math.max(0, Math.floor(Number(coins) || 0));
  const stolen = Math.min(ROBBER_STEAL, have);
  return { stolen, left: have - stolen };
}

/** Is a park friend currently visiting the flat? */
export function parkGuestActive(state, totalMinutes) {
  const g = state.park && state.park.guest;
  if (!g || !g.key || !PARK_NEIGHBOURS[g.key]) return false;
  return !(Number.isFinite(g.until) && Number(totalMinutes) >= g.until);
}

export function parkGuestKey(state) {
  const g = state.park && state.park.guest;
  return g && g.key && PARK_NEIGHBOURS[g.key] ? g.key : null;
}

/** Start a home visit from the phone. Returns the guest record, or null if they can't come right now. */
export function parkStartGuest(state, key, totalMinutes) {
  const def = PARK_NEIGHBOURS[key];
  if (!def || def.kind !== 'friend' || !parkIsFriend(state, key)) return null;
  if (parkGuestActive(state, totalMinutes)) return null;
  const p = ensureParkState(state);
  p.guest = { key, until: Number(totalMinutes) + GUEST_STAY_MINUTES };
  return p.guest;
}
