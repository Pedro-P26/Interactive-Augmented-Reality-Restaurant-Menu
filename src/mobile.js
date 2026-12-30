export const isNativeApp = () => window.Capacitor?.isNativePlatform?.() === true;

let native;
// Custom plugin (MenuNativePlugin.java): saves photos and reads text aloud.
export const menuNative = () => native ??= window.Capacitor?.registerPlugin?.('MenuNative');

export async function connectAndroidLifecycle({ onBack, onBackground, onOpenMenu }) {
  if (!isNativeApp()) return;
  const bridge = window.Capacitor;
  const app = bridge.registerPlugin('App');
  await app.addListener('backButton', async () => {
    if (!onBack()) await app.minimizeApp();
  });
  await app.addListener('appStateChange', state => { if (!state.isActive) onBackground(); });
  const openLink = value => {
    try { const url=new URL(value); if (url.protocol==='mesaesabor:' && url.hostname==='menu') onOpenMenu?.(url.searchParams.get('prato')); } catch {}
  };
  await app.addListener('appUrlOpen', event => openLink(event.url));
  const launch = await app.getLaunchUrl();
  if (launch?.url) openLink(launch.url);
  document.documentElement.classList.add('native-app');
}
