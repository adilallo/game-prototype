// Setup illustrations use public rules and visible parts only. Sample rolls
// illustrate the comparison and never come from the player's market.
const heading = (text) => `<span class="guide-heading">${text}</span>`;
const check = (amount) => `<span class="check-stone">−${amount}</span>`;
const arrow = '<span class="guide-arrow"></span>';
const fork = `<svg viewBox="0 0 24 80" preserveAspectRatio="none">
  <path d="M0 40H4 C16 40 8 20 20 20H24 M4 40 C16 40 8 60 20 60H24"/>
</svg>`;
function coin(value) {
  const tone = value > 0 ? 'gain' : value < 0 ? 'loss' : 'flat';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '';
  return `<span class="guide-coin ${tone}">${sign}${value === null ? '?' : Math.abs(value)}</span>`;
}

function stress({hits}) {
  const odds = [...new Set(hits)].map((n) => {
    const count = hits.filter((hit) => hit === n).length;
    return {n, odds: count + ' in ' + hits.length};
  });
  return {
    description:
      'Each check rolls for Condition loss. ' +
      odds.map(({n, odds}) => `${odds} chance of losing ${n}.`).join(' '),
    diagram: `${heading('Condition per check')}
      <div class="guide-row">${odds.map(({n, odds}) => `<div class="guide-stack">${check(n)}${odds}</div>`).join('')}</div>`
  };
}

function multiple({chance}) {
  const odds = Math.round(chance * 100) + '%';
  return {
    description: `Each turn, one part faces a check. There’s a ${odds} chance of a check on a second working part in view.`,
    diagram: `<div class="guide-row">
      <div class="guide-stack">${heading('Each turn')}${check(1)}One part</div>
      <span class="guide-plus">+</span>
      <div class="guide-stack optional">${heading(odds + ' chance')}${check(1)}Second part</div>
    </div>`
  };
}

function pressure() {
  return {
    description:
      'The first check threatens 1 Condition. If a check takes any Condition, the next threatens 2. Otherwise the next threatens 1.',
    diagram: `<div class="guide-fork">
      ${heading('First check')}${heading('Next check')}
      <span class="first">${check(1)}</span>${fork}
      <span class="consequence">Condition lost</span>${check(2)}
      <span class="consequence">No loss</span>${check(1)}
    </div>`
  };
}

function openMarket(parts, icon) {
  const working = parts.filter((p) => p.condition > 0);
  if (!working.length) return;
  return {
    diagram: `${heading('One roll per working part')}
      <div class="guide-row">${working
        .map(
          (p) => `<div class="guide-stack">
        ${coin(null)}${arrow}${icon(p.id, 'guide-part')}
      </div>`
        )
        .join('')}</div>`
  };
}

function unfavourable() {
  const pair = [2, -1];
  return {
    description: 'Two rolls each turn. Only the lower one lands.',
    diagram: `<div class="guide-row">
      <div class="guide-stack">${heading('2 sample rolls')}<div class="guide-pair">${pair.map(coin).join('')}</div></div>
      ${arrow}
      <div class="guide-stack">${heading('Lower lands')}${coin(Math.min(...pair))}</div>
    </div>`
  };
}

function falling() {
  const rolls = [1, -1, 2];
  const lowest = rolls.map((_, i) => Math.min(...rolls.slice(0, i + 1)));
  return {
    description: 'Keep the lowest roll so far. A lower roll replaces it. A higher roll leaves it in place.',
    diagram: `<div class="guide-history">
      ${heading('Sample roll')}${rolls.map(coin).join(arrow)}
      ${heading('Lowest so far')}${lowest.map(coin).join(arrow)}
    </div>`
  };
}

function harvest({turns}, icon) {
  return {
    diagram: `${heading(turns + ' turns · After market')}
      <div class="guide-fork">
        <div class="first guide-stack"><span class="check-stone blades">${icon('harvest')}</span>Highest value</div>${fork}
        <span class="consequence">Unbound</span><strong>Taken</strong>
        <span class="consequence">Bound</span><strong>0 ◆</strong>
      </div>`
  };
}

export function testGuide(id, tests, parts, icon) {
  const rule = tests[id];
  switch (id) {
    case 'stress':
      return stress(rule);
    case 'multiple':
      return multiple(rule);
    case 'pressure':
      return pressure();
    case 'open':
      return openMarket(parts, icon);
    case 'unfavourable':
      return unfavourable();
    case 'falling':
      return falling();
    case 'harvest':
      return harvest(rule, icon);
  }
}
