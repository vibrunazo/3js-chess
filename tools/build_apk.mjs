// Makes the Android app: the web game, packed by Capacitor, built and signed by Gradle.
//   npm run build:apk                    with the free sounds
//   npm run build:apk:private            with your own from private/sounds/ (don't share that one)
//   npm run build:apk -- some/place.apk  also copies it there
// Needs a JDK (JAVA_HOME) and the Android SDK (ANDROID_HOME). android/app/build.gradle says how it is signed.
import { execFileSync, execSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, statSync } from 'node:fs';

const args = process.argv.slice(2), mine = args.includes('--private'), copy = args.find((a) => !a.startsWith('--')), web = mine ? 'dist-private' : 'dist';
const run = (line, env = {}) => execSync(line, { stdio: 'inherit', env: { ...process.env, ...env } });
if (mine && !existsSync('private/sounds')) throw new Error('there are no private sounds: use npm run build:apk');

run(mine ? 'npx vite build --mode private' : 'npx vite build'); run('npx cap sync android', { WEB_DIR: web });

// the version number has to grow with every build that is installed over another: the number of commits does
const code = execFileSync('git', ['rev-list', '--count', 'HEAD'], { encoding: 'utf8' }).trim(), name = `${JSON.parse(readFileSync('package.json', 'utf8')).version}.${code}`;
const gradle = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
execSync(`${gradle} assembleRelease -PversionCode=${code} -PversionName=${name} --console=plain`, { cwd: 'android', stdio: 'inherit' });

const apk = 'android/app/build/outputs/apk/release/app-release.apk'; if (copy) copyFileSync(apk, copy);
console.log(`\n${copy ?? apk}: version ${name}, ${(statSync(apk).size / 1e6).toFixed(1)} MB, ${mine ? 'with private sounds: not for sharing' : 'free sounds only'}${existsSync('private/android/signing.properties') ? '' : ', signed with the debug key of this computer'}`);
