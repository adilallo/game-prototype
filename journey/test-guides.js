// Rule illustrations use public rules and visible parts only. Sample rolls
// illustrate the comparison and never come from the player's market.
const heading = (text) => `<span class="guide-heading">${text}</span>`;
const check = amount => amount===null ? '<span class="check-stone">?</span>' :
  `<span class="guide-pieces" aria-label="−${amount} Condition">${'<span class="check-stone">♦</span>'.repeat(amount)}</span>`;
const arrow = '<span class="guide-arrow"></span>';
const fork = `<svg viewBox="0 0 24 80" preserveAspectRatio="none">
  <path d="M0 40H4 C16 40 8 20 20 20H24 M4 40 C16 40 8 60 20 60H24"/>
</svg>`;
function coin(value) {
  const tone = value > 0 ? 'gain' : value < 0 ? 'loss' : 'flat';
  if (value===null) return '<span class="guide-coin flat">?</span>';
  const sign = value > 0 ? '+' : value < 0 ? '−' : '=';
  const piece = `<span class="guide-coin ${tone}">${sign}</span>`;
  return `<span class="guide-pieces" aria-label="Roll ${sign}${Math.abs(value)}">${piece.repeat(Math.abs(value)||1)}</span>`;
}

function stress() {
  return {
    description: 'Each turn, the market rolls for Value and the check rolls for Condition loss.',
    diagram: `<div class="guide-row">
      <div class="guide-stack">${heading('Market roll')}${coin(null)}Value</div>
      <span class="guide-plus">+</span>
      <div class="guide-stack">${heading('Check roll')}${check(null)}Condition</div>
    </div>`
  };
}

function multiple() {
  return {
    description: 'Each turn, a second working part may also face a check.',
    diagram: `<div class="guide-row">
      <div class="guide-stack">${heading('Each turn')}${check(1)}One part</div>
      <span class="guide-plus">+</span>
      <div class="guide-stack optional">${heading('Sometimes')}${check(1)}Second part</div>
    </div>`
  };
}

function pressure() {
  return {
    description:
      'Checks start at 1. Lose Condition to a check and the next hits for 2. Otherwise it resets to 1.',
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
  if (!working.length) return {diagram: heading('One roll per working part')};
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
      <div class="guide-stack">${heading('Sample rolls')}<div class="guide-pair">${pair.map(coin).join('')}</div></div>
      ${arrow}
      <div class="guide-stack">${heading('Keep lower')}${coin(Math.min(...pair))}</div>
    </div>`
  };
}

function falling() {
  const rolls = [1, -1, 2];
  const lowest = rolls.map((_, i) => Math.min(...rolls.slice(0, i + 1)));
  return {
    description: 'Keep the lowest roll so far.',
    diagram: `<div class="guide-history">
      ${heading('Sample roll')}${rolls.map(coin).join(arrow)}
      ${heading('Lowest so far')}${lowest.map(coin).join(arrow)}
    </div>`
  };
}

function harvest(turns, icon) {
  return {
    diagram: `${heading(turns + ' turns · After market')}
      <div class="guide-fork">
        <div class="first guide-stack"><span class="check-stone blades">${icon('harvest')}</span>Highest value</div>${fork}
        <span class="consequence">Unbound</span><strong>Taken</strong>
        <span class="consequence">Bound</span><strong>0 ◆</strong>
      </div>`
  };
}

export function testGuide(id, tests, parts, icon, turns) {
  const rule = tests[id];
  switch (id) {
    case 'stress':
      return stress();
    case 'multiple':
      return multiple();
    case 'pressure':
      return pressure();
    case 'open':
      return openMarket(parts, icon);
    case 'unfavourable':
      return unfavourable();
    case 'falling':
      return falling();
    case 'harvest':
      return harvest(turns ?? rule.turns, icon);
  }
}
