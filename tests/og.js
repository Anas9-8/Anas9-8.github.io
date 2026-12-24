// Paste into the browser console of a project page (window 1200 x 630) to take its preview picture og.jpg.
export function poster(title, line, home = false) {
  const s = document.createElement('style');
  s.textContent = 'html{overflow:hidden}.stage{position:fixed!important;inset:0;height:100vh!important;z-index:99;background:linear-gradient(#e6ebf7,#fbfcfe)}.stage-hint{display:none}.poster{position:fixed;z-index:100;left:48px;top:38px;font:800 46px/1.1 Archivo;color:#171b34}.poster small{display:block;font:500 24px/1.4 Archivo;color:#3b4160;margin-top:8px;max-width:420px}.pick,.pager,.tabs,#tabs{display:none!important}';
  const p = document.createElement('div'); p.className = 'poster'; p.textContent = title; const l = document.createElement('small'); l.textContent = line; p.append(l); if (home) p.style.cssText = 'top:auto;bottom:34px;color:#fff', l.style.cssText = 'color:#e8ecf6;max-width:none';
  document.body.append(s, p);
}
