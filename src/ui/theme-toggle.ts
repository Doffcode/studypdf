export type Theme = 'light' | 'dark';

const KEY = 'studypdf:theme';

export function getStoredTheme(): Theme {
  const v = localStorage.getItem(KEY);
  return v === 'dark' ? 'dark' : 'light';
}

export function setStoredTheme(theme: Theme): void {
  localStorage.setItem(KEY, theme);
}

export function applyThemeToShell(theme: Theme): void {
  document.documentElement.dataset['theme'] = theme;
  document.body.dataset['theme'] = theme;
}

export function createThemeToggle(initial: Theme, onChange: (t: Theme) => void): HTMLButtonElement {
  let current = initial;
  const btn = document.createElement('button');
  btn.className = 'btn icon-btn theme-toggle';
  btn.type = 'button';

  function paint(): void {
    btn.textContent = current === 'dark' ? '☼' : '☾';
    const label = current === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    btn.title = label;
    btn.setAttribute('aria-label', label);
  }
  paint();

  btn.addEventListener('click', () => {
    current = current === 'dark' ? 'light' : 'dark';
    setStoredTheme(current);
    applyThemeToShell(current);
    paint();
    onChange(current);
  });

  return btn;
}
