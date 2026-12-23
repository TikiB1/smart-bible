// One interface over the Android/iPhone app plugin (Capacitor) and the Windows desktop app (Electron).
// The web version runs without it and falls back to browser features.

function capacitorBridge() {
  const cap = window.Capacitor;
  if (!cap?.isNativePlatform?.()) return null;
  const plugin = cap.registerPlugin ? cap.registerPlugin('SmartBible') : cap.Plugins?.SmartBible;
  if (!plugin) return null;
  const call = (name) => (typeof plugin[name] === 'function' ? (opts = {}) => plugin[name](opts) : undefined);
  return {
    kind: cap.getPlatform(),                    // 'android' | 'ios'
    speak: call('speak'), stopSpeaking: call('stopSpeaking'),
    voices: call('getVoices'),
    startListening: call('startListening'), stopListening: call('stopListening'), speechAvailable: call('speechAvailable'),
    requestMic: call('requestMicrophone'),
    print: call('print'), vibrate: call('vibrate'), saveFile: call('saveFile'), share: call('share'), openUrl: call('openUrl'),
    keepAwake: call('keepAwake'), launchUrl: call('getLaunchUrl'), minimize: call('minimize'),
    mediaSession: call('mediaSession'), audioOutput: call('audioOutput'), chooseOutput: call('chooseOutput'), bluetoothSettings: call('bluetoothSettings'),
    bibleIcon: call('setBibleIcon'), appSettings: call('openAppSettings'),
    fetchText: call('fetchText'),                                    // reads a public web page (the church's news)
    secret: call('secret'), keepSecret: call('keepSecret'),          // the phone's own encrypted store
    googleAccount: cap.getPlatform() === 'android' ? call('googleAccount') : undefined, googleSignIn: cap.getPlatform() === 'ios' ? call('googleSignIn') : undefined,
    googleToken: call('googleToken'), googleForget: call('googleForget'),
    keepProgress: call('keepProgress'), keptProgress: call('keptProgress'),
    shareFile: call('shareFile'), shareApp: cap.getPlatform() === 'android' ? call('shareApp') : undefined,
    on(event, cb) {
      let handle = null, gone = false;
      Promise.resolve(plugin.addListener(event, cb)).then(h => { handle = h; if (gone) h.remove(); });
      return () => { gone = true; handle?.remove(); };
    },
  };
}

function desktopBridge() {
  const d = window.smartBibleDesktop;
  if (!d) return null;
  return { kind: 'desktop', ...d };              // desktop/preload.cjs lists what it can do
}

export function initNative() {
  try { return capacitorBridge() || desktopBridge(); } catch (e) { console.warn('Native bridge unavailable', e); return null; }
}

export function platformName(native) {
  if (!native) return 'web';
  return native.kind;
}
