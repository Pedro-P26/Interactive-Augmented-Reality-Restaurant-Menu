import { isNativeApp, menuNative } from './mobile.js';

// Identifies the current narration, so replies from cancelled ones are ignored.
let current = 0;
let finish;

export const canNarrate = () => isNativeApp() || 'speechSynthesis' in window;
export const isNarrating = () => !!finish;

export function stopNarration() {
  if (!finish) return;
  current++;
  const done = finish; finish = undefined;
  if (isNativeApp()) menuNative()?.stopSpeaking?.()?.catch?.(() => {});
  else window.speechSynthesis?.cancel();
  done({ stopped: true });
}

// Uses the Android voice in the APK, as the WebView has no speech synthesis, and the browser voice on the web.
export function narrate(text, lang, onEnd) {
  stopNarration();
  const id = ++current;
  finish = onEnd;
  const complete = (result = {}) => {
    if (id !== current || !finish) return;
    const done = finish; finish = undefined; done(result);
  };
  if (isNativeApp()) {
    Promise.resolve().then(() => menuNative().speak({ text, lang })).then(() => complete(), () => complete({ failed: true }));
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang; utterance.rate = .95;
  const voice = speechSynthesis.getVoices().find(value => value.lang.replace('_', '-') === lang);
  if (voice) utterance.voice = voice;
  utterance.onend = () => complete();
  utterance.onerror = () => complete({ failed: true });
  speechSynthesis.speak(utterance);
}
