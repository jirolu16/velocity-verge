// Velocity Verge: keyboard and mouse input.
// Tracks held keys, edge-triggered presses, and canvas clicks.
export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, clicked: null };
  let anyKey = false;

  const GAME_KEYS = [
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
    'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Enter', 'KeyP', 'KeyR', 'KeyM', 'KeyA',
  ];

  function onKeyDown(e) {
    if (GAME_KEYS.includes(e.code)) e.preventDefault();
    if (!e.repeat) {
      keys.add(e.code);
      pressed.add(e.code);
      anyKey = true;
    }
  }

  function onKeyUp(e) {
    keys.delete(e.code);
  }

  function onMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - rect.left) * (canvas.width / rect.width);
    mouse.y = (e.clientY - rect.top) * (canvas.height / rect.height);
  }

  function onClick(e) {
    onMouseMove(e);
    mouse.clicked = { x: mouse.x, y: mouse.y };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);

  return {
    keys,
    pressed,
    mouse,
    isDown(code) {
      return keys.has(code);
    },
    wasPressed(code) {
      return pressed.has(code);
    },
    up() {
      return keys.has('ArrowUp') || keys.has('KeyW');
    },
    down() {
      return keys.has('ArrowDown') || keys.has('KeyS');
    },
    left() {
      return keys.has('ArrowLeft') || keys.has('KeyA');
    },
    right() {
      return keys.has('ArrowRight') || keys.has('KeyD');
    },
    consumeClick() {
      const c = mouse.clicked;
      mouse.clicked = null;
      return c;
    },
    // True when the pointer is inside the given canvas rectangle.
    hover(x, y, w, h) {
      return mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    },
    endFrame() {
      pressed.clear();
      anyKey = false;
    },
  };
}
