/* What you see and touch: the camera, the table, the panel, and what your hands do to them. */
import { ROUNDS } from './rounds.js';
import {
  KEYS,
  FIRST,
  roundOf,
  secretOf,
  limitOf,
  worthToYou,
  pro,
  newGame,
  MOVES,
  line,
  available,
  answers,
  tag,
  say,
  answer,
  silence,
  offer,
  sign,
  walk,
  result,
  verdict,
  steps,
} from './engine.js';
import { LOOK, RW, RH, hall, room } from './art.js';

const $ = q => document.querySelector(q),
  NS = 'http://www.w3.org/2000/svg';

const calm = matchMedia('(prefers-reduced-motion:reduce)');

const esc = x =>
  String(x).replaceAll(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const wait = ms =>
  new Promise(done => {
    setTimeout(done, calm.matches ? 0 : ms);
  });

const ease = t => 1 - (1 - t) ** 3,
  clamp = (x, a, b) => Math.max(a, Math.min(b, x)),
  mix = (a, b, k) => a + (b - a) * k;

/* For the pens and the watch, which nobody can grab. Everything you can touch uses the springs below. */
const tween = (ms, f, e = ease) =>
  new Promise(done => {
    if (calm.matches || document.hidden) {
      f(1);
      done();

      return;
    }

    let t0,
      over = false;

    const end = () => {
      if (!over) {
        over = true;
        f(1);
        done();
      }
    };

    const go = t => {
      if (over) {
        return;
      }

      t0 ??= t;
      const k = (t - t0) / ms;

      if (k >= 1) {
        return end();
      }

      f(e(k));
      requestAnimationFrame(go);
    };

    requestAnimationFrame(go);
    setTimeout(end, ms + 500);
  });

const store = {
  get: k => {
    try {
      return JSON.parse(localStorage.getItem('haggle.' + k));
    } catch {
      return null;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem('haggle.' + k, JSON.stringify(v));
    } catch {
      // private browsing: the game works, it just won’t remember results
    }
  },
};

/* ---------- the state ---------- */
let S = null,
  ui = { phase: 'home' },
  busy = false,
  run = 0;

const scores = () => store.get('scores') || {};

/* A secret you haven’t met yet comes first; after that, any but the last one. */
function nextSecret(id) {
  const all = Object.keys(ROUNDS.find(r => r.id === id).secrets),
    seen = scores()[id]?.seen || [];

  const left = all.filter(x => !seen.includes(x));

  if (left.length) {
    return left[0];
  }

  const others = all.filter(x => x !== seen.at(-1));

  return others[Math.floor(Math.random() * others.length)];
}

const fresh = (id, secret) => {
  S = newGame(id, secret || nextSecret(id));
  ui = {
    phase: 'brief',
    tab: 'ask',
    draft: { ...S.hers },
    seen: 0,
    turned: false,
    marks: {
      price: [{ v: FIRST, w: 'her' }],
      d: [{ v: 0, w: 'her' }],
      p: [{ v: 0, w: 'her' }],
      l: [{ v: 0, w: 'her' }],
    },
  };
};

const R = () => roundOf(S),
  index = () => ROUNDS.findIndex(r => r.id === S.round);

/* ---------- springs ---------- */
/* damping 1 settles without overshoot; below 1 it swings a little. response is how fast it gets there, in seconds. */
const spring = (x = 0) => ({ x, v: 0, to: x, damping: 1, response: 0.4, live: false });

const send = (s, to, o = {}) => {
  Object.assign(s, { to, damping: 1, response: 0.4 }, o, { live: true });
  s.v = o.v ?? s.v;
  kick();
};

function step(s, dt) {
  const w = (2 * Math.PI) / s.response,
    n = 4;

  dt /= n;

  for (let i = 0; i < n; i++) {
    s.v += (w * w * (s.to - s.x) - 2 * s.damping * w * s.v) * dt;
    s.x += s.v * dt;
  }
}

/* Where a flick would come to rest, and how an edge gives way when you pull past it. */
const project = (v, rate = 0.998) => ((v / 1000) * rate) / (1 - rate);
const rubber = (over, size) => (over * size * 0.55) / (size + 0.55 * Math.abs(over));

/* Position and speed of the pointer over the last tenth of a second. */
const tracker = () => {
  let history = [];

  return {
    // always keep the last two points, so a stutter doesn’t erase the speed
    add: (x, t) => {
      history = [...history.filter((p, i) => t - p.t < 100 || i === history.length - 1), { x, t }];
    },
    // a hand that has stopped before letting go has no speed left
    speed: now => {
      const first = history[0],
        last = history.at(-1);

      return history.length < 2 || now - last.t > 120 || last.t <= first.t
        ? 0
        : ((last.x - first.x) / (last.t - first.t)) * 1000;
    },
  };
};

/* ---------- the camera ---------- */
/* turn: how far the table has come round, in degrees. sheet: top edge of the panel on a phone.
   lean: a room you are pressing. peek: look a little lower, at the place where you sign. */
const turn = spring(0),
  sheet = spring(300),
  off = { x: spring(), y: spring(), z: spring(), r: spring(), cx: spring(), cy: spring() };

let W = 900,
  H = 900,
  PW = 0,
  cols = 3,
  lean = null,
  peek = false;

const cam = { x: 0, y: 0, z: 0.2, r: 0, cx: 0, cy: 0 };
const speed = { x: 0, y: 0, z: 0, r: 0, cx: 0, cy: 0 };

const small = matchMedia('(max-width:899px) and (max-aspect-ratio:6/5)');

const WALL = 40,
  spot = i => {
    const rows = 6 / cols;

    return { x: ((i % cols) - (cols - 1) / 2) * (RW + WALL), y: (Math.floor(i / cols) - (rows - 1) / 2) * (RH + WALL) };
  };

const plan = c => ({ w: c * (RW + WALL) + WALL, h: (6 / c) * (RH + WALL) + WALL });
const stops = () => ({ high: 56, mid: clamp(H * 0.37, 200, 430), low: H - 172 });

/* The part of the screen that the panel leaves free. */
const free = () =>
  small.matches
    ? { w: W, h: Math.max(sheet.x, stops().mid) + 26, cx: W / 2, cy: (Math.max(sheet.x, stops().mid) + 26) / 2 }
    : { w: W - PW - 32, h: H, cx: (W - PW - 20) / 2, cy: H / 2 };

/* 0 when the table faces you, 1 when it faces them, whichever way round it was turned. */
const facing = x => 1 - Math.abs((((x % 360) + 360) % 360) - 180) / 180;

/* Where the camera belongs right now. It depends directly on the hand that turns the table or moves the panel. */
function base() {
  const g = free();

  if (!S) {
    const p = plan(cols),
      z = Math.min(g.w / (p.w + 240), g.h / (p.h + 240));

    if (lean === null) {
      return { x: 0, y: 0, z, r: 0, cx: g.cx, cy: g.cy };
    }

    const o = spot(lean);

    return { x: o.x * 0.16, y: o.y * 0.16, z: z * 1.1, r: 0, cx: g.cx, cy: g.cy };
  }

  const o = spot(index()),
    whole = Math.min(g.w / 1070, g.h / 1070),
    near = Math.min(g.w / 650, g.h / 520),
    close = whole < 0.5,
    k = facing(turn.x),
    d = Math.sin(Math.PI * clamp(k, 0, 1));

  const tall = z => 1 - clamp((g.h / z - 520) / 480, 0, 1);

  const a = close ? { x: -4, y: (peek ? 150 : 62) * tall(near), z: near } : { x: 0, y: 0, z: whole },
    zb = Math.min(g.w / 700, g.h / 470),
    b = close ? { x: 74 * tall(zb), y: -268 * tall(zb), z: zb } : a;

  const z = Math.exp(mix(Math.log(a.z), Math.log(b.z), clamp(k, 0, 1))) * (1 - d) + (d * Math.min(g.w, g.h)) / 1480;

  return { x: o.x + mix(a.x, b.x, k), y: o.y + mix(a.y, b.y, k), z, r: turn.x, cx: g.cx, cy: g.cy };
}

const AX = ['x', 'y', 'z', 'r', 'cx', 'cy'],
  lz = Math.log;

function paint() {
  const b = base();

  for (const a of AX) {
    cam[a] = a === 'z' ? b.z * Math.exp(off.z.x) : b[a] + off[a].x;
  }

  $('#cam').setAttribute(
    'transform',
    `translate(${cam.cx} ${cam.cy}) rotate(${cam.r}) scale(${cam.z}) translate(${-cam.x} ${-cam.y})`,
  );

  if (small.matches) {
    $('#panel').style.transform = `translateY(${sheet.x}px)`;
  }

  if (S) {
    showNotes();
  }
}

/* Change anything about the view: the camera leaves from exactly where it is, at the speed it has, and settles in the new place. */
function glide(change, response = 0.62) {
  const was = { ...cam },
    v = { ...speed };

  change();
  const b = base();

  if (calm.matches) {
    for (const a of AX) {
      off[a].x = off[a].v = 0;
      off[a].live = false;
    }

    paint();
    $('#svg').animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 220, easing: 'ease' });

    return;
  }

  for (const a of AX) {
    off[a].x = a === 'z' ? lz(was.z) - lz(b.z) : was[a] - b[a];

    if (a === 'r') {
      off.r.x = ((off.r.x + 540) % 360) - 180 || off.r.x;
    }

    send(off[a], 0, { response, v: v[a] });
  }

  paint();
}

let frameId = 0,
  then = 0,
  slow = 0;

const kick = () => {
  if (!frameId) {
    then = performance.now();
    frameId = requestAnimationFrame(frame);
  }
};

function frame(now) {
  frameId = 0;

  const dt = clamp((now - then) / 1000, 0.001, 1 / 24),
    was = { ...cam };

  slow = now - then > 34 ? slow + 1 : 0;
  then = now;
  let going = false;
  const landed = [];

  if (slow > 24) {
    document.documentElement.classList.add('plain');
  } // a slow device keeps the movement and gives up the see-through panel

  for (const s of [turn, sheet, ...AX.map(a => off[a])]) {
    if (!s.live) {
      continue;
    }

    step(s, dt);
    const fine = s === turn || s === sheet ? 0.3 : s === off.z ? 0.0008 : 0.4;

    if (Math.abs(s.x - s.to) < fine && Math.abs(s.v) < fine * 12) {
      s.x = s.to;
      s.v = 0;
      s.live = false;
      landed.push(s);
    } else {
      going = true;
    }
  }

  paint();

  for (const a of AX) {
    speed[a] = going ? (a === 'z' ? lz(cam.z) - lz(was.z) : cam[a] - was[a]) / dt : 0;
  }

  if (going) {
    then = now;
    frameId = requestAnimationFrame(frame);
  }

  if (landed.includes(turn)) {
    void cameRound();
  }

  if (landed.includes(sheet)) {
    fitSheet();
  }
}

const fitSheet = () => {
  $('#body').style.paddingBottom = small.matches ? Math.max(28, sheet.to - stops().high + 28) + 'px' : '';
  $('#grab').setAttribute(
    'aria-label',
    sheet.to <= stops().high + 1 ? 'Make this panel smaller' : 'Make this panel taller',
  );
};

const look = low => {
  if (peek !== low) {
    glide(() => {
      peek = low;
    }, 0.4);
  }
};

const moveSheet = (where, o) => {
  if (!small.matches) {
    return;
  }

  const y = stops()[where];

  if (calm.matches) {
    sheet.x = sheet.to = y;
    paint();
  } else {
    send(sheet, y, o);
  }

  fitSheet();
};

let sized = false;

function size() {
  const b = $('#stage').getBoundingClientRect(),
    w = Math.max(b.width, 1),
    h = Math.max(b.height, 1);

  PW = $('#panel').offsetWidth;
  const same = w === W && h === H && sized;
  W = w;
  H = h;
  sized = true;
  $('#svg').setAttribute('viewBox', `0 0 ${W} ${H}`);

  if (same) {
    return;
  }

  if (small.matches) {
    sheet.x = sheet.to = stops().mid;
    sheet.live = false;
  } else {
    $('#panel').style.transform = '';
  }

  if (!S) {
    const g = free(),
      fit = c => {
        const p = plan(c);

        return Math.min(g.w / p.w, g.h / p.h);
      },
      c = fit(2) > fit(3) ? 2 : 3;

    if (c !== cols) {
      cols = c;
      drawPlan();
    }
  }

  for (const a of AX) {
    off[a].x = off[a].v = 0;
    off[a].live = false;
  }

  fitSheet();
  paint();
}

/* ---------- the floor plan ---------- */
function drawPlan() {
  const p = plan(cols),
    k = WALL / 2,
    all = [...ROUNDS, null];

  let h = `<clipPath id="walls"><rect x="${-RW / 2}" y="${-RH / 2}" width="${RW}" height="${RH}"/></clipPath><rect x="${-p.w / 2 + 60}" y="${-p.h / 2 + 80}" width="${p.w}" height="${p.h}" fill="#1c191b" opacity=".16"/><rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" fill="#2c3036"/>`;
  all.forEach((r, i) => {
    const o = spot(i);
    h += `<g transform="translate(${o.x} ${o.y})" ${r ? `class="pick" data-room="${r.id}"` : ''}>${r ? room(r, S && S.round === r.id) : hall()}</g>`;
  });
  // doorways between rooms, with the door standing open
  all.forEach((_, i) => {
    const o = spot(i),
      c = i % cols;

    if (c < cols - 1) {
      h += `<g transform="translate(${o.x + RW / 2} ${o.y + 420})"><rect x="-4" y="-120" width="${WALL + 8}" height="240" fill="#b7a78d"/><rect x="${k - 10}" y="-120" width="230" height="20" fill="#f4f1ea" stroke="#2c3036" stroke-width="5" transform="rotate(24 ${k} -110)"/></g>`;
    }

    if (i + cols < 6) {
      h += `<g transform="translate(${o.x + 480} ${o.y + RH / 2})"><rect x="-120" y="-4" width="240" height="${WALL + 8}" fill="#b7a78d"/><rect x="-120" y="${k - 10}" width="230" height="20" fill="#f4f1ea" stroke="#2c3036" stroke-width="5" transform="rotate(-24 -120 ${k})"/></g>`;
    }
  });
  $('#cam').innerHTML = h;
  $('#svg').setAttribute(
    'aria-label',
    S
      ? `${R().place}, seen from above. ${R().nick}’s notebook, drink and pen are on the far side of the table. The ${R().form[0].toLowerCase()} lies between you.`
      : 'A floor plan of five rooms seen from above, with one meeting table in each.',
  );
}

/* ---------- moving parts on the table you sit at ---------- */
let shown = 40;

/* The meeting runs from 10:00 to 10:40. The pink part of the watch is the time left. */
const onDial = a => `${Math.sin((a * Math.PI) / 30) * 46} ${-Math.cos((a * Math.PI) / 30) * 46}`;

function clock(left) {
  const m = 40 - left;

  $('#min')?.setAttribute('transform', `rotate(${m * 6})`);
  $('#hour')?.setAttribute('transform', `rotate(${300 + m / 2})`);
  $('#wedge')?.setAttribute('d', left > 0.2 ? `M0 0L${onDial(m)}A46 46 0 ${left > 30 ? 1 : 0} 1 ${onDial(40)}Z` : '');
}

const tick = to => {
  const a = shown;
  to = Math.max(0, to);
  shown = to;

  return tween(700, k => clock(a + (to - a) * k));
};

const REST = { 1: { x: 262, y: 68, r: 86 }, 2: { x: -74, y: -118, r: 262 } },
  pens = { 1: { ...REST[1] }, 2: { ...REST[2] } };

const setPen = n => {
  const { x, y, r } = pens[n];
  $('#pen' + n)?.setAttribute('transform', `translate(${x} ${y}) rotate(${r})`);
  $(`#pen${n}s`)?.setAttribute('transform', `translate(${x + 8} ${y + 12}) rotate(${r})`);
};

const pen = (n, to, ms = 320) => {
  const a = { ...pens[n] },
    id = run;

  return tween(ms, k => {
    if (id !== run) {
      return;
    }

    for (const q of ['x', 'y', 'r']) {
      pens[n][q] = a[q] + (to[q] - a[q]) * k;
    }

    setPen(n);
  });
};

const rot = (x, y, deg, ox, oy) => {
  const a = (deg * Math.PI) / 180;

  return { x: ox + x * Math.cos(a) - y * Math.sin(a), y: oy + x * Math.sin(a) + y * Math.cos(a) };
};

const onPad = (x, y) => rot(x, y, 177, 176, -262),
  onForm = (x, y) => rot(x, y, -1.6, 2, 158);

/* Handwriting you can’t read: one looping line per word. */
function scrawl(text, x, y) {
  let h = 7;
  const rnd = () => (h = (h * 16_807 + text.length) % 2_147_483_647) / 2_147_483_647;
  let d = '';

  for (const w of text.split(' ')) {
    d += `M${x} ${y}`;

    for (let i = 0; i < Math.max(2, w.length); i++) {
      const u = -5 - rnd() * 9,
        s = 5 + rnd() * 3;

      d += `q${s * 0.2} ${u} ${s * 0.6} ${u * 0.5}t${s * 0.5} ${-u * 0.5}`;
      x += s * 1.1;
    }

    x += 10;

    if (x > 168) {
      break;
    }
  }

  return { d, end: Math.min(x, 172) };
}

const noteY = i => -154 + i * 29;
let noteTop = 0;

const scrollNotes = (n, ms) => {
  const y = -Math.max(0, n - 12) * 29,
    a = noteTop,
    g = $('#notes');

  noteTop = y;

  return ms
    ? tween(ms, k => g.setAttribute('transform', `translate(0 ${a + (y - a) * k})`))
    : g.setAttribute('transform', `translate(0 ${y})`);
};

function addNote(e, i, done) {
  const line = scrawl(e.short, -172, noteY(i)),
    p = document.createElementNS(NS, 'path'),
    t = document.createElementNS(NS, 'text');

  p.setAttribute('d', line.d);
  p.setAttribute('class', 'scr');
  p.setAttribute('pathLength', 1);
  p.setAttribute(
    'style',
    `fill:none;stroke:#17151a;stroke-width:${e.big ? 3.4 : 2.2};stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1;stroke-dashoffset:${done ? 0 : 1};opacity:1`,
  );
  t.setAttribute('class', 'hers');
  t.setAttribute('x', -174);
  t.setAttribute('y', noteY(i));
  t.setAttribute('font-size', LOOK[S.round].fs - 1.5);
  t.setAttribute('opacity', 0);
  t.textContent = e.short;
  $('#notes').append(p, t);
  const w = t.getComputedTextLength();

  if (w > 352) {
    t.setAttribute('textLength', 352);
    t.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  }

  return { p, line };
}

function drawNotes() {
  $('#notes').textContent = '';
  S.log.forEach((e, i) => addNote(e, i, true));
  scrollNotes(S.log.length, 0);
  legible = -1;
  showNotes();
}

/* The scrawl turns into words as the table comes round, and back into scrawl if you turn it away. */
let legible = -1;

function showNotes() {
  const k = Math.max(0, Math.min(1, (facing(turn.x) * 180 - 95) / 75));

  if (k === legible || !$('#notes')) {
    return;
  }

  legible = k;

  const all = [...$('#notes').children],
    n = all.length / 2;

  for (let i = 0; i < n; i++) {
    const q = Math.max(0, Math.min(1, k * (1 + n * 0.1) - i * 0.1));
    all[i * 2].style.opacity = 1 - q;
    all[i * 2 + 1].setAttribute('opacity', q);
  }
}

async function write(e, i, id) {
  await scrollNotes(i + 1, i > 11 ? 200 : 0);

  if (id !== run) {
    return;
  }

  const { p, line } = addNote(e, i, false),
    y = noteY(i) + noteTop;

  await pen(2, { ...onPad(-172, y), r: 218 }, 340);

  if (id !== run) {
    return;
  }

  await tween(
    e.big ? 1500 : 850,
    k => {
      p.style.strokeDashoffset = 1 - k;

      if (id !== run) {
        return;
      }

      const q = onPad(-172 + (line.end + 172) * k, y - 4 + Math.sin(k * 60) * 4);
      pens[2] = { ...q, r: 218 + Math.sin(k * 47) * 4 };
      setPen(2);
    },
    t => t,
  );

  if (id === run) {
    await pen(2, e.cap ? { x: -100, y: -96, r: 300 } : REST[2], 380);
  }
}

const sip = async () => {
  const c = $('#cup');
  await tween(420, k => c.setAttribute('transform', `translate(${30 * k} ${-190 * k}) scale(${1 + 0.16 * k})`));
  await wait(500);
  await tween(480, k =>
    c.setAttribute('transform', `translate(${30 * (1 - k)} ${-190 * (1 - k)}) scale(${1.16 - 0.16 * k})`),
  );
};

/* The form keeps every crossed-out number, so you can see the whole haggle on paper. */
const ROW = { price: -58, d: -8, p: 42, l: 92 };

function drawForm() {
  const g = $('#form');
  g.textContent = '';

  const long = R().show(FIRST).length > 5,
    plan = ui.phase === 'talk' && ui.tab === 'offer' && !S.pending && !S.over && !S.last ? ui.draft : null;

  const el = (n, at, t) => {
    const e = document.createElementNS(NS, n);

    for (const k in at) {
      e.setAttribute(k, at[k]);
    }

    if (t) {
      e.textContent = t;
    }

    g.append(e);

    return e;
  };

  for (const k of ['price', 'd', 'p', 'l']) {
    const price = k === 'price',
      now = S.hers[price ? 'q' : k],
      want = plan ? plan[price ? 'q' : k] : now;

    const all = want === now ? ui.marks[k] : [...ui.marks[k], { v: want, w: 'pencil' }];

    let n = price ? 4 : 2,
      x;

    do {
      // drop the oldest one if the row is full
      g.querySelectorAll('.' + k).forEach(e => e.remove());
      x = -88;
      const list = all.slice(-n);
      list.forEach((m, i) => {
        const next = list[i + 1],
          struck = next && next.w !== 'pencil',
          big = !next || !struck,
          you = m.w !== 'her',
          y = ROW[k];

        const fs =
          (price ? (big ? (long ? 38 : 44) : long ? 25 : 31) : big ? 28 : 21) *
          (you ? 1 : LOOK[S.round].fs / 25) *
          (next && !struck ? 0.82 : 1);

        const w = el(
          'text',
          {
            class: (you ? 'yours ' : 'hers ') + k,
            x,
            y,
            'font-size': fs * (you ? 0.96 : 1),
            opacity: m.w === 'pencil' ? 0.5 : 1,
          },
          price ? R().show(m.v) : R().terms[k].opts[m.v],
        ).getComputedTextLength();

        if (struck) {
          el('path', {
            class: k,
            d: `M${x - 4} ${y - fs * 0.2}q${w * 0.4} ${-fs * 0.22} ${w + 8} ${-fs * 0.08}`,
            stroke: next.w === 'you' ? '#1f3fbf' : '#17151a',
            'stroke-width': 3,
            fill: 'none',
            'stroke-linecap': 'round',
          });
        }

        x += w + 13;
      });
      n--;
    } while (x > 204 && n > 0);
  }

  if (S.extra) {
    el('text', { class: 'hers', x: 26, y: 130, 'font-size': 25 }, '+ ' + R().nibble.extra);
  }
}

const mark = (o, w) => {
  for (const k of ['price', 'd', 'p', 'l']) {
    const a = ui.marks[k],
      v = k === 'price' ? o.q : o[k];

    if (a.at(-1).v !== v) {
      a.push({ v, w });
    }
  }
};

async function penOnForm(n) {
  const a = onForm(20, -66);
  await pen(n, { ...a, r: n === 1 ? 42 : 222 }, 300);
  const id = run;
  await tween(
    420,
    k => {
      if (id !== run) {
        return;
      }

      pens[n].x = a.x + k * 50;
      pens[n].y = a.y + Math.sin(k * 26) * 6;
      setPen(n);
    },
    t => t,
  );
}

function card(open) {
  const X = secretOf(S),
    t = { d: 0, p: 0, l: 0 },
    L = o => R().show(Math.ceil(limitOf(S, o)));

  $('#lim1').textContent = L(t);
  t[X.key] = 2;

  for (const q of ['#lim1', '#lim2']) {
    $(q).setAttribute('font-size', ((R().show(FIRST).length > 6 ? 25 : 30) * LOOK[S.round].fs) / 25);
  }

  $('#lim2').textContent = L(t);
  const a = $('#lim2a');
  a.textContent = 'With ' + X.word.replace(/^(a|an|the) /, '');
  a.removeAttribute('textLength');

  if (a.getComputedTextLength() > 164) {
    a.setAttribute('textLength', 164);
    a.setAttribute('lengthAdjust', 'spacingAndGlyphs');
  }

  $('#cardface').setAttribute('opacity', open ? 1 : 0);
  $('#cardback').setAttribute('opacity', open ? 0 : 1);
}

function drawSigned(on = S.over === 'deal') {
  const mine = on || ui.signed;
  $('#sig1').style.strokeDashoffset = mine ? 0 : 1.02;
  $('#sig1').style.opacity = mine ? 1 : 0;
  $('#sig2').style.opacity = on ? 1 : 0;
  const w = $('#sig2').getComputedTextLength();

  if (w > 160) {
    $('#sig2').setAttribute('textLength', 160);
    $('#sig2').setAttribute('lengthAdjust', 'spacingAndGlyphs');
  }
}

function drawAll() {
  $('.app').classList.toggle('in', Boolean(S));

  if (S) {
    const L = LOOK[S.round];
    document.documentElement.style.setProperty('--hand', `"${L.font}"`);
    document.documentElement.style.setProperty('--hand-size', L.fs + 1 + 'px');
  }

  drawPlan();

  if (!S) {
    return;
  }

  pens[1] = { ...REST[1] };
  pens[2] = { ...REST[2] };
  setPen(1);
  setPen(2);
  noteTop = 0;
  drawForm();
  drawNotes();
  shown = Math.max(0, S.time);
  clock(shown);
  drawSigned();
  card(ui.turned);
}

async function flip() {
  const c = $('#card');
  await tween(260, k => c.setAttribute('transform', `scale(${Math.max(0.02, 1 - k)} 1)`));
  card(true);
  await tween(320, k => c.setAttribute('transform', `scale(${Math.max(0.02, k)} 1)`));
  c.removeAttribute('transform');
}

/* ---------- the panel ---------- */
const BACK =
  '<button class="back" data-home><svg viewBox="0 0 12 20" width="11" height="18" aria-hidden="true"><path d="M10 2 2 10l8 8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>Tables</button>';

const show = (title, right, body) => {
  closeAsk();
  $('#head').innerHTML = title ? `${BACK}<h1>${title}</h1><span class="time">${right || ''}</span>` : '';
  $('#body').innerHTML = body;
};

const toTop = () => {
  $('#body').scrollTop = 0;
  $('#body').classList.remove('under');
};

const list = (h, items, from = 99) =>
  `<section class="know"><h2>${h}</h2><ul>${items.map((f, i) => `<li class="${i >= from ? 'new' : ''}">${esc(f)}</li>`).join('')}</ul></section>`;

const know = () => list('What you know', [...R().knows, ...S.facts], R().knows.length + ui.seen);

const versus = v => {
  const [a, b] = R().worth(Math.abs(v)),
    t = b ? ' ' + b : '';

  return v
    ? `<b>${a} ${v > 0 ? 'better' : 'worse'}</b> than your backup plan.${t}`
    : '<b>the same</b> as your backup plan.';
};

function home() {
  const sc = scores(),
    done = ROUNDS.filter(r => sc[r.id]),
    avg = done.length ? Math.round(done.reduce((a, r) => a + sc[r.id].pct, 0) / done.length) : 0;

  show(
    '',
    '',
    `<section class="brief"><p class="name">Negotiation Simulator</p><h1>Make the deal. Then read their notes.</h1>
    <p>At each table, somebody needs something and won’t say what. You have 40 minutes to find out, agree and sign.</p>
    <p>They write things down while you talk. When the meeting ends, you turn the table around and read it all.</p></section>
    <ul class="group tables">${ROUNDS.map(r => {
      const L = LOOK[r.id],
        b = sc[r.id];

      return `<li><button data-room="${r.id}"><i style="background:${L.top};border-color:${L.edge}"></i><span><b>${r.job}</b><small>${r.place}, with ${r.nick}</small></span><em>${b ? `<strong>${b.pct}%</strong>of the best deal` : 'Not played'}</em></button></li>`;
    }).join('')}</ul>
    <p class="fine">${done.length === 5 ? `You’ve sat at all five tables. Your average is ${avg}% of the best deal. ` : 'Start with the jars. The later tables are harder. '}All people and companies here are invented.</p>
    <p class="fine">Created by Ashir Mansuri. MIT License.</p>`,
  );
}

function brief() {
  const r = R(),
    n = (scores()[r.id]?.seen || []).length;

  show(
    r.place,
    '',
    `<section class="brief"><h1>${r.job}</h1><p>${r.intro}</p>${n ? `<p>It’s the same meeting, but something different may be on ${pro(S).her} mind today.</p>` : ''}
    <button class="btn go wide" id="sit">Sit down</button></section>${list('Before you go in', [...r.knows, 'You have 40 minutes. Never sign a deal that is worse than your backup plan.'])}`,
  );
}

const opening = () => ({ you: null, her: R().open[0], see: R().open[1] });
const lastEntry = () => S.log.at(-1) || opening();

function talk(e, step) {
  const q = e.asks && S.pending ? `<p class="her">${esc(e.asks)}</p>` : '';

  return `<section class="talk" id="talk" tabindex="-1" aria-live="polite">${e.you ? `<p class="you">${esc(e.you)}</p>` : e.kind === 'silence' ? '<p class="you">You say nothing.</p>' : ''}${step === 'wait' ? '' : `<div class="fresh"><p class="her">${esc(e.her)}</p>${q}<p class="see">${esc(e.see)}</p></div>`}</section>`;
}

const TABS = { ask: 'Ask', if: 'What if', tell: 'Tell', offer: 'Offer' };

const signButton = strong =>
  `<button class="btn hold ${strong ? 'go' : ''}" data-act="sign"><span>Hold to sign at ${R().show(S.hers.q)}</span><u aria-hidden="true">Hold to sign at ${R().show(S.hers.q)}</u></button>`;

const LEAVE = '<button class="btn" data-act="walk">Walk away</button>';

function options() {
  if (S.pending) {
    return `<ul class="group opts">${Object.entries(answers(S))
      .map(([k, v]) => `<li><button data-answer="${k}"><b>${esc(v[0])}</b></button></li>`)
      .join('')}</ul>`;
  }

  const v = worthToYou(S, S.hers);

  if (S.last) {
    return `<p class="worth ${v < 0 ? 'bad' : ''}">${pro(S).Her} last offer is ${versus(v)}</p><div class="acts">${signButton(true)}${LEAVE}</div>`;
  }

  const ids = available(S).filter(k => MOVES[k][0] === ui.tab),
    at = Object.keys(TABS).indexOf(ui.tab);

  const body =
    ui.tab === 'offer'
      ? offerForm()
      : `<ul class="group opts" role="tabpanel">${ids.map(k => `<li><button data-say="${k}"><b>${esc(line(S, k))}</b><i>${MOVES[k][1]} min</i></button></li>`).join('') || '<li class="none">You’ve said everything on this list.</li>'}</ul>`;

  return `<div class="seg tabs" role="tablist" style="--n:4;--at:${at}"><u></u>${Object.entries(TABS)
    .map(([k, t]) => `<button role="tab" id="tab-${k}" aria-selected="${ui.tab === k}" data-tab="${k}">${t}</button>`)
    .join('')}</div>${body}
    <div class="acts">${signButton()}${S.numberJustSaid ? '<button class="btn" data-act="silence">Say nothing</button>' : ''}${LEAVE}</div>`;
}

function offerForm() {
  const o = ui.draft,
    r = R(),
    lo = Math.min(38 * r.up, FIRST * r.up),
    hi = Math.max(38 * r.up, FIRST * r.up);

  const seg = k =>
    `<fieldset><legend>${r.terms[k].name}</legend><div class="seg terms" style="--n:3;--at:${o[k]}"><u></u>${r.terms[k].opts.map((t, i) => `<label><input type="radio" name="t-${k}" id="t-${k}-${i}" value="${i}" ${o[k] === i ? 'checked' : ''}><span>${t}<small>${r.terms[k].cost[i] ? `costs ${r.amt(r.terms[k].cost[i])}` : 'no cost'}</small></span></label>`).join('')}</div></fieldset>`;

  return `<div class="offer" role="tabpanel"><div class="price"><label for="price">${r.priceLong}</label><output id="pout" for="price"></output><span class="steps"><button data-step="-1" aria-label="${r.less}">−</button><button data-step="1" aria-label="${r.more}">+</button></span><input type="range" id="price" min="${lo}" max="${hi}" value="${o.q * r.up}"></div>${seg('d')}${seg('p')}${seg('l')}<p id="worth"></p><button class="btn go wide" data-act="offer">Offer this to ${r.nick}</button></div>`;
}

/* The number, the slider and the pencil marks on the form all follow your hand. */
function follow() {
  const el = $('#worth');

  if (!el) {
    return;
  }

  const v = worthToYou(S, ui.draft),
    at = R().show(ui.draft.q),
    p = $('#price');

  el.className = 'worth' + (v < 0 ? ' bad' : '');
  el.innerHTML = 'This is ' + versus(v);
  $('#pout').textContent = at;
  p.value = ui.draft.q * R().up;
  p.setAttribute('aria-valuetext', at);
  p.style.setProperty('--full', ((p.value - p.min) / (p.max - p.min)) * 100 + '%');
  drawForm();
}

function panel(step) {
  if (ui.phase === 'home') {
    return home();
  }

  if (ui.phase === 'brief') {
    return brief();
  }

  if (ui.phase === 'end') {
    return ending();
  }

  const e = lastEntry(),
    top = $('#body').scrollTop,
    t = Math.max(0, S.time);

  const foot =
    step === 'wait'
      ? ''
      : S.over
        ? `<button class="btn go wide" id="turn">${S.over === 'deal' ? 'Turn the table around' : `Read ${pro(S).her} notes anyway`}</button><p class="hint">You can also take hold of the table and turn it yourself.</p>`
        : options();

  show(
    R().job,
    S.over
      ? ''
      : S.pending === 'nibble'
        ? `Before ${R().nick} signs`
        : `<span class="${t <= 10 ? 'late' : ''}">${t ? t + ' min left' : 'Time is up'}</span>`,
    talk(e, step) + foot + (S.over ? '' : know()),
  );

  if (step === 'keep') {
    $('#body').scrollTop = top;
  } else {
    toTop();
  }

  follow();
}

/* ---------- small questions that grow out of the button you pressed ---------- */
let closeAsk = () => {};

function ask(from, title, text, yes, then) {
  closeAsk();

  const box = document.createElement('div'),
    P = $('#panel').getBoundingClientRect(),
    b = from.getBoundingClientRect(),
    up = b.top - P.top > 230;

  box.className = 'ask';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', title);
  box.innerHTML = `<b>${title}</b><p>${text}</p><div><button class="btn" data-no>Not yet</button><button class="btn go" data-yes>${yes}</button></div>`;
  $('#panel').append(box);

  const w = box.offsetWidth,
    left = clamp(b.left - P.left + b.width / 2 - w / 2, 14, P.width - w - 14);

  box.style.left = left + 'px';
  box.style.top = (up ? b.top - P.top - box.offsetHeight - 10 : b.bottom - P.top + 10) + 'px';
  box.style.transformOrigin = `${b.left - P.left + b.width / 2 - left}px ${up ? '100%' : '0'}`;

  const grow = [
      { opacity: 0, transform: calm.matches ? 'none' : 'scale(.86)' },
      { opacity: 1, transform: 'none' },
    ],
    how = { duration: calm.matches ? 160 : 320, easing: SPRING };

  box.animate(grow, how);
  box.querySelector('[data-yes]').focus({ preventScroll: true });

  const away = ev => {
      if (!box.contains(ev.target)) {
        closeAsk();
      }
    },
    key = ev => {
      if (ev.key === 'Escape') {
        closeAsk();
        from.focus({ preventScroll: true });
      }
    };

  closeAsk = () => {
    closeAsk = () => {};

    removeEventListener('pointerdown', away, true);
    removeEventListener('keydown', key);
    box.inert = true;
    box.animate(grow.slice().reverse(), { duration: 160, easing: 'ease-out' }).finished.then(
      () => box.remove(),
      () => box.remove(),
    );
  };

  addEventListener('pointerdown', away, true);
  addEventListener('keydown', key);
  box.addEventListener('click', ev => {
    if (ev.target.closest('[data-yes]')) {
      closeAsk();
      then();
    } else if (ev.target.closest('[data-no]')) {
      closeAsk();
      from.focus({ preventScroll: true });
    }
  });
}

/* ---------- one turn ---------- */
/* A critically damped spring written out as a curve, for small things that are never dragged. */
const SPRING = CSS.supports('transition-timing-function', 'linear(0, 1)')
  ? `linear(${Array.from({ length: 21 }, (_, i) => {
      const t = (i / 20) * 7.5;

      return (1 - (1 + t) * Math.exp(-t)).toFixed(4);
    }).join(',')},1)`
  : 'cubic-bezier(.2,.8,.2,1)';

async function act(f, from) {
  if (busy) {
    return;
  }

  busy = true;

  const id = ++run,
    spot0 = from?.querySelector('b')?.getBoundingClientRect();

  if (small.matches && sheet.to <= stops().high + 1) {
    moveSheet('mid');
  }

  drawNotes();
  ui.seen = S.facts.length;
  const before = { ...S.hers };
  f();

  const e = lastEntry(),
    i = S.log.length - 1;

  if (e.kind === 'offer') {
    mark(e.offer, 'you');
  }

  save();
  panel('wait');
  void tick(S.time);
  drawForm();
  const mine = $('.talk .you'); // what you say travels from the list to the top of the panel

  if (spot0 && mine && !calm.matches) {
    const to = mine.getBoundingClientRect();
    mine.animate(
      [{ transform: `translate(${spot0.left - to.left}px, ${spot0.top - to.top}px)` }, { transform: 'none' }],
      { duration: 460, easing: SPRING },
    );
  }

  if (e.kind === 'offer') {
    await penOnForm(1);
    void pen(1, REST[1], 260);
  } else {
    await wait(e.kind === 'silence' ? 1400 : 460);
  }

  if (id !== run) {
    return;
  }

  const was = e.offer || before,
    moved = S.hers.q !== was.q || KEYS.some(k => S.hers[k] !== was[k]);

  if (moved && S.over !== 'walk') {
    mark(S.hers, 'her');
  }

  busy = false;
  panel();
  $('#talk')?.focus({ preventScroll: true });

  if (moved && S.over !== 'walk') {
    await penOnForm(2);
  }

  if (id !== run) {
    return;
  }

  if (S.over === 'deal') {
    await signing(id);
  }

  if (id !== run) {
    return;
  }

  if (e.sip) {
    await sip();
  }

  if (id === run) {
    await write(e, i, id);
  }
}

async function signing(id) {
  const s1 = $('#sig1'),
    a = onForm(-172, 156);

  drawSigned(true);
  $('#sig2').style.opacity = 0;
  look(true);

  if (!ui.signed) {
    s1.style.strokeDashoffset = 1.02;
    await pen(1, { ...a, r: 42 }, 300);

    if (id !== run) {
      return;
    }

    await tween(
      750,
      k => {
        s1.style.strokeDashoffset = 1 - k;

        if (id !== run) {
          return;
        }

        const q = onForm(-172 + 126 * k, 148 + Math.sin(k * 30) * 9);
        pens[1] = { ...q, r: 42 };
        setPen(1);
      },
      t => t,
    );

    if (id !== run) {
      return;
    }

    void pen(1, REST[1], 320);
  }

  await pen(2, { ...onForm(32, 154), r: 222 }, 380);

  if (id !== run) {
    return;
  }

  await tween(
    700,
    k => {
      $('#sig2').style.opacity = k;

      if (id !== run) {
        return;
      }

      const q = onForm(32 + 130 * k, 150 + Math.sin(k * 34) * 6);
      pens[2] = { ...q, r: 222 };
      setPen(2);
    },
    t => t,
  );

  if (id === run && !calm.matches && !turn.live && !grip) {
    send(turn, 0, { v: 62, damping: 0.55, response: 0.7 });
  } // a nudge: this table turns
}

/* ---------- hold to sign ---------- */
let inking = null;

function ink(btn, ev) {
  if (busy || inking) {
    return;
  }

  closeAsk();

  const fill = btn.querySelector('u'),
    s1 = $('#sig1'),
    h = (inking = { down: true, k: 0, at: performance.now() });

  run++;
  drawNotes();

  for (const n of [1, 2]) {
    pens[n] = { ...REST[n] };
    setPen(n);
  }

  btn.setPointerCapture(ev.pointerId);
  btn.classList.add('down');
  s1.style.opacity = 1;
  look(true);

  const up = () => {
    h.down = false;
    btn.classList.remove('down');

    if (performance.now() - h.at < 260) {
      h.tap = true;
    }
  };

  btn.addEventListener('pointerup', up, { once: true });
  btn.addEventListener('pointercancel', up, { once: true });
  let last = performance.now();

  const loop = now => {
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    h.k = clamp(h.k + (h.down ? dt / 0.95 : -dt / 0.32), 0, 1);
    fill.style.clipPath = `inset(0 ${(1 - h.k) * 100}% 0 0)`;
    s1.style.strokeDashoffset = 1.02 - h.k * 1.02;
    const q = onForm(-172 + 126 * h.k, 148 + Math.sin(h.k * 30) * 9);
    pens[1] = h.k ? { ...q, r: 42 } : { ...REST[1] };
    setPen(1);

    if (h.k >= 1) {
      inking = null;
      ui.signed = true;
      navigator.vibrate?.(12);
      void act(() => sign(S));
      void pen(1, REST[1], 320);

      return;
    }

    if (h.down || h.k > 0) {
      return void requestAnimationFrame(loop);
    }

    inking = null;
    s1.style.opacity = 0;
    look(false);

    if (h.tap && btn.isConnected) {
      askSign(btn);
    }
  };

  requestAnimationFrame(loop);
}

const askSign = btn => {
  const v = worthToYou(S, S.hers);
  ask(btn, `Sign at ${R().show(S.hers.q)}?`, `That’s ${versus(v)}`, 'Sign', () => act(() => sign(S)));
};

/* ---------- the table turns ---------- */
const turnTable = () => {
  if (busy) {
    return;
  }

  closeAsk();
  moveSheet('mid');

  if (calm.matches) {
    return void glide(() => {
      turn.x = turn.to = 180;
      void cameRound();
    });
  }

  send(turn, turn.x < -20 ? -180 : 180, { damping: 0.92, response: 0.85 });
};

/* Runs whenever the table comes to rest. The first time it rests facing them, the meeting is over. */
async function cameRound() {
  if (!S) {
    return;
  }

  ui.turned = facing(turn.to) === 1;
  turn.x = turn.to = ui.turned ? 180 : 0; // the same place, counted from the start again
  paint();
  save();

  if (!ui.turned || ui.phase !== 'talk' || !S.over) {
    return;
  }

  const id = ++run;
  navigator.vibrate?.(12);
  drawForm();
  drawNotes();
  drawSigned();

  for (const n of [1, 2]) {
    pens[n] = { ...REST[n] };
    setPen(n);
  }

  const all = scores(),
    was = all[S.round] || { pct: 0, seen: [] },
    p = result(S).pct;

  all[S.round] = { pct: Math.max(was.pct, p), seen: [...was.seen.filter(x => x !== S.secret), S.secret] };
  store.set('scores', all);
  ui.phase = 'end';
  busy = false;
  save();
  panel();
  $('#end')?.focus({ preventScroll: true });
  await wait(250);

  if (id === run) {
    await flip();
  }
}

/* ---------- after the table turns ---------- */
function ending() {
  const r = result(S),
    [h, p] = verdict(S),
    X = secretOf(S),
    P = pro(S),
    rd = R(),
    wide = v => (Math.max(0, v) / Math.max(r.max, r.her)) * 100,
    next = ROUNDS[index() + 1],
    offers = S.log.some(e => e.kind === 'offer');

  show(
    rd.job,
    '',
    `<article class="end" id="end" tabindex="-1"><h1>${h}</h1><p>${p}</p>
    <h2>What ${P.she} ${S.know.worry ? 'only told you because you asked' : 'never told you'}</h2><p class="secret"><mark>${X.worry}</mark></p>
    <h2>${rd.nick}’s notebook</h2><ol class="pad">${S.log
      .map(e => {
        const t = tag(e);

        return `<li><span class="q">${e.q ? esc(e.q) + ' ' : ''}${e.you ? esc(e.you) : 'You said nothing.'}</span><span class="n">${esc(e.n)}</span>${t ? `<span class="t">${t}</span>` : ''}</li>`;
      })
      .join('')}</ol>
    <h2>There was ${rd.worth(r.max)[0]} to share at this table</h2>
    <ul class="shares"><li><span>You got</span><span class="b" style="width:${wide(r.you)}%;background:var(--you)"></span><b>${r.you < 0 ? '−' : ''}${rd.amt(Math.abs(r.you))}</b></li><li><span>${rd.nick} got</span><span class="b" style="width:${wide(r.her)}%;background:#1c191b"></span><b>${rd.amt(r.her)}</b></li><li><span>Nobody got</span><span class="b" style="width:${wide(r.lost)}%;background:var(--secret)"></span><b>${rd.amt(r.lost)}</b></li></ul>
    ${r.lost >= 1 ? '<p>The last bar was left on the table.</p>' : ''}
    <h2>${P.Her} number and ${P.her} real limit</h2><div class="key"><span><i style="background:#1c191b"></i>${P.Her} number</span><span><i style="background:var(--secret);height:5px"></i>${P.Her} real limit</span>${offers ? '<span><i class="dot" style="background:var(--you)"></i>Your offers</span>' : ''}</div><figure id="chart"></figure>
    <h2>How you did, step by step</h2><ul class="group four">${steps(S)
      .map(([a, b]) => `<li><b>${a}</b>${b}</li>`)
      .join('')}</ul>
    <div class="again">${next ? `<button class="btn go wide" data-room="${next.id}">Next table: ${next.job.toLowerCase()}</button>` : ''}<button class="btn wide ${next ? '' : 'go'}" data-new="other">Play again with a new secret</button><button class="btn wide" data-new="same">Try the same secret again</button></div></article>`,
  );
  toTop();
  chart();
}

function chart() {
  const el = $('#chart');

  if (!el) {
    return;
  }

  const rd = R(),
    up = rd.up,
    w = el.clientWidth,
    h = 230,
    L = rd.show(45).length * 7.6 + 12,
    G = 14,
    T = 10,
    B = 30;

  const pts = [{ ask: FIRST, limit: rd.base, you: 'The start' }, ...S.log],
    n = pts.length,
    qs = pts.flatMap(p => [p.ask, p.limit, p.offer?.q ?? 54]);

  const lo = Math.min(...qs) - 1.5,
    hi = Math.max(...qs) + 1.5,
    x = i => L + (w - L - G) * (i / n),
    y = q => {
      const k = (hi - q) / (hi - lo);

      return T + (h - T - B) * (up > 0 ? k : 1 - k);
    };

  const path = k => pts.map((p, i) => `${i ? 'V' : 'M' + x(0) + ' '}${y(p[k])}H${x(i + 1)}`).join('');

  const grid = [40, 45, 50, 55, 60]
    .flatMap(v =>
      v > lo && v < hi
        ? `<path d="M${L} ${y(v)}H${w - G}" stroke="#e7e3e5"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${rd.show(v).replace(' March', ' Mar')}</text>`
        : [],
    )
    .join('');

  const gap = pts
    .map(
      (p, i) =>
        `<rect x="${x(i)}" y="${Math.min(y(p.ask), y(p.limit))}" width="${x(i + 1) - x(i) + 0.5}" height="${Math.abs(y(p.limit) - y(p.ask))}" fill="#f6eef0"/>`,
    )
    .join('');

  const dots = pts
    .map((p, i) =>
      p.kind === 'offer'
        ? `<circle cx="${(x(i) + x(i + 1)) / 2}" cy="${y(p.offer.q)}" r="6" fill="var(--you)" stroke="#fff" stroke-width="2"/>`
        : '',
    )
    .join('');

  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${pro(S).Her} number went from ${rd.show(FIRST)} to ${rd.show(pts[n - 1].ask)}. ${pro(S).Her} real limit went from ${rd.show(rd.base)} to ${rd.show(Math.ceil(pts[n - 1].limit))}.">${gap}${grid}<path d="M${L} ${y(54)}H${w - G}" stroke="var(--you)" stroke-width="1.5" stroke-dasharray="4 4"/><path d="${path('ask')}" fill="none" stroke="#1c191b" stroke-width="2.5"/><path d="${path('limit')}" fill="none" stroke="var(--secret)" stroke-width="4"/><text class="h" x="${L + 6}" y="${y(54) - 6}">Your backup</text>${dots}<rect id="cross" y="${T}" height="${h - T - B}" width="0" fill="#1c191b" opacity=".08"/><text x="${L}" y="${h - 8}">Start</text><text x="${w - G}" y="${h - 8}" text-anchor="end">End of the meeting</text></svg><div class="tip"></div>`;

  const tip = el.querySelector('.tip'),
    show = ev => {
      const b = el.getBoundingClientRect(),
        i = Math.max(0, Math.min(n - 1, Math.floor(((ev.clientX - b.left - L) / (w - L - G)) * n))),
        p = pts[i],
        c = $('#cross');

      c.setAttribute('x', x(i));
      c.setAttribute('width', x(i + 1) - x(i));
      tip.textContent = '';
      const q = document.createElement('div');
      q.textContent = p.you || 'You said nothing.';
      const d = document.createElement('div');
      d.textContent = `${pro(S).Her} number ${rd.show(p.ask)}, limit ${rd.show(Math.ceil(p.limit))}`;
      tip.append(q, d);
      tip.style.opacity = 1;
      tip.style.left = Math.max(0, Math.min(w - 190, x(i) - 60)) + 'px';
      tip.style.top = h - 22 + 'px';
    };

  el.onpointermove = show;
  el.onpointerdown = show;
  el.onpointerleave = () => {
    tip.style.opacity = 0;
    $('#cross').setAttribute('width', 0);
  };
}

/* ---------- moving between rooms ---------- */
function go(id, secret) {
  run++;
  busy = false;
  inking = null;
  grip = null;
  turn.live = false;
  glide(() => {
    lean = null;
    peek = false;
    turn.x = turn.to = turn.v = 0;

    if (id) {
      fresh(id, secret);
    } else {
      S = null;
      ui = { phase: 'home' };
    }

    drawAll();
  });
  moveSheet('mid');
  save();
  panel();
  toTop();
  $('#sit')?.focus({ preventScroll: true });
}

const press = id => {
  const i = id ? ROUNDS.findIndex(r => r.id === id) : null;

  if (!S && lean !== i) {
    glide(() => {
      lean = i;
    }, 0.32);
  }
};

/* ---------- hands on the table ---------- */
let grip = null;

$('#svg').addEventListener('pointerdown', ev => {
  if (ev.button || grip) {
    return;
  }

  if (!S) {
    const g = ev.target.closest('[data-room]');

    if (g) {
      press(g.dataset.room);
    }

    return;
  }

  if (inking) {
    return;
  }

  grip = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, raw: turn.x, on: turn.live, past: tracker(), last: null };
  turn.live = false;
  turn.v = 0;

  if (grip.on) {
    $('#svg').setPointerCapture(ev.pointerId);
  }
});

$('#svg').addEventListener('pointermove', ev => {
  if (!grip || ev.pointerId !== grip.id) {
    return;
  }

  if (!grip.on) {
    if (Math.hypot(ev.clientX - grip.x, ev.clientY - grip.y) < 10) {
      return;
    }

    grip.on = true;
    $('#svg').setPointerCapture(ev.pointerId);
    $('#stage').classList.add('grabbed');
  }

  const b = $('#stage').getBoundingClientRect(),
    dx = ev.clientX - b.left - cam.cx,
    dy = ev.clientY - b.top - cam.cy,
    a = (Math.atan2(dy, dx) * 180) / Math.PI;

  if (Math.hypot(dx, dy) > 26 && grip.last !== null) {
    grip.raw += ((a - grip.last + 540) % 360) - 180;
  }

  grip.last = a;

  // before the meeting ends the table gives a little and pulls back; afterwards it turns freely
  turn.x = S.over ? grip.raw : rubber(grip.raw, 22);
  turn.to = turn.x;
  grip.past.add(turn.x, ev.timeStamp);
  paint();
});

const letGo = ev => {
  if (!S) {
    if (ev.type === 'pointercancel') {
      press(null);
    }

    return;
  }

  if (!grip || ev.pointerId !== grip.id) {
    return;
  }

  const g = grip;
  grip = null;
  $('#stage').classList.remove('grabbed');

  if (!g.on) {
    if (turn.x !== turn.to) {
      kick();
    }

    return;
  }

  const v = g.past.speed(ev.timeStamp),
    rest = turn.x + clamp(project(v, 0.997), -150, 150),
    to = S.over && !busy ? Math.round(rest / 180) * 180 : 0;

  if (calm.matches) {
    turn.x = turn.to = to;
    paint();
    void cameRound();

    return;
  }

  send(turn, to, { v, damping: 0.8, response: S.over ? 0.55 : 0.4 });
};

$('#svg').addEventListener('pointerup', letGo);

$('#svg').addEventListener('pointercancel', letGo);

$('#svg').addEventListener('click', ev => {
  if (S) {
    return;
  }

  const g = ev.target.closest('[data-room]');

  if (g) {
    go(g.dataset.room);
  }
});

$('#svg').addEventListener('pointerleave', () => {
  if (!S) {
    press(null);
  }
});

/* ---------- hands on the sheet (phones) ---------- */
let pull = null;
const bar = $('#top');

bar.addEventListener('pointerdown', ev => {
  if (!small.matches || ev.button || ev.target.closest('button:not(#grab)')) {
    return;
  }

  pull = { id: ev.pointerId, y: ev.clientY, from: sheet.x, past: tracker(), on: false };
  sheet.live = false;
  sheet.v = 0;
  bar.setPointerCapture(ev.pointerId);
});

bar.addEventListener('pointermove', ev => {
  if (!pull || ev.pointerId !== pull.id) {
    return;
  }

  const d = ev.clientY - pull.y;

  if (!pull.on && Math.abs(d) < 6) {
    return;
  }

  pull.on = true;

  const s = stops(),
    y = pull.from + d;

  sheet.x = y < s.high ? s.high - rubber(s.high - y, H * 0.3) : y > s.low ? s.low + rubber(y - s.low, H * 0.3) : y;
  sheet.to = sheet.x;
  pull.past.add(sheet.x, ev.timeStamp);
  paint();
});

const drop = ev => {
  if (!pull || ev.pointerId !== pull.id) {
    return;
  }

  const p = pull;
  pull = null;
  const all = Object.values(stops());

  if (!p.on) {
    sheet.to = sheet.x;
    moveSheet(sheet.x > stops().mid + 20 ? 'mid' : Math.abs(sheet.x - stops().high) < 4 ? 'mid' : 'high');

    return;
  }

  const v = p.past.speed(ev.timeStamp),
    y = sheet.x + project(v, 0.995),
    to = all.reduce((a, b) => (Math.abs(b - y) < Math.abs(a - y) ? b : a));

  if (calm.matches) {
    sheet.x = sheet.to = to;
    paint();
    fitSheet();

    return;
  }

  send(sheet, to, { v, damping: Math.abs(v) > 250 ? 0.8 : 1, response: 0.32 });
  fitSheet();
};

bar.addEventListener('pointerup', drop);

bar.addEventListener('pointercancel', drop);

$('#grab').addEventListener('click', ev => {
  if (!ev.detail) {
    moveSheet(sheet.to <= stops().high + 1 ? 'mid' : 'high');
  }
});

$('#body').addEventListener('scroll', () => $('#body').classList.toggle('under', $('#body').scrollTop > 4), {
  passive: true,
});

/* ---------- buttons ---------- */
const P = $('#panel');

const nudge = by => {
  ui.draft.q = clamp(ui.draft.q + by * R().up, 38, FIRST);
  follow();
  save();
};

let held = 0;

const release = () => {
  clearTimeout(held);
  held = 0;
};

P.addEventListener('pointerdown', ev => {
  const b = ev.target.closest('button');

  if (!b || ev.button) {
    return;
  }

  const d = b.dataset;

  if (d.room && !S) {
    press(d.room);
  }

  if (d.act === 'sign') {
    ev.preventDefault();
    ink(b, ev);
  }

  if (d.step) {
    nudge(+d.step);
    let gap = 380;

    const again = () => {
      nudge(+d.step);
      gap = Math.max(55, gap * 0.72);
      held = setTimeout(again, gap);
    };

    held = setTimeout(again, gap);
  }
});

for (const n of ['pointerup', 'pointercancel']) {
  addEventListener(n, release);
}

P.addEventListener('pointercancel', () => press(null));

P.addEventListener('pointerleave', () => press(null));

addEventListener('pointerup', ev => {
  if (!S && lean !== null && !ev.target.closest?.('[data-room]')) {
    press(null);
  }
});

P.addEventListener('contextmenu', ev => {
  if (ev.target.closest('.hold, [data-step]')) {
    ev.preventDefault();
  }
});

P.addEventListener('click', ev => {
  const b = ev.target.closest('button');

  if (!b || b.closest('.ask')) {
    return;
  }

  const d = b.dataset;

  if (d.room) {
    return void go(d.room);
  }

  if ('home' in d) {
    if (ui.phase === 'talk' && S.log.length && !S.over) {
      ask(b, 'Leave this meeting?', 'What you’ve said here will be lost.', 'Leave', () => go(null));
    } else {
      go(null);
    }

    return;
  }

  if (b.id === 'sit') {
    ui.phase = 'talk';
    save();
    panel();
    $('#talk').focus({ preventScroll: true });

    return;
  }

  if (b.id === 'turn') {
    return void turnTable();
  }

  if (d.new) {
    return void go(S.round, d.new === 'same' ? S.secret : undefined);
  }

  if (d.step) {
    if (!ev.detail) {
      nudge(+d.step);
    }

    return;
  } // keyboard; a finger has already been answered

  if (busy) {
    return;
  }

  if (d.tab) {
    const was = Object.keys(TABS).indexOf(ui.tab);
    ui.tab = d.tab;

    if (d.tab === 'offer' && !ui.touched) {
      ui.draft = { ...S.hers };
      ui.touched = true;
    }

    save();
    panel('keep');
    drawForm();

    const thumb = $('.tabs u'),
      now = Object.keys(TABS).indexOf(d.tab);

    if (!calm.matches) {
      thumb.animate([{ transform: `translateX(${was * 100}%)` }, { transform: `translateX(${now * 100}%)` }], {
        duration: 380,
        easing: SPRING,
      });
    }

    $('#tab-' + d.tab).focus({ preventScroll: true });

    return;
  }

  if (d.say) {
    return void act(() => say(S, d.say), b);
  }

  if (d.answer) {
    return void act(() => answer(S, d.answer), b);
  }

  if (d.act === 'silence') {
    return void act(() => silence(S));
  }

  if (d.act === 'sign') {
    if (!ev.detail) {
      askSign(b);
    }

    return;
  }

  if (d.act === 'walk') {
    return void ask(
      b,
      `Walk away from ${R().nick}?`,
      'The meeting ends and you take your backup plan.',
      'Walk away',
      () => act(() => walk(S)),
    );
  }

  if (d.act === 'offer') {
    return void act(() => offer(S, { ...ui.draft }));
  }
});

P.addEventListener('input', ev => {
  const t = ev.target;

  if (t.id === 'price') {
    ui.draft.q = t.value * R().up;
  } else if (t.name?.startsWith('t-')) {
    ui.draft[t.name[2]] = +t.value;
    t.closest('.seg').style.setProperty('--at', t.value);
  }

  follow();
  save();
});

P.addEventListener('keydown', ev => {
  if (ev.target.getAttribute('role') !== 'tab' || !/^Arrow(Left|Right)$/.test(ev.key)) {
    return;
  }

  const k = Object.keys(TABS),
    i = k.indexOf(ui.tab) + (ev.key === 'ArrowRight' ? 1 : -1);

  $('#tab-' + k[(i + 4) % 4]).click();
  ev.preventDefault();
});

/* The meeting you are in survives a reload, but not a closed tab. */
const save = () => {
  try {
    sessionStorage.setItem('haggle.meeting', JSON.stringify({ v: 2, S, ui }));
  } catch {
    // private windows may refuse
  }
};

const saved = () => {
  try {
    return JSON.parse(sessionStorage.getItem('haggle.meeting'));
  } catch {
    return null;
  }
};

const watch = new ResizeObserver(() => {
  size();

  if (ui.phase === 'end') {
    chart();
  }
});

async function start(data) {
  if (data?.v === 2 && data.ui) {
    S = data.S;
    ui = data.ui;

    if (ui.turned) {
      turn.x = turn.to = 180;
    }
  }

  try {
    await Promise.race([
      Promise.all(
        Object.values(LOOK)
          .map(l => document.fonts.load(`20px "${l.font}"`))
          .concat(document.fonts.load('20px "Yours"')),
      ),
      wait(1500),
    ]);
  } catch {
    // a typeface that fails to load has a fallback
  }

  size();
  drawAll();
  sized = false;
  size();
  panel();
  fitSheet();
  watch.observe($('#stage'));
  watch.observe($('#panel'));
}

void start(saved());
