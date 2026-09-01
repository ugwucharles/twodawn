import puppeteer from 'puppeteer-core'

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'

async function run() {
  const browser = await puppeteer.launch({
    executablePath: chromePath,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--enable-webgl', '--ignore-gpu-blocklist']
  })

  const page = await browser.newPage()
  await page.setViewport({ width: 1400, height: 900 })

  const errors = []
  page.on('console', msg => {
    console.log(`[${msg.type()}]`, msg.text())
    if (msg.type() === 'error') errors.push(msg.text())
  })
  page.on('pageerror', err => {
    console.error('[PAGE ERROR]', err.message)
    errors.push(err.message)
  })

  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0', timeout: 30000 })
  await new Promise(r => setTimeout(r, 5000))

  await page.screenshot({ path: 'C:/Users/chief/Desktop/screenshot_final.png', fullPage: false })

  console.log('\n=== ERRORS ===')
  console.log(errors.length === 0 ? '✅ ZERO ERRORS' : errors.join('\n'))

  await browser.close()
}

run().catch(console.error)
