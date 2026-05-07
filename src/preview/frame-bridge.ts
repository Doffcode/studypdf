export type BridgeMessage =
  | { type: 'render'; html: string }
  | { type: 'set-attr'; name: string; value: string }
  | { type: 'get-html'; id: string };

export class FrameBridge {
  private readonly iframe: HTMLIFrameElement;
  private ready = false;
  private queue: BridgeMessage[] = [];
  private readyResolvers: Array<() => void> = [];
  private htmlWaiters = new Map<string, (html: string) => void>();
  private idCounter = 0;

  constructor(iframe: HTMLIFrameElement) {
    this.iframe = iframe;
    window.addEventListener('message', this.onMessage);
  }

  private onMessage = (e: MessageEvent): void => {
    if (e.source !== this.iframe.contentWindow) return;
    const msg = e.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'ready') {
      this.ready = true;
      const flushed = this.queue.splice(0);
      flushed.forEach((m) => this.post(m));
      this.readyResolvers.splice(0).forEach((r) => r());
    } else if (msg.type === 'html-response' && typeof msg.id === 'string') {
      const waiter = this.htmlWaiters.get(msg.id);
      if (waiter) {
        this.htmlWaiters.delete(msg.id);
        waiter(typeof msg.html === 'string' ? msg.html : '');
      }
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

  getHtml(timeoutMs = 30_000): Promise<string> {
    const id = `req-${++this.idCounter}`;
    return new Promise((resolve, reject) => {
      const timer = window.setTimeout(() => {
        this.htmlWaiters.delete(id);
        reject(new Error('getHtml: iframe did not respond in time'));
      }, timeoutMs);
      this.htmlWaiters.set(id, (html) => {
        window.clearTimeout(timer);
        resolve(html);
      });
      this.send({ type: 'get-html', id });
    });
  }

  destroy(): void {
    window.removeEventListener('message', this.onMessage);
  }
}
