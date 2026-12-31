const {chromium} = require('playwright')
const assert = require('node:assert/strict')

async function navigation() {
  const browser = await chromium.launch({channel:'chrome'})
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(6000)
    const root = 'http://127.0.0.1:4197/'
    const guide = page.frameLocator('#guide')
    const explore = page.getByRole('link', {name:'Explore components'})
    await page.goto(root)
    await explore.press('Enter')
    await page.locator('#guide:not([inert])').waitFor()
    await guide.locator('#index a[href="#input"]').click()
    await page.waitForURL(root + '#input')
    await page.reload()
    await guide.locator('article#input').waitFor()
    await guide.locator('.brand').click()
    await explore.waitFor()
    assert.equal(page.url(), root)

    await page.emulateMedia({reducedMotion:'reduce'})
    await page.setViewportSize({width:390, height:844})
    await page.getByRole('link', {name:'Guide', exact:true}).click()
    await page.locator('#guide:not([inert])').waitFor()
    await guide.locator('article#button').waitFor()
    await page.goBack()
    await explore.waitFor()
    await page.goForward()
    await page.locator('#guide:not([inert])').waitFor()
    assert.equal(browser.contexts()[0].pages().length, 1)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
navigation().catch(error => { console.error(error); process.exitCode = 1 })
