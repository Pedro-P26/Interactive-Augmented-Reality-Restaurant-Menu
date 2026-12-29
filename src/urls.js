export function menuUrlForQr(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return null;
    url.hash = ''; url.search = '';
    return url.href;
  } catch { return null; }
}
