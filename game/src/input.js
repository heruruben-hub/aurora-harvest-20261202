// Aurora Harvest — keyboard and mouse input.
// The skiff follows the mouse or the arrow / A-D keys; click or Space fires.
// P pauses, R restarts, M mutes. Keys are edge-triggered where the game
// needs a single action per press (fire, pause, restart, mute).

export function createInput(canvas) {
  const keys = new Set();
  let mouseX = null;
  let mouseDown = false;
  let fireQueued = false;
  let pauseQueued = false;
  let restartQueued = false;
  let muteQueued = false;
  let anyKeyQueued = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') {
      fireQueued = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP') pauseQueued = true;
    if (event.code === 'KeyR') restartQueued = true;
    if (event.code === 'KeyM') muteQueued = true;
    if (event.code === 'Enter') anyKeyQueued = true;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.code)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.code);
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
  }

  function onMouseDown(event) {
    if (event.button !== 0) return;
    mouseDown = true;
    fireQueued = true;
    onMouseMove(event);
  }

  function onMouseUp(event) {
    if (event.button !== 0) return;
    mouseDown = false;
  }

  // Touch: drag to steer, tap to fire — the same as mouse on phones.
  function onTouch(event) {
    const touch = event.touches[0] ?? event.changedTouches[0];
    if (!touch) return;
    onMouseMove({ clientX: touch.clientX, clientY: touch.clientY });
    if (event.type === 'touchstart') {
      mouseDown = true;
      fireQueued = true;
    }
    if (event.type === 'touchend' || event.type === 'touchcancel') mouseDown = false;
    event.preventDefault();
  }

  function onBlur() {
    keys.clear();
    mouseDown = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('touchstart', onTouch, { passive: false });
  canvas.addEventListener('touchmove', onTouch, { passive: false });
  canvas.addEventListener('touchend', onTouch, { passive: false });
  canvas.addEventListener('touchcancel', onTouch, { passive: false });
  window.addEventListener('mouseup', onMouseUp);

  return {
    /** -1, 0 or 1: which way the player wants to move this frame. */
    moveDirection() {
      const left = keys.has('ArrowLeft') || keys.has('KeyA');
      const right = keys.has('ArrowRight') || keys.has('KeyD');
      if (left && !right) return -1;
      if (right && !left) return 1;
      return 0;
    },
    /** The mouse's x in canvas pixels, or null when the mouse never moved. */
    mouseX() {
      return mouseX;
    },
    /** True while the mouse button is held down (hold to keep firing). */
    mouseHeld() {
      return mouseDown;
    },
    /** True once per press of Space / click; cleared by reading it. */
    takeFire() {
      const value = fireQueued;
      fireQueued = false;
      return value;
    },
    takePause() {
      const value = pauseQueued;
      pauseQueued = false;
      return value;
    },
    takeRestart() {
      const value = restartQueued;
      restartQueued = false;
      return value;
    },
    takeMute() {
      const value = muteQueued;
      muteQueued = false;
      return value;
    },
    takeAnyKey() {
      const value = anyKeyQueued;
      anyKeyQueued = false;
      return value;
    },
    /** True on the frame a key or click starts the game from the title. */
    takeStart() {
      return this.takeFire() || this.takeAnyKey();
    },
  };
}
