// One drawing per public ID. All objects use a 48-unit square. Replace any
// entry with trusted SVG markup, or replace PLEB_ICON before knowledge.js loads.
(() => {
  const original = window.PLEB_ICON;
  const gold = 'url(#electrum)',
    silver = 'url(#quartz)',
    red = 'url(#blood)',
    ink = '#301d34';
  const path = (d, fill = gold) => `<path d="${d}" fill="${fill}"/>`;
  const line = (d) => path(d, 'none');
  const orb = (x, y, r, fill = red) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const pair = (shape) => shape + '<g transform="translate(48 0) scale(-1 1)">' + shape + '</g>';
  const drop = (x, y, w, h, fill = gold) => path(`M${x} ${y}q${-w} ${h} 0 ${h}q${w} 0 0 ${-h}Z`, fill);
  const ray = path('M24 2Q26 22 44 24 26 26 24 46 22 26 4 24 22 22 24 2Z', silver);
  const shell =
    orb(24, 21, 12) +
    pair(
      path('M23 44Q4 28 9 15L16 6Q14 18 23 44Z', silver) +
        path('M22 41Q1 28 3 12Q7 23 14 22Z') +
        line('M22 36Q14 21 13 16')
    ) +
    orb(24, 5, 2.4, gold);
  const eye =
    path('M2 24Q22-7 46 24Q22 55 2 24Z', silver) + orb(24, 24, 11, gold) + orb(24, 24, 7) + orb(23, 22, 2, silver);
  const diamond = path('M24 3 41 24 24 45 7 24Z', silver) + orb(24, 24, 8);
  const star = orb(24, 24, 16, gold) + ray + orb(24, 24, 4);
  const bowl = path('M3 23L9 40H39L45 23Z', silver) + path('M4 25H44L42 31H6Z');
  const bar = path('M20 3H28V45H20Z');
  const cross = path('M17 3H31V17H45V31H31V45H17V31H3V17H17Z', silver) + orb(24, 24, 7);
  const pill =
    path('M7 25 25 7Q35-2 42 7Q50 15 40 24L23 41Q14 49 6 40Q-2 32 7 25Z', silver) +
    path('M15 18 31 33 23 41Q14 49 6 40Q-2 32 7 25Z', red);
  const fin = path('M20 13Q5 6 4 33C2 49 19 41 21 28Z', silver);
  const wave = path('M4 15Q18 8 24 17Q33 26 44 19V31Q33 38 25 31Q15 22 4 29Z', silver);
  const icons = {
    you: shell,
    parts: shell,
    eye: eye + line('M24 3V9M24 39V45'),
    payroll:
      bar +
      path('M13 9H35V39H13Z', silver) +
      pair(path('M6 6H14V42H6Z')) +
      line('M14 17 34 11M14 23 34 17M14 29 34 23M14 35 34 29') +
      orb(24, 24, 6),
    furnace:
      path('M6 43V16L15 4H33L42 16V43Z') +
      path('M12 43V27C12 13 36 13 36 27V43Z', ink) +
      path('M23 41C8 38 28 28 22 18Q38 32 28 41Z', red),
    cortex:
      pair(
        path('M23 6Q10 3 10 14C-1 18 3 34 10 34Q12 44 23 39Z', silver) +
          line('M14 13Q19 10 19 20L10 24M13 34V29L23 25')
      ) + orb(24, 24, 6),
    governor:
      path('M24 3 44 10Q43 37 24 45Q5 37 4 10Z', silver) +
      path('M24 9 37 15Q36 31 24 37Q12 31 11 15Z') +
      orb(24, 21, 6),
    membrane: pair(path('M22 7 3 12Q20 24 3 37L22 41Z', silver)) + wave + orb(24, 24, 7),
    relay: line('M10 12 38 36M10 36 38 12') + pair(orb(10, 12, 7, gold) + orb(10, 36, 7, silver)) + orb(24, 24, 7),
    lung: pair(fin + line('M21 4V19L11 28M16 24V34')) + orb(24, 10, 6),
    valve: pair(path('M3 10 24 20V28L3 38Z', silver)) + path('M21 24V10H12V4H36V10H27V24Z') + orb(24, 24, 9),
    clutch: orb(24, 26, 11) + pair(path('M24 44Q-7 32 13 3L20 17H13Q10 29 24 44Z', silver) + orb(10, 28, 3, gold)),
    plate:
      [12, 6, 0]
        .map(
          (dy, i) =>
            `<g transform="translate(0 ${dy})">${path('M3 17 24 4 45 17 24 30Z', i % 2 ? silver : gold)}</g>`
        )
        .join('') + orb(24, 17, 6),
    vault:
      orb(24, 24, 21, silver) +
      orb(24, 24, 16, gold) +
      line('M24 8V40M8 24H40M13 13 35 35M13 35 35 13') +
      orb(24, 24, 8),
    bud: drop(24, 2, 18, 34, red) + pair(path('M24 45Q4 38 3 14Q22 21 24 45Z', silver) + line('M11 24 22 41')),
    tender:
      path('M24 2 44 17 36 42H12L4 17Z', silver) + orb(24, 23, 14, gold) + path('M32 12 27 26 16 34 21 20Z', red),
    metabolic: pair(drop(13, 5, 17, 36, silver) + orb(13, 33, 6)) + drop(24, 7, 18, 35),
    shunt: bar + pair(path('M22 30 12 20 5 26V7H22L17 13 24 20Z', silver)) + orb(24, 29, 7),
    transit: pair(path('M3 5H16L27 19 21 28 3 17Z', silver) + path('M3 43H16L27 29 21 20 3 31Z')) + orb(24, 24, 9),
    testament: drop(24, 1, 33, 44, silver) + drop(24, 15, 20, 26, red) + line('M24 16V5'),
    system: shell,
    signal: pair(line('M15 18Q7 26 16 32T13 43M20 16Q17 22 21 30T20 45')) +
      path('M5 21Q7 2 24 2T43 21Q24 27 5 21Z','#baa1fd') + orb(24,17,6,ink) + orb(24,17,3,silver),
    map: path('M3 10 17 4 31 10 45 4V37L31 44 17 38 3 44Z', silver) + line('M17 4V38M31 10V44') + orb(24, 24, 6),
    road: pair(path('M4 44Q27 30 17 5H24V44Z', silver)) + orb(24, 9, 6),
    stops: bowl + orb(24, 20, 11),
    name: diamond,
    tests: star,
    market: wave + orb(24, 23, 8),
    checks: diamond,
    bills:
      path('M7 3H41V45L34 39 24 45 14 39 7 45Z', silver) + line('M14 12H34M14 19H34M14 26H25') + orb(32, 32, 7),
    fallen: '<g transform="rotate(90 24 24)">' + shell + '</g>',
    tags: diamond,
    harvest: pair(path('M23 3Q-10 16 13 45Q9 22 23 16Z', silver)) + drop(24, 13, 14, 30, red),
    boons: star,
    unknown: orb(24, 24, 16, ink) + ray,
    'stop:heap': orb(14, 18, 8, gold) + orb(30, 14, 10) + bowl,
    'stop:clinic': cross,
    'stop:lender': orb(20, 27, 16, gold) + orb(30, 17, 14, silver) + orb(30, 17, 7),
    'stop:certifier': star,
    'stop:dispensary': pill,
    'stop:desk': eye,
    stress: diamond + pair(path('M2 16 11 24 2 32Z', red)),
    multiple: pair('<g transform="translate(-2 9) scale(.6)">' + diamond + '</g>'),
    open: orb(14, 32, 10, gold) + orb(34, 32, 10, silver) + orb(24, 13, 10),
    unfavourable: orb(16, 29, 13, gold) + orb(32, 15, 12, silver) + path('M18 5 43 30 46 24 24 2Z', red),
    falling: path('M13 3H35V20H45L24 45 3 20H13Z', silver) + orb(24, 21, 7),
    pressure: orb(9, 34, 6, gold) + orb(22, 24, 8, silver) + orb(35, 12, 10),
    mask: eye,
    ghost: drop(24, 3, 35, 41, silver) + pair(orb(17, 28, 4, ink)),
    glitch: wave + path('M23 3H37L22 25H34L13 45 19 29H10Z', red),
    occult: star
  };
  const paints = {
    electrum: ['773618', 'ffd480', 'fffce4', 'a14c20', 'ffd484', '66314c'],
    quartz: ['502c50', 'c6b2ca', 'fffaf2', '807488', 'ffdbc7', '713744'],
    blood: ['ffdda9', 'fb8252', 'd32829', '7e1536']
  };
  document.body.insertAdjacentHTML(
    'afterbegin',
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
      Object.entries(paints)
        .map(
          ([id, colors]) =>
            `<linearGradient id="${id}" x2=".35" y2="1">${colors.map((c, i) => `<stop offset="${i / (colors.length - 1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`
        )
        .join('') +
      '</defs></svg>'
  );
  window.PLEB_ICON = (id, cls = '') =>
    icons[id]
      ? `<svg class="${cls}" aria-hidden="true" viewBox="0 0 48 48"><g stroke="${ink}" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round">${icons[id]}</g></svg>`
      : original(id, cls);
})();
