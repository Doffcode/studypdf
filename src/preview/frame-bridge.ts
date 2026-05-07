export type BridgeMessage =
  | { type: 'render'; html: string }
  | { type: 'set-attr'; name: string; value: string };

export class FrameBridge {
  private readonly iframe: HTMLIFrameElement;
  private ready = false;
  private queue: BridgeMessage[] = [];
  private readyResolvers: Array<() => void> = [];

  constructor(iframe: HTMLIFrameElement) {
    this.iframe = iframe;
    window.addEventListener('message', this.onMessage);
  }

  private onMessage = (e: MessageEvent): void => {
    if (e.source !== this.iframe.contentWindow) return;
    const msg = e.data;
    if (msg && typeof msg === 'object' && msg.type === 'ready') {
      this.ready = true;
      const flushed = this.queue.splice(0);
      flushed.forEach((m) => this.post(m));
      const resolvers = this.readyResolvers.splice(0);
      resolvers.forEach((r) => r());
    }
  };

  private post(msg: BridgeMessage): void {
    this.iframe.contentWindow?.postMessage(msg, '*');
  }

  private send(msg: BridgeMessage): void {
    if (this.ready) this.post(msg);
    else this.queue.push(msg);
  }

  render(html: string): void {
    this.send({ type: 'render', html });
  }

  setAttr(name: string, value: string): void {
    this.send({ type: 'set-attr', name, value });
  }

  whenReady(): Promise<void> {
    if (this.ready) return Promise.resolve();
    return new Promise((r) => this.readyResolvers.push(r));
  }

  destroy(): void {
    window.removeEventListener('message', this.onMessage);
  }
}
