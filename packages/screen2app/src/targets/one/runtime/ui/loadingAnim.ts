// The loading indicator's clock: 650 ms per shape, a spring-driven morph and a two-part rotation.
// Ported from MIT-licensed code (see THIRD_PARTY_LICENSES), itself a mirror of material-components-android's
// LoadingIndicatorAnimatorDelegate (Apache-2.0). Pure state, no DOM.

/** Spring matching Android's SpringForce (mass = 1), integrated in 12 sub-steps */
export class Spring {
  pos = 0;
  vel = 0;
  target = 0;
  private k: number;
  private c: number;
  constructor(stiffness: number, dampingRatio: number) {
    this.k = stiffness;
    this.c = dampingRatio * 2 * Math.sqrt(stiffness);
  }
  step(dt: number) {
    const sub = dt / 12;
    for (let i = 0; i < 12; i++) {
      this.vel += (-this.k * (this.pos - this.target) - this.c * this.vel) * sub;
      this.pos += this.vel * sub;
    }
  }
}

export const DURATION_PER_SHAPE_MS = 650;
const CONSTANT_ROTATION_DEG = 50;
const EXTRA_ROTATION_DEG = 90;

export class LoadingAnimator {
  /** index of the shape being morphed to (fractional while the spring moves) */
  morph = 0;
  /** degrees, 0..360 */
  rotation = 0;
  private spring = new Spring(200, 0.6);
  private morphTarget = 1;
  private elapsed = 0;
  private lastTs = 0;
  private prevCycle = 0;

  constructor() {
    this.spring.target = 1;
  }

  /** advance to the frame timestamp `ts` (ms); the first call only starts the clock */
  update(ts: number) {
    if (this.lastTs === 0) this.lastTs = ts;
    const dt = Math.min((ts - this.lastTs) / 1000, 0.1);
    this.lastTs = ts;
    if (dt <= 0) return;
    this.elapsed += dt * 1000;
    const cycle = Math.floor(this.elapsed / DURATION_PER_SHAPE_MS);
    if (cycle > this.prevCycle) {
      this.morphTarget += cycle - this.prevCycle;
      this.spring.target = this.morphTarget;
      this.prevCycle = cycle;
    }
    const fraction = (this.elapsed % DURATION_PER_SHAPE_MS) / DURATION_PER_SHAPE_MS;
    this.spring.step(dt);
    const base = this.morphTarget - 1;
    const perShape = this.spring.pos - base;
    this.rotation = ((CONSTANT_ROTATION_DEG + EXTRA_ROTATION_DEG) * base + CONSTANT_ROTATION_DEG * fraction + EXTRA_ROTATION_DEG * perShape) % 360;
    this.morph = this.spring.pos;
  }
}

export const prefersReducedMotion = (): boolean => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
