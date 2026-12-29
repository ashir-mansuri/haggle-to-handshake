/* The floor plan and the five tables, all seen from above. Units are the same everywhere: a table is 1000 wide. */
export const LOOK = {
  jars: {
    top: '#8b2a35',
    dark: '#5f1a23',
    edge: '#d9b88a',
    edge2: '#b98f5c',
    r: 54,
    floor: '#c3c8c8',
    joint: '#b2b8b8',
    chair: '#3f5f73',
    book: '#2c3540',
    page: '#fbfbf8',
    rule: '#c9d6e6',
    card: '#f2d14b',
    card2: '#d3b02f',
    font: 'Nora',
    fs: 25,
    pen: '#1c191b',
  },
  flat: {
    top: '#d79a2e',
    dark: '#a06c14',
    edge: '#e9edec',
    edge2: '#b4bcbb',
    r: 130,
    floor: '#dfe7e4',
    joint: '#a9c3c4',
    chair: '#7a3b2c',
    book: '#5b2430',
    page: '#fbf8ee',
    rule: '#e3b9b0',
    card: '#cfe0e6',
    card2: '#9fbcc6',
    font: 'Halas',
    fs: 23,
    pen: '#5b2430',
  },
  site: {
    top: '#1f4d45',
    dark: '#12332d',
    edge: '#c9a24a',
    edge2: '#9a7728',
    r: 150,
    floor: '#c69a68',
    joint: '#a97c4c',
    chair: '#c4483a',
    book: '#c79a1c',
    page: '#fdf0a8',
    rule: '#d9c86a',
    card: '#f4efe4',
    card2: '#cfc6b2',
    font: 'Bruno',
    fs: 29,
    pen: '#c4483a',
  },
  offer: {
    top: '#27466e',
    dark: '#172c48',
    edge: '#dfe3e6',
    edge2: '#a7afb6',
    r: 34,
    floor: '#8a939c',
    joint: '#7a838c',
    chair: '#d8dcdf',
    book: '#7b4a2b',
    page: '#ffffff',
    rule: '#d5d9dc',
    card: '#e8a9a0',
    card2: '#c97f74',
    font: 'Odile',
    fs: 23,
    pen: '#7b4a2b',
  },
  launch: {
    top: '#5a3a63',
    dark: '#3a2341',
    edge: '#e2cda6',
    edge2: '#bfa477',
    r: 70,
    floor: '#e0d0b2',
    joint: '#cbb78f',
    chair: '#4c6a57',
    book: '#e06b3c',
    page: '#fafafa',
    rule: '#d3dbe2',
    card: '#b9dcc0',
    card2: '#8cb996',
    font: 'Jonah',
    fs: 28,
    pen: '#e06b3c',
  },
};

export const RW = 1520;
export const RH = 1420;
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

const FLOORS = {
  jars: L =>
    `<path d="${seq(6, i => `M${-760 + i * 290 + 35} -710V710`)}${seq(5, i => `M-760 ${-710 + i * 290 + 130}H760`)}" stroke="${L.joint}" stroke-width="5"/>`,
  flat: L =>
    seq(8, r =>
      seq(8, c =>
        (r + c) % 2
          ? `<rect x="${-760 + c * 190}" y="${-710 + r * 177.5}" width="190" height="177.5" fill="${L.joint}"/>`
          : '',
      ),
    ),
  site: L =>
    `<path d="${seq(13, i => `M-760 ${-710 + (i + 1) * 110}H760`)}${seq(13, i => seq(3, k => `M${-760 + k * 560 + ((i * 230) % 520)} ${-710 + i * 110}v110`))}" stroke="${L.joint}" stroke-width="5"/>`,
  offer: L =>
    seq(6, r =>
      seq(6, c =>
        (r + c) % 2
          ? `<path d="${seq(5, k => `M${-760 + c * 253 + 25 + k * 50} ${-710 + r * 237 + 8}v221`)}" stroke="${L.joint}" stroke-width="7"/>`
          : `<path d="${seq(5, k => `M${-760 + c * 253 + 8} ${-710 + r * 237 + 24 + k * 47}h237`)}" stroke="${L.joint}" stroke-width="7"/>`,
      ),
    ),
  launch: L =>
    `<path d="${seq(12, i => `M${-760 + (i + 1) * 120} -710V710`)}${seq(12, i => seq(3, k => `M${-760 + i * 120} ${-710 + k * 540 + ((i * 210) % 500)}h120`))}" stroke="${L.joint}" stroke-width="4"/>`,
};

const saucer = (d, c = '#eef0ee', c2 = '#dfe3e1') =>
  `<circle cx="9" cy="13" r="88" fill="${d}"/><circle r="88" fill="${c}"/><circle r="66" fill="${c2}"/>`;

const glint = (r, w, col = '#fff') =>
  `<path d="M${-r * 0.92} ${-r * 0.38} A${r} ${r} 0 0 1 ${-r * 0.2} ${-r * 0.98}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;

/* Their drink. The part inside id="cup" lifts when they take a sip. */
const DRINK = {
  jars: (d, id) =>
    saucer(d) +
    `<g ${id('cup')}><circle cx="8" cy="11" r="55" fill="#9aa3a1"/><rect x="38" y="-12" width="50" height="24" rx="12" fill="#2c3540" transform="rotate(118)"/><circle r="55" fill="#2c3540"/><circle r="47" fill="#3d2417"/>${glint(39, 5, '#7a5440')}</g>`,
  flat: (d, id) =>
    saucer(d, '#3f6d8c', '#fff') +
    `<g ${id('cup')}><circle cx="7" cy="10" r="46" fill="#a9b6b3"/><circle r="46" fill="#e7f0ee"/><circle r="39" fill="#b5531c"/><circle r="26" fill="#c96a28"/>${glint(33, 5, '#f0b27a')}</g><path d="M52 34L96 78" stroke="#c9d0d2" stroke-width="9" stroke-linecap="round"/>`,
  site: (d, id) =>
    saucer(d, '#f4efe4', '#e2d9c5') +
    `<g ${id('cup')}><circle cx="8" cy="11" r="56" fill="#b9ae96"/><rect x="38" y="-12" width="50" height="24" rx="12" fill="#f7f3ea" transform="rotate(140)"/><circle r="56" fill="#f7f3ea"/><circle r="48" fill="#8a5430"/><path d="M0 34C-30 12 -30 -18 0 -30C30 -18 30 12 0 34Z" fill="#f1dfc2"/><path d="M0 30V-24M0 8C-10 0 -16 -4 -20 -4M0 8C10 0 16 -4 20 -4M0 -8C-8 -14 -12 -16 -15 -16M0 -8C8 -14 12 -16 15 -16" stroke="#8a5430" stroke-width="4" fill="none"/></g>`,
  offer: (d, id) =>
    `<circle cx="7" cy="9" r="74" fill="${d}"/><circle r="74" fill="#dfe3e6"/><circle r="66" fill="none" stroke="#b9c0c6" stroke-width="3"/><g ${id('cup')}><circle cx="8" cy="12" r="52" fill="#9fb0bd"/><circle r="52" fill="#d3e4ee"/><circle r="43" fill="#a9c9db"/>${glint(35, 6)}<path d="M14 26A30 30 0 0 0 30 4" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/></g>`,
  launch: (d, id) =>
    `<g ${id('cup')}><circle cx="9" cy="13" r="56" fill="${d}"/><circle r="56" fill="#aeb6ba"/><circle r="49" fill="#d8dde0"/><circle r="42" fill="#c3cacd"/><path d="M-12 -34h24v22h-24z" fill="#6d777c"/><circle cy="10" r="17" fill="none" stroke="#8c969b" stroke-width="8"/><circle r="5" cy="-8" fill="#8c969b"/>${glint(46, 4)}</g>`,
};

/* What lies on the left of the table. */
const THING = {
  jars: d =>
    `<circle cx="20" cy="162" r="80" fill="${d}"/><circle cx="10" cy="150" r="80" fill="#e9e6dc"/><path transform="translate(10 150)" stroke="#bdb8a8" stroke-width="4" d="${seq(
      48,
      i => {
        const a = (i * Math.PI) / 24;

        return `M${Math.cos(a) * 73} ${Math.sin(a) * 73}L${Math.cos(a) * 79} ${Math.sin(a) * 79}`;
      },
    )}"/><circle cx="10" cy="150" r="66" fill="none" stroke="#c9c4b5" stroke-width="4"/><circle cx="10" cy="150" r="46" fill="#f4f2ea"/><circle cx="17" cy="24" r="92" fill="${d}"/><circle r="92" fill="#a9d0cb"/><circle r="80" fill="#c5e2de"/><circle r="70" fill="#8fbdb7"/><circle r="61" fill="#b5d8d3"/><circle r="38" fill="#a1cbc5"/><circle r="28" fill="#bfdfda"/>${glint(76, 9)}<path d="M58 44A73 73 0 0 1 34 65" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity=".8"/>${glint(36, 5)}`,
  flat: d =>
    `<g transform="translate(-6 34) scale(.88)"><path d="M14 20C60 10 110 0 128 -34L150 -20C130 30 70 60 30 70Z" fill="${d}"/><circle cx="14" cy="20" r="92" fill="${d}"/><path d="M60 -30C90 -34 106 -46 116 -66L138 -54C126 -20 96 10 62 20Z" fill="#3f6d8c"/><path d="M-84 -16C-140 -30 -146 50 -84 40" fill="none" stroke="#3f6d8c" stroke-width="20" stroke-linecap="round"/><circle r="92" fill="#3f6d8c"/><circle r="76" fill="#5b8aa8"/><circle r="50" fill="#3f6d8c"/><circle r="42" fill="#5b8aa8"/><circle r="15" fill="#f4efe4"/>${glint(80, 8, '#a9cbdc')}</g><g transform="translate(-8 190)"><circle cx="9" cy="12" r="52" fill="${d}"/><circle r="52" fill="#f4f6f4"/><circle r="40" fill="#e3e8e5"/><circle cx="-10" cy="-4" r="21" fill="#c98f4b"/><circle cx="13" cy="9" r="21" fill="#d9a35f"/><path d="M5 4h2M18 2h2M12 14h2M20 14h2" stroke="#8a5a25" stroke-width="4" stroke-linecap="round"/></g>`,
  site: d =>
    `<g transform="translate(4 56)"><circle cx="13" cy="18" r="118" fill="${d}"/><circle r="118" fill="#f7f3ea"/><circle r="92" fill="#e9e2d1"/><path d="M-74 26C-80 -30 -40 -66 8 -62C56 -58 84 -26 78 24C62 34 54 22 48 6C36 -14 10 -22 -12 -14C-34 -6 -42 14 -44 30C-54 40 -66 38 -74 26Z" fill="#d08a3c"/><path d="M-52 -20L-34 4M-22 -52L-16 -16M18 -60L12 -20M54 -36L34 -8M76 0L50 10" stroke="#a5631f" stroke-width="7" stroke-linecap="round"/><path d="M-60 -6C-54 -26 -40 -42 -26 -48" stroke="#ecb878" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M-20 50h3M4 62h3M30 46h3M-44 58h3" stroke="#b9742c" stroke-width="7" stroke-linecap="round"/></g>`,
  offer: d =>
    `<g transform="translate(4 66)"><circle cx="16" cy="22" r="96" fill="${d}"/><circle r="96" fill="#f1f1ee"/><circle r="82" fill="#5a4334"/>${[
      { n: 8, r: 84, c: '#5f8f6b' },
      { n: 8, r: 66, c: '#76a67f' },
      { n: 6, r: 44, c: '#93bf98' },
    ]
      .map(({ n, r, c }, j) =>
        seq(
          n,
          i =>
            `<path d="M0 0C${-r * 0.34} ${-r * 0.4} ${-r * 0.24} ${-r * 0.86} 0 ${-r}C${r * 0.24} ${-r * 0.86} ${r * 0.34} ${-r * 0.4} 0 0Z" fill="${c}" stroke="#4b7757" stroke-width="2" transform="rotate(${(i * 360) / n + j * 22})"/>`,
        ),
      )
      .join('')}</g>`,
  launch: d =>
    `<g transform="translate(2 60)"><circle cx="15" cy="20" r="112" fill="${d}"/><circle r="112" fill="#e9eef0"/><circle r="98" fill="#c6d2d8"/>${[
      [-38, -34],
      [34, -42],
      [50, 24],
      [-6, 52],
      [-56, 28],
      [2, 0],
    ]
      .map(
        ([x, y], i) =>
          `<circle cx="${x + 5}" cy="${y + 7}" r="38" fill="#93a4ac"/><circle cx="${x}" cy="${y}" r="38" fill="${i % 2 ? '#ee8a2c' : '#f39a3e'}"/><path d="M${x - 5} ${y - 4}l5 5l6 -4M${x} ${y + 1}v5" stroke="#7a8f3a" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M${x - 24} ${y - 12}a28 28 0 0 1 14 -14" stroke="#fbc98a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
      )
      .join('')}</g>`,
};

/* A small thing near your right hand. */
const EXTRA = {
  jars: () => '',
  flat: d =>
    `<g transform="translate(330 316)"><circle cx="6" cy="9" r="40" fill="none" stroke="${d}" stroke-width="9"/><circle r="40" fill="none" stroke="#aeb6b8" stroke-width="9"/>${[
      [62, '#c9a24a'],
      [104, '#aeb6b8'],
    ]
      .map(
        ([a, c]) =>
          `<g transform="rotate(${a}) translate(40 0)"><circle cx="18" cy="0" r="22" fill="${c}"/><circle cx="12" r="7" fill="#d79a2e"/><path d="M36 -7H112V7H102V16H92V7H82V14H72V7H36Z" fill="${c}"/></g>`,
      )
      .join('')}</g>`,
  site: d =>
    `<g transform="translate(356 372)"><path d="M30 10L120 -30L128 -12L40 34Z" fill="${d}"/><path d="M34 0L118 -38L126 -20L42 20Z" fill="#8c969b"/><circle cx="9" cy="13" r="58" fill="${d}"/><circle r="58" fill="#cfd6d9"/><circle r="46" fill="#e6ebed"/><circle r="12" fill="#8c969b"/>${glint(48, 7)}</g>`,
  offer: d =>
    `<g transform="translate(362 356) rotate(14)"><rect x="-68" y="-58" width="158" height="150" rx="34" fill="${d}"/><rect x="-79" y="-72" width="158" height="146" rx="34" fill="#b32f2a"/><rect x="-52" y="-30" width="104" height="104" rx="20" fill="#e2564f"/><path d="M-50 -34C-20 -44 20 -44 50 -34" stroke="#8f211d" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M-60 -52C-30 -64 30 -64 60 -52" stroke="#e9807a" stroke-width="7" fill="none" stroke-linecap="round"/><circle cy="20" r="5" fill="#b32f2a"/><path d="M-34 -8C-14 -14 14 -14 34 -8" stroke="#f09a95" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
  launch: d =>
    `<g transform="translate(368 330) rotate(9)"><rect x="-54" y="-98" width="132" height="222" rx="22" fill="${d}"/><rect x="-66" y="-112" width="132" height="222" rx="22" fill="#1c191b"/><rect x="-56" y="-100" width="112" height="198" rx="12" fill="#2f3a44"/><path d="M-36 -56H36M-36 -28H20M-36 0H30" stroke="#6d7c88" stroke-width="9" stroke-linecap="round"/></g><g transform="translate(356 146) rotate(-7)"><rect x="-44" y="-40" width="96" height="96" fill="${d}"/><rect x="-52" y="-50" width="96" height="96" fill="#f2d14b"/><path d="M-36 -26H24M-36 -6H12M-36 14H20" stroke="#b9921f" stroke-width="6" stroke-linecap="round"/></g>`,
};

const PEN = c =>
  `<path d="M0 0L26 -8V8Z" fill="#cfd4d4"/><rect x="24" y="-9" width="172" height="18" rx="9" fill="${c}"/><rect x="92" y="-9" width="9" height="18" fill="#cfd4d4"/><rect x="104" y="-3" width="74" height="6" rx="3" fill="#cfd4d4"/>`;

const PENS = 'M0 0L26 -8H190a8 8 0 0 1 8 8v2a8 8 0 0 1 -8 7H26Z';

/* One room with its table. live = this is the table you are sitting at, so its moving parts get names. */
export function room(R, live) {
  const L = LOOK[R.id],
    d = L.dark,
    id = n => (live ? `id="${n}"` : ''),
    f = R.form;

  const chair = (y, s) =>
    `<g transform="translate(0 ${y}) scale(1 ${s})"><rect x="-128" y="-80" width="280" height="220" rx="60" fill="#1c191b" opacity=".18"/><rect x="-140" y="-96" width="280" height="220" rx="60" fill="${L.chair}"/><rect x="-150" y="78" width="300" height="54" rx="27" fill="${L.chair}"/><rect x="-150" y="78" width="300" height="54" rx="27" fill="#000" opacity=".22"/></g>`;

  const rows =
    L.page === '#fafafa'
      ? `<path d="${seq(13, i => `M-190 ${-148 + i * 29}H190`)}${seq(12, i => `M${-161 + i * 29} -204V212`)}" stroke="${L.rule}" stroke-width="2"/>`
      : `<path d="${seq(13, i => `M-190 ${-148 + i * 29}H190`)}" stroke="${L.rule}" stroke-width="2"/>`;

  return `<rect x="${-RW / 2}" y="${-RH / 2}" width="${RW}" height="${RH}" fill="${L.floor}"/><g clip-path="url(#walls)">${FLOORS[R.id](L)}</g>
  ${chair(560, 1)}${chair(-560, -1)}
  <rect x="-478" y="-462" width="1000" height="1000" rx="${L.r}" fill="#1c191b" opacity=".26"/>
  <rect x="-500" y="-500" width="1000" height="1000" rx="${L.r}" fill="${L.edge}" stroke="${L.edge2}" stroke-width="3"/>
  <rect x="-484" y="-484" width="968" height="968" rx="${Math.max(8, L.r - 14)}" fill="${L.top}"/>
  <g fill="#fff" opacity=".075"><path d="M-484 -250L-210 -484L-40 -484L-484 -104Z"/><path d="M-484 -60L8 -484L178 -484L-484 86Z"/></g>
  <g transform="translate(-368 -350)">${DRINK[R.id](d, id)}</g>
  <g transform="translate(-160 -398) rotate(184)"><rect x="-103" y="-71" width="190" height="122" fill="${d}"/><g ${id('card')}><rect x="-95" y="-61" width="190" height="122" fill="${L.card}"/><g ${id('cardback')}><path d="M-95 -61L0 6L95 -61" fill="none" stroke="${L.card2}" stroke-width="3"/></g>${live ? '<g id="cardface" opacity="0"><text class="print" x="-82" y="-30" font-size="19" font-weight="600">My limit</text><text class="hers" x="84" y="-24" font-size="32" text-anchor="end" id="lim1"></text><text class="print" x="-82" y="10" font-size="16.5" font-weight="600" id="lim2a"></text><text class="hers" x="84" y="46" font-size="32" text-anchor="end" id="lim2"></text></g>' : ''}</g></g>
  <g transform="translate(176 -262) rotate(177)"><rect x="-208" y="-222" width="400" height="432" rx="8" fill="${d}"/><rect x="-200" y="-212" width="400" height="432" rx="8" fill="${L.book}"/><rect x="-190" y="-204" width="380" height="416" fill="${L.page}"/>${rows}<path d="${seq(15, i => `M${-175 + i * 25} -218V-196`)}" stroke="#e8ecec" stroke-width="5" stroke-linecap="round"/>${live ? '<clipPath id="pg"><rect x="-190" y="-184" width="380" height="396"/></clipPath><g clip-path="url(#pg)"><g id="notes"></g></g>' : ''}</g>
  <g transform="translate(-352 92)">${THING[R.id](d)}</g>${EXTRA[R.id](d)}
  <g transform="translate(-322 398) rotate(-14)"><path d="M-142 -15h304v42h-304z" fill="${d}"/><path d="M-152 -21h304v42h-304z" fill="#3a3d44"/><circle cx="8" cy="12" r="60" fill="${d}"/><circle r="60" fill="#d5d9d9"/><circle r="52" fill="#fff"/><path ${id('wedge')} fill="#f3c7cb"/><path d="${seq(
    12,
    i => {
      const a = (i * Math.PI) / 6;

      return `M${Math.sin(a) * 42} ${-Math.cos(a) * 42}L${Math.sin(a) * 48} ${-Math.cos(a) * 48}`;
    },
  )}" stroke="#1c191b" stroke-width="3"/><g ${id('hour')} transform="rotate(300)"><path d="M0 6V-24" stroke="#1c191b" stroke-width="6" stroke-linecap="round"/></g><g ${id('min')}><path d="M0 9V-40" stroke="#1c191b" stroke-width="4" stroke-linecap="round"/></g><circle r="4.5" fill="#c4283c"/></g>
  <g transform="translate(2 158) rotate(-1.6)"><rect x="-202" y="-172" width="424" height="378" fill="${d}"/><rect x="-212" y="-186" width="424" height="378" fill="#fff"/><text class="print" x="-188" y="-144" font-size="29" font-weight="700" letter-spacing="-.5">${f[0]}</text><text class="print" x="-188" y="-118" font-size="18.5">${f[1]}</text><path d="M-188 -46H188M-188 4H188M-188 54H188M-188 104H188" stroke="#cfcacc" stroke-width="2"/><g class="print" font-size="17.5"><text x="-188" y="-58">${R.price}</text><text x="-188" y="-8">${R.terms.d.name}</text><text x="-188" y="42">${R.terms.p.name}</text><text x="-188" y="92">${R.terms.l.name}</text></g>${live ? '<g id="form"></g>' : ''}<path d="M-188 168H-20M20 168H188" stroke="#3a3438" stroke-width="2"/><g class="print" font-size="14"><text x="-188" y="184">${f[2]}</text><text x="20" y="184">${f[3]}</text></g>${live ? `<path id="sig1" d="M-172 156c10-34 24-40 26-24s-16 34-8 30 26-34 30-22-6 24 2 20 18-24 24-16-2 18 8 14 30-10 44-16" fill="none" stroke="#1f3fbf" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1.02" opacity="0"/><text id="sig2" class="hers" x="26" y="160" font-size="27" opacity="0">${R.who}</text>` : ''}</g>
  <path ${id('pen1s')} d="${PENS}" fill="${d}" transform="translate(270 80) rotate(86)"/><g ${id('pen1')} transform="translate(262 68) rotate(86)"><path d="M0 0L26 -8V8Z" fill="#d9b04a"/><rect x="24" y="-9" width="172" height="18" rx="7" fill="#1f3fbf"/><rect x="34" y="-6" width="118" height="4" rx="2" fill="#6f86e4"/><rect x="132" y="-3" width="66" height="6" rx="3" fill="#16308f"/></g>
  <path ${id('pen2s')} d="${PENS}" fill="${d}" transform="translate(-66 -106) rotate(262)"/><g ${id('pen2')} transform="translate(-74 -118) rotate(262)">${PEN(L.pen)}</g>`;
}

/* The hall: a doormat, a plant, and somebody’s umbrella. */
export const hall =
  () => `<rect x="${-RW / 2}" y="${-RH / 2}" width="${RW}" height="${RH}" fill="#eceae5"/>${seq(7, r => seq(8, c => `<path d="M${-760 + c * 190 + 95} ${-710 + r * 203 + 72}l30 30l-30 30l-30 -30z" fill="#2c3036"/>`))}
  <rect x="-290" y="330" width="620" height="260" fill="#1c191b" opacity=".2"/><rect x="-310" y="310" width="620" height="260" fill="#8a6a3f"/><rect x="-286" y="334" width="572" height="212" fill="none" stroke="#5e4524" stroke-width="8"/><text x="0" y="474" text-anchor="middle" font-size="104" font-weight="700" fill="#3d2c14" class="glass">Come in</text>
  <g transform="translate(-470 -420)"><circle cx="20" cy="28" r="170" fill="#1c191b" opacity=".2"/><circle r="112" fill="#c4483a"/><circle r="94" fill="#5a4334"/>${seq(9, i => `<path d="M0 0C-52 -70 -40 -170 0 -218C40 -170 52 -70 0 0Z" fill="${i % 2 ? '#4f8a5b' : '#65a06f'}" transform="rotate(${i * 40})"/><path d="M0 -20V-190" stroke="#3b6d47" stroke-width="5" transform="rotate(${i * 40})"/>`)}</g>
  <g transform="translate(420 -330) rotate(24)"><path d="M-10 -230L26 230" stroke="#1c191b" stroke-width="60" opacity=".18" stroke-linecap="round"/><path d="M0 -250V-190M0 210V262a26 26 0 0 0 52 0" stroke="#b98f5c" stroke-width="16" fill="none" stroke-linecap="round"/><path d="M0 -200C34 -120 40 60 30 210H-30C-40 60 -34 -120 0 -200Z" fill="#1f3fbf"/><path d="M0 -196V208M-14 -120L-16 206M14 -120L16 206" stroke="#16308f" stroke-width="5"/></g>`;
