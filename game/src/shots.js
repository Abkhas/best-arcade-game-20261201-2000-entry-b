// STAR HOOK — shots.js
// One job: stage the four deterministic screenshots.
// ?shot=cover|decision|gameover|starfall&seed=7 — paints twice internally
// (the render is pure: same state + same fixed sky seed = same pixels),
// then sets window.__shotReady so the capture tool knows it is done.
import { stageSaveState } from './world.js';
import { paintCover, paintDecision, paintGameOver, paintStarfall } from './render.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot') || 'cover';
const seed = Number(params.get('seed') || 7);

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const w = stageSaveState(seed);
if (shot === 'gameover') {
  w.state = 'gameover';
  w.death = 'line';
  w.wave = 7;
} else if (shot === 'decision') {
  w.state = 'decision';
} else if (shot === 'starfall') {
  w.chain = 8;
  w.chainCount = 24;
}

function paint() {
  ctx.clearRect(0, 0, 1280, 800);
  if (shot === 'decision') paintDecision(ctx, w);
  else if (shot === 'gameover') paintGameOver(ctx, w);
  else if (shot === 'starfall') paintStarfall(ctx, w);
  else paintCover(ctx, w);
}

// Paint twice: the second pass must land on the same pixels (freeze).
paint();
paint();
window.__shotReady = true;
document.title = 'STAR HOOK — ' + shot;
