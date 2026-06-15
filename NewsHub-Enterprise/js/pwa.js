/**
 * pwa.js — Service-worker registration + update prompt
 * ----------------------------------------------------
 * Registers sw.js, and when a new version is waiting, surfaces a toast so the
 * user can refresh to the latest build. No-ops over file:// (SW unsupported).
 */
import { toast } from './ui.js';

export function initPWA() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:') return; // SW needs http(s)/localhost

  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');

      // Detect an updated worker waiting to activate.
      reg.addEventListener('updatefound', () => {
        const sw = reg.installing;
        if (!sw) return;
        sw.addEventListener('statechange', () => {
          if (sw.state === 'installed' && navigator.serviceWorker.controller) {
            toast('New version available — refresh to update', 'info', 6000);
          }
        });
      });
    } catch (err) {
      console.warn('SW registration failed:', err);
    }
  });
}
