import css from './old-reddit-mobile.css';

function install() {
  const header = document.querySelector('#header');
  if (location.hostname !== 'old.reddit.com' || window.top !== window.self
      || !header || !document.querySelector('#header-bottom-left')
      || document.getElementById('orm-layout-toggle')) return;

  const key = 'old-reddit-mobile:enabled';
  const host = document.createElement('div');
  host.id = 'orm-layout-toggle';
  const root = host.attachShadow({ mode: 'open' });
  const toggleCSS = document.createElement('style');
  toggleCSS.textContent = `
    :host { all: initial; display: block; position: relative; background: #f4f7f8; }
    button { display: inline-flex; align-items: center; gap: .6em; padding: .4em .9em;
      min-height: max(42px, 2.3em); font: 600 clamp(15px, 3.8vw, 30px)/1.2 system-ui, sans-serif;
      border: 0; background: transparent; color: #164952; cursor: pointer; }
    button:focus-visible { outline: 2px solid #167387; outline-offset: -3px; }
    span { font-size: .8em; padding: .2em .6em; border-radius: 1em; background: #dee4e6; }
    button[aria-pressed=true] span { background: #126479; color: white; }
    @media (min-width: 801px) and (pointer: fine) { button { font-size: 14px; min-height: 32px; } }
  `;
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', 'Mobile layout');
  const status = document.createElement('span');
  button.append('Mobile layout', status);
  root.append(toggleCSS, button);
  header.before(host);

  const style = document.createElement('style');
  style.textContent = css;
  let viewport;
  let originalContent;
  let createdViewport;

  function apply(enabled) {
    if (enabled) {
      viewport = document.querySelector('meta[name="viewport" i]');
      createdViewport = !viewport;
      if (!viewport) viewport = document.createElement('meta');
      originalContent = viewport.getAttribute('content');
      viewport.name = 'viewport';
      viewport.content = 'width=device-width, initial-scale=1';
      if (createdViewport) document.head.append(viewport);
      document.head.append(style);
    } else if (style.isConnected) {
      style.remove();
      if (createdViewport) viewport.remove();
      else if (originalContent === null) viewport.removeAttribute('content');
      else viewport.content = originalContent;
    }
    button.setAttribute('aria-pressed', String(enabled));
    status.textContent = enabled ? 'On' : 'Off';
  }

  // Old Reddit often has a ~980px layout viewport even on a narrow phone.
  let enabled = screen.width <= 800 || matchMedia('(max-width: 800px)').matches;
  try {
    const saved = localStorage.getItem(key);
    if (saved === 'on' || saved === 'off') enabled = saved === 'on';
  } catch { /* The switch still works when website storage is unavailable. */ }
  apply(enabled);
  button.addEventListener('click', () => {
    enabled = !enabled;
    apply(enabled);
    try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* Page-local setting. */ }
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
else install();
