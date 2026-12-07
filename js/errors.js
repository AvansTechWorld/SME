/* A fault should never leave a blank screen. This loads before anything else and reports the
   problem in plain words, with the one action that always helps: reload. */
(function () {
  let shown = false;
  const report = detail => {
    if (shown) return;
    shown = true;
    try { console.error('[app]', detail); } catch (x) {}
    const host = document.getElementById('view') || document.body;
    if (!host) return;
    const box = document.createElement('div');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'max-width:520px;margin:48px auto;padding:20px;border:1px solid #B9C8C1;border-radius:16px;background:#fff;color:#13241E;font:15px/1.5 system-ui,sans-serif';
    box.innerHTML = '<h2 style="margin:0 0 8px;font-size:18px">Something went wrong</h2>' +
      '<p style="margin:0 0 14px;color:#4F635B">Your records are still on this device. Reload to carry on. If this keeps happening, open Settings and make a backup first.</p>' +
      '<button type="button" style="min-height:44px;padding:0 18px;border:0;border-radius:12px;background:#0B6B63;color:#fff;font:600 15px system-ui,sans-serif;cursor:pointer">Reload</button>';
    box.querySelector('button').addEventListener('click', () => location.reload());
    host.textContent = '';
    host.appendChild(box);
  };
  addEventListener('error', e => {
    if (e && e.message) report(e.message);
  });
  addEventListener('unhandledrejection', e => {
    const r = e && e.reason;
    report(r && r.message ? r.message : String(r || 'Unhandled error'));
  });
})();
