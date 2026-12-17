// One set of 48-unit objects for the road, the channel and the map.
// Paint lives outside the changing game DOM, so copies share one light source.
(function (root) {
  'use strict';
  const edge = '#181b50', dark = '#101238', white = '#faffff', acid = '#caff55';
  const metal = 'url(#ts-metal)', foil = 'url(#ts-foil)', pearl = 'url(#ts-pearl)';
  const rose = 'url(#ts-rose)', glass = 'url(#ts-glass)';
  const stops = colors => colors.split(' ').map((color, i, all) =>
    `<stop offset="${i/(all.length-1)}" stop-color="#${color}"/>`).join('');
  const paints = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    <linearGradient id="ts-metal" x2="1" y2=".18">${stops('34329b 44dcff eaffff 709def 322578 9d68e4 ffb4ff 5755d4')}</linearGradient>
    <linearGradient id="ts-foil" x2=".15" y2="1">${stops('534bb4 60eaff ffffff a4b2fc 302077 6840ba e983f6 fce7ff')}</linearGradient>
    <linearGradient id="ts-rose" x2=".4" y2="1">${stops('fffaff ff8ae9 e82eb2 8117a7 ff9fff')}</linearGradient>
    <radialGradient id="ts-pearl" cx=".31" cy=".23" r=".78">${stops('ffffff 99fcff 36b9f2 5950bb 37206e ac53d9 f8acff')}</radialGradient>
    <radialGradient id="ts-glass" cx=".6" cy=".8" r=".85">${stops('6cf9ee 206cbb 311666 0b1132 914bd0')}</radialGradient>
  </defs></svg>`;
  const surface = (d, fill = metal, stroke = edge, width = 1.6) =>
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`;
  const line = (d, color = white, width = 1.8) => surface(d, 'none', color, width);
  const orb = (x,y,r,fill = pearl,stroke = edge) =>
    `<circle cx="${x}" cy="${y}" r="${r}" stroke="${stroke}" stroke-width="1.5" fill="${fill}"/>`;
  const glint = (x,y) => surface(`M${x} ${y-6}l1 5 5 1-5 1-1 5-1-5-5-1 5-1Z`,white,'none');
  const pair = shape => shape + `<g transform="translate(48 0) scale(-1 1)">${shape}</g>`;
  const gem = (x,y,r) => surface(`M${x} ${y-r}l${r*.8} ${r}-${r*.8} ${r}-${r*.8}-${r}Z`,rose);
  const lens = surface('M2 24Q22-5 46 24Q23 53 2 24Z',foil) + orb(24,24,12,glass) + orb(24,24,7,rose) + orb(24,24,3,dark) + glint(19,18);
  const heart = surface('M23 44C7 31 4 25 10 16Q14 11 21 16L17 5L24 3L27 13L37 7L41 14L33 19Q44 26 30 44Z',pearl)
    + line('M14 19Q20 18 22 27L29 38M22 27L32 22M25 33L19 29',white,2.2) + glint(15,19);
  const drawings = {
    // The visible body and its classification. The face is cut from the same
    // material as the market, with a recessed visor where the eyes would be.
    you: surface('M15 20L14 30L6 34L3 39L22 47L44 39L41 34L30 29L30 21Z')
      + surface('M14 25L25 32L30 27L31 32L22 44L15 35Z',glass)
      + surface('M10 17L11 9Q16-2 30 3L36 9L35 16L38 22L35 24L33 30L26 33L16 28L13 22Z',pearl)
      + surface('M15 14L29 16L36 13L36 18L30 21L20 20Z',glass,edge,1)
      + line('M19 16L28 17M29 24L34 24M14 11Q17 4 24 5',white,1.6)
      + line('M21 22L25 27L32 28M7 36L15 32', '#ffabef',1.7)
      + gem(22,39,6) + glint(14,10),
    system: pair(surface('M4 21L2 9L13 14L15 4L21 12L22 2L24 10V39L14 44L14 36L5 38L9 29Z',metal)) + lens,
    signal: pair(surface('M16 3Q-10 24 16 45Q1 23 16 3Z',foil))
      + surface('M5 24L13 22L18 12L21 21L26 2L29 26L33 17L35 22L44 24L36 27L31 37L27 28L22 46L19 24L15 32L12 27Z',rose)
      + orb(24,24,5,glass) + glint(22,22),
    map: surface('M3 10L16 4L31 10L45 4V37L31 44L16 38L3 44Z') + surface('M16 4L31 10V44L16 38Z',foil)
      + line('M8 33L15 23L27 28L38 14',dark,5) + line('M8 33L15 23L27 28L38 14',acid,2) + orb(38,14,5,rose),
    road: orb(24,14,11,rose) + surface('M3 44Q42 29 16 24Q9 18 27 12Q19 17 31 21Q53 29 34 44Z')
      + line('M29 24Q41 30 20 42',acid,2.5) + glint(16,10),
    parts: heart,
    stops: surface('M7 19H41V42H7Z') + surface('M16 42V31A8 8 0 0 1 32 31V42Z',glass)
      + surface('M3 20L10 6H38L45 20Q40 29 34 21Q29 28 24 21Q18 28 13 21Q7 28 3 20Z',foil)
      + surface('M14 21L18 6H25L24 21Q19 28 14 21Z M34 21L31 6H38L45 20Q40 29 34 21Z',rose) + glint(11,13),
    name: surface('M3 11L8 6H40L45 11V38H3Z',foil) + surface('M7 34V14H24V34Z',glass)
      + orb(15,21,5) + surface('M8 34Q15 20 23 34Z') + line('M29 16H40M29 22H37M29 32H40',dark,3) + gem(24,7,5),
    tests: surface('M3 13L24 2L45 13V34L24 46L3 34Z',foil)
      + surface('M3 13L24 24V46L3 34Z') + surface('M24 24L45 13V34L24 46Z',glass)
      + orb(24,13,3,dark) + orb(10,23,2.5,dark) + orb(17,35,2.5,dark)
      + orb(39,22,2.4,white) + orb(34,29,2.4,white) + orb(29,36,2.4,white) + glint(5,14),
    market: orb(30,17,15) + line('M24 17H36',white,4) + orb(17,30,15,foil)
      + line('M10 30H24M17 23V37',dark,4) + glint(9,19),
    checks: surface('M24 2L43 24L24 46L5 24Z',foil) + gem(24,24,15) + line('M17 24H31',white,3) + glint(14,14),
    bills: surface('M8 4H40V44L32 38L24 44L16 38L8 44Z') + surface('M13 10H35V22H13Z',glass)
      + line('M17 16H31',acid,3) + line('M14 27H33M14 33H22',edge,3),
    fallen: surface('M7 26Q-2 3 23 2Q48 2 41 26L34 31L33 42L15 45L14 33Z',pearl)
      + pair(surface('M10 17L21 21Q21 32 12 26Z',dark)) + surface('M20 32L24 25L28 32Z',edge)
      + line('M20 40V35M25 40V35M30 39V34',edge,2) + glint(14,10),
    tags: surface('M3 26L26 4H43V22L20 45Z',foil) + line('M14 25L23 34M19 20L28 29M24 15L33 24',edge,3)
      + orb(36,11,4,glass) + line('M36 11L46 1',acid,2),
    harvest: surface('M5 44L33 3L40 7L12 46Z') + surface('M2 35Q3 6 32 6L45 15L40 22L30 16Q12 17 2 35Z',foil)
      + gem(35,34,11) + glint(18,12),
    boons: surface('M24 1L29 15L41 7L33 20L47 24L33 29L41 42L28 33L24 47L19 33L6 41L14 28L1 24L15 19L7 7L20 15Z',foil)
      + orb(24,24,9,rose) + glint(21,21),
    unknown: surface('M7 15C7-4 43-2 40 16Q40 22 29 27L27 33H17L16 24Q31 15 25 12Q20 9 18 16Z',rose) + orb(22,41,5)
  };

  // Keep these separate from the six small, flat family signs. A part
  // keeps its shape even when its sign acquires a permanent effect.
  Object.assign(drawings, {
    eye: lens + line('M24 2V7M10 6L14 10M38 6L34 10M24 41V46',edge,2.6),
    payroll: surface('M7 33Q24 23 41 33V39Q24 49 7 39Z',foil)
      + surface('M12 10H36V34Q24 42 12 34Z') + line('M13 16L35 22M13 22L35 28M13 28L35 34',edge,2.5)
      + surface('M7 9C7 1 41 1 41 9V14Q24 23 7 14Z',foil) + line('M19 9H29',dark,3)
      + line('M3 40Q3 29 33 19', '#d32d9a',2.5) + glint(10,10),
    furnace: surface('M5 43V19L11 13V4H20V13H28V4H37V13L43 19V43Z')
      + surface('M10 39V22H38V39Z',glass) + surface('M16 40Q11 32 23 22Q23 30 28 32L32 27Q37 35 32 40Z',rose)
      + line('M9 17H39',white,2) + glint(12,9),
    cortex: pair(surface('M23 7Q16-2 10 8Q1 9 5 20Q-2 27 7 33Q7 42 16 40Q20 47 23 42Z',pearl)
      + line('M10 8Q9 15 16 16M5 20Q14 18 15 26M7 33Q14 27 19 34',edge,2.1))
      + line('M24 9V40', '#f98af4',2) + glint(10,14),
    governor: surface('M9 44L14 38H20V6H28V38H34L39 44Z')
      + pair(surface('M21 10L5 25L21 36L23 31L13 25L23 16Z',foil) + orb(9,26,7))
      + orb(24,9,6,rose) + glint(7,23),
    membrane: surface('M3 9Q24-2 45 9L40 33L24 46L8 33Z',foil)
      + surface('M10 13Q24 5 38 13L34 29L24 38L14 29Z',glass)
      + pair(line('M13 15L32 30M14 23L26 34M21 12L35 23','#8dfcfa',1.5)) + glint(10,8),
    relay: surface('M4 37H44V44H4Z',foil) + pair(surface('M8 36V23H18V36Z') + line('M8 28H18M8 33H18',edge))
      + surface('M8 23L13 15L18 4L24 7L19 16L39 20L37 25L16 21Z',foil)
      + orb(13,19,5) + surface('M34 2L26 12H32L29 18L42 8H36L40 2Z',rose),
    lung: pair(surface('M21 22C15 2 3 17 3 37Q3 47 15 41L21 37Z',pearl)
      + line('M23 6V19L13 27L9 36M13 27L17 32',edge,3) + line('M21 18L13 25',white))
      + surface('M20 3H28V18H20Z',foil) + line('M20 9H28M20 14H28',edge),
    valve: surface('M20 12H28V30H20Z') + pair(surface('M20 27L5 20V41L20 35Z',foil) + surface('M2 20H8V41H2Z'))
      + orb(24,31,10) + surface('M10 10C10 0 38 0 38 10S10 20 10 10Z',rose)
      + line('M15 10H33M24 5V15',edge,2) + glint(19,26),
    clutch: pair(surface('M2 19H10V11H16L22 16V22L18 24L22 27V33L16 38H10V29H2Z',foil)
      + surface('M9 10H16V38H9Z')) + gem(24,7,6) + gem(24,41,6),
    plate: [20,10,0].map(y => `<g transform="translate(0 ${y})">` + surface('M3 12L24 2L45 12V17L24 26L3 17Z',metal)
      + surface('M3 12L24 2L45 12L24 21Z',foil) + '</g>').join('') + surface('M16 12L24 8L32 12L24 16Z',rose) + glint(5,12),
    vault: surface('M4 5H44V43H4Z') + surface('M9 10H39V37H9Z',glass) + orb(24,24,12,foil)
      + line('M17 24H31M24 17V31',edge,4) + line('M17 23H31M23 17V31',white,1.3) + glint(9,10),
    bud: surface('M24 2Q8 18 24 42Q40 18 24 2Z',rose)
      + pair(surface('M24 44Q8 38 9 10Q24 18 24 44Z',pearl) + surface('M24 44Q3 43 2 21Q12 25 24 44Z',foil))
      + line('M24 43L24 28',acid,2.6) + glint(17,22),
    tender: surface('M4 42V22H10V10H21V22H28V16H39V22H44V42Z')
      + surface('M6 5H24V11H6ZM26 10H42V16H26Z',foil) + surface('M4 28H44V42H4Z',glass)
      + line('M9 35H20',acid,3) + orb(34,35,6,rose) + glint(10,7),
    metabolic: surface('M17 7H31V15L39 24V40Q39 45 33 45H15Q9 45 9 40V24L17 15Z')
      + surface('M12 28Q18 24 24 28T36 28V41H12Z',rose) + surface('M14 3H34V10H14Z',foil)
      + line('M16 30V37',white,2.6) + orb(28,33,2,white) + glint(16,21),
    shunt: surface('M17 44V32L5 19V5H17V15L24 22L31 15V5H43V19L31 32V44Z')
      + surface('M3 3H19V10H3ZM29 3H45V10H29ZM15 37H33V45H15Z',foil)
      + line('M10 13V17L22 29V34',white,2) + gem(26,26,5),
    transit: surface('M5 4H18V13L30 24L43 30V44H30V36L18 26L5 19Z')
      + surface('M4 3H20V10H4ZM28 38H44V45H28Z',foil) + orb(24,24,13)
      + orb(24,24,7,glass) + orb(24,24,3,rose) + glint(16,15),
    testament: surface('M23 42C4 39 1 20 13 16L10 5L19 3L23 15L33 5L40 10L33 19C53 28 36 45 23 42Z',pearl)
      + line('M10 22Q13 35 23 37M16 21Q18 29 24 31',white,2) + orb(33,29,9,rose) + glint(30,26)
  });

  Object.assign(drawings, {
    reply: surface('M3 23L23 4V15Q45 14 45 43Q39 28 23 30V42Z',foil),
    link: pair(orb(14,24,13) + orb(14,24,6,glass)) + surface('M13 21H35V27H13Z',rose),
    'stop:heap': surface('M8 30L14 5L26 9L22 34Z') + orb(33,19,10) + orb(33,19,4,glass)
      + surface('M2 22H46L39 43H9Z',foil) + line('M14 29L16 37M24 29V37M34 29L32 37',edge,3),
    'stop:desk': surface('M5 5H43V31H5Z') + surface('M10 10H38V26H10Z',glass)
      + line('M14 14L19 18L14 22M24 22H32',acid,2.5) + surface('M5 32H43L47 43H1Z',foil),
    'stop:certifier': surface('M15 42L20 23C2-2 46-2 28 23L33 42Z') + surface('M4 32H44V42H4Z',foil)
      + line('M10 44H38','#cc248d',3) + glint(19,10),
    'stop:lender': orb(24,24,21) + orb(24,24,15,glass) + line('M14 24H34M24 14V34',acid,4) + glint(10,10),
    mask: surface('M3 7Q24 16 45 7L42 29L31 40L24 32L17 40L6 29Z',foil)
      + pair(surface('M8 16L21 20L17 26L11 24Z',dark)),
    ghost: surface('M6 44V21Q6 1 24 2Q42 1 42 21V44L33 37L24 45L15 37Z',pearl)
      + pair(orb(17,21,4,dark)),
    glitch: surface('M3 9H26V2L44 14L26 25V19H3Z',foil)
      + surface('M45 39H22V46L4 34L22 23V29H45Z',rose),
    occult: surface('M24 2L46 40H2Z',metal) + orb(24,26,11,glass) + orb(24,26,5,rose) + glint(19,21),
    stress: gem(17,24,21) + line('M38 6V42M32 12L38 5L44 12M32 36L38 43L44 36',edge,4),
    multiple: gem(12,24,14) + gem(36,24,14),
    pressure: gem(9,28,10) + gem(31,24,20),
    open: orb(24,11,10) + orb(11,34,10) + orb(37,34,10),
    unfavourable: orb(13,14,12) + orb(35,34,12,rose)
      + line('M8 9L18 19M8 19L18 9M29 34H41',dark,3.5),
    falling: surface('M2 5H19V17H31V29H37V22L47 33L35 46V39H22V27H10V15H2Z',foil),
    'stop:clinic': surface('M16 3H32V16H45V32H32V45H16V32H3V16H16Z',foil),
    'stop:dispensary': surface('M6 24L24 6C36-6 54 12 42 24L24 42C12 54-6 36 6 24Z',pearl)
      + surface('M6 24L15 15L33 33L24 42C12 54-6 36 6 24Z',rose),
    look: surface('M21 28L29 21L46 39L39 46Z') + orb(19,19,17) + orb(19,19,11,glass) + glint(14,13),
    again: surface('M3 5L9 11A20 20 0 1 1 5 32L14 28A11 11 0 1 0 16 17L23 24H3Z',foil),
    hold: surface('M8 5H19V43H8ZM29 5H40V43H29Z'),
    break: gem(24,24,22) + line('M27 3L18 23H29L21 44',dark,4)
  });

  function icon(id, cls = '') {
    return `<svg class="${cls}" aria-hidden="true" viewBox="0 0 48 48"><g stroke-linecap="round" stroke-linejoin="round">${drawings[id]}</g></svg>`;
  }
  if (typeof module !== 'undefined') module.exports = icon;
  else {
    document.body.insertAdjacentHTML('afterbegin', paints);
    root.PLEB_ICON = icon;
  }
})(globalThis);
