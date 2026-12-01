// STAR HOOK — world.js
// One job: the game state + rules, pure logic. No DOM, no canvas —
// so node can run the sim (checks.json `sim`) against this file alone.
// The hook is a pendulum: the player pumps the swing and times the REEL.
// Catch 3 stars in a row to climb the chain ladder; hook scrap and the
// chain breaks and the line frays. LINE 0% = game over.
import { CFG } from './config.js';
import { mulberry32, range, pick, int } from './random.js';

export function waveDef(n) {
  return CFG.WAVES[Math.max(0, Math.min(CFG.WAVES.length - 1, n - 1))];
}

export function chainMult(chainCount) {
  const step = Math.min(Math.floor(chainCount / CFG.CHAIN_HITS), CFG.CHAIN_STEPS.length - 1);
  return CFG.CHAIN_STEPS[step];
}

// A fresh run. `save` lets shots stage the exact WAVE 7 save state.
export function createWorld(seed = 7, save = null) {
  const rng = mulberry32(seed);
  const s = save || {};
  const wave = s.wave ?? 1;
  const w = {
    seed,
    rng,
    t: 0,
    state: 'play', // play | decision | gameover | win
    wave,
    waveName: waveDef(wave).name,
    waveTime: s.waveTime ?? waveDef(wave).secs,
    score: s.score ?? 0,
    best: s.best ?? 14260,
    runs: s.runs ?? 19,
    lives: s.lives ?? 3,
    magnet: s.magnet ?? 5,
    line: s.line ?? 100,
    chainCount: s.chainCount ?? 0,
    chain: chainMult(s.chainCount ?? 0),
    starsCaught: s.starsCaught ?? 0,
    starBank: s.starBank ?? 12,
    maxChain: s.maxChain ?? 1,
    bossSlain: s.bossSlain ?? false,
    bossKills: s.bossKills ?? 0,
    scrapHooked: 0,
    cometsDodged: 0,
    death: null,
    // Pendulum hook.
    hook: {
      angle: 0.42, // radians from vertical, + = right
      angVel: 0,
      len: CFG.LINE_LEN,
      reeling: false,
    },
    wind: 0,
    magnetSecs: 0,
    shake: 0,
    stars: [],
    scraps: [],
    comets: [],
    floats: [], // floating score texts {x,y,text,life,color}
    particles: [],
    boss: null,
    spawnT: 0,
    cometT: 8,
    bossT: 0,
  };
  if (waveDef(wave).boss) spawnBoss(w, waveDef(wave).bossFast);
  return w;
}

export function spawnBoss(w, fast) {
  w.boss = {
    name: CFG.BOSS.name,
    hp: CFG.BOSS.hp,
    x: CFG.W / 2,
    y: 96,
    stateIdx: 0,
    stateT: CFG.BOSS.states[0].secs,
    fast: !!fast,
  };
  w.bossT = 0;
}

export function hookPos(w) {
  const h = w.hook;
  return {
    x: CFG.PIVOT.x + Math.sin(h.angle) * h.len,
    y: CFG.PIVOT.y + Math.cos(h.angle) * h.len,
  };
}

function addFloat(w, x, y, text, color) {
  w.floats.push({ x, y, text, color: color || '#ffd76a', life: 1 });
}

function spawnStar(w, forced) {
  const r = w.rng;
  const kind = forced || pick(r, ['small', 'small', 'mid', 'mid', 'big']);
  w.stars.push({
    x: range(r, 60, CFG.W - 60),
    y: -30,
    vy: range(r, 55, 110) * (w.wave >= 7 ? 1.25 : 1),
    vx: range(r, -14, 14),
    kind,
    value: CFG.STAR_VALUE[kind],
    rot: range(r, 0, Math.PI * 2),
    spin: range(r, -0.6, 0.6),
    seed: r(),
  });
}

function spawnScrap(w) {
  const r = w.rng;
  w.scraps.push({
    x: range(r, 60, CFG.W - 60),
    y: -30,
    vy: range(r, 70, 120),
    vx: range(r, -10, 10),
    rot: range(r, 0, Math.PI * 2),
    spin: range(r, -1.2, 1.2),
    size: range(r, 16, 30),
    kind: pick(r, ['panel', 'rock', 'sat']),
  });
}

function spawnComet(w) {
  const r = w.rng;
  const fromLeft = r() < 0.5;
  w.comets.push({
    x: fromLeft ? -40 : CFG.W + 40,
    y: range(r, 120, 320),
    vx: (fromLeft ? 1 : -1) * range(r, 260, 340),
    vy: range(r, 40, 90),
    life: 6,
  });
  w.cometT = 8;
}

// One simulation step. `input` = {left, right, reel, magnet, respool, pause, restart}
// held keys this frame. dt is in seconds (1/60 in play).
export function step(w, input, dt = 1 / 60) {
  if (w.state === 'gameover' || w.state === 'win') {
    if (input.restart) restart(w);
    return w;
  }
  if (w.state === 'decision') {
    if (input.pick != null) applyPick(w, input.pick);
    return w;
  }
  if (input.pause) {
    w.state = w.state === 'paused' ? 'play' : 'paused';
    return w;
  }
  if (w.state === 'paused') return w;

  w.t += dt;
  const def = waveDef(w.wave);
  const h = w.hook;

  // --- pendulum: gravity restores, player pumps, wind pushes ---
  const wind = def.wind * (w.boss && w.boss.stateIdx === 0 ? 0 : 1);
  const lineFray = 1 - w.line / 100; // worn line swings wilder
  let acc = -CFG.GRAVITY * Math.sin(h.angle) / (h.len / 220);
  if (input.left) acc -= CFG.PUMP;
  if (input.right) acc += CFG.PUMP;
  acc += wind * 0.012;
  acc += Math.sin(w.t * 7) * lineFray * 0.02; // frayed line wobbles
  h.angVel = (h.angVel + acc * dt * 60 * 0.016) * CFG.DAMP;
  h.angVel = Math.max(-CFG.ANGVEL_MAX, Math.min(CFG.ANGVEL_MAX, h.angVel));
  h.angle += h.angVel * dt * 60 * 0.016 * 2.2;
  h.angle = Math.max(-1.25, Math.min(1.25, h.angle));

  // --- reel: hold to pull the hook up fast; the line wears 2x ---
  h.reeling = !!input.reel;
  if (h.reeling) {
    h.len = Math.max(CFG.LINE_MIN, h.len - CFG.REEL_SPEED);
    w.line = Math.max(0, w.line - (CFG.LINE_REEL_WEAR * dt) / 2);
  } else {
    h.len = Math.min(CFG.LINE_LEN, h.len + 2.2);
  }
  if (w.line <= 0) return die(w, 'line');

  // --- magnet: 1 charge pulls every star to the hook for 3s ---
  if (input.magnet && w.magnet > 0 && w.magnetSecs <= 0) {
    w.magnet -= 1;
    w.magnetSecs = CFG.MAGNET_SECS;
    addFloat(w, hookPos(w).x, hookPos(w).y - 40, 'MAGNET!', '#7ec8ff');
  }
  if (w.magnetSecs > 0) w.magnetSecs -= dt;

  // --- re-spool: 10 stars from the bank restores the line ---
  if (input.respool && w.starBank >= CFG.RESPOOL_COST_STARS && w.line < 100) {
    w.starBank -= CFG.RESPOOL_COST_STARS;
    w.score = Math.max(0, w.score - CFG.RESPOOL_SCORE);
    w.line = 100;
    addFloat(w, CFG.PIVOT.x, CFG.PIVOT.y + 60, 'LINE RESTORED', '#9dffb0');
  }

  // --- spawns ---
  w.spawnT -= dt;
  if (w.spawnT <= 0) {
    w.spawnT = 1 / Math.max(def.star, 0.1) * 0.55;
    const roll = w.rng();
    if (roll < def.star / (def.star + def.scrap + 0.001)) spawnStar(w);
    else spawnScrap(w);
  }
  w.cometT -= dt;
  if (w.cometT <= 0 && def.comet > 0 && w.rng() < def.comet) spawnComet(w);

  // --- boss state machine ---
  if (w.boss) {
    const b = w.boss;
    b.stateT -= dt * (b.fast ? 1.4 : 1);
    if (b.stateT <= 0) {
      b.stateIdx = (b.stateIdx + 1) % CFG.BOSS.states.length;
      b.stateT = CFG.BOSS.states[b.stateIdx].secs;
      if (CFG.BOSS.states[b.stateIdx].key === 'DUMP') {
        for (let i = 0; i < 12; i++) spawnScrap(w);
        addFloat(w, b.x, b.y + 70, 'DUMP! 12 SCRAP', '#ff7a6a');
      }
    }
    if (CFG.BOSS.states[b.stateIdx].key === 'PULL') {
      // The giant magnet drags the hook toward it — reel to fight it.
      h.angle += (0 - h.angle) * 0.02 * (h.reeling ? 0.2 : 1);
      h.len = Math.min(CFG.LINE_LEN, h.len + 0.6);
    }
  }

  // --- move + catch ---
  const hp = hookPos(w);
  const magnetOn = w.magnetSecs > 0;
  for (const s of w.stars) {
    s.y += s.vy * dt;
    s.x += s.vx * dt + wind * 6 * dt;
    s.rot += s.spin * dt;
    if (magnetOn) {
      const dx = hp.x - s.x, dy = hp.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      s.x += (dx / d) * 320 * dt;
      s.y += (dy / d) * 320 * dt;
    }
    if (Math.hypot(s.x - hp.x, s.y - hp.y) < CFG.HOOK_R + 12) {
      s.dead = true;
      catchStar(w, s);
    } else if (s.y > CFG.H + 30) {
      s.dead = true; // a star that falls past = a MISS: chain breaks
      if (w.chainCount > 0) {
        w.chainCount = 0;
        w.chain = 1;
        addFloat(w, s.x, CFG.H - 60, 'MISS — CHAIN LOST', '#ff9a8a');
      }
    }
  }
  w.stars = w.stars.filter((s) => !s.dead);

  for (const s of w.scraps) {
    s.y += s.vy * dt;
    s.x += s.vx * dt;
    s.rot += s.spin * dt;
    if (Math.hypot(s.x - hp.x, s.y - hp.y) < CFG.HOOK_R + 10) {
      s.dead = true;
      hookScrap(w, s);
    } else if (s.y > CFG.H + 40) s.dead = true;
  }
  w.scraps = w.scraps.filter((s) => !s.dead);

  for (const c of w.comets) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.life -= dt;
    if (Math.hypot(c.x - hp.x, c.y - hp.y) < 34) {
      c.dead = true;
      hitComet(w, c);
    } else if (c.life <= 0 || c.x < -80 || c.x > CFG.W + 80) {
      c.dead = true;
      w.cometsDodged += 1;
    }
  }
  w.comets = w.comets.filter((c) => !c.dead);

  // --- floats + shake decay ---
  for (const f of w.floats) { f.y -= 34 * dt; f.life -= dt * 0.8; }
  w.floats = w.floats.filter((f) => f.life > 0);
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 3);

  // --- wave timer ---
  w.waveTime -= dt;
  if (w.waveTime <= 0) {
    if (w.wave >= CFG.WAVES.length) {
      w.state = 'win';
      w.best = Math.max(w.best, w.score);
    } else {
      w.state = 'decision';
    }
  }
  return w;
}

function catchStar(w, s) {
  w.starsCaught += 1;
  w.starBank += 1;
  w.chainCount += 1;
  w.chain = chainMult(w.chainCount);
  w.maxChain = Math.max(w.maxChain, w.chain);
  const pts = s.value * w.chain;
  w.score += pts;
  w.line = Math.max(0, w.line - CFG.LINE_PER_CATCH);
  addFloat(w, s.x, s.y, `+${pts}${w.chain > 1 ? '  CHAIN x' + w.chain + '!' : ''}`, '#ffd76a');
  for (let i = 0; i < 6; i++) {
    w.particles.push({ x: s.x, y: s.y, vx: range(w.rng, -90, 90), vy: range(w.rng, -120, -20), life: 0.6, color: '#ffd76a' });
  }
  // A star caught during a boss wave is thrown at the king.
  if (w.boss) {
    w.boss.hp -= 1;
    addFloat(w, w.boss.x, w.boss.y + 60, 'HIT! HP ' + Math.max(0, w.boss.hp) + '/5', '#ff8a7a');
    if (w.boss.hp <= 0) {
      w.score += 500;
      w.bossSlain = true;
      w.bossKills += 1;
      addFloat(w, w.boss.x, w.boss.y + 100, 'BOSS SLAIN +500', '#ffd76a');
      w.boss = null;
    }
  }
  if (w.line <= 0) die(w, 'line');
}

function hookScrap(w, s) {
  w.scrapHooked += 1;
  w.chainCount = 0;
  w.chain = 1;
  w.line = Math.max(0, w.line - CFG.LINE_PER_SCRAP);
  w.shake = 1;
  addFloat(w, s.x, s.y, 'SCRAP! CHAIN BROKEN · LINE -3', '#ff9a8a');
  if (w.line <= 0) die(w, 'line');
}

function hitComet(w, c) {
  w.lives -= 1;
  w.chainCount = 0;
  w.chain = 1;
  w.shake = 1;
  w.line = Math.max(0, w.line - 10);
  addFloat(w, c.x, c.y, 'COMET HIT! -1 LIFE', '#ff7a6a');
  if (w.lives <= 0) return die(w, 'comet');
  if (w.line <= 0) return die(w, 'line');
}

function die(w, cause) {
  w.state = 'gameover';
  w.death = cause;
  w.best = Math.max(w.best, w.score);
  w.runs += 1;
  return w;
}

export function restart(w) {
  const keep = { best: w.best, runs: w.runs };
  const fresh = createWorld(w.seed + 1);
  fresh.best = keep.best;
  fresh.runs = keep.runs;
  Object.keys(fresh).forEach((k) => { w[k] = fresh[k]; });
  w.state = 'play';
  return w;
}

// Between waves: pick 1 of 3. `idx` 0/1/2.
export function applyPick(w, idx) {
  const p = CFG.PICKS[idx];
  if (!p) return w;
  if (idx === 0) {
    w.line = Math.min(100, w.line + 40);
  } else if (idx === 1) {
    if (w.starBank >= 5) { w.starBank -= 5; w.magnet += 1; }
    else return w;
  } else if (idx === 2) {
    if (w.starBank >= 10) { w.starBank -= 10; w.steady = true; }
    else return w;
  }
  w.picked = p.key;
  w.wave += 1;
  w.waveName = waveDef(w.wave).name;
  w.waveTime = waveDef(w.wave).secs;
  if (waveDef(w.wave).boss) spawnBoss(w, waveDef(w.wave).bossFast);
  w.state = 'play';
  return w;
}

// The exact WAVE 7 save state, staged for the cover + decision + gameover shots.
export function stageSaveState(seed = 7) {
  const w = createWorld(seed, {
    wave: 7,
    waveName: 'STARFALL',
    score: CFG.SAVE.score,
    best: CFG.SAVE.best,
    runs: CFG.SAVE.runs,
    lives: CFG.SAVE.lives,
    magnet: CFG.SAVE.magnet,
    line: CFG.SAVE.line,
    chainCount: CFG.SAVE.chainCount,
    starsCaught: CFG.SAVE.starsCaught,
    starBank: 12,
    maxChain: CFG.SAVE.maxChain,
    bossSlain: CFG.SAVE.bossSlain,
    waveTime: CFG.SAVE.waveTime,
  });
  w.chain = CFG.SAVE.chain;
  // Boss present on the cover (wave 7 is a STARFALL, the king watches).
  spawnBoss(w, false);
  w.boss.hp = 3;
  w.boss.stateIdx = 0; // PULL — "THE KING PULLS!"
  w.boss.stateT = 4;
  // A busy sky: stars mid-fall, a comet crossing, scrap drifting.
  const r = w.rng;
  for (let i = 0; i < 14; i++) {
    const st = {
      x: range(r, 80, CFG.W - 80), y: range(r, 180, 700),
      vy: 0, vx: 0, kind: pick(r, ['small', 'mid', 'big']),
      value: 25, rot: range(r, 0, 6.28), spin: 0, seed: r(),
    };
    // Keep staged stars out of the headline band (x 280–780, y 190–330)
    // so no star or "+25" label hides behind STARFALL!.
    if (st.x > 280 && st.x < 780 && st.y > 190 && st.y < 330) st.y += 170;
    w.stars.push(st);
  }
  for (let i = 0; i < 5; i++) {
    w.scraps.push({
      x: range(r, 120, CFG.W - 120), y: range(r, 260, 640),
      vy: 0, vx: 0, rot: range(r, 0, 6.28), spin: 0,
      size: range(r, 16, 28), kind: pick(r, ['panel', 'rock', 'sat']),
    });
  }
  w.comets.push({ x: 880, y: 180, vx: -300, vy: 60, life: 6 });
  w.comets.push({ x: 320, y: 560, vx: 280, vy: 50, life: 6 });
  w.cometsDodged = 11;
  w.scrapHooked = 9;
  w.hook.angle = 0.42;
  w.hook.len = 300;
  w.floats.push({ x: 700, y: 470, text: '+100  CHAIN x4!', color: '#ffd76a', life: 1 });
  w.floats.push({ x: 420, y: 330, text: '+50', color: '#ffd76a', life: 1 });
  return w;
}
