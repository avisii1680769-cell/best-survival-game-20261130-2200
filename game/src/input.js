// Keyboard + mouse input for Duskwild. Tracks held keys, fresh presses
// (edge-triggered, consumed once per frame) and mouse clicks in canvas
// coordinates, so the game loop and the build menu share one input source.

export const KEY_UP = ['KeyW', 'ArrowUp'];
export const KEY_DOWN = ['KeyS', 'ArrowDown'];
export const KEY_LEFT = ['KeyA', 'ArrowLeft'];
export const KEY_RIGHT = ['KeyD', 'ArrowRight'];

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.clicked = false;
    this.clickedX = 0;
    this.clickedY = 0;
    this._onKeyDown = (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
    };
    this._onKeyUp = (event) => this.held.delete(event.code);
    this._onMouseMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
      this.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    };
    this._onMouseDown = (event) => {
      this._onMouseMove(event);
      this.mouseDown = true;
      this.clicked = true;
      this.clickedX = this.mouseX;
      this.clickedY = this.mouseY;
    };
    this._onMouseUp = () => { this.mouseDown = false; };
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('mousemove', this._onMouseMove);
    canvas.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
  }

  /** Movement vector from WASD / arrow keys, normalised. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (KEY_LEFT.some((k) => this.held.has(k))) x -= 1;
    if (KEY_RIGHT.some((k) => this.held.has(k))) x += 1;
    if (KEY_UP.some((k) => this.held.has(k))) y -= 1;
    if (KEY_DOWN.some((k) => this.held.has(k))) y += 1;
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    return { x, y };
  }

  /** True once for the frame the key went down. */
  wasPressed(code) {
    return this.pressed.has(code);
  }

  /** True once for the frame the mouse was clicked; gives canvas coords. */
  takeClick() {
    if (!this.clicked) return null;
    this.clicked = false;
    return { x: this.clickedX, y: this.clickedY };
  }

  /** Clear per-frame edge state at the end of each update. */
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }
}
