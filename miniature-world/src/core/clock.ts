export interface ClockState {
  tick: number;
  ticksPerDay: number;
}

export class WorldClock {
  private tick: number;
  readonly ticksPerDay: number;

  constructor(ticksPerDay = 240, tick = 0) {
    if (!Number.isSafeInteger(ticksPerDay) || ticksPerDay <= 0) throw new RangeError("ticksPerDay must be positive");
    if (!Number.isSafeInteger(tick) || tick < 0) throw new RangeError("tick must be non-negative");
    this.ticksPerDay = ticksPerDay;
    this.tick = tick;
  }

  advance(steps = 1): void {
    if (!Number.isSafeInteger(steps) || steps < 0) throw new RangeError("steps must be non-negative");
    if (!Number.isSafeInteger(this.tick + steps)) throw new RangeError("World clock overflow");
    this.tick += steps;
  }

  get currentTick(): number { return this.tick; }
  get day(): number { return Math.floor(this.tick / this.ticksPerDay) + 1; }
  get tickOfDay(): number { return this.tick % this.ticksPerDay; }
  get dayProgress(): number { return this.tickOfDay / this.ticksPerDay; }

  toJSON(): ClockState {
    return { tick: this.tick, ticksPerDay: this.ticksPerDay };
  }
}
