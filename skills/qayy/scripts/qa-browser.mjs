import { createRequire } from 'node:module'
import { mkdirSync, appendFileSync, readdirSync, renameSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const { chromium } = createRequire(import.meta.url)('playwright')

export const SIZE = { width: 1440, height: 900 }
const DESKTOP_CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

function redact(text) {
  if (!text) return text
  return String(text)
    .replace(/(Bearer\s+)[\w.\-]+/gi, '$1[redacted]')
    .replace(/([?&](?:X-Goog-[\w-]+|token|sig|signature|key)=)[^&\s"]+/gi, '$1[redacted]')
    .replace(/comfyui-[\w-]{8,}/g, 'comfyui-[redacted]')
}

export async function openSession({ profileDir, runDir, name, headless = true, size = SIZE }) {
  const caseDir = join(runDir, name)
  mkdirSync(join(caseDir, 'shots'), { recursive: true })
  const context = await chromium.launchPersistentContext(profileDir, {
    headless,
    viewport: size,
    screen: size,
    deviceScaleFactor: 1,
    userAgent: DESKTOP_CHROME_UA,
    recordVideo: { dir: caseDir, size },
    args: [`--window-size=${size.width},${size.height}`]
  })
  await context.tracing.start({ screenshots: true, snapshots: true })
  const log = join(caseDir, 'network.log')
  const consoleLog = join(caseDir, 'console.log')
  context.on('response', async (res) => {
    if (res.status() < 400) return
    const req = res.request()
    let body = ''
    try {
      body = (await res.text()).slice(0, 2000)
    } catch {}
    appendFileSync(log, `${new Date().toISOString()} ${res.status()} ${req.method()} ${redact(res.url())}\n${redact(body)}\n\n`)
  })
  const page = context.pages()[0] ?? (await context.newPage())
  context.on('page', (p) => p.on('console', (m) => m.type() === 'error' && appendFileSync(consoleLog, `${redact(m.text())}\n`)))
  page.on('console', (m) => m.type() === 'error' && appendFileSync(consoleLog, `${redact(m.text())}\n`))
  let n = 0
  const shot = async (label, target = page) => {
    n += 1
    const file = join(caseDir, 'shots', `${String(n).padStart(2, '0')}-${label}.png`)
    await target.screenshot({ path: file })
    return file
  }
  const step = async (label, fn) => {
    const started = Date.now()
    try {
      await fn()
      await shot(label)
      appendFileSync(join(caseDir, 'steps.log'), `PASS ${label} ${Date.now() - started}ms\n`)
    } catch (err) {
      await shot(`${label}-FAILED`).catch(() => {})
      appendFileSync(join(caseDir, 'steps.log'), `FAIL ${label} ${redact(err.message)}\n`)
      throw err
    }
  }
  const close = async () => {
    await context.tracing.stop({ path: join(caseDir, 'trace.zip') })
    await context.close()
    const videos = readdirSync(caseDir).filter((f) => f.endsWith('.webm'))
    videos.forEach((f, i) => {
      const base = join(caseDir, i === 0 ? name : `${name}-tab${i + 1}`)
      try {
        execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(caseDir, f), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${base}.mp4`])
        unlinkSync(join(caseDir, f))
      } catch {
        renameSync(join(caseDir, f), `${base}.webm`)
      }
    })
  }
  return { context, page, shot, step, close, caseDir, redact }
}

export async function signIn({ profileDir, url }) {
  const context = await chromium.launchPersistentContext(profileDir, {
    headless: false,
    viewport: SIZE,
    userAgent: DESKTOP_CHROME_UA,
    args: [`--window-size=${SIZE.width},${SIZE.height}`]
  })
  const page = context.pages()[0] ?? (await context.newPage())
  await page.goto(url)
  await new Promise((resolve) => context.on('close', resolve))
}

