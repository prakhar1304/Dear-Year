import { db, type Media, type Memory, type MoodId, type PaperId, type SealId, type PlacedSticker } from './db'
import { uid } from './time'
import { canvasToJpeg } from './media'

/* ───────────── Procedural "film photographs" ─────────────
   Every sample photo is painted on a canvas — no network, no stock images. */

type Scene = 'sunset' | 'sea' | 'night' | 'still' | 'bloom' | 'kites' | 'rain' | 'mountains' | 'city'

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

let tile: HTMLCanvasElement | null = null
function grainTile(): HTMLCanvasElement {
  if (tile) return tile
  tile = document.createElement('canvas')
  tile.width = tile.height = 192
  const t = tile.getContext('2d')!
  const img = t.createImageData(192, 192)
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (Math.random() - 0.5) * 120
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  t.putImageData(img, 0, 0)
  return tile
}

function ridge(ctx: CanvasRenderingContext2D, w: number, base: number, amp: number, r: () => number, color: string, h: number) {
  const f1 = 0.004 + r() * 0.006
  const f2 = 0.012 + r() * 0.01
  const p1 = r() * 10
  const p2 = r() * 10
  ctx.beginPath()
  ctx.moveTo(0, h)
  for (let x = 0; x <= w; x += 8) {
    const y = base - amp * (Math.sin(x * f1 + p1) * 0.6 + Math.sin(x * f2 + p2) * 0.4)
    ctx.lineTo(x, y)
  }
  ctx.lineTo(w, h)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
}

function skyGrad(ctx: CanvasRenderingContext2D, h: number, stops: string[]) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c))
  return g
}

function paint(scene: Scene, seed: number): HTMLCanvasElement {
  const W = 800
  const H = 1000
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const ctx = c.getContext('2d')!
  const r = rng(seed)

  switch (scene) {
    case 'sunset':
    case 'mountains': {
      const warm = scene === 'sunset'
      ctx.fillStyle = skyGrad(ctx, H * 0.75, warm ? ['#3b3a6b', '#c86a6a', '#f2b37a', '#f7dca8'] : ['#9cc3d9', '#cfe0e3', '#efe6cf'])
      ctx.fillRect(0, 0, W, H)
      const sx = 200 + r() * 400
      const sy = H * (warm ? 0.52 : 0.3)
      const glow = ctx.createRadialGradient(sx, sy, 10, sx, sy, 380)
      glow.addColorStop(0, warm ? 'rgba(255,236,190,.95)' : 'rgba(255,255,240,.8)')
      glow.addColorStop(1, 'rgba(255,236,190,0)')
      ctx.fillStyle = glow
      ctx.fillRect(0, 0, W, H)
      ctx.beginPath()
      ctx.arc(sx, sy, warm ? 70 : 46, 0, Math.PI * 2)
      ctx.fillStyle = warm ? '#fff1cf' : '#fffdf2'
      ctx.fill()
      const layers = warm ? ['#b9606a', '#7d3f5c', '#4a2944', '#2a1a2c'] : ['#8fb0b6', '#5f8c86', '#3f6a5c', '#24443a']
      layers.forEach((col, i) => ridge(ctx, W, H * (0.55 + i * 0.1), 50 + i * 18 + (warm ? 0 : 90 - i * 20), r, col, H))
      break
    }
    case 'sea': {
      ctx.fillStyle = skyGrad(ctx, H * 0.55, ['#f0a77a', '#f6c79b', '#fbe6c4'])
      ctx.fillRect(0, 0, W, H * 0.56)
      ctx.fillStyle = skyGrad(ctx, H, ['#5d7f9a', '#36566f', '#1f3446'])
      ctx.fillRect(0, H * 0.56, W, H)
      const sx = 260 + r() * 280
      ctx.beginPath()
      ctx.arc(sx, H * 0.5, 64, 0, Math.PI * 2)
      ctx.fillStyle = '#fff3d6'
      ctx.fill()
      ctx.fillStyle = '#f0a77a'
      ctx.fillRect(0, H * 0.56, W, 4)
      for (let i = 0; i < 26; i++) {
        const y = H * 0.58 + i * 15 + r() * 6
        const wdt = 140 - i * 4 + r() * 40
        ctx.fillStyle = `rgba(255,220,170,${0.75 - i * 0.025})`
        ctx.fillRect(sx - wdt / 2 + (r() - 0.5) * 30, y, wdt, 3)
      }
      ctx.fillStyle = '#1b2531'
      ctx.beginPath()
      const bx = 120 + r() * 500
      ctx.moveTo(bx, H * 0.555)
      ctx.lineTo(bx + 40, H * 0.555)
      ctx.lineTo(bx + 32, H * 0.565)
      ctx.lineTo(bx + 6, H * 0.565)
      ctx.fill()
      ctx.fillRect(bx + 18, H * 0.515, 2, 42)
      break
    }
    case 'night':
    case 'city': {
      ctx.fillStyle = skyGrad(ctx, H, scene === 'night' ? ['#0e1530', '#1d2a52', '#3b3560'] : ['#1a1430', '#4a2a4c', '#c0625a'])
      ctx.fillRect(0, 0, W, H)
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = `rgba(255,245,220,${0.3 + r() * 0.6})`
        const s = r() * 2.4
        ctx.fillRect(r() * W, r() * H * 0.6, s, s)
      }
      if (scene === 'night') {
        ctx.beginPath()
        ctx.arc(560, 230, 58, 0, Math.PI * 2)
        ctx.fillStyle = '#f6e7c1'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(585, 215, 52, 0, Math.PI * 2)
        ctx.fillStyle = '#18234a'
        ctx.fill()
      }
      let x = 0
      while (x < W) {
        const bw = 60 + r() * 110
        const bh = H * (0.25 + r() * 0.3)
        ctx.fillStyle = '#0c0f1c'
        ctx.fillRect(x, H - bh, bw, bh)
        for (let wy = H - bh + 20; wy < H - 20; wy += 34) {
          for (let wx = x + 12; wx < x + bw - 16; wx += 24) {
            if (r() > 0.55) {
              ctx.fillStyle = r() > 0.3 ? '#f7c56b' : '#f08c5a'
              ctx.fillRect(wx, wy, 11, 15)
            }
          }
        }
        x += bw + 4
      }
      if (scene === 'night') {
        for (let i = 0; i < 18; i++) {
          const lx = 80 + r() * 640
          const ly = H * 0.42 + r() * 220
          const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 26)
          g.addColorStop(0, 'rgba(255,200,110,.95)')
          g.addColorStop(1, 'rgba(255,170,80,0)')
          ctx.fillStyle = g
          ctx.fillRect(lx - 26, ly - 26, 52, 52)
        }
      }
      break
    }
    case 'still': {
      ctx.fillStyle = ['#c9b99a', '#9fb2a4', '#d9b8a0', '#b7a6c4'][Math.floor(r() * 4)]
      ctx.fillRect(0, 0, W, H)
      ctx.fillStyle = ['#7d4b3a', '#3e4a5c', '#a65b3f'][Math.floor(r() * 3)]
      ctx.fillRect(0, H * 0.62, W, H)
      ctx.fillStyle = 'rgba(255,255,255,.08)'
      ctx.fillRect(0, H * 0.62, W, 8)
      const objs = 3 + Math.floor(r() * 3)
      for (let i = 0; i < objs; i++) {
        const ox = 120 + (i / objs) * 560 + r() * 40
        const oy = H * 0.62
        const kind = r()
        ctx.fillStyle = 'rgba(0,0,0,.18)'
        ctx.beginPath()
        ctx.ellipse(ox + 30, oy + 10, 70, 14, 0, 0, Math.PI * 2)
        ctx.fill()
        if (kind < 0.4) {
          ctx.fillStyle = ['#f08a3c', '#e3b23c', '#c8432a'][Math.floor(r() * 3)]
          ctx.beginPath()
          ctx.arc(ox, oy - 48, 52, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = 'rgba(255,255,255,.28)'
          ctx.beginPath()
          ctx.arc(ox - 18, oy - 66, 14, 0, Math.PI * 2)
          ctx.fill()
        } else if (kind < 0.75) {
          ctx.fillStyle = ['#f4efe6', '#2f4b5e', '#d9c7a3'][Math.floor(r() * 3)]
          ctx.beginPath()
          ctx.moveTo(ox - 44, oy - 150)
          ctx.lineTo(ox + 44, oy - 150)
          ctx.lineTo(ox + 36, oy)
          ctx.lineTo(ox - 36, oy)
          ctx.fill()
          ctx.fillStyle = 'rgba(0,0,0,.1)'
          ctx.fillRect(ox + 10, oy - 150, 26, 150)
        } else {
          ctx.fillStyle = '#3b6b4f'
          ctx.fillRect(ox - 3, oy - 260, 6, 200)
          ctx.fillStyle = ['#e85d5d', '#f2c14e', '#f4efe6'][Math.floor(r() * 3)]
          for (let p = 0; p < 6; p++) {
            ctx.beginPath()
            const a = (p / 6) * Math.PI * 2
            ctx.ellipse(ox + Math.cos(a) * 22, oy - 270 + Math.sin(a) * 22, 18, 12, a, 0, Math.PI * 2)
            ctx.fill()
          }
          ctx.fillStyle = '#e3a03a'
          ctx.beginPath()
          ctx.arc(ox, oy - 270, 13, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = '#c9d3cf'
          ctx.fillRect(ox - 30, oy - 70, 60, 70)
        }
      }
      const win = ctx.createLinearGradient(0, 0, W, H)
      win.addColorStop(0, 'rgba(255,240,200,.35)')
      win.addColorStop(0.5, 'rgba(255,240,200,0)')
      ctx.fillStyle = win
      ctx.fillRect(0, 0, W, H)
      break
    }
    case 'bloom': {
      ctx.fillStyle = ['#f3d6cf', '#e9e0c4', '#d7e3d4', '#f1cfe0'][Math.floor(r() * 4)]
      ctx.fillRect(0, 0, W, H)
      const cols = ['#e8574a', '#f2a541', '#f7d3a6', '#d65f8a', '#8a63b5', '#f4efe6', '#3a8f7a']
      for (let i = 0; i < 34; i++) {
        ctx.fillStyle = cols[Math.floor(r() * cols.length)]
        ctx.globalAlpha = 0.55 + r() * 0.45
        ctx.beginPath()
        ctx.arc(r() * W, r() * H, 20 + r() * 120, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
      break
    }
    case 'kites': {
      ctx.fillStyle = skyGrad(ctx, H, ['#7fb6e0', '#a9cfe8', '#e7efe6'])
      ctx.fillRect(0, 0, W, H)
      const cols = ['#e8574a', '#f2c14e', '#3a8f7a', '#d65f8a', '#2f4b8e', '#f08a3c']
      for (let i = 0; i < 9; i++) {
        const kx = r() * W
        const ky = 80 + r() * H * 0.6
        const s = 22 + r() * 46
        ctx.save()
        ctx.translate(kx, ky)
        ctx.rotate((r() - 0.5) * 0.8)
        ctx.fillStyle = cols[i % cols.length]
        ctx.beginPath()
        ctx.moveTo(0, -s)
        ctx.lineTo(s * 0.8, 0)
        ctx.lineTo(0, s)
        ctx.lineTo(-s * 0.8, 0)
        ctx.fill()
        ctx.strokeStyle = 'rgba(40,30,20,.4)'
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(0, s)
        ctx.quadraticCurveTo(s * 0.6, s * 3, -s * 0.4, s * 6)
        ctx.stroke()
        ctx.restore()
      }
      ctx.fillStyle = '#5a4a3c'
      ctx.fillRect(0, H * 0.84, W, H)
      ctx.fillStyle = '#463a30'
      for (let x = 0; x < W; x += 90) ctx.fillRect(x, H * 0.8, 6, 80)
      break
    }
    case 'rain': {
      ctx.fillStyle = skyGrad(ctx, H, ['#6b7f8c', '#8fa1a6', '#b9c2bb'])
      ctx.fillRect(0, 0, W, H)
      ridge(ctx, W, H * 0.66, 60, r, '#55706a', H)
      ridge(ctx, W, H * 0.8, 40, r, '#3e5850', H)
      ctx.strokeStyle = 'rgba(235,240,245,.45)'
      ctx.lineWidth = 1.6
      for (let i = 0; i < 260; i++) {
        const x = r() * W
        const y = r() * H
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x - 8, y + 26 + r() * 20)
        ctx.stroke()
      }
      break
    }
  }

  // film treatment: light leak, vignette, grain
  const leak = ctx.createRadialGradient(W * (r() > 0.5 ? 1 : 0), H * r() * 0.5, 0, W * 0.5, H * 0.3, W)
  leak.addColorStop(0, 'rgba(255,140,60,.35)')
  leak.addColorStop(0.45, 'rgba(255,140,60,0)')
  ctx.fillStyle = leak
  ctx.fillRect(0, 0, W, H)
  const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.35, W / 2, H / 2, W * 0.85)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, 'rgba(20,10,0,.42)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, W, H)
  ctx.globalCompositeOperation = 'overlay'
  ctx.globalAlpha = 0.5
  ctx.fillStyle = ctx.createPattern(grainTile(), 'repeat')!
  ctx.fillRect(0, 0, W, H)
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'
  // painted at 800×1000, saved at 640×800
  const out = document.createElement('canvas')
  out.width = 640
  out.height = 800
  out.getContext('2d')!.drawImage(c, 0, 0, 640, 800)
  return out
}

async function photo(scene: Scene, seed: number, out: Media[]): Promise<string> {
  const canvas = paint(scene, seed)
  const blob = await canvasToJpeg(canvas, 0.82)
  const id = uid()
  out.push({ id, kind: 'photo', blob, w: 640, h: 800, isDemo: true })
  return id
}

/* ───────────── A year of sample letters ───────────── */

interface Entry {
  d: string
  t: string
  b: string
  c: string
  m: MoodId
  p?: string[]
  at?: string
  ph?: Scene[]
  song?: [string, string]
  st?: [string, number, number, number][]
  paper?: PaperId
  seal?: SealId
}

const ENTRIES: Entry[] = [
  { d: '01-01', t: 'First light', b: 'Stayed up to watch the sky go from ink to peach. Ma made adrak chai at six and we drank it on the terrace in shawls, not saying much. I want this year to feel like that — slow, warm, a little sleepy.', c: 'firsts', m: 'calm', p: ['Ma'], at: 'the terrace', ph: ['sunset'], st: [['sun', 0.84, 0.08, 12]] },
  { d: '01-14', t: 'Kites over the colony', b: 'Uttarayan. Kabir cut three kites and screamed every single time. My fingers have manja cuts and I don’t care even a little.', c: 'friends', m: 'radiant', p: ['Kabir'], at: 'the rooftop', ph: ['kites'], paper: 'dots' },
  { d: '02-03', t: 'Exam season', b: 'Three coffees, one page of notes I actually understand. The library smells like old paper and panic. Writing this so future me remembers that I survived it.', c: 'work', m: 'heavy', at: 'college library', st: [['coffee', 0.85, 0.1, -8]], paper: 'lined' },
  { d: '02-14', t: 'Not a date, apparently', b: 'We said it wasn’t a date. She ordered two desserts “for the table” and ate both. We walked back the long way, on purpose, both pretending it was a shortcut.', c: 'love', m: 'tender', p: ['Riya'], at: 'Café Mocha', ph: ['still'], song: ['Pink + White', 'Frank Ocean'], st: [['heart', 0.86, 0.12, 10]], seal: 'plum' },
  { d: '03-08', t: 'Holi, mostly pink', b: 'I’ll be finding gulal in my ears until April. Dad swore he’d stay clean this year and lasted eleven minutes.', c: 'family', m: 'radiant', p: ['Dad', 'Ma'], ph: ['bloom', 'bloom'], st: [['confetti', 0.82, 0.1, 0]] },
  { d: '03-21', t: 'The bookshop is closing', b: 'The old man at Pustak Bhandar is retiring. I bought the last copy of a poetry book I’ll probably never finish, just so it goes somewhere it’s wanted.', c: 'joys', m: 'wistful', at: 'Pustak Bhandar', ph: ['still'], paper: 'kraft' },
  { d: '04-02', t: 'Passed. All of them.', b: 'All papers cleared. Called Ma from the bus stop and she cried, which made me cry, which made the auto uncle very uncomfortable.', c: 'milestones', m: 'radiant', p: ['Ma'], st: [['sparkle', 0.84, 0.1, 0], ['tape-red', 0.2, 0.02, -10]], seal: 'marigold' },
  { d: '04-19', t: 'Rain, finally', b: 'First rain of the year hit the tin roof like applause. Stood in it for a full minute like a film hero. Got a cold. Worth it.', c: 'joys', m: 'calm', ph: ['rain'], st: [['cloud', 0.84, 0.1, -6]] },
  { d: '04-27', t: 'Nani’s stories', b: 'Nani told the story of how she met Nanaji again, but this time there was a bicycle in it. Every year there’s a new detail. Writing this one down so it stays.', c: 'family', m: 'tender', p: ['Nani'], paper: 'lined' },
  { d: '05-10', t: 'Rishikesh, day one', b: 'The Ganga is louder than I thought. The water is so cold it feels like it’s arguing with you. Ishaan fell in. Twice. Second time on purpose, he claims.', c: 'travel', m: 'radiant', p: ['Ishaan', 'Kabir'], at: 'Rishikesh', ph: ['mountains', 'sea'], st: [['plane', 0.84, 0.08, 8], ['ticket', 0.14, 0.62, -12]] },
  { d: '05-11', t: 'Evening aarti', b: 'Thousands of small flames floating away downstream. I didn’t pray for anything specific. Just said thank you, generally, to whoever was listening.', c: 'travel', m: 'calm', at: 'Triveni Ghat', ph: ['night'], song: ['Kun Faya Kun', 'A.R. Rahman'], paper: 'dusk' },
  { d: '05-28', t: 'First paycheck', b: 'Twelve thousand rupees from the internship. Spent eight hundred on dinner for Ma and Dad and felt like a millionaire for the entire evening.', c: 'milestones', m: 'content', p: ['Ma', 'Dad'] },
  { d: '06-05', t: 'I burnt the dal', b: 'Tried cooking alone. The smoke alarm and I are now on first-name terms. Ate Maggi. Still proud of myself.', c: 'joys', m: 'content', st: [['coffee', 0.86, 0.1, 10]] },
  { d: '06-21', t: 'The longest day', b: 'Walked until the sun gave up. Counted nine dogs, two cats and one very confident goat.', c: 'joys', m: 'radiant', ph: ['sunset'] },
  { d: '06-30', t: 'A bad week', b: 'Nothing big went wrong. Everything small did. Writing it down so it gets smaller. Tomorrow is July.', c: 'hard', m: 'heavy', paper: 'lined' },
  { d: '07-12', t: 'Monsoon drive', b: 'Windows down, wipers on full, Kabir’s terrible playlist. The ghats were so green it looked fake. Riya slept through the best bit and refuses to believe us.', c: 'friends', m: 'radiant', p: ['Kabir', 'Riya'], at: 'Lonavala', ph: ['mountains', 'rain'], song: ['Phir Se Ud Chala', 'Mohit Chauhan'] },
  { d: '07-25', t: 'Hospital corridor', b: 'Dad’s surgery went fine. I’ve never been so tired from just sitting. The vending machine took my coins and I laughed until I cried, a bit.', c: 'hard', m: 'wistful', p: ['Dad'] },
  { d: '08-09', t: 'Rakhi', b: 'Meher tied the rakhi too tight on purpose. I gave her the earrings and she pretended not to like them, then wore them all day.', c: 'family', m: 'tender', p: ['Meher'], st: [['daisy', 0.85, 0.1, 0]] },
  { d: '08-28', t: 'I can float', b: 'Learned to swim. Kind of. I can float, and that counts. The coach said “good” once and I’m framing it, mentally.', c: 'firsts', m: 'radiant', st: [['sparkle', 0.86, 0.08, 0]] },
  { d: '09-07', t: 'Visarjan', b: 'Dhol so loud I felt it in my teeth. Danced badly with strangers. Everyone dances badly at visarjan — that’s the whole point.', c: 'friends', m: 'radiant', p: ['Ishaan'], ph: ['city'] },
  { d: '09-19', t: 'Nanaji’s watch', b: 'Dad gave me Nanaji’s old HMT. It loses four minutes a day. I’m never getting it fixed.', c: 'family', m: 'wistful', p: ['Dad'], ph: ['still'], paper: 'kraft' },
  { d: '09-30', t: 'The demo', b: 'Our app crashed during the demo and then worked perfectly the second the professor left the room. Classic.', c: 'work', m: 'content', p: ['Ishaan'], paper: 'dots' },
  { d: '10-12', t: 'Garba night', b: 'Riya taught me the steps. I learned exactly one. I did it for three hours.', c: 'love', m: 'radiant', p: ['Riya'], ph: ['bloom'], song: ['Chogada', 'Darshan Raval'], st: [['heart', 0.86, 0.1, -8]] },
  { d: '10-24', t: 'Quiet Sunday', b: 'Didn’t leave the house. Read, napped, watched the light move across the wall. Needed this more than I knew.', c: 'joys', m: 'calm', paper: 'blush' },
  { d: '11-01', t: 'Diwali cleaning', b: 'Found my class six report card while cleaning the loft. “Talks too much.” Still accurate.', c: 'family', m: 'content', p: ['Ma', 'Meher'] },
  { d: '11-03', t: 'Forty-one diyas', b: 'Lit forty-one diyas on the parapet. Meher counted. The wind blew out six and she relit every single one.', c: 'family', m: 'tender', p: ['Meher'], ph: ['night'], st: [['stars', 0.84, 0.08, 0]], paper: 'dusk', seal: 'gold' },
  { d: '11-18', t: 'Goodbye, old phone', b: 'It held four years of photos and one cracked corner. Backed everything up. Felt weirdly sad putting it in the drawer.', c: 'joys', m: 'wistful' },
  { d: '12-05', t: 'First interview', b: 'Wore the blue shirt. Forgot my own project’s name for two whole seconds. They still called back.', c: 'milestones', m: 'content', st: [['arrow', 0.72, 0.06, 0]] },
  { d: '12-18', t: 'Goa, with the gang', b: 'Sunset at Vagator. Kabir stood up to make a toast and a wave took his slipper mid-sentence. Ishaan has it on video. This year was good to us.', c: 'travel', m: 'radiant', p: ['Kabir', 'Ishaan', 'Riya'], at: 'Vagator, Goa', ph: ['sea', 'sunset', 'night'], song: ['Ilahi', 'Arijit Singh'], st: [['stamp-mountain', 0.84, 0.06, 8], ['plane', 0.16, 0.5, -10]] },
  { d: '12-25', t: 'Plum cake', b: 'Mrs. D’Souza’s plum cake is the only reason I believe in Christmas miracles.', c: 'joys', m: 'content', ph: ['still'], st: [['cake', 0.85, 0.08, 6]] },
  { d: '12-31', t: 'Last letter', b: 'Dear year — you were heavier than I expected and kinder than I deserved. See you on the other side of midnight.', c: 'milestones', m: 'wistful', song: ['Agar Tum Saath Ho', 'A.R. Rahman'], paper: 'blush', seal: 'plum' },
]

export async function createDemoYear(year: number): Promise<void> {
  await removeDemo()
  let seed = 7
  const media: Media[] = []
  const memories: Memory[] = []
  for (const e of ENTRIES) {
    const photoIds: string[] = []
    for (const s of e.ph ?? []) photoIds.push(await photo(s, seed++ * 97, media))
    // the category stamp owns the top-right corner — stick these on the photo's corner (or the foot of the page) instead
    const stickers: PlacedSticker[] = (e.st ?? []).map(([kind, x, y, r]) => {
      const onStamp = x > 0.7 && y < 0.15
      const [px, py] = onStamp ? (photoIds.length ? [0.86, 0.21] : [0.87, 0.92]) : [x, y]
      return { id: uid(), kind, x: px, y: py, r, s: 1 }
    })
    const m: Memory = {
      id: uid(),
      year,
      date: `${year}-${e.d}`,
      createdAt: new Date(`${year}-${e.d}T21:00:00`).getTime(),
      title: e.t,
      body: e.b,
      mood: e.m,
      categoryId: e.c,
      people: e.p ?? [],
      place: e.at,
      paper: e.paper ?? 'cream',
      seal: e.seal ?? 'vermilion',
      photoIds,
      stickers,
      music: e.song ? { title: e.song[0], artist: e.song[1] } : undefined,
      isDemo: true,
    }
    memories.push(m)
  }
  await db.transaction('rw', db.memories, db.media, async () => {
    await db.media.bulkAdd(media)
    await db.memories.bulkAdd(memories)
  })
}

export async function removeDemo(): Promise<void> {
  await db.memories.filter((m) => !!m.isDemo).delete()
  await db.media.filter((m) => !!m.isDemo).delete()
  const years = await db.capsules.toArray()
  for (const y of years) if (!(await db.memories.where('year').equals(y.year).count())) await db.capsules.delete(y.year)
}

export async function hasDemo(): Promise<number | undefined> {
  const m = await db.memories.filter((x) => !!x.isDemo).first()
  return m?.year
}
