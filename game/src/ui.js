// The DOM: spawn toolbar, preset bar, gravity slider, HUD score, challenge panel and title
// overlay. It reads the world state each frame and builds a couple of thin HTML bars over the
// canvas. Buttons call the actions passed in at creation (spawn/preset/explode/reset/settle).
import { FONT, GRAVITY_PRESETS, PALETTE, TOOLS } from './config.js';

export function createUI(actions) {
  const root = document.getElementById('ui');
  root.classList.add('stacklab-ui');

  const hud = el('div', 'hud');
  const score = el('div', 'hud-score', '0');
  hud.appendChild(score);
  const partsStat = el('div', 'hud-stat', 'parts 0');
  hud.appendChild(partsStat);
  const standingStat = el('div', 'hud-stat', 'standing 0');
  hud.appendChild(standingStat);
  root.appendChild(hud);

  // Toolbar along the bottom.
  const bar = el('div', 'toolbar');
  for (const t of TOOLS) {
    const b = el('button', 'tool-btn', t.label);
    b.dataset.key = t.key;
    b.dataset.hotkey = t.hotkey;
    b.addEventListener('click', () => actions.selectTool(t.key));
    bar.appendChild(b);
  }
  const explodeBtn = el('button', 'tool-btn tool-explode', 'Explode');
  explodeBtn.addEventListener('click', () => actions.activateExplode());
  bar.appendChild(explodeBtn);
  root.appendChild(bar);

  // Presets bar.
  const presets = el('div', 'presets');
  for (const name of ['tower', 'bridge', 'pyramid']) {
    const b = el('button', 'preset-btn', name[0].toUpperCase() + name.slice(1));
    b.addEventListener('click', () => actions.buildPreset(name));
    presets.appendChild(b);
  }
  const resetBtn = el('button', 'preset-btn', 'Reset');
  resetBtn.addEventListener('click', () => actions.reset());
  presets.appendChild(resetBtn);
  const settleBtn = el('button', 'preset-btn', 'Settle');
  settleBtn.addEventListener('click', () => actions.settle());
  presets.appendChild(settleBtn);
  root.appendChild(presets);

  // Gravity slider + presets.
  const grav = el('div', 'grav');
  grav.appendChild(el('span', 'grav-label', 'Gravity'));
  const slider = el('input', 'grav-slider');
  slider.type = 'range';
  slider.min = 0;
  slider.max = 200;
  slider.value = 100;
  const multLabel = el('span', 'grav-val', '1.0x');
  slider.addEventListener('input', () => {
    const mult = slider.value / 100;
    multLabel.textContent = mult.toFixed(2) + 'x';
    actions.setGravityMult(mult);
  });
  grav.appendChild(slider);
  grav.appendChild(multLabel);
  const moon = el('button', 'grav-btn', 'Moon');
  moon.addEventListener('click', () => { slider.value = 16; multLabel.textContent = '0.16x'; actions.setGravityMult(0.16); });
  grav.appendChild(moon);
  const zero = el('button', 'grav-btn', 'Zero-G');
  zero.addEventListener('click', () => { slider.value = 0; multLabel.textContent = '0.00x'; actions.setGravityMult(0); });
  grav.appendChild(zero);
  root.appendChild(grav);

  // Challenge panel.
  const panel = el('div', 'panel');
  panel.appendChild(el('div', 'panel-title', 'Challenges'));
  const bridge = el('div', 'challenge-row');
  bridge.id = 'ch-bridge';
  panel.appendChild(bridge);
  const topple = el('div', 'challenge-row');
  topple.id = 'ch-topple';
  panel.appendChild(topple);
  root.appendChild(panel);

  // Title overlay with a hint line.
  const title = el('div', 'title-overlay');
  title.id = 'title-overlay';
  title.appendChild(el('h1', 'title-h1', 'Stacklab'));
  title.appendChild(el('div', 'title-sub', 'Build, Stack & Demolish'));
  title.appendChild(el('div', 'title-hint', 'Pick a part (keys 1-5), click to place, drag to throw. Right-drag orbits, wheel zooms. R rotates, Del deletes, X explodes.'));
  title.appendChild(el('button', 'title-btn', 'Start Building'));
  title.addEventListener('click', () => actions.start());
  root.appendChild(title);

  const hint = el('div', 'hintline', 'Pick a part, click to place it, drag to throw it. Right-drag orbits, wheel zooms, R rotates, Del deletes, X explodes, M mutes sound.');
  root.appendChild(hint);

  function update(state) {
    score.textContent = String(state.score);
    partsStat.textContent = 'parts ' + state.partsPlaced;
    standingStat.textContent = 'standing ' + state.standing;
    setChallenges(state.challenge.bridge, state.challenge.topple);
  }

  function setToolActive(key) {
    for (const b of bar.children) b.classList.remove('active');
    const active = bar.querySelector('[data-key="' + key + '"]');
    if (active) active.classList.add('active');
  }

  return {
    root,
    elements: { score, partsStat, standingStat, bridge, topple, slider, multLabel, title },
    update,
    setToolActive,
    hideTitle() { title.classList.add('hidden'); },
    showTitle() { title.classList.remove('hidden'); },
  };
}

function setChallenges(bridgeState, toppleState) {
  const b = document.getElementById('ch-bridge');
  const t = document.getElementById('ch-topple');
  b.textContent = 'Bridge the Gap: ' + bridgeLabel(bridgeState);
  t.textContent = 'Topple the Tower: ' + toppleLabel(toppleState);
  b.className = 'challenge-row ' + (bridgeState.state === 'holds' ? 'won' : '');
  t.className = 'challenge-row ' + (toppleState.state === 'won' ? 'won' : '');
}

function bridgeLabel(s) {
  if (s.state === 'holds') return 'BRIDGE HOLDS!';
  if (s.state === 'testing') return 'Holding... ' + Math.round(s.hold) + 's';
  return 'Span the gap';
}

function toppleLabel(s) {
  if (s.state === 'won') return 'TOWER TOPPLED!';
  return 'Knock the flag block off';
}

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}
