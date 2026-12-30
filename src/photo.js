import { isNativeApp, menuNative } from './mobile.js';

const toBase64 = blob => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(reader.result.split(',')[1]);
  reader.onerror = () => reject(reader.error);
  reader.readAsDataURL(blob);
});
const isIOS = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Browsers do not confirm when a download ends, so only the APK returns 'saved'.
export async function savePhoto(blob, name) {
  if (isNativeApp()) {
    const result = await menuNative().savePhoto({ data: await toBase64(blob), name });
    return result.saved ? 'saved' : 'shared';
  }
  const file = new File([blob], name, { type: 'image/png' });
  // On iOS, only the share sheet can save to Photos.
  if (isIOS() && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; }
    catch (error) { if (error.name === 'AbortError') return 'cancelled'; throw error; }
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url; link.download = name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  return 'downloading';
}
