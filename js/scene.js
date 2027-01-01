/* Draws the field of Kurukshetra from night (level 1) to full day (level 18), and the smaller pictures. */
(function () {
  'use strict';
  const H = 800, GROUND = 590, FIRST = 1000, STEP = 330, W = FIRST + STEP * 18 + 120;
  const towerX = (n) => FIRST + STEP * (n - 1) + 130;

  // Colours at a few levels; the ones in between are blended. Order: top, middle, horizon, ground, stone.
  const KEYS = [
    [0, '#070920', '#101335', '#1f2357', '#060715', '#2b2f63'],
    [1, '#090b26', '#141741', '#262a63', '#07081a', '#30356c'],
    [4, '#0d1038', '#242361', '#4a3a80', '#0a0a22', '#3d3b78'],
    [7, '#161546', '#43306f', '#8a4a80', '#100c26', '#5a4480'],
    [10, '#25215c', '#7b3f78', '#e07a5f', '#1a1029', '#7d4f74'],
    [11, '#4c5fa8', '#f0a35e', '#ffe28a', '#3a2230', '#a8694f'],
    [14, '#6ea3cf', '#bfd8d8', '#ffe9b8', '#4a3a26', '#b98a5c'],
    [18, '#7fb8e0', '#cfe8ef', '#fff3d0', '#55472a', '#c9a06c'],
  ];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => '#' + rgb(a).map((v, i) => Math.round(v + (rgb(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
  function colours(level) {
    const l = Math.max(0, Math.min(18, level));
    let i = KEYS.findIndex((k) => k[0] >= l);
    if (i <= 0) i = 1;
    const a = KEYS[i - 1], b = KEYS[i], t = (l - a[0]) / (b[0] - a[0]);
    const [top, mid, horizon, ground, stone] = [1, 2, 3, 4, 5].map((k) => mix(a[k], b[k], t));
    return { top, mid, horizon, ground, stone };
  }
  function seeded(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  const f = (n) => Math.round(n * 10) / 10;

  function bandStops(name) {
    let out = `<stop offset="0" stop-color="${colours(0)[name]}"/>`;
    for (let n = 1; n <= 18; n++) out += `<stop offset="${f(towerX(n) / W * 1000) / 1000}" stop-color="${colours(n)[name]}"/>`;
    return out;
  }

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

  /* ---------- Panorama ---------- */
  function camp(x, y, s, fill, flag) {
    return `<g transform="translate(${f(x)} ${y}) scale(${s})"><path d="M-46 0Q-12-20-3-56Q0-62 3-56Q12-20 46 0Z" fill="${fill}"/><path d="M0-58V-86" stroke="${fill}" stroke-width="3"/><path d="M0-86l24 7l-24 8z" fill="${flag}"/></g>`;
  }
  function panorama(levels) {
    const rand = seeded(1111);
    let stars = '', far = '', hills = `M0 ${GROUND}V${GROUND - 60}`;
    for (let i = 0; i < 420; i++) {
      const x = rand() * (towerX(10) + 60), y = 20 + rand() ** 1.400 * 470, fade = Math.max(0, 1 - x / towerX(10));
      stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(.7 + rand() * 1.300)}" opacity="${f((.25 + rand() * .75) * (fade * .85 + .1))}"/>`;
    }
    for (let x = 0; x <= W; x += 110) hills += `Q${x + 55} ${f(GROUND - 52 - rand() * 52)} ${x + 110} ${f(GROUND - 46 - rand() * 18)}`;
    for (let x = 620; x < W; x += 52 + rand() * 70) {
      const c = colours((x - FIRST) / STEP + .6), body = mix(c.ground, c.horizon, .3);
      if (rand() < .42) far += camp(x, GROUND + 2, .55 + rand() * .5, body, rand() < .5 ? '#b8442a' : '#c98a2c');
      else { let s = ''; const n = 5 + Math.floor(rand() * 6); for (let i = 0; i < n; i++) s += `M${f(x + i * 7)} ${GROUND + 2}v${f(-34 - rand() * 16)}l2.500-6l2.500 6`; far += `<path d="${s}" stroke="${body}" stroke-width="2" fill="none"/>`; }
    }
    const sunX = towerX(11) - 165;
    let rays = ''; for (let i = 0; i < 48; i++) { const a = Math.PI + (i + .5) * Math.PI / 48, l = i % 2 ? 520 : 820; rays += `M${f(sunX + Math.cos(a - .011) * 150)} ${f(GROUND - 30 + Math.sin(a - .011) * 150)}L${f(sunX + Math.cos(a) * l)} ${f(GROUND - 30 + Math.sin(a) * l)}L${f(sunX + Math.cos(a + .011) * 150)} ${f(GROUND - 30 + Math.sin(a + .011) * 150)}Z`; }
    let clouds = ''; for (let n = 11.500; n < 18.600; n += .9) { const x = towerX(n) + rand() * 90, y = 90 + rand() * 190, w = 70 + rand() * 70; clouds += `<path d="M${f(x - w)} ${f(y)}q10-20 ${f(w * .5)}-16q16-26 ${f(w * .6)}-8q24-10 ${f(w * .9)} 24z" fill="#fff" opacity=".62"/>`; }
    const towers = levels.map((l) => tower(towerX(l.n), GROUND + 12, l.texts, colours(l.n).stone, l)).join('');
    const now = levels.find((l) => l.current);
    return `<svg class="panorama" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true" focusable="false"><defs>
      <linearGradient id="sky1">${bandStops('top')}</linearGradient><linearGradient id="sky2">${bandStops('mid')}</linearGradient><linearGradient id="sky3">${bandStops('horizon')}</linearGradient><linearGradient id="land">${bandStops('ground')}</linearGradient>
      <linearGradient id="v2" x2="0" y2="1"><stop offset=".05" stop-color="#000"/><stop offset=".62" stop-color="#fff"/></linearGradient><linearGradient id="v3" x2="0" y2="1"><stop offset=".55" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient>
      <mask id="m2"><rect width="${W}" height="${GROUND}" fill="url(#v2)"/></mask><mask id="m3"><rect width="${W}" height="${GROUND}" fill="url(#v3)"/></mask>
      <radialGradient id="glow"><stop offset="0" stop-color="#ffb52e" stop-opacity=".75"/><stop offset=".45" stop-color="#ff7a1a" stop-opacity=".24"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient>
      <radialGradient id="halo"><stop offset="0" stop-color="#fff6c8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd76a" stop-opacity=".5"/><stop offset="1" stop-color="#ffb52e" stop-opacity="0"/></radialGradient>
      </defs><rect width="${W}" height="${GROUND + 10}" fill="url(#sky1)"/><rect width="${W}" height="${GROUND + 10}" fill="url(#sky2)" mask="url(#m2)"/><rect width="${W}" height="${GROUND + 10}" fill="url(#sky3)" mask="url(#m3)"/>
      <g fill="#fff3d6">${stars}</g>
      <path d="M${towerX(3) + 150} 118a46 46 0 1 0 40 74a38 38 0 0 1-40-74z" fill="#fbeecb" opacity=".9"/>
      <circle cx="${sunX}" cy="${GROUND - 30}" r="640" fill="url(#halo)"/><path d="${rays}" fill="#fff3b8" opacity=".34"/><circle cx="${sunX}" cy="${GROUND - 30}" r="128" fill="#fff8d8"/>${clouds}
      <path d="${hills}V${GROUND + 10}H0Z" fill="url(#land)" opacity=".5"/>${far}<rect y="${GROUND}" width="${W}" height="${H - GROUND}" fill="url(#land)"/>${towers}
      ${now ? `<g transform="translate(${towerX(now.n) - 222} ${GROUND + 16}) scale(.62)">${chariot()}</g>` : ''}</svg>`;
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
      <g class="arrow"><path d="M-150 148L50 6" stroke="#fff3dc" stroke-width="4"/><path d="M64-10L45 1L54 13Z" fill="#dfe7f2" stroke="#51608a"/><path d="M-150 148l-4-16l14-10l4 16zM-150 148l16 3l14-10l-16-3z" fill="#c8321f"/></g></svg>`;
  }
  const flameIcon = '<svg viewBox="-14 -16 28 28" aria-hidden="true" focusable="false"><path class="wick" d="M0-14C7-5 8 0 5.500 5A7 7 0 0 1-5.500 5C-8 0-5-6 0-14Z"/><path class="core" d="M0-5C3-1 3 2 2 4.500A2.800 2.800 0 0 1-2 4.500C-3 2-2-2 0-5Z"/><path class="bowl" d="M-12 4H12C11 10 6 13 0 13C-6 13-11 10-12 4Z"/></svg>';

  GITA.scene = { panorama, chariot, fish, flameIcon, colours, towerX, towerHeight, tower, H, W, GROUND, STEP };
})();
