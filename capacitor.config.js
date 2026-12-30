// The Android app: the web game in a full-screen window. `npm run build:apk` makes it (see tools/build_apk.mjs).
export default {
  appId: 'com.vibrunazo.threejschess', // never change it: Android would take the next version for another app, without the saved progress
  appName: '3js-chess',
  webDir: process.env.WEB_DIR ?? 'dist',
  backgroundColor: '#130f1c',
  plugins: { SystemBars: { hidden: true, style: 'DARK' } },
};
