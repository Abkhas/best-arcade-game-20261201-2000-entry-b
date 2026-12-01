// STAR HOOK — main.js
// One job: boot + the 1/60 loop + the screens (title / play / decision /
// game over / win). All rules live in world.js; all pixels in render.js.
import { CFG } from './config.js';
import { createWorld, step, restart, applyPick, hookPos } from './world.js';
import { paintCover, paintDecision, paintGameOver, paintStarfall } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

let world = createWorld(7);
let screen = 'title'; // title | play | decision | gameover | win
let titleT = 0;

function drawTitle() {
  // The title screen is a live playfield behind the title plaque —
  // no wave headline, no decision strips, so the title reads clean.
  paintCover(ctx, world, { headline: false, decisions: false });
  ctx.fillStyle = 'rgba(10,8,28,0.45)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.save();
  ctx.font = "bold 92px Georgia, 'Times New Roman', serif";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ff9a3d';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('STAR HOOK', 640, 300);
  ctx.restore();
  ctx.save();
  ctx.font = "bold 24px Georgia, 'Times New Roman', serif";
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('HOOK THE STARS — NEVER THE SCRAP', 640, 380);
  ctx.font = "18px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = '#c9b8a8';
  ctx.fillText('THREE IN A ROW DOUBLES YOUR CHAIN', 640, 414);
  ctx.fillStyle = '#9dffb0';
  ctx.font = "bold 22px Georgia, 'Times New Roman', serif";
  ctx.fillText(titleT % 1.2 < 0.6 ? 'PRESS SPACE OR CLICK TO PLAY' : '', 640, 480);
  ctx.restore();
  ctx.save();
  ctx.font = "16px Georgia, 'Times New Roman', serif";
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8dcc8';
  ctx.fillText('← → pump the swing · hold R / SPACE to reel · M magnet · P re-spool', 640, 540);
  ctx.fillText('BEST 14,260 · RUNS 19', 640, 566);
  ctx.restore();
}

let lastScore = 0;
let lastLives = 3;
function frame() {
  const inp = input.poll();
  titleT += 1 / 60;

  if (screen === 'title') {
    step(world, { left: false, right: false, reel: false }, 1 / 60);
    if (inp.reel || inp.restartPressed) {
      screen = 'play';
      world = createWorld(Math.floor(Math.random() * 1e9));
    }
    drawTitle();
    requestAnimationFrame(frame);
    return;
  }

  if (screen === 'play') {
    const before = { score: world.score, lives: world.lives };
    step(world, inp, 1 / 60);
    if (world.score > before.score) audio.catchStar(world.chain);
    if (world.lives < before.lives) audio.scrap();
    if (world.state === 'decision') screen = 'decision';
    else if (world.state === 'gameover') { screen = 'gameover'; audio.gameOver(); }
    else if (world.state === 'win') screen = 'win';
    paintCover(ctx, world);
    requestAnimationFrame(frame);
    return;
  }

  if (screen === 'decision') {
    if (inp.pick !== null) {
      applyPick(world, inp.pick);
      screen = 'play';
    }
    paintDecision(ctx, world);
    requestAnimationFrame(frame);
    return;
  }

  if (screen === 'gameover') {
    if (inp.restartPressed) {
      restart(world);
      screen = 'play';
    }
    paintGameOver(ctx, world);
    requestAnimationFrame(frame);
    return;
  }

  // win: DAWN cleared.
  if (inp.restartPressed) {
    restart(world);
    screen = 'play';
  }
  paintStarfall(ctx, world);
  ctx.fillStyle = 'rgba(10,8,28,0.4)';
  ctx.fillRect(0, 0, CFG.W, CFG.H);
  ctx.save();
  ctx.font = "bold 72px Georgia, 'Times New Roman', serif";
  ctx.textAlign = 'center';
  ctx.shadowColor = '#ffd76a';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('DAWN — YOU WIN', 640, 340);
  ctx.restore();
  ctx.save();
  ctx.font = "bold 28px Georgia, 'Times New Roman', serif";
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('FINAL SCORE ' + world.score.toLocaleString('en-US'), 640, 420);
  ctx.font = "20px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = '#9dffb0';
  ctx.fillText('PRESS R — PLAY AGAIN', 640, 470);
  ctx.restore();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
