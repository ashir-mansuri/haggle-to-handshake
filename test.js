import {
  KEYS,
  secretOf,
  limitOf,
  worthToYou,
  best,
  newGame,
  available,
  answers,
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
import { ROUNDS } from './rounds.js';

const signOrWalk = (s, yes) => (yes ? sign(s) : walk(s));

const ans = (s, a) => {
  let g = 0;

  while (s.pending && !s.over) {
    if (g++ > 5) {
      throw new Error('too many questions in a row');
    }

    answer(s, { tactic: 'test', nibble: 'trade', rival: 'calm', ...a }[s.pending] || 'back');
  }

  return s;
};

const close = (s, t, p, step, a) => {
  while (!s.over) {
    if (s.last) {
      signOrWalk(s, worthToYou(s, s.hers) >= 0);
      break;
    }

    if (s.hers.q <= p && KEYS.every(k => s.hers[k] === t[k])) {
      sign(s);
      ans(s, a);
      break;
    }

    offer(s, { ...t, q: p });
    ans(s, a);
    p = Math.min(61, p + step);
  }

  return s;
};

const naive = { weak: 'leak', number: 'limit', tactic: 'cave', nibble: 'yes', rival: 'none' },
  Z = { d: 0, p: 0, l: 0 };

const bots = {
  'signs at once': s => {
    sign(s);

    return ans(s, naive);
  },
  'price only, naive': s => close(s, Z, 48, 2, naive),
  'price only, calm': s => {
    silence(s);
    ans(s, {});

    for (const m of ['sums', 'quote']) {
      say(s, m);
      ans(s, { number: 'low' });
    }

    return close(s, Z, 49, 1, { number: 'low' });
  },
  overshares: s => {
    for (const m of ['leak', 'praise']) {
      say(s, m);
      ans(s, naive);
    }

    return close(s, Z, 50, 1, naive);
  },
  bluffs: s => {
    say(s, 'bluff');
    ans(s, { weak: 'lie', tactic: 'rude', nibble: 'no' });

    return close(s, Z, 47, 2, { weak: 'lie', tactic: 'rude', nibble: 'no' });
  },
  'gives everything': s => close(s, { d: 2, p: 2, l: 2 }, 50, 1, naive),
  'asks, builds trust, trades': s => {
    const a = { number: 'first' };

    for (const m of ['hard', 'label', 'why', 'worry']) {
      if (s.over || s.last) {
        break;
      }

      say(s, m);
      ans(s, a);
    }

    const b = best(s),
      k = secretOf(s).key;

    if (!s.know.worry) {
      throw new Error('no worry ' + s.round);
    }

    const t = { ...Z, [k]: b[k] };

    return close(s, t, Math.round(limitOf(s, t)) - 1, 1, a);
  },
  'guesses key from the pen': s => {
    for (const m of ['ifd', 'ifp', 'ifl']) {
      say(s, m);
      ans(s, { number: 'low' });

      if (s.know.cue || s.know.key) {
        break;
      }
    }

    const k = secretOf(s).key;
    const t = { ...Z, [k]: best(s)[k] };

    return close(s, t, 46, 1, { number: 'low' });
  },
  expert: s => {
    silence(s);
    ans(s, {});

    for (const m of ['hard', 'label', 'sums', 'worry', 'quote']) {
      if (s.last) {
        break;
      }

      say(s, m);
      ans(s, { number: 'low' });
    }

    const b = best(s);

    return close(s, { d: b.d, p: b.p, l: b.l }, Math.round(b.pie > 0 ? limitOf(s, b) : 46) - 1, 1, { number: 'low' });
  },
};

for (const [n, b] of Object.entries(bots)) {
  const out = ROUNDS.map(R => {
    const v = Object.keys(R.secrets).map(x => {
      const s = b(newGame(R.id, x));
      const r = result(s);

      return r.walk ? 'walk' : r.pct + '%' + (r.you < 0 ? `(${r.you})` : '');
    });

    return R.id + ' ' + v.join('/');
  });

  console.log(n.padEnd(28), out.join('  '));
}

let R0 = 99;

const rnd = n => {
  R0 = (R0 * 1_103_515_245 + 12_345) & 0x7f_ff_ff_ff;

  return (R0 >> 8) % n;
};

const ends = {},
  long = {};

let most = 0;

for (let i = 0; i < 90_000; i++) {
  const R = ROUNDS[i % 5],
    ss = Object.keys(R.secrets),
    s = newGame(R.id, ss[rnd(3)]);

  let g = 0;

  while (!s.over) {
    if (++g > 60) {
      throw new Error('endless');
    }

    if (s.pending) {
      const k = Object.keys(answers(s));
      answer(s, k[rnd(k.length)]);
      continue;
    }

    if (s.last) {
      signOrWalk(s, rnd(2));
      continue;
    }

    const c = rnd(12),
      av = available(s);

    if (c < 7 && av.length) {
      say(s, av[rnd(av.length)]);
    } else if (c === 7 && s.numberJustSaid) {
      silence(s);
    } else if (c === 8 && rnd(6) === 0) {
      signOrWalk(s, rnd(2));
    } else {
      offer(s, { q: 42 + rnd(20), d: rnd(3), p: rnd(3), l: rnd(3) });
    }
  }

  const r = result(s);

  if (s.over === 'deal' && (r.her < 0 || (Math.abs(r.you + r.her + r.lost - r.max) > 0.11 && r.lost > 0))) {
    throw new Error(JSON.stringify([s.hers, r]));
  }

  const T =
    [...verdict(s), ...steps(s).flat()].join(' ') +
    s.log.map(e => [e.you, e.q, e.her, e.asks, e.see, e.n, e.short].join(' ')).join(' ') +
    s.facts.join(' ');

  if (/undefined|NaN|\{P\}|null|\bobject\b/.test(T.replaceAll('null', x => ''))) {
    throw new Error(T.match(/.{60}(undefined|NaN|\{P\}).{40}/)?.[0] || 'x');
  }

  for (const e of s.log) {
    if (!e.her || !e.see || !e.n) {
      throw new Error(JSON.stringify(e));
    }

    if (e.short.length > 31) {
      long[e.short] = 1;
    }
  }

  ends[verdict(s)[0]] = (ends[verdict(s)[0]] || 0) + 1;
  most = Math.max(most, s.log.length);
}

console.log(ends, 'most notes', most, Object.keys(long).slice(0, 5));
