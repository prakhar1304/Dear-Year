// Generates the Dear Year icon + splash sources (SVG → PNG) for @capacitor/assets.
// Run: node scripts/make-icons.mjs && npx capacitor-assets generate --android
import { mkdirSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const CREAM = '#F3EDE2'
const NIGHT = '#15120F'
const SEAL = { base: '#b9361f', light: '#e2603f', dark: '#7d2312' }

function blobPath(cx, cy, r, seed = 1.7) {
  const n = 72
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const wob =
      Math.sin(a * 3 + seed) * 0.035 + Math.sin(a * 7 + seed * 2.3) * 0.025 + Math.sin(a * 13 + seed * 0.7) * 0.012 + (Math.sin(a * 5 + seed) > 0.92 ? 0.06 : 0)
    const rr = r * (1 + wob)
    pts.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)])
  }
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < n; i++) {
    const p1 = pts[(i + 1) % n]
    const p2 = pts[(i + 2) % n]
    d += `Q${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${((p1[0] + p2[0]) / 2).toFixed(1)} ${((p1[1] + p2[1]) / 2).toFixed(1)}`
  }
  return d + 'Z'
}

// 8-point day star, designed on a 120 box centred at 60,60
const EMBLEM = 'M60 36l4.2 13.6L76 44l-5.4 11.8L84 60l-13.4 4.2L76 76l-11.8-5.4L60 84l-4.2-13.4L44 76l5.4-11.8L36 60l13.6-4.2L44 44l11.8 5.6z'

/** wax seal centred at (cx, cy) with base radius r */
function seal(cx, cy, r, id = 's') {
  const k = r / 50 // design radius 50 in the 120 box
  const ox = cx - 60 * k
  const oy = cy - 60 * k
  const dots = Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2
    return `<circle cx="${(60 + 27.5 * Math.cos(a)).toFixed(2)}" cy="${(60 + 27.5 * Math.sin(a)).toFixed(2)}" r="1.05" fill="${SEAL.dark}" opacity="0.7"/>`
  }).join('')
  return `
  <defs>
    <radialGradient id="${id}g" cx="38%" cy="32%" r="75%">
      <stop offset="0%" stop-color="${SEAL.light}"/><stop offset="55%" stop-color="${SEAL.base}"/><stop offset="100%" stop-color="${SEAL.dark}"/>
    </radialGradient>
    <radialGradient id="${id}i" cx="60%" cy="65%" r="70%">
      <stop offset="0%" stop-color="${SEAL.light}" stop-opacity="0.55"/><stop offset="70%" stop-color="${SEAL.base}" stop-opacity="0"/>
    </radialGradient>
    <filter id="${id}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${(r * 0.09).toFixed(1)}"/></filter>
  </defs>
  <ellipse cx="${cx}" cy="${cy + r * 0.12}" rx="${r * 1.02}" ry="${r * 0.98}" fill="#3a1206" opacity="0.28" filter="url(#${id}b)"/>
  <g transform="translate(${ox.toFixed(2)} ${oy.toFixed(2)}) scale(${k.toFixed(4)})">
    <path d="${blobPath(60, 60, 50)}" fill="url(#${id}g)"/>
    <circle cx="60" cy="61" r="33" fill="none" stroke="${SEAL.light}" stroke-opacity="0.55" stroke-width="2.2"/>
    <circle cx="60" cy="59.5" r="33" fill="${SEAL.base}" stroke="${SEAL.dark}" stroke-opacity="0.8" stroke-width="2.2"/>
    <circle cx="60" cy="60" r="33" fill="url(#${id}i)"/>
    ${dots}
    <path d="${EMBLEM}" fill="${SEAL.light}" opacity="0.55" transform="translate(0 1.2)"/>
    <path d="${EMBLEM}" fill="${SEAL.dark}" opacity="0.9"/>
    <circle cx="60" cy="60" r="4" fill="${SEAL.base}"/>
    <path d="M30 40c5-9 13-15 23-17" stroke="#fff" stroke-opacity="0.35" stroke-width="3.5" fill="none" stroke-linecap="round"/>
  </g>`
}

const bg = (size, color, warm = true) => `
  <defs><radialGradient id="bgg" cx="30%" cy="22%" r="90%">
    <stop offset="0%" stop-color="${warm ? '#FBF6EC' : '#221C17'}"/><stop offset="100%" stop-color="${color}"/>
  </radialGradient></defs>
  <rect width="${size}" height="${size}" fill="url(#bgg)"/>`

const svg = (size, inner) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${inner}</svg>`

mkdirSync('assets', { recursive: true })
const files = {
  'icon-background': svg(1024, bg(1024, CREAM)),
  // adaptive foreground: keep inside the 66/108 safe circle
  'icon-foreground': svg(1024, seal(512, 505, 238)),
  'icon-only': svg(1024, bg(1024, CREAM) + seal(512, 505, 330)),
  splash: svg(2732, `<rect width="2732" height="2732" fill="${CREAM}"/>` + seal(1366, 1366, 230)),
  'splash-dark': svg(2732, `<rect width="2732" height="2732" fill="${NIGHT}"/>` + seal(1366, 1366, 230)),
}

for (const [name, content] of Object.entries(files)) {
  writeFileSync(`assets/${name}.svg`, content)
  await sharp(Buffer.from(content)).png().toFile(`assets/${name}.png`)
  console.log('wrote', name)
}
// favicon + PWA-ish icon for the web build
writeFileSync('public/icon.svg', files['icon-only'])
await sharp(Buffer.from(files['icon-only'])).resize(512, 512).png().toFile('public/icon-512.png')
// Play Store listing icon (512×512, no transparency)
await sharp(Buffer.from(files['icon-only'])).resize(512, 512).flatten({ background: CREAM }).png().toFile('assets/play-store-icon-512.png')
console.log('done')
