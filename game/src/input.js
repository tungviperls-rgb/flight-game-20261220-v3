// Keyboard + mouse input, merged into one intent object each frame.
export function makeInput(canvas) {
  const keys = new Set();
  const mouse = { x: 0, y: 0, active: false };
  const events = { start: false, restart: false, drop: false, camera: false, pause: false };

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Enter') events.start = true;
    if (e.code === 'KeyR') events.restart = true;
    if (e.code === 'Space') events.drop = true;
    if (e.code === 'KeyC') events.camera = true;
    if (e.code === 'KeyP' || e.code === 'Escape') events.pause = true;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    mouse.active = true;
  });
  canvas.addEventListener('mouseleave', () => { mouse.active = false; });
  canvas.addEventListener('mousedown', () => { events.start = true; });

  const held = (...codes) => codes.some((c) => keys.has(c));

  return {
    // Steering intent: pitch +1 = climb, roll +1 = bank right, throttle +1 = more power.
    intent() {
      let pitch = 0, roll = 0;
      if (held('ArrowUp', 'KeyW')) pitch += 1;
      if (held('ArrowDown', 'KeyS')) pitch -= 1;
      if (held('ArrowRight', 'KeyD')) roll += 1;
      if (held('ArrowLeft', 'KeyA')) roll -= 1;
      if (mouse.active && pitch === 0 && roll === 0) {
        // Mouse steers like a yoke: push up to climb, slide sideways to bank.
        const dead = 0.08;
        pitch = Math.abs(mouse.y) > dead ? -mouse.y * 1.15 : 0;
        roll = Math.abs(mouse.x) > dead ? mouse.x * 1.25 : 0;
      }
      let throttle = 0;
      if (held('ShiftLeft', 'ShiftRight', 'Equal')) throttle += 1;
      if (held('ControlLeft', 'ControlRight', 'Minus')) throttle -= 1;
      return {
        pitch: Math.max(-1, Math.min(1, pitch)),
        roll: Math.max(-1, Math.min(1, roll)),
        throttle,
      };
    },
    take(name) {
      const value = events[name];
      events[name] = false;
      return value;
    },
  };
}
