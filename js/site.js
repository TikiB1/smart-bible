// Addresses this copy of the app was built with. They stay empty until the app has a public home of its own, and every
// feature that needs one says so in plain words instead of failing.
export const SITE = {
  version: '1.1.3',
  // Where people can open and install the app from any phone, for example "https://smart-bible.example". No slash at the end.
  home: 'https://tikib1.github.io/smart-bible',
  // Where the Android app file can be downloaded, when it is published. Empty: it is only handed on from phone to phone.
  apk: 'https://github.com/TikiB1/smart-bible/releases/latest/download/SmartBible.apk',
  // The Windows program, when it is published.
  windows: '',
  // TestFlight or App Store link for iPhone, once there is one.
  iphone: '',
  // A small reader that comes with the published web app, because a web page may not read the church website itself.
  relay: '',
  // Google sign-in. Android needs no number here: Google recognizes the app by its name and signature.
  google: { web: '', desktop: '', iphone: '' },
};

// When this page was opened from its public home, it knows its own address.
export function publicHome() {
  if (SITE.home) return SITE.home;
  if (typeof location === 'undefined' || location.protocol !== 'https:' || /^(localhost|\d+\.\d+\.\d+\.\d+|\[)/.test(location.hostname)) return '';
  return location.origin + location.pathname.replace(/\/[^/]*$/, '');
}
