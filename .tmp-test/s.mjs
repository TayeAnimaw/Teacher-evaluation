import { chromium } from 'playwright-core'
const b = await chromium.launch({ executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe' })
const pg = await (await b.newContext({ viewport: { width: 1366, height: 800 } })).newPage()
await pg.goto('http://localhost:5173/'); await pg.mouse.move(5,5); await pg.waitForTimeout(8500); await pg.screenshot({ path: '.tmp-test/a.png' })
const m = await (await b.newContext({ viewport: { width: 390, height: 900 } })).newPage()
await m.goto('http://localhost:5173/'); await m.waitForTimeout(1200); await m.screenshot({ path: '.tmp-test/m.png' }); await b.close()
