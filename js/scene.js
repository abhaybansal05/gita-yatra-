/* Draws the map with its six lands, and the smaller pictures. */
(function () {
  'use strict';
  // Six lands, three levels each. a and b: ground colours, candy: level buttons, deep: the same colour dark enough for white text, paper: page background.
  const LANDS = [
    { name: 'meadow', a: '#a4e65f', b: '#5cc848', candy: '#f0387f', deep: '#d6216b', paper: ['#c9f59b', '#7fdc7a'] },
    { name: 'lotus', a: '#4fe0b0', b: '#1fb598', candy: '#f57a0a', deep: '#c04c00', paper: ['#a8f5d8', '#4fd6b4'] },
    { name: 'river', a: '#63d0ff', b: '#3195f5', candy: '#ef3e36', deep: '#d42a22', paper: ['#b5eaff', '#62bdfb'] },
    { name: 'sunrise', a: '#ffd35c', b: '#ff9a5e', candy: '#8b3cf0', deep: '#8233e8', paper: ['#ffeaa0', '#ffb47a'] },
    { name: 'garden', a: '#eba2ff', b: '#b56cf5', candy: '#0c9f5c', deep: '#0a7d48', paper: ['#f7d0ff', '#cf98fb'] },
    { name: 'heaven', a: '#ffd9ee', b: '#8fd3ff', candy: '#2f6df6', deep: '#2a63e6', paper: ['#ffe6f4', '#a8dcff'] },
  ];
  const land = (n) => LANDS[Math.floor((Math.max(1, Math.min(18, n)) - 1) / 3)];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  function colours(n) { const l = land(n); return { candy: l.candy, deep: l.deep, dark: mix(l.candy, '#1d0533', .42), light: mix(l.candy, '#ffffff', .4), paper: l.paper, stone: mix(l.candy, '#ffffff', .22) }; }
  function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  const f = (n) => Math.round(n * 10) / 10;

  /* ---------- Lamp tower (dipastambha) ---------- */
  const PER_TIER = 4, TIER = 20;
  const towerHeight = (lamps) => 62 + Math.ceil(lamps / PER_TIER) * TIER;
  function flame(x, y, s = 1) {
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})"><circle r="15" fill="url(#glow)"/><path d="M0-9C4-4 4.6-1 3.2 1.6A4 4 0 0 1-3.2 1.6C-4.6-1-3-4 0-9Z" fill="#ffb52e"/><path d="M0-4C2-2 2 0 1.3 1.3A1.8 1.8 0 0 1-1.3 1.3C-2 0-1.4-2 0-4Z" fill="#fff6cf"/></g>`;
  }
  /* state: {lit:[bool…], passed, perfect, open} */
  function tower(x, ground, lampsTotal, colour, state) {
    const h = towerHeight(lampsTotal), top = ground - h, tiers = Math.ceil(lampsTotal / PER_TIER);
    const dark = mix(colour, '#05061a', .42), light = mix(colour, '#ffffff', .16);
    const half = (y) => 13 + 11 * ((y - top) / h);
    let o = `<g><path d="M${x - 62} ${ground}h124l-8-12h-108z" fill="${dark}"/><path d="M${x - 50} ${ground - 12}h100l-9-12h-82z" fill="${colour}"/>`;
    o += `<path d="M${f(x - half(ground))} ${ground - 24}L${f(x - half(top))} ${top + 14}h${f(half(top) * 2)}L${f(x + half(ground))} ${ground - 24}Z" fill="${colour}"/>`;
    o += `<path d="M${f(x + 4)} ${ground - 24}V${top + 14}H${f(x + half(top))}L${f(x + half(ground))} ${ground - 24}Z" fill="${dark}" opacity=".55"/>`;
    let lamps = '', i = 0;
    for (let t = 0; t < tiers; t++) {
      const y = ground - 44 - t * TIER, w = half(y);
      o += `<path d="M${f(x - w - 31)} ${y + 4}q4 5 12 5h${f(w * 2 + 38)}q8 0 12-5" fill="none" stroke="${light}" stroke-width="2.6"/>`;
      for (const dx of [-w - 30, -w - 11, w + 11, w + 30]) {
        if (i >= lampsTotal) break;
        const lx = x + dx;
        o += `<path d="M${f(lx - 6)} ${y}h12q-1 6-6 6t-6-6z" fill="${state.lit[i] ? '#d98a3a' : dark}"/>`;
        if (state.lit[i]) lamps += flame(lx, y - 2, .92);
        i++;
      }
    }
    o += `<path d="M${x - 25} ${top + 16}h50l-7-9h-36z" fill="${light}"/><path d="M${x - 13} ${top + 7}q-5-13 13-25q18 12 13 25z" fill="${colour}"/>`;
    o += `<path d="M${x} ${top - 34}l5 11a5.400 5.400 0 1 1-10 0z" fill="${state.perfect ? '#ffc83d' : light}"/>`;
    if (state.passed) o += `<path d="M${x} ${top - 24}V${top - 82}" stroke="${light}" stroke-width="3"/><path class="flag" d="M${x + 1} ${top - 82}q16-7 29 1t27 2l-15 12l13 13q-14 5-27-2t-27 0z" fill="#ef6a1a"/>`;
    return o + lamps + '</g>';
  }

  /* ---------- Chariot: Krishna drives, Arjuna sits behind. Horses follow Bankura terracotta shapes. ---------- */
  function horse(x, y, shade) {
    return `<g transform="translate(${x} ${y})">
      <path d="M-46-8C-58-4-60 10-56 26" fill="none" stroke="${shade}" stroke-width="6" stroke-linecap="round"/>
      <path d="M-40 52L-37 6h11l-1 46zM-24 52L-22 8h10l-1 44zM12 52L11 6h11l3 46zM27 52L24 2h11l5 50z" fill="${shade}"/>
      <path d="M-46-2C-46-18-34-22-18-20H8C12-34 14-52 20-64L16-88Q24-86 27-74L31-90Q37-84 35-71C46-66 55-54 62-45Q63-36 54-36C46-38 42-42 37-43C38-24 42-8 36 6C30 20 14 18-4 17C-26 19-46 20-46-2Z" fill="#fbf4e4"/>
      <path d="M17-62C10-46 9-34 5-20" fill="none" stroke="#c8321f" stroke-width="6" stroke-dasharray="5 3"/>
      <path d="M36-43L44-64M31-70L54-37" stroke="#c8321f" stroke-width="2.600"/>
      <path d="M8-20C18-8 28-6 39-12" fill="none" stroke="#e0a02e" stroke-width="5"/>
      <path d="M-20-20Q-22 0-18 17L2 17Q-2 0 0-20Z" fill="#c8321f"/><path d="M-20-20Q-22 0-18 17M0-20Q-2 0 2 17" fill="none" stroke="#ffc83d" stroke-width="2.400"/>
      <circle cx="39" cy="-59" r="2.400" fill="#2a1608"/></g>`;
  }
  function wheel(x, y, r) {
    let s = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2; s += `M${x} ${y}L${f(x + Math.cos(a) * r)} ${f(y + Math.sin(a) * r)}`; }
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#5c1d14" stroke="#ffc83d" stroke-width="5"/><path d="${s}" stroke="#ffc83d" stroke-width="3"/><circle cx="${x}" cy="${y}" r="6" fill="#fff0b8"/>`;
  }
  // The origin is on the ground under the wheel. About 260 wide and 220 high, facing right.
  function chariot() {
    return `<path d="M30-44H196" stroke="#8a5a24" stroke-width="5"/>${horse(150, -52, '#d9cdb6')}${horse(172, -46, '#eee3cd')}
      <path d="M-44-206V-60" stroke="#e0a02e" stroke-width="4"/><path class="flag" d="M-44-206q-18-8-32 1t-30 1l17 15l-15 14q16 6 30-2t30 0z" fill="#ef6a1a"/>
      <path d="M-70-168L-55-186" stroke="#7a1f10" stroke-width="3.500" stroke-linecap="round"/><circle cx="-54" cy="-188" r="6" fill="#7a1f10"/>
      <path d="M-34-150V-66M36-150V-66" stroke="#e0a02e" stroke-width="4"/>
      <g><path d="M-26-66q-4-26 10-34h10q14 8 11 34z" fill="#fff3dc"/><path d="M-20-98l22 28" stroke="#c8321f" stroke-width="5"/>
        <path d="M-7-94q14 4 24 2" stroke="#b9773f" stroke-width="6" stroke-linecap="round" fill="none"/>
        <circle cx="-10" cy="-111" r="10.500" fill="#b9773f"/><path d="M-21-113q-1-12 11-13t12 11q-11-4-23 2z" fill="#ffc83d"/><path d="M-10-126l4-9l4 11z" fill="#ffc83d"/>
        <path d="M18-132Q36-94 16-56" fill="none" stroke="#8c3b12" stroke-width="4"/><path d="M18-132L16-56" stroke="#fff3dc" stroke-width="1"/></g>
      <path d="M-52-152q-2-9 8-10q40-34 90 0q10 1 8 10q-6 7-13 0q-7 7-13 0q-7 7-13 0q-7 7-14 0q-7 7-13 0q-7 7-13 0q-7 7-13 0q-7 7-14 0z" fill="#c8321f"/><path d="M-44-162q44-10 90 0" fill="none" stroke="#ffc83d" stroke-width="3"/><path d="M1-181l6-16l6 16z" fill="#ffc83d"/>
      <path d="M-58-82Q-50-64-20-66H36Q56-66 62-90Q72-60 56-40Q44-26 0-28Q-46-28-58-82Z" fill="#8a2317"/><path d="M-58-82Q-50-64-20-66H36Q56-66 62-90M-44-46Q0-36 58-46" fill="none" stroke="#ffc83d" stroke-width="3.400"/>
      <g><path d="M42-60q-3-24 9-31h9q13 7 11 31z" fill="#ffb52e"/><path d="M56-87Q76-88 92-82" stroke="#3f74c0" stroke-width="6" stroke-linecap="round" fill="none"/>
        <circle cx="57" cy="-102" r="10.500" fill="#3f74c0"/><path d="M46-104q0-12 11-13t11 12q-11-5-22 1z" fill="#ffc83d"/>
        <path d="M54-115Q48-130 56-137Q66-130 59-115Z" fill="#0f7f86"/><circle cx="57" cy="-128" r="3.200" fill="#ffc83d"/></g>
      <path d="M92-82Q150-104 200-88M92-82Q160-112 224-84" fill="none" stroke="#c8321f" stroke-width="1.800"/>${wheel(0, -30, 30)}`;
  }

  /* ---------- Map scenery. Each picture stands on its own origin and is about 150 wide. ---------- */
  const at = (x, y, s, art) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(s * 100) / 100})">${art}</g>`;
  const shade = (w) => `<ellipse cy="2" rx="${w}" ry="${f(w * .16)}" fill="#1d0533" opacity=".14"/>`;
  const ART = {
    tent: (c) => `${shade(66)}<path d="M-60 0Q-14-26 0-84Q14-26 60 0Z" fill="${c}"/><path d="M-22 0Q-4-30 0-84Q4-30 22 0Z" fill="#fff3d0"/><path d="M-9 0Q0-16 0-40Q0-16 9 0Z" fill="#7a2f5c"/><path d="M0-82V-116" stroke="#8a5a24" stroke-width="5" stroke-linecap="round"/><path class="flag" d="M0-116l34 11l-34 12z" fill="#ffd21f"/>`,
    bush: (c) => `${shade(50)}<path d="M-48 0a22 22 0 0 1 8-40a28 28 0 0 1 50-10a25 25 0 0 1 34 22a16 16 0 0 1 2 28z" fill="${c}"/><g fill="#fff"><circle cx="-20" cy="-22" r="5"/><circle cx="12" cy="-34" r="5"/><circle cx="28" cy="-12" r="5"/></g>`,
    tree: (c) => `${shade(54)}<path d="M-9 0Q-5-34-14-56H14Q5-34 9 0Z" fill="#9a5a2c"/><path d="M-56-62a28 28 0 0 1 20-46a38 38 0 0 1 72 0a28 28 0 0 1 20 46a26 26 0 0 1-38 10a30 30 0 0 1-38 0a26 26 0 0 1-36-10z" fill="${c}"/><path d="M-40-84a18 18 0 0 1 16-16M4-122a20 20 0 0 1 20 12" stroke="#fff" stroke-width="6" stroke-linecap="round" fill="none" opacity=".55"/>`,
    banyan: () => `${shade(80)}<path d="M-14 0Q-6-40-26-62H26Q6-40 14 0ZM-48 0V-60M48 0V-60M-32 0V-56M33 0V-58" fill="#a0622f" stroke="#a0622f" stroke-width="6"/><path d="M-84-56a30 30 0 0 1 14-46a40 40 0 0 1 56-32a44 44 0 0 1 66 16a34 34 0 0 1 32 60a30 30 0 0 1-44 6a40 40 0 0 1-60 0a40 40 0 0 1-64-4z" fill="#21b573"/><g fill="#ffe14d"><circle cx="-46" cy="-84" r="6"/><circle cx="-8" cy="-106" r="6"/><circle cx="34" cy="-92" r="6"/><circle cx="58" cy="-68" r="6"/><circle cx="6" cy="-70" r="6"/></g>`,
    palm: () => `${shade(40)}<path d="M-8 0Q4-50-4-98H8Q16-50 8 0Z" fill="#b9773f"/><path d="M2-98Q-34-132-62-96Q-28-108 2-98Q-22-84-34-54Q-4-74 2-98Q30-76 40-50Q34-86 2-98Q38-112 66-92Q40-134 2-98Q14-128 0-142Q-12-122 2-98" fill="#12a364"/><circle cx="-4" cy="-94" r="7" fill="#ff9d2e"/><circle cx="9" cy="-91" r="7" fill="#ff9d2e"/>`,
    lotus: () => `<path d="M0 0Q-46 2-54-26Q-28-26 0 0Q46 2 54-26Q28-26 0 0" fill="#ff7cb8"/><path d="M0 0Q-38-16-34-50Q-8-34 0 0Q38-16 34-50Q8-34 0 0" fill="#ff9fcb"/><path d="M0 0Q-22-28 0-64Q22-28 0 0" fill="#ffd0e6"/>`,
    pond: () => `<ellipse rx="88" ry="34" fill="#fff" opacity=".5"/><ellipse rx="80" ry="28" fill="#45c8ff"/><path d="M-50-6h34M12 12h38" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/><ellipse cx="34" cy="-8" rx="20" ry="8" fill="#14a06a"/>${at(-20, 6, .7, `<path d="M0 0Q-46 2-54-26Q-28-26 0 0Q46 2 54-26Q28-26 0 0" fill="#ff7cb8"/><path d="M0 0Q-38-16-34-50Q-8-34 0 0Q38-16 34-50Q8-34 0 0" fill="#ff9fcb"/><path d="M0 0Q-22-28 0-64Q22-28 0 0" fill="#ffd0e6"/>`)}`,
    boat: () => `<path d="M-80 8q20-12 40 0t40 0t40 0t40 0" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/><path d="M-62-20Q0 0 62-26Q50 10 20 10H-26Q-52 10-62-20Z" fill="#c8482b"/><path d="M-60-19Q0 1 60-25" fill="none" stroke="#ffd21f" stroke-width="6"/><path d="M0-12V-98" stroke="#8a5a24" stroke-width="6"/><path class="flag" d="M4-96Q52-66 46-26Q24-34 4-28Z" fill="#fff"/><path d="M-4-88Q-36-60-34-28L-4-26Z" fill="#ffb52e"/>`,
    wave: () => `<path d="M-70 0q17-16 35 0t35 0t35 0t35 0M-40 20q17-16 35 0t35 0" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".65"/>`,
    fish: () => `<path d="M-30 0C-16-26 26-28 44-2C26 24-16 24-30 0L-54-18Q-46 0-54 18Z" fill="#ffd21f"/><circle cx="26" cy="-5" r="5" fill="#1d0533"/><path d="M-8-14q8 14 0 28M6-16q8 16 0 32" stroke="#ff9d2e" stroke-width="4" fill="none"/>`,
    mount: () => `${shade(96)}<path d="M-96 0L-34-104Q-26-114-18-104L6-64L22-88Q30-98 38-88L96 0Z" fill="#e8588f"/><path d="M-26-110Q-22-110-18-104L0-74L-14-66L-26-80L-40-66L-52-74L-34-104Q-30-110-26-110ZM30-94Q34-94 38-88L52-67L40-60L30-70L18-60L8-67L22-88Q26-94 30-94Z" fill="#fff"/>`,
    sun: () => { let r = ''; for (let i = 0; i < 12; i++) r += `<path d="M-8-64L0-90L8-64Z" transform="rotate(${i * 30})"/>`; return `<g fill="#ff7a1a"><g class="spin">${r}</g></g><circle r="56" fill="#fff0a0"/><circle r="46" fill="#ffd21f"/><path d="M-26-16a32 32 0 0 1 22-18" stroke="#fff" stroke-width="8" stroke-linecap="round" fill="none"/>`; },
    cloud: () => `<path d="M-72 12a24 24 0 0 1 4-48a34 34 0 0 1 62-16a30 30 0 0 1 52 16a25 25 0 0 1 24 48z" fill="#fff"/><path d="M-60 4a14 14 0 0 1 4-26" stroke="#cfe9ff" stroke-width="6" stroke-linecap="round" fill="none"/>`,
    rainbow: () => ['#ff4f6d', '#ff9d2e', '#ffe14d', '#3fd07a', '#3d9bff', '#a65cf0'].map((c, i) => `<path d="M${-90 + i * 10} 0a${90 - i * 10} ${90 - i * 10} 0 0 1 ${180 - i * 20} 0" fill="none" stroke="${c}" stroke-width="11"/>`).join('') + at(-66, 4, .55, '<path d="M-72 12a24 24 0 0 1 4-48a34 34 0 0 1 62-16a30 30 0 0 1 52 16a25 25 0 0 1 24 48z" fill="#fff"/>') + at(66, 4, .55, '<path d="M-72 12a24 24 0 0 1 4-48a34 34 0 0 1 62-16a30 30 0 0 1 52 16a25 25 0 0 1 24 48z" fill="#fff"/>'),
    temple: () => `<path d="M-120 0h240l-14-20h-212z" fill="#e08a1c"/><path d="M-98-20h196v-62h-196z" fill="#fff3d0"/><path d="M-16-20v-32a16 18 0 0 1 32 0v32zM-76-20v-26a12 14 0 0 1 24 0v26zM52-20v-26a12 14 0 0 1 24 0v26z" fill="#c8327a"/><path d="M-106-82h212l-12-14h-188z" fill="#ff9d2e"/><path d="M-36-96Q-40-170 0-202Q40-170 36-96ZM-88-96Q-90-138-66-154Q-42-138-44-96ZM44-96Q42-138 66-154Q90-138 88-96Z" fill="#ffc42e"/><path d="M-22-98Q-24-160 0-198M-76-98Q-78-134-66-152M56-98Q54-134 66-152" stroke="#fff6c8" stroke-width="6" fill="none"/><path d="M0-200V-244M-66-152V-178M66-152V-178" stroke="#e08a1c" stroke-width="5"/><path class="flag" d="M0-244l40 12l-40 14zM-66-180l24 8l-24 9zM66-180l24 8l-24 9z" fill="#ef3e6d"/>`,
    flowers: (c) => [[-30, 0], [0, -14], [28, 2]].map(([x, y]) => `<g transform="translate(${x} ${y})" fill="${c}"><circle cx="-6" r="6"/><circle cx="6" r="6"/><circle cy="-6" r="6"/><circle cy="6" r="6"/><circle r="4.500" fill="#ffe14d"/></g>`).join(''),
  };
  const SETS = {
    meadow: [() => ART.tent('#ef3e6d'), () => ART.bush('#2fae4a'), () => ART.tent('#3d7bff'), () => ART.tree('#2fae4a'), () => ART.flowers('#fff')],
    lotus: [ART.pond, ART.palm, () => ART.tree('#0f9d6c'), ART.pond, () => ART.flowers('#ffd0e6')],
    river: [ART.boat, ART.wave, ART.lotus, ART.fish, ART.wave],
    sunrise: [ART.mount, ART.sun, () => ART.tree('#ff6f91'), ART.mount, () => ART.flowers('#fff')],
    garden: [ART.banyan, () => ART.bush('#21b573'), () => ART.tree('#ff7cb8'), ART.banyan, () => ART.flowers('#fff')],
    heaven: [ART.cloud, ART.rainbow, ART.cloud, ART.cloud, ART.cloud],
  };

  /* The road climbs from level 1 at the bottom to the golden temple at the top. */
  // `room` is the height left below level 1.
  function mapLayout(width, room) {
    const gap = 216, top = 470, height = top + gap * 17 + room, sweep = Math.min(width * .27, 300);
    const spots = Array.from({ length: 18 }, (_, i) => ({ n: i + 1, x: width / 2 + sweep * Math.sin(i * 1.15 + .5), y: height - room - i * gap }));
    return { width, height, sweep, gap, spots, goal: { x: width / 2, y: 330 } };
  }
  function road(points) {
    let d = `M${f(points[0].x)} ${f(points[0].y)}`;
    for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], m = (a.y + b.y) / 2; d += `C${f(a.x)} ${f(m)} ${f(b.x)} ${f(m)} ${f(b.x)} ${f(b.y)}`; }
    return d;
  }
  function candyMap(layout, current, complete) {
    const { width: W, height: H, sweep, gap, spots, goal } = layout, rand = seeded(108), wide = W > 900;
    let defs = '', ground = '', art = '';
    for (let i = 5; i >= 0; i--) {
      const l = LANDS[i], low = i === 0 ? H : spots[i * 3].y + gap * .55, high = i === 5 ? 0 : spots[i * 3 + 2].y - gap * .45;
      defs += `<linearGradient id="land${i}" x2="0" y2="1"><stop stop-color="${l.a}"/><stop offset="1" stop-color="${l.b}"/></linearGradient>`;
      let edge = ''; const humps = Math.max(2, Math.round(W / 260)), step = W / humps;
      for (let k = 0; k < humps; k++) edge += `q${f(step / 2)} ${k % 2 ? -34 : -74} ${f(step)} 0`;
      const shape = `M0 ${f(high)}${edge}V${f(low + 90)}H0Z`;
      ground += `<path d="${i === 5 ? `M0 0H${W}V${f(low + 90)}H0Z` : shape}" fill="url(#land${i})"/>${i === 5 ? '' : `<path d="M0 ${f(high)}${edge}" fill="none" stroke="#fff" stroke-width="9" opacity=".45"/>`}`;
      let soft = ''; for (let k = 0; k < (wide ? 12 : 6); k++) soft += `<circle cx="${f(rand() * W)}" cy="${f(high + 60 + rand() * (low - high - 60))}" r="${f(10 + rand() * 34)}"/>`;
      ground += `<g fill="#fff" opacity=".13">${soft}</g>`;
    }
    spots.forEach((p, i) => {
      const set = SETS[land(p.n).name], side = p.x < W / 2 ? 1 : -1, scale = wide ? 1.050 : .7;
      if (p.n !== current) { const x = W / 2 + side * Math.max(sweep * .95, W * .3); art += at(Math.min(W - 55, Math.max(55, x)), p.y + 34, scale, set[i % 3]()); }
      if (wide) for (const s of [-1, 1]) for (let k = 0; k < (W > 1250 ? 2 : 1); k++) {
        const room = W / 2 - sweep - 190; if (room < 60) continue;
        art += at(W / 2 + s * (sweep + 190 + rand() * (room - 40)), p.y - 20 + k * 108 + rand() * 40, .7 + rand() * .45, (() => { const pick = set[Math.floor(rand() * 5)]; return pick === ART.sun || pick === ART.rainbow ? set[4] : pick; })()());
      }
    });
    const all = [...spots, goal], done = all.slice(0, complete ? 19 : current);
    const c = spots[current - 1], side = c.x < W / 2 ? 1 : -1, size = wide ? .68 : .42;
    return `<svg class="land" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false"><defs>${defs}</defs>${ground}${at(goal.x, goal.y - 6, wide ? 1.250 : .95, ART.temple())}${at(W * .14, 170, .8, ART.cloud())}${at(W * .87, 240, .9, ART.cloud())}
      <path d="${road(all)}" fill="none" stroke="#1d0533" stroke-opacity=".16" stroke-width="50" stroke-linecap="round" transform="translate(0 8)"/><path d="${road(all)}" fill="none" stroke="#fff" stroke-width="48" stroke-linecap="round"/><path d="${road(all)}" fill="none" stroke="#ffe2a0" stroke-width="34" stroke-linecap="round"/>
      ${done.length > 1 ? `<path d="${road(done)}" fill="none" stroke="#ffb01f" stroke-width="34" stroke-linecap="round"/>` : ''}<path d="${road(all)}" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-dasharray=".1 24"/>${art}
      ${complete ? '' : `<g class="ride">${at(c.x + side * (wide ? 190 : 118) - 44 * size, c.y + 46, size, chariot())}</g>`}</svg>`;
  }

  /* ---------- Quiz picture: the fish whose eye Arjuna had to hit ---------- */
  function fish() {
    let scales = ''; for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) scales += `M${-34 + c * 15 + (r % 2) * 7} ${-22 + r * 14}q9 7 0 14`;
    let teeth = ''; for (let i = 0; i < 24; i++) teeth += `<path d="M-7-136h14l-4-13h-6z" transform="rotate(${i * 15})"/>`;
    return `<svg viewBox="-175 -160 350 320" class="target" aria-hidden="true" focusable="false"><g class="spin"><g fill="#a8641c">${teeth}</g><circle r="132" fill="none" stroke="#e0a02e" stroke-width="9"/><circle r="120" fill="none" stroke="#8a5a24" stroke-width="2" stroke-dasharray="3 9"/>
      <path d="M0-128V-62M0 62V128M-128 0H-112M104 0H128" stroke="#a8641c" stroke-width="5"/></g><g class="sway">
      <path d="M-58 0C-34-52 42-58 92-4C94 0 94 2 90 6C42 56-34 50-58 0Z" fill="#ffc83d"/><path d="M-54 0Q-82-46-106-40Q-92-16-92 0Q-92 18-106 42Q-80 46-54 0Z" fill="#ef8a1a"/><path d="M-10-42Q12-76 46-62Q34-50 36-38ZM-4 40Q8 66 32 62Q24 50 26 40Z" fill="#ef8a1a"/>
      <path d="${scales}" fill="none" stroke="#c9761a" stroke-width="2.600"/><path d="M50-37Q38 0 50 36" fill="none" stroke="#c9761a" stroke-width="4"/><path d="M92 6Q80 12 74 8" fill="none" stroke="#7a3a0a" stroke-width="3"/>
      <g class="eye"><circle r="12" cx="64" cy="-10" fill="#fff8e0"/><circle r="6" cx="64" cy="-10" fill="#1b1030"/></g></g>
      <g class="arrow"><path d="M-150 148L50 6" stroke="#8a4a1c" stroke-width="5"/><path d="M64-10L45 1L54 13Z" fill="#dfe7f2" stroke="#51608a"/><path d="M-150 148l-4-16l14-10l4 16zM-150 148l16 3l14-10l-16-3z" fill="#c8321f"/></g></svg>`;
  }
  /* ---------- Short quiz picture: a lotus with ten petals. Without `open` it is a bud, with it that many petals bloom. ---------- */
  // Angle, length and width of each petal. They bloom in this order and are painted from the back to the front.
  const PETALS = [[0, 104, 54], [0, 168, 62], [-21, 164, 60], [21, 164, 60], [-42, 156, 58], [42, 156, 58], [-62, 148, 54], [62, 148, 54], [-82, 136, 48], [82, 136, 48]];
  function lotus(open) {
    const petal = ([a, l, w], k) => {
      const on = open === undefined || k < open;
      return `<g class="petal" style="--a:${a}deg;--k:${k}"><path d="M0 0C${-w * .95} ${-l * .3} ${-w * .6} ${-l * .78} 0 ${-l}C${w * .6} ${-l * .78} ${w * .95} ${-l * .3} 0 0Z" fill="${on ? 'url(#petal)' : '#fff4fa'}" stroke="${on ? '#d93a82' : '#e6b9d2'}" stroke-width="3" stroke-linejoin="round"/>${on ? `<path d="M0 ${-l * .16}V${-l * .7}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".5"/>` : ''}</g>`;
    };
    const order = [8, 9, 6, 7, 4, 5, 2, 3, 1, 0];
    return `<svg viewBox="-175 -160 350 320" class="target flower${open === undefined ? '' : ' bloom'}" aria-hidden="true" focusable="false"><defs><linearGradient id="petal" x2="0" y2="1"><stop stop-color="#f0569a"/><stop offset=".55" stop-color="#ff9fcb"/><stop offset="1" stop-color="#ffe3ef"/></linearGradient></defs>
      <ellipse cy="112" rx="168" ry="34" fill="#45c8ff"/><path d="M-120 104h52M58 126h66M-34 134h40" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".75"/><path d="M-6 112Q-60 78-132 98Q-92 130-6 112ZM6 114Q60 82 136 104Q92 134 6 114Z" fill="#14a06a"/>
      <g transform="translate(0 106)"><g class="head">${order.map((k) => petal(PETALS[k], k)).join('')}</g></g></svg>`;
  }
  const flameIcon = '<svg viewBox="-14 -16 28 28" aria-hidden="true" focusable="false"><path class="wick" d="M0-14C7-5 8 0 5.500 5A7 7 0 0 1-5.500 5C-8 0-5-6 0-14Z"/><path class="core" d="M0-5C3-1 3 2 2 4.500A2.800 2.800 0 0 1-2 4.500C-3 2-2-2 0-5Z"/><path class="bowl" d="M-12 4H12C11 10 6 13 0 13C-6 13-11 10-12 4Z"/></svg>';

  GITA.scene = { candyMap, mapLayout, chariot, fish, lotus, flameIcon, colours, towerHeight, tower };
})();
