// What only the Android app needs (see capacitor.config.js). The website never loads it.
import { App as Phone } from '@capacitor/app';

/** The Back button goes one step back in the game; on the map it puts the app away, and the game stays where it was. */
export const listen = (app) => Phone.addListener('backButton', () => { if (!app.changing && !app.ui.back()) Phone.minimizeApp(); });
