// Builds the Play Store release: web build → Capacitor sync → signed app-release.aab.
// usage: npm run bundle
//
// Capacitor 8's Android plugins compile with Java 21. If JAVA_HOME points at an older JDK,
// this uses Android Studio's bundled JDK instead.
import { execSync, spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const win = process.platform === 'win32'

function javaMajor(home) {
  const bin = join(home, 'bin', win ? 'java.exe' : 'java')
  if (!existsSync(bin)) return 0
  const out = spawnSync(bin, ['-version'], { encoding: 'utf8' }).stderr ?? ''
  return Number(/version "(\d+)/.exec(out)?.[1] ?? 0)
}

const studioJdk = win
  ? 'C:\\Program Files\\Android\\Android Studio\\jbr'
  : process.platform === 'darwin'
    ? '/Applications/Android Studio.app/Contents/jbr/Contents/Home'
    : '/opt/android-studio/jbr'
const env = { ...process.env }
if (javaMajor(env.JAVA_HOME ?? '') < 21) {
  if (javaMajor(studioJdk) < 21) {
    console.error('Java 21 is needed. Install Android Studio, or set JAVA_HOME to a JDK 21.')
    process.exit(1)
  }
  env.JAVA_HOME = studioJdk
}
console.log(`Java: ${env.JAVA_HOME}`)

if (!existsSync(join(root, 'android', 'keystore.properties'))) {
  console.warn('\n⚠ android/keystore.properties not found: the bundle will be UNSIGNED and Play will reject it.')
  console.warn('  Create your upload key first: powershell -ExecutionPolicy Bypass -File scripts\\make-upload-key.ps1\n')
}

const run = (cmd, cwd = root) => execSync(cmd, { cwd, env, stdio: 'inherit' })
run('npm run build')
run('npx cap sync android')
run(`"${join(root, 'android', win ? 'gradlew.bat' : 'gradlew')}" bundleRelease`, join(root, 'android'))

const aab = join(root, 'android', 'app', 'build', 'outputs', 'bundle', 'release', 'app-release.aab')
console.log(`\n✓ ${aab}`)
