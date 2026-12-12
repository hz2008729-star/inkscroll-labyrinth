// Keyboard and mouse input: WASD/arrows to walk, Shift to dash, Space for
// the compass, F for a freeze talisman, C for chalk, click a corridor to
// walk there, P pause, M mute, R restart, Enter to advance screens.
export function createInput(canvas, view, handlers) {
  const keys = new Set();
  const state = { x: 0, y: 0, dash: false };

  function refresh() {
    state.x = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    state.y = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    state.dash = keys.has('shift');
  }

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    refresh();
    if (key === ' ') handlers.compass?.();
    else if (key === 'f') handlers.talisman?.();
    else if (key === 'c') handlers.chalk?.();
    else if (key === 'p' || key === 'escape') handlers.pause?.();
    else if (key === 'm') handlers.mute?.();
    else if (key === 'r') handlers.restart?.();
    else if (key === 'enter') handlers.confirm?.();
    else if (['1', '2', '3', '4', '5'].includes(key)) handlers.pickLevel?.(Number(key) - 1);
  });
  window.addEventListener('keyup', (event) => {
    keys.delete(event.key.toLowerCase());
    refresh();
  });
  window.addEventListener('blur', () => { keys.clear(); refresh(); });

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * view.width;
    const y = ((event.clientY - rect.top) / rect.height) * view.height;
    handlers.click?.(x, y);
  });

  return state;
}
