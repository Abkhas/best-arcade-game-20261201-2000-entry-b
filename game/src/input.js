// STAR HOOK — input.js
// One job: read keyboard + mouse every frame. No game logic here —
// main.js asks this module what is held this frame.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    left: false, right: false, reel: false,
    magnet: false, respool: false, pause: false,
    restart: false, pick: null,
    mouseX: 640, mouseDown: false,
  };
  const pressed = new Set(); // edge-triggered, consumed each frame

  function down(e) {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowLeft', 'ArrowRight', ' ', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  }
  function up(e) {
    keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  }
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouseDown = true;
    const r = canvas.getBoundingClientRect();
    input.mouseX = ((e.clientX - r.left) / r.width) * 1280;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  // Called once per frame by main.js: snapshot held + edge keys.
  input.poll = () => {
    input.left = keys.has('ArrowLeft') || keys.has('a');
    input.right = keys.has('ArrowRight') || keys.has('d');
    input.reel = keys.has('r') || keys.has(' ') || input.mouseDown;
    input.magnet = pressed.has('m');
    input.respool = pressed.has('p');
    input.pause = pressed.has('Escape') || pressed.has('q');
    // R is REEL in play and RESTART on the game-over screen; main.js
    // only reads restartPressed when the run is over.
    input.restartPressed = pressed.has('r') || pressed.has('Enter');
    input.pick = pressed.has('1') ? 0 : pressed.has('2') ? 1 : pressed.has('3') ? 2 : null;
    pressed.clear();
    return input;
  };
  return input;
}
