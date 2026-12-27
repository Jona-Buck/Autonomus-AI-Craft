/** Small deterministic PRNG. State is explicit so it can be saved and replayed. */
export class SeededRandom {
  private state: number;

  constructor(seed: number) {
    if (!Number.isSafeInteger(seed)) throw new RangeError("Seed must be a safe integer");
    this.state = seed >>> 0;
  }

  getState(): number {
    return this.state;
  }

  setState(state: number): void {
    if (!Number.isInteger(state) || state < 0 || state > 0xffffffff) {
      throw new RangeError("PRNG state must be an unsigned 32-bit integer");
    }
    this.state = state >>> 0;
  }

  next(): number {
    // Normalize the stored state after every increment. Without this explicit
    // wrap, snapshots eventually contain values outside the uint32 save range.
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  integer(minInclusive: number, maxExclusive: number): number {
    if (!Number.isInteger(minInclusive) || !Number.isInteger(maxExclusive) || maxExclusive <= minInclusive) {
      throw new RangeError("Expected integer range with maxExclusive > minInclusive");
    }
    return minInclusive + Math.floor(this.next() * (maxExclusive - minInclusive));
  }
}
