export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  message: string;
  action?: ToastAction;
  variant?: 'info' | 'success' | 'error';
  durationMs?: number;
}

export interface Toaster {
  show(opts: ToastOptions): void;
}

export function createToaster(container: HTMLElement): Toaster {
  container.setAttribute('role', 'status');
  container.setAttribute('aria-live', 'polite');

  return {
    show(opts: ToastOptions): void {
      const el = document.createElement('div');
      el.className = `toast toast-${opts.variant ?? 'info'}`;

      const text = document.createElement('span');
      text.className = 'toast-message';
      text.textContent = opts.message;
      el.append(text);

      let timer: number | null = null;
      function dismiss(): void {
        if (timer !== null) {
          window.clearTimeout(timer);
          timer = null;
        }
        if (!el.parentNode) return;
        el.classList.add('toast-leaving');
        window.setTimeout(() => el.remove(), 180);
      }

      if (opts.action) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'toast-action';
        btn.textContent = opts.action.label;
        btn.addEventListener('click', () => {
          opts.action!.onClick();
          dismiss();
        });
        el.append(btn);
      }

      const close = document.createElement('button');
      close.type = 'button';
      close.className = 'toast-close';
      close.textContent = '×';
      close.setAttribute('aria-label', 'Dismiss');
      close.addEventListener('click', dismiss);
      el.append(close);

      container.append(el);
      timer = window.setTimeout(dismiss, opts.durationMs ?? 5000);
    },
  };
}
