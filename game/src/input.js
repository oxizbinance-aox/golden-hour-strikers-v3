// Golden Hour Strikers — keyboard and mouse input.
//
// WASD / arrows move, hold Space to charge a shot, X passes (or switches
// control when the other team has the ball), Shift sprints, M mutes,
// P pauses, R restarts after full time. The mouse clicks the on-screen
// buttons: kick-off toast, mute, difficulty, restart.

export function makeInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    charging: false,
    charge: 0, // 0..1 while Space is held
    passPressed: false, // consumed by the game loop each frame
    switchPressed: false,
    pausePressed: false,
    mutePressed: false,
    restartPressed: false,
    clickX: -1,
    clickY: -1,
    clicked: false,
    keys: new Set(),
  };

  const moveKeys = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
  };

  function press(code) {
    if (moveKeys[code]) input[moveKeys[code]] = true;
    if (code === 'ShiftLeft' || code === 'ShiftRight') input.sprint = true;
    if (code === 'Space') {
      input.charging = true;
      input.keys.add('Space');
    }
    if (code === 'KeyX') input.passPressed = true;
    if (code === 'KeyP') input.pausePressed = true;
    if (code === 'KeyM') input.mutePressed = true;
    if (code === 'KeyR') input.restartPressed = true;
  }

  function release(code) {
    if (moveKeys[code]) input[moveKeys[code]] = false;
    if (code === 'ShiftLeft' || code === 'ShiftRight') input.sprint = false;
    if (code === 'Space') input.charging = false;
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
    if (!e.repeat) press(e.code);
  });
  window.addEventListener('keyup', (e) => release(e.code));
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.sprint = false;
    input.charging = false;
  });

  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    input.clickX = ((e.clientX - rect.left) / rect.width) * 1280;
    input.clickY = ((e.clientY - rect.top) / rect.height) * 720;
    input.clicked = true;
  });

  // The axis the controlled player wants, normalised.
  input.axis = function axis() {
    let x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    let y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    return { x, y };
  };

  input.consumeClick = function consumeClick() {
    if (!input.clicked) return null;
    input.clicked = false;
    return { x: input.clickX, y: input.clickY };
  };

  return input;
}
