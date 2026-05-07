export class RenderBarrier {
  private pending = new Set<string>();
  private waiters: Array<() => void> = [];
  private idCounter = 0;

  acquire(label: string): string {
    const key = `${label}-${++this.idCounter}`;
    this.pending.add(key);
    return key;
  }

  release(key: string): void {
    this.pending.delete(key);
    if (this.pending.size === 0) {
      const flushed = this.waiters.splice(0);
      flushed.forEach((w) => w());
    }
  }

  async waitForAll(timeoutMs = 15_000): Promise<void> {
    if (this.pending.size === 0) return;
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        const stuck = [...this.pending].join(', ');
        reject(new Error(`RenderBarrier timeout. Stuck: ${stuck}`));
      }, timeoutMs);
      this.waiters.push(() => {
        window.clearTimeout(timer);
        resolve();
      });
    });
  }

  reset(): void {
    this.pending.clear();
    this.waiters = [];
  }
}
