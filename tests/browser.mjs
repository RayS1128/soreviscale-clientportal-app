import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {report} from '../src/data.ts'

const url = process.env.PORTAL_URL || new URL('../preview/Sorevi-Portal.html', import.meta.url).href
const browser = await chromium.launch({channel:'chrome',headless:true})
try {
  const page = await browser.newPage({viewport:{width:1440,height:1024}})
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', e=>errors.push(e.message))
  const $ = selector => page.locator(selector)
  const click = selector => $(selector).click()
  const button = name => page.getByRole('button',{name,exact:true}).click()
  await page.goto(url)
  await $('.metrics').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  assert.equal(await $('.metric-leads .metric-val').innerText(), String(report(30).stats.leads))
  await click('.metric-cpl')
  assert.equal(await $('.performance .compact').innerText(),'Cost per lead')
  await click('.performance .compact')
  await click('.choices button:text-is("Appointments")')
  await click('.plot')
  await page.keyboard.press('End')
  assert.equal(await $('.plot').getAttribute('aria-valuenow'),'30')
  await click('.page-actions .popover-wrap>button')
  await click('.period-options button:first-of-type')
  assert.equal(await $('.metric-leads .metric-val').innerText(), String(report(7).stats.leads))
  const downloaded = page.waitForEvent('download')
  await button('Export report')
  await click('.option-row:first-of-type')
  const download = await downloaded
  const file = await readFile(await download.path(),'utf8')
  assert.equal(file.trim().split('\r\n').length,30)
  await click('.funnel-rows button:nth-child(4)')
  await $('.stage-tabs').waitFor()
  assert.equal(await $('.stage-tabs button[aria-pressed=true] b').innerText(),String(report(7).stats.booked))
  await click('.pipeline-list tbody tr:first-child')
  await click('dialog .text-link')
  await click('dialog .text-link')
  assert.notEqual(await $('.filters select').inputValue(),'-1')
  await click('nav a[href="#campaigns"]')
  await button('Paused')
  assert.equal(await $('.campaign-details tbody tr').count(),1)
  await button('All')
  await $('.search input').fill('kit')
  assert.equal(await $('.campaign-details tbody tr').count(),1)
  await click('.campaign-name')
  await click('dialog .mini-link:nth-last-child(3)')
  await $('video').waitFor()
  await $('video').evaluate(async v => {await v.play();v.currentTime=3;v.pause()})
  await page.getByText('At 0:03').waitFor()
  await $('textarea').fill('Please keep this shot.')
  await button('Post comment')
  await button('Approve')
  await button('Close')
  await page.reload()
  await click('nav a[href="#creatives"]')
  await button('Approved')
  await click('.creative')
  assert.equal(await $('.comment button').innerText(),'0:03')
  await button('Undo decision')
  await button('Close')
  await button('Needs review')
  await click('.creative:last-child')
  await button('Next image')
  await button('Request changes')
  await $('[role=alert]').waitFor()
  await $('textarea').fill('Please swap the order.')
  await button('Request changes')
  await button('Close')
  await button('Notifications')
  await button('Mark all read')
  await page.keyboard.press('Escape')
  await button('Settings')
  await button('Reset demo')
  await button('Confirm reset')
  await click('nav a[href="#overview"]')
  await $('.performance').waitFor()
  assert.equal(await $('.nav-item .count').innerText(),'2')
  console.log('Passed navigation, date changes, chart, export, lead and campaign detail, video review, approval, revisions, local persistence and reset')
  for (const width of [320,375,390,760,768,981,1080,1280,1536]) {
    await page.setViewportSize({width,height:880})
    for (const name of ['overview','creatives','reports','pipeline','campaigns','updates']) {
      await page.goto(url+'#'+name)
      await page.waitForFunction(key => document.querySelector('.breadcrumb').textContent.toLowerCase() === key,name)
      const issues = await page.evaluate(() => {
        const issues=[]
        if (document.documentElement.scrollWidth>innerWidth) issues.push('page width')
        for (const el of document.querySelectorAll('.app .table-wrap,.app .tabs,.app .card,.app .stage-tabs')) {
          if (el.scrollWidth>el.clientWidth+1) issues.push(el.className+': '+el.scrollWidth+'/'+el.clientWidth)
        }
        for(const img of document.querySelectorAll('img')) if(img.complete && !img.naturalWidth) issues.push('missing image')
        return issues
      })
      if(issues.length) errors.push([width,name,issues])
    }
    if(width<980) {
      await button('Open menu')
      await click('nav a[href="#overview"]')
      await $('.metrics').waitFor()
    }
  }
  assert.deepEqual(errors,[])
  console.log('Passed all six routes at nine viewport widths')
} finally {
  await browser.close()
}
