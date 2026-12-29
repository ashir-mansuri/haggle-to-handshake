/* The rules. No drawing here, so the same code can be tested on its own.
   Every round uses one scale: 62 is their first number, 54 is your backup plan, and lower is better for you. */
import { ROUNDS } from './rounds.js';

export const KEYS = ['d', 'p', 'l'];
export const FIRST = 62;
const SMALL = { d: [0, 0.8, 1.2], p: [0, 0.8, 1.2], l: [0, 0.9, 1.4] };
export const r1 = x => Math.round(x * 10) / 10;
export const roundOf = s => ROUNDS.find(r => r.id === s.round);
export const secretOf = s => roundOf(s).secrets[s.secret];
const cost = (R, t) => r1(KEYS.reduce((a, k) => a + R.terms[k].cost[t[k]], 0));
const gain = (X, t) => KEYS.reduce((a, k) => a + (X.key === k ? X.gain : SMALL[k])[t[k]], 0);
export const limitOf = (s, t) => r1(roundOf(s).base - gain(secretOf(s), t));
export const worthToYou = (s, o) => r1(roundOf(s).back - o.q - cost(roundOf(s), o) - (s.extra || 0));

const EVERY_DEAL = [0, 1, 2].flatMap(d => [0, 1, 2].flatMap(p => [0, 1, 2].map(l => ({ d, p, l }))));

export const best = s => {
  const R = roundOf(s);
  let b = null;

  for (const t of EVERY_DEAL) {
    const pie = r1(R.back - cost(R, t) - limitOf(s, t));

    if (!b || pie > b.pie) {
      b = { ...t, pie };
    }
  }

  return b;
};

export const cap = x => x[0].toUpperCase() + x.slice(1);

export const pro = s =>
  roundOf(s).g === 'she'
    ? { she: 'she', She: 'She', her: 'her', Her: 'Her', obj: 'her' }
    : { she: 'he', She: 'He', her: 'his', Her: 'His', obj: 'him' };

/* What fits on one line of the notebook on the table. */
const short = n => {
  const t = (n.match(/^.*?[.!?](?=\s|$)/) || [n])[0];

  return t.length > 31 ? t.slice(0, 29).replace(/[\s,.]+\S*$/, '') + '…' : t;
};

export const newGame = (round, secret) => ({
  round,
  secret,
  time: 40,
  margin: 11,
  min: 1.5,
  was: 12.5,
  trust: 0,
  turns: 0,
  lastAsk: 0,
  offers: 0,
  silences: 0,
  numberJustSaid: true,
  used: {},
  know: {},
  did: {},
  facts: [],
  log: [],
  pending: null,
  last: false,
  over: null,
  extra: 0,
  hers: { q: FIRST, d: 0, p: 0, l: 0 },
  yours: null,
});

/* What you can say: which list it is on, and how many minutes it takes. */
export const MOVES = {
  hard: ['ask', 3],
  worry: ['ask', 3],
  sums: ['ask', 3],
  easy: ['ask', 3],
  who: ['ask', 2],
  label: ['ask', 2],
  ifd: ['if', 3],
  ifp: ['if', 3],
  ifl: ['if', 3],
  why: ['tell', 2],
  quote: ['tell', 2],
  bluff: ['tell', 2],
  praise: ['tell', 2],
  leak: ['tell', 2],
};

export const line = (s, id) => {
  const v = roundOf(s).say[id];

  return Array.isArray(v) ? v[0] : v;
};

export const available = s => Object.keys(MOVES).filter(k => !s.used[k] && !(k === 'bluff' && s.used.quote));

export const answers = s => {
  const R = roundOf(s);

  return s.pending === 'tactic' ? R.tactic.a : s.pending === 'nibble' ? R.nibble.a : R.asks[s.pending][1];
};

const fact = (s, f) => {
  if (f && !s.facts.includes(f)) {
    s.facts.push(f);
  }
};

const entry = (s, o) => {
  const m = r1(s.margin + s.min);
  s.log.push({ limit: limitOf(s, s.hers), ask: s.hers.q, shift: r1(m - s.was), short: short(o.n), ...o });
  s.was = m;

  return s;
};

const floorOf = s => Math.max(0.6, s.min - 0.3 * Math.max(0, s.trust - 1));

/* After every turn: is the time up, or does the other person want something from you? */
function after(s) {
  const R = roundOf(s),
    L = s.log.at(-1);

  if (s.time <= 0 && !s.last && !s.over && !s.pending) {
    s.time = 0;
    s.last = true;
    s.hers.q = Math.min(s.hers.q, Math.ceil(limitOf(s, s.hers) + Math.max(floorOf(s), s.margin - 1)));
    L.her += ' ' + R.voice.gate.replace('{P}', R.show(s.hers.q));
    L.ask = s.hers.q;

    return s;
  }

  if (s.over || s.last || s.pending) {
    return s;
  }

  if (s.turns - s.lastAsk >= 2) {
    if (!s.used.weak) {
      s.pending = 'weak';
    } else if (!s.used.tactic && (s.offers || (s.turns >= 7 && R.id !== 'site'))) {
      s.pending = 'tactic';
    } else if (!s.used.number && !s.offers && s.turns >= 5) {
      s.pending = 'number';
    } else if (!s.used.rival && !s.used.quote && s.turns >= 7) {
      s.pending = 'rival';
    }
  }

  if (s.pending) {
    s.used[s.pending] = true;
    s.lastAsk = s.turns;
    L.asks = s.pending === 'tactic' ? R.tactic.line : R.asks[s.pending][0];
  }

  return s;
}

const tellWorry = (s, n) => {
  const X = secretOf(s);
  s.know.worry = true;
  fact(s, X.tell[1]);

  return { her: X.tell[0], see: `${pro(s).She} puts the pen down to say it.`, n, big: 1 };
};

const hintAt = s => {
  const X = secretOf(s);
  fact(s, X.hint[1]);

  return { her: X.hint[0], see: `${pro(s).She} looks tired for a moment.`, n: X.hint[2] };
};

export function say(s, id) {
  const R = roundOf(s),
    X = secretOf(s),
    P = pro(s),
    v = R.say[id],
    you = line(s, id);

  let e;
  s.used[id] = true;
  s.time -= MOVES[id][1];
  s.turns++;

  if (id === 'hard') {
    s.trust++;
    e = hintAt(s);
  } else if (id === 'worry') {
    if (s.trust >= R.need) {
      s.trust++;
      e = tellWorry(s, R.told);
    } else {
      delete s.used.worry;
      s.trust += 0.5;
      e = { her: v[1], see: v[2], n: v[3] };
    }
  } else if (id === 'sums') {
    s.margin -= 2;
    e = { her: v[1], see: v[2], n: v[3] };
  } else if (id === 'easy') {
    s.trust += 0.5;

    const k = ['p', 'l', 'd'].find(q => q !== X.key),
      a = v[1][k];

    fact(s, a[1]);
    e = { her: a[0], see: v[2], n: v[3] };
  } else if (id === 'who') {
    s.min -= 0.5;
    s.know.alone = true;
    fact(s, v[4]);
    e = { her: v[1], see: v[2], n: v[3] };
  } else if (id === 'label') {
    if (s.used.hard) {
      s.trust++;
      e = { her: v[1], see: v[2], n: v[3] };
    } else {
      s.trust -= 0.5;
      e = { her: v[4], see: v[5], n: v[6] };
    }
  } else if (id[0] === 'i') {
    const k = id[2];

    if (k !== X.key) {
      fact(s, v[2]);
      e = { her: v[1], see: `${P.She} writes one word.`, n: 'Nice idea, wrong problem. But they’re asking.' };
    } else if (s.trust >= R.need - 1) {
      s.trust++;
      s.know.key = true;
      fact(s, X.big[1]);
      e = {
        her: X.big[0],
        see: `${P.She} stops writing and looks up.`,
        n: `They offered ${X.word} before I had to ask. It’s worth ${R.amt(X.gain[2])} to me.`,
        big: 1,
      };
    } else {
      s.know.cue = true;
      fact(s, `${P.She} went quiet ${v[3]}.`);
      e = { her: R.say.maybe[0], see: `${P.Her} pen stops moving.`, n: R.say.maybe[1] };
    }
  } else if (id === 'why') {
    s.trust++;
    e = { her: v[1], see: v[2], n: v[3] };
  } else if (id === 'quote') {
    s.margin -= s.used.bluff ? 1.5 : 2.5;
    fact(s, v[4]);
    e = { her: s.used.bluff ? v[5] : v[1], see: v[2], n: v[3] };
  } else if (id === 'bluff') {
    s.trust -= 2;
    s.min += 0.7;
    s.did.bluff = true;
    e = { her: v[1], see: v[2], n: v[3], cap: 1 };
  } else if (id === 'praise') {
    s.trust++;
    s.margin += 1;
    e = { her: v[1], see: v[2], n: v[3] };
  } else if (id === 'leak') {
    if (R.say.leakKey === X.key && !s.know.worry && !s.know.key) {
      s.margin += 2;
      s.min += 1;
      s.did.leak = true;
      e = { her: v[1], see: v[2], n: v[3], big: 1, trap: 1 };
    } else if (R.say.leakKey === X.key) {
      e = { her: v[1], see: v[2], n: 'They can do it. Now we can make a deal.' };
    } else {
      e = { her: v[4], see: v[5], n: v[6] };
    }
  }

  s.margin = Math.max(s.margin, s.min);
  s.numberJustSaid = false;

  return after(entry(s, { you, kind: 'say', ...e }));
}

export function answer(s, id) {
  const R = roundOf(s),
    X = secretOf(s),
    q = s.pending,
    a = answers(s)[id],
    asked = q === 'tactic' ? R.tactic.line : q === 'nibble' ? R.nibble.line : R.asks[q][0];

  s.pending = null;
  s.time -= 1;
  let e = { her: a[1], see: a[2], n: a[3] };

  if (q === 'nibble') {
    s.did.nibble = id;

    if (id === 'yes') {
      s.extra = 1;
    }

    if (id === 'no' && s.trust < 0) {
      s.hers.q += 1;
      e.her = a[4];
      e.see = `${pro(s).She} changes the number.`;
    }

    s.over = 'deal';

    return entry(s, { you: a[0], kind: 'answer', q: asked, ...e });
  }

  if (q === 'tactic') {
    s.did.tactic = id;

    if (id === 'cave') {
      s.margin += 1.5;
      s.min += 1;
    }

    if (id === 'test') {
      s.trust += 0.5;
      s.margin -= 1.5;
    }

    if (id === 'rude') {
      s.trust -= 1.5;
    }
  }

  if (id === 'leak') {
    s.margin += 1;
    s.min += 1;
    s.did.weak = true;
  }

  if (id === 'back') {
    s.trust++;
    fact(s, X.ping[1]);
    e.her = X.ping[0];
  }

  if (id === 'lie') {
    s.trust -= 1;
  }

  if (id === 'limit') {
    s.min = Math.max(s.min, 3);
    s.margin = Math.max(s.margin - 3, s.min);
    s.did.limit = true;
  }

  if (id === 'low') {
    s.margin -= 3;
  }

  if (id === 'first') {
    s.trust++;
    e = s.trust >= R.need ? tellWorry(s, 'They wanted my side before the number. So I told them.') : hintAt(s);
  }

  if (id === 'none') {
    s.margin += 1.5;
    s.min += 0.7;
    s.did.none = true;
  }

  if (id === 'calm') {
    s.margin -= 1;
    s.trust += 0.5;
  }

  if (id === 'tell') {
    s.margin -= 1.5;
    s.trust += 0.5;
    s.used.quote = true;
    fact(s, R.say.quote[4]);
  }

  s.margin = Math.max(s.margin, s.min);
  s.numberJustSaid = false;

  return after(entry(s, { you: a[0], kind: 'answer', q: asked, ...e }));
}

export function silence(s) {
  const R = roundOf(s),
    P = pro(s);

  s.silences++;
  s.time -= 1;
  s.turns++;

  if (s.silences === 1) {
    s.margin = Math.max(s.margin - 1.5, s.min);
    s.hers.q = Math.min(s.hers.q, Math.max(s.hers.q - 3, Math.ceil(limitOf(s, s.hers) + s.min)));
    entry(s, {
      you: null,
      kind: 'silence',
      her: R.voice.gap.replace('{P}', R.show(s.hers.q)),
      see: `You look at the number and say nothing. ${P.She} fills the gap.`,
      n: 'They said nothing, so I kept talking. That was expensive.',
    });
    s.numberJustSaid = true;
  } else {
    entry(s, {
      you: null,
      kind: 'silence',
      her: R.voice.quiet,
      see: `${P.She} drinks and waits.`,
      n: 'Same trick twice.',
      sip: 1,
    });
    s.numberJustSaid = false;
  }

  return after(s);
}

const phrase = (s, o) => {
  const R = roundOf(s);

  return R.phrase(R.show(o.q), { d: R.terms.d.opts[o.d], p: R.terms.p.opts[o.p], l: R.terms.l.opts[o.l] });
};

/* Both sides agree. If the deal is good for you, they try for one small extra thing before signing. */
function agree(s, o, e) {
  const R = roundOf(s);
  s.hers = { ...o };

  if (!s.last && o.q - limitOf(s, o) < 4.5) {
    s.pending = 'nibble';
    e.asks = R.nibble.line;
  } else {
    s.over = 'deal';
  }

  return entry(s, { ...e, ask: o.q, limit: limitOf(s, o) });
}

export function offer(s, o) {
  const R = roundOf(s),
    X = secretOf(s),
    P = pro(s),
    V = R.voice,
    lim = limitOf(s, o),
    u = r1(o.q - lim),
    has = o[X.key] > 0,
    prev = { ...s.hers };

  s.time -= 4;
  s.turns++;
  s.offers++;
  s.yours = { ...o };

  const same = KEYS.every(k => o[k] === prev[k]),
    base = { you: phrase(s, o), kind: 'offer', offer: { ...o } },
    L = R.show(Math.ceil(lim)),
    low = floorOf(s);

  if (u >= Math.max(low, s.margin * 0.5) || (same && o.q >= prev.q)) {
    const quick = u >= 5;

    return agree(s, o, {
      ...base,
      her: quick ? V.grab : V.yes,
      see: quick ? V.grabSee : `${P.She} reads it twice and picks up the pen.`,
      n: quick
        ? `Took it before they changed their mind. My limit was ${L}.`
        : `${R.show(o.q)}. Fair. My limit was ${L}.`,
      early: quick,
    });
  }

  if (u < -5) {
    s.trust--;
    s.numberJustSaid = false;
    entry(s, {
      ...base,
      limit: lim,
      her: V.insult,
      see: `${P.She} slides the paper back to you.`,
      n: `${R.show(o.q)}?! I’m not writing a number for that.`,
      cap: 1,
    });

    return after(s);
  }

  s.margin = Math.max(
    low,
    low + (s.margin - low) * (s.offers === 1 ? 0.8 : 0.64) - Math.min(0.8, Math.max(0, s.trust) * 0.2),
  );

  const t = { ...o };
  let push = false;

  t.q = Math.ceil(lim + s.margin);

  if (!has && s.offers >= 4 && !s.pushed) {
    push = s.pushed = true;
    t[X.key] = 1;
    s.know.push = true;
    t.q = Math.ceil(limitOf(s, t) + s.margin + 1.5);
    fact(s, `${P.She} asked for ${X.word}.`);
  }

  if (same && !push) {
    t.q = Math.min(t.q, prev.q);
  }

  if (!push && t.q <= o.q) {
    return agree(s, o, {
      ...base,
      her: V.yes,
      see: `${P.She} looks at the number for a long time.`,
      n: `${R.show(o.q)}. Close to my limit, which was ${L}.`,
    });
  }

  s.hers = t;
  s.numberJustSaid = true;

  const step = same ? prev.q - t.q : 9,
    first = !s.seenKey,
    other = !has && (o.d || o.p || o.l),
    last = !push && !(has && first) && s.offers >= 3 && !s.lastWord;

  if (last) {
    s.lastWord = true;
  }

  const at = R.show(t.q),
    put = x => x.replace('{P}', at);

  const her = push
    ? `${X.push} Then it could be ${at}.`
    : has && first
      ? `${at}. ${X.stay}`
      : last
        ? put(V.last)
        : step <= 1
          ? put(V.small)
          : s.offers === 1
            ? put(V.low)
            : has
              ? put(V.close)
              : put(V.room);

  const n = push
    ? `Had to ask for ${X.word} myself. They only talk about the number.`
    : last
      ? s.margin > low + 0.8
        ? 'I said it was my last word. It isn’t.'
        : 'That really was my last word.'
      : has
        ? first
          ? `${cap(X.word)} on the paper! With that, my limit is ${L}.`
          : `They say ${R.show(o.q)}. My limit is still ${L}.`
        : other
          ? `They changed the terms, but not the one I need. My limit is ${L}.`
          : s.offers === 1
            ? `They only moved the number. Like this, my limit is ${L}.`
            : `Still only the number. My limit is still ${L}.`;

  if (has) {
    s.seenKey = true;
  }

  entry(s, {
    ...base,
    limit: limitOf(s, s.hers),
    her,
    see: push
      ? `${P.She} takes the paper and writes on it.`
      : has && first
        ? `${P.She} sits forward.`
        : last
          ? `${P.She} puts the cap on the pen.`
          : `${P.She} crosses out your number and writes a new one.`,
    n,
    cap: last,
  });

  return after(s);
}

export function sign(s) {
  const R = roundOf(s),
    o = { ...s.hers },
    lim = limitOf(s, o),
    u = o.q - lim,
    early = u >= 5;

  return agree(s, o, {
    you: `Yes. ${R.show(o.q)} it is.`,
    kind: 'sign',
    offer: o,
    her: R.voice.sign,
    see: early ? `${pro(s).She} has the pen in hand already.` : `${pro(s).She} picks up the pen.`,
    n: early
      ? `They took my number! My limit was ${R.show(Math.ceil(lim))}.`
      : `${R.show(o.q)}. My limit was ${R.show(Math.ceil(lim))}. A fair fight.`,
    early,
  });
}

export function walk(s) {
  const R = roundOf(s),
    X = secretOf(s),
    t = { d: 0, p: 0, l: 0 };

  t[X.key] = 2;
  s.over = 'walk';
  s.pending = null;

  return entry(s, {
    you: R.voice.walk[0],
    kind: 'walk',
    her: R.voice.walk[1],
    see: `${pro(s).She} closes the notebook.`,
    n: `They left. With ${X.word}, I could have gone to ${R.show(Math.ceil(limitOf(s, t)))}.`,
  });
}

/* ---------- after the meeting ---------- */
export function result(s) {
  const b = best(s),
    key = secretOf(s).key;

  if (s.over === 'walk') {
    return { walk: true, you: 0, her: 0, lost: b.pie, max: b.pie, best: b, pct: 0 };
  }

  const o = s.hers,
    you = worthToYou(s, o),
    her = r1(o.q - limitOf(s, o) + s.extra);

  return {
    you,
    her,
    lost: Math.max(0, r1(b.pie - you - her)),
    max: b.pie,
    best: b,
    limit: limitOf(s, o),
    key: o[key],
    pct: Math.max(0, Math.min(100, Math.round((you / (b.pie - 1)) * 100))),
  };
}

export function verdict(s) {
  const r = result(s),
    R = roundOf(s),
    X = secretOf(s),
    P = pro(s),
    w = v => {
      const [a, b] = R.worth(Math.abs(v));

      return [a, b ? ' ' + b : ''];
    },
    beat = `You beat your backup plan by ${w(r.you)[0]}.${w(r.you)[1]}`;

  if (r.walk) {
    return [
      'You left with your backup plan.',
      'It was safe. But there was a better deal at this table, and nobody found it.',
    ];
  }

  if (r.you < 0) {
    return [
      'You signed something worse than your backup plan.',
      `Your backup plan was better by ${w(r.you)[0]}.${w(r.you)[1]} Decide your limit before you sit down, and keep to it.`,
    ];
  }

  if (r.key && r.pct >= 75) {
    return [`You found what ${P.she} needed, and you were paid for it.`, beat];
  }

  if (r.key && r.pct >= 40) {
    return ['You found the right trade. You could have asked more for it.', beat];
  }

  if (r.key) {
    return [
      `You gave ${P.obj} what ${P.she} needed, almost for free.`,
      `${cap(X.word)} was worth ${R.amt(X.gain[r.key])} to ${P.obj}. You got ${R.amt(r.you)} out of the whole deal.`,
    ];
  }

  return [
    'You fought over the number. The value was somewhere else.',
    r.you ? beat : 'You ended level with your backup plan.',
  ];
}

export const tag = e =>
  e.trap
    ? 'You gave this away for free.'
    : e.big
      ? 'This was the key.'
      : e.early
        ? 'You stopped too early.'
        : e.kind === 'offer'
          ? ''
          : e.shift >= 1
            ? 'This cost you.'
            : e.shift <= -1
              ? 'This helped you.'
              : '';

export function steps(s) {
  const r = result(s),
    R = roundOf(s),
    X = secretOf(s),
    P = pro(s),
    k = X.key,
    T = R.terms[k],
    bigger = r.walk ? 0 : r1(X.gain[s.hers[k]] - T.cost[s.hers[k]]);

  const tact = {
    cave: `${P.She} tried “${R.tactic.name}”, and you gave in. Next time, ask what’s behind it.`,
    test: `${P.She} tried “${R.tactic.name}”. You asked what was behind it, and it fell apart.`,
    rude: `${P.She} tried “${R.tactic.name}”. You saw through it, but you made it personal.`,
  }[s.did.tactic];

  const nib = {
    yes: `Then ${P.she} asked for ${R.nibble.extra} at the last minute, and you gave it for nothing.`,
    trade: `When ${P.she} asked for ${R.nibble.extra} at the end, you asked for something back.`,
    no: `You said no to ${R.nibble.extra} at the end.`,
  }[s.did.nibble];

  return [
    [
      'Prepare',
      r.walk
        ? 'You had a backup plan and you used it.'
        : r.you < 0
          ? 'You went below your backup plan. It only protects you if you’re ready to use it.'
          : s.did.limit
            ? `You kept to your backup plan, but you told ${P.obj} your limit. After that ${P.she} stayed close to it.`
            : 'You never went below your backup plan.',
    ],
    [
      'Probe',
      (s.know.worry || s.know.key
        ? `You asked until you found out what ${P.she} needed.`
        : s.know.cue && r.key
          ? `You saw the pen stop, and you guessed right.`
          : `You never found out what ${P.she} needed. Build some trust first, then ask what worries ${P.obj}.`) +
        (s.did.bluff ? ' The bluff cost you trust.' : ''),
    ],
    [
      'Package',
      r.key
        ? `You put ${X.word} on the paper. That alone made the deal ${R.amt(bigger)} bigger for the two of you.`
        : 'You moved the number, or terms that didn’t matter much. So what you won, the other side lost.',
    ],
    [
      'Pin down',
      [
        r.walk
          ? 'You signed nothing.'
          : `You signed at ${R.show(s.hers.q)}. ${P.Her} limit on those terms was ${R.show(Math.ceil(r.limit))}.`,
        tact,
        nib,
      ]
        .filter(Boolean)
        .join(' '),
    ],
  ];
}
