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

  page.on('console', (msg) => {
    console.log(`[PAGE LOG]:`, msg.text())
  })

  await page.goto('http://localhost:5173/', { waitUntil: 'networkidle0' })
  await new Promise(r => setTimeout(r, 2000))

  // Execute in page context to measure THREE scene size and positions
  const modelInfo = await page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    return {
      canvasFound: !!canvas,
      canvasRect: canvas ? canvas.getBoundingClientRect() : null
    }
  })

  console.log('Model info from browser:', modelInfo)
  await browser.close()
}

run().catch(console.error)
