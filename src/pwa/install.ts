/**
 * Hra jako aplikace na plochu: registrace service workeru (offline) a instalace.
 * Android a Chrome na počítači nabídnou instalaci samy (beforeinstallprompt),
 * iPhone ne, tam hráči jen poradíme „Sdílet → Přidat na plochu“.
 */

export type InstallState = 'installed' | 'prompt' | 'ios' | 'none';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: InstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

/** iPhone a iPad (iPad se v Safari tváří jako Mac, prozradí ho dotyk). */
export function isIos(ua: string, maxTouchPoints: number): boolean {
  return /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);
}

/** Co nabídnout v menu. Čistá funkce, ať jde otestovat. */
export function resolveInstallState(o: { standalone: boolean; installed: boolean; canPrompt: boolean; ios: boolean }): InstallState {
  if (o.standalone || o.installed) return 'installed';
  if (o.canPrompt) return 'prompt';
  if (o.ios) return 'ios';
  return 'none';
}

function standalone(): boolean {
  const mm = (q: string) => typeof matchMedia === 'function' && matchMedia(q).matches;
  return mm('(display-mode: standalone)') || mm('(display-mode: fullscreen)') || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export function installState(): InstallState {
  return resolveInstallState({ standalone: standalone(), installed, canPrompt: !!deferred, ios: isIos(navigator.userAgent, navigator.maxTouchPoints ?? 0) });
}

/** Ozve se, když se změní, co jde nabídnout (třeba přijde výzva k instalaci). */
export function onInstallChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Systémové okno „Nainstalovat“. Vrací true, když hráč potvrdil. */
export async function promptInstall(): Promise<boolean> {
  const ev = deferred;
  if (!ev) return false;
  deferred = null;
  await ev.prompt();
  const { outcome } = await ev.userChoice;
  if (outcome === 'accepted') installed = true;
  notify();
  return outcome === 'accepted';
}

export function setupPwa(): void {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // vlastní tlačítko v menu místo lišty prohlížeče
    deferred = e as InstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    notify();
  });
  // Offline jen v sestavené hře; při vývoji by mezipaměť schovávala změny.
  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* bez offline režimu se hraje taky */
      });
    });
  }
}
