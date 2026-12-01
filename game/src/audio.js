// STAR HOOK — audio.js
// One job: tiny synthesized WebAudio blips (no audio files, no network).
// Silent until the first user gesture; every call is guarded.
export function createAudio() {
  let ac = null;
  function ctx() {
    if (!ac) {
      try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  function blip(freq, dur, type, vol) {
    const a = ctx();
    if (!a) return;
    try {
      const o = a.createOscillator();
      const g = a.createGain();
      o.type = type || 'sine';
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.08, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + dur);
      o.connect(g).connect(a.destination);
      o.start();
      o.stop(a.currentTime + dur);
    } catch { /* audio is garnish, never fatal */ }
  }
  return {
    catchStar: (chain) => blip(520 + chain * 90, 0.12, 'sine', 0.09),
    scrap: () => blip(140, 0.25, 'sawtooth', 0.1),
    magnet: () => blip(880, 0.3, 'triangle', 0.08),
    bossHit: () => blip(220, 0.2, 'square', 0.07),
    gameOver: () => { blip(330, 0.4, 'sine', 0.1); setTimeout(() => blip(220, 0.5, 'sine', 0.1), 180); },
  };
}
