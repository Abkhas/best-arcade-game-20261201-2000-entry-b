// STAR HOOK — config.js
// One job: every tunable constant for the game. No DOM, no state.
export const CFG = {
  W: 1280,
  H: 800,
  // The one save state every shot shares (WAVE 7).
  SAVE: {
    wave: 7,
    waveName: 'STARFALL',
    score: 14260,
    best: 14260,
    runs: 19,
    lives: 3,
    magnet: 5,
    line: 62,
    chain: 4,
    chainCount: 6,
    starsCaught: 214,
    bossSlain: true,
    maxChain: 8,
    waveTime: 47, // seconds left on the wave timer
  },
  // NOVA stands on a cloud at the left; the hook swings from his rod.
  PIVOT: { x: 210, y: 200 },
  LINE_LEN: 330,
  LINE_MIN: 150,
  GRAVITY: 2.2, // pendulum restoring accel
  PUMP: 0.9, // angular accel per pump frame (must beat gravity at full lean)
  DAMP: 0.995,
  ANGVEL_MAX: 0.8, // cap so a hard pump never spins the hook wild
  REEL_SPEED: 5.2, // line shortens this fast while reeling
  HOOK_R: 26, // catch radius
  // Economy.
  STAR_VALUE: { small: 10, mid: 25, big: 50 },
  CHAIN_STEPS: [1, 2, 4, 8], // chain multiplier ladder
  CHAIN_HITS: 3, // catches in a row to climb one step
  LINE_PER_CATCH: 1, // line frays 1 per catch
  LINE_PER_SCRAP: 3, // line frays 3 per scrap hooked
  LINE_REEL_WEAR: 2, // line wear per second while reeling fast (2x)
  MAGNET_COST: 1, // one charge per use
  MAGNET_SECS: 3,
  RESPOOL_COST_STARS: 10, // stars from the bank
  RESPOOL_SCORE: 1000, // same cost in score points
  // Waves: name, duration, star rate, scrap rate, comet rate, wind.
  WAVES: [
    { name: 'DRIFT', secs: 47, star: 0.55, scrap: 0.10, comet: 0.00, wind: 0 },
    { name: 'SHOWER', secs: 47, star: 0.95, scrap: 0.14, comet: 0.00, wind: 0 },
    { name: 'THE KING', secs: 60, star: 0.60, scrap: 0.22, comet: 0.05, wind: 0, boss: true },
    { name: 'CROSSWIND', secs: 47, star: 0.70, scrap: 0.20, comet: 0.05, wind: 1.6 },
    { name: 'SCRAP STORM', secs: 47, star: 0.45, scrap: 0.70, comet: 0.05, wind: 0 },
    { name: 'COMET RUN', secs: 47, star: 0.60, scrap: 0.18, comet: 0.35, wind: 0 },
    { name: 'STARFALL', secs: 47, star: 1.25, scrap: 0.35, comet: 0.12, wind: 0 },
    { name: 'THE KING RETURNS', secs: 60, star: 0.80, scrap: 0.30, comet: 0.10, wind: 0, boss: true, bossFast: true },
    { name: 'DAWN', secs: 47, star: 1.00, scrap: 0.25, comet: 0.15, wind: 0.8 },
  ],
  // Boss THE SCRAP KING: 3-step state machine, each step with a cost/answer.
  BOSS: {
    name: 'THE SCRAP KING',
    hp: 5,
    states: [
      { key: 'PULL', secs: 4, text: 'PULL — giant magnet drags your hook · answer: REEL' },
      { key: 'SPIN', secs: 4, text: 'SPIN — scrap flies everywhere · answer: DODGE' },
      { key: 'DUMP', secs: 5, text: 'DUMP — drops 12 scrap at once · answer: MAGNET or die' },
    ],
  },
  // PICK-1-OF-3 between waves.
  PICKS: [
    { key: 'LONGER LINE', cost: 'FREE', effect: 'Line +40% · frays half as fast', rarity: 'COMMON', set: 'SET 2/3' },
    { key: '+1 MAGNET', cost: '5 STARS', effect: 'Magnet +1 charge · pull all stars 3s', rarity: 'RARE', set: 'SET 2/3' },
    { key: 'STEADIER HOOK', cost: '10 STARS', effect: 'Swing steadies · reel wears the line half as fast', rarity: 'EPIC', set: 'SET 3/3' },
  ],
  // Death causes, always named on the game-over screen.
  DEATHS: {
    line: 'LINE SNAPPED — TOO MUCH SCRAP',
    comet: 'COMET HIT — 8s WAS TOO CLOSE',
    lives: 'OUT OF LIVES — THE SKY WINS THIS TIME',
  },
};
