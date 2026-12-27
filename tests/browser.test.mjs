import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { PNG } from 'pngjs'
import { readPsd, initializeCanvas } from 'ag-psd'
import { readFileSync } from 'node:fs'

initializeCanvas(()=>{throw Error('Use raw image data')},(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}))

function bounds(png,color) {
  const boxes = []
  for (let y=0;y<png.height;y++) {
    for (let x=0;x<png.width;x++) {
      if ((png.data.readUInt32BE((y*png.width+x)*4)>>>8) !== color) continue
      let box = boxes.at(-1)
      if (!box || y > box[3]+1) boxes.push(box=[x,y,x,y])
      box[0]=Math.min(box[0],x)
      box[2]=Math.max(box[2],x)
      box[3]=y
    }
  }
  return boxes
}

test('production preview, keyboard, downloads and offline reload',async t=>{
  const server = await preview({preview:{host:'127.0.0.1',port:0}})
  t.after(()=>server.close())
  const browser = await chromium.launch({channel:process.env.CHROME_CHANNEL || 'chrome'})
  t.after(()=>browser.close())
  const page = await browser.newPage({viewport:{width:1280,height:850}})
  page.setDefaultTimeout(5000)
  await page.goto(server.resolvedUrls.local[0])
  const field = id=>page.locator('#'+id)
  async function download(format) {
    await field('format').selectOption(format)
    const pending = page.waitForEvent('download')
    await field('download').click()
    const file = await pending
    const suffix = {512:'-512.png',1024:'-1024.png',svg:'.svg',psd:'.psd'}[format]
    assert.ok(file.suggestedFilename().endsWith(suffix),file.suggestedFilename())
    return readFileSync(await file.path())
  }
  await page.keyboard.press('Tab')
  assert.equal(await field('theme').evaluate(el=>el.matches(':focus-visible')),true)
  await page.keyboard.press('Tab')
  assert.equal(await field('reset').evaluate(el=>el.matches(':focus-visible')),true)
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')
  assert.equal(await field('name').inputValue(),'BASIC\nPLAY')
  const impact = await field('font').innerText() === 'Impact'
  if (process.env.REFERENCE_DIR) assert.ok(impact)
  for (const index of [2,1]) {
    if (index===1) await page.getByText('Stacked').click()
    const png = PNG.sync.read(await download('512'))
    assert.equal(png.width,512)
    assert.equal(png.height,512)
    const color = index===1 ? 0xff47a6 : 0xfacc15
    const boxes = bounds(png,color)
    assert.equal(png.data.readUInt32BE(0),0x030303ff)
    assert.equal(bounds(png,0).length,0)
    assert.deepEqual(await field('art').locator('text[id^=Text]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('fill'))),['#030303','#030303'])
    console.log(index,boxes,bounds(png,0xffffff))
    assert.equal(boxes.length,2)
    if (impact) {
      const expected = index===1 ? [[87,171,424,270],[145,292,366,391]] : [[30,128,476,287],[136,319,481,477]]
      boxes.forEach((box,i)=>box.forEach((v,j)=>assert.ok(Math.abs(v-expected[i][j])<=2)))
      assert.match(await field('art').innerHTML(),/font-family="Impact"/)
    }
    if (process.env.REFERENCE_DIR) {
      const reference = PNG.sync.read(readFileSync(process.env.REFERENCE_DIR+'/style'+index+'-icon-512.png'))
      let different = 0
      for(let i=0;i<png.data.length;i+=4) {
        const pixel = reference.data.readUInt32BE(i)
        const expected = pixel === 0xff ? 0x030303ff : pixel
        if(png.data.readUInt32BE(i)!==expected) different++
      }
      console.log('Different pixels after correcting reference ink',different)
      assert.ok(different<png.width*png.height*.06)
    }
    const psd = readPsd(await download('psd'),{useImageData:true})
    assert.deepEqual(psd.children.map(layer=>layer.name),['Background','Prefix','Rectangle 1','Text 1','Rectangle 2','Text 2'])
    const composite = Buffer.alloc(png.data.length)
    for (const {imageData,top,left} of psd.children) {
      const {width,height,data}=imageData
      for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
        const src=(y*width+x)*4
        const dst=((top+y)*512+left+x)*4
        const alpha=data[src+3]/255
        for(let c=0;c<3;c++) composite[dst+c]=Math.round(data[src+c]*alpha+composite[dst+c]*(1-alpha))
        composite[dst+3]=255
      }
    }
    assert.deepEqual(Buffer.from(psd.imageData.data),png.data)
    assert.ok(composite.every((value,i)=>Math.abs(value-png.data[i])<=2))
  }
  await page.getByText('Appearance').click()
  await field('background').fill('#aabbcc')
  assert.equal(await field('art').locator('#Text-1').getAttribute('fill'),'#aabbcc')
  await field('linked').uncheck()
  await field('ink').fill('#112233')
  assert.equal(await field('art').locator('#Text-1').getAttribute('fill'),'#112233')
  await field('reset').click()
  await page.keyboard.press('Escape')
  assert.equal(await field('ink').inputValue(),'#112233')
  await field('reset').click()
  await page.getByRole('button',{name:'Reset icon'}).click()
  await page.waitForFunction(()=>document.querySelector('#ink').value==='#030303')
  await page.emulateMedia({colorScheme:'dark'})
  assert.equal(await field('theme').inputValue(),'auto')
  await page.waitForFunction(()=>document.documentElement.dataset.theme==='dark')
  await field('theme').selectOption('light')
  assert.equal(await page.locator('html').getAttribute('data-theme'),'light')
  await field('name').fill('A\n'+ 'Long name '.repeat(18)+'\n<Hi & Bye>')
  for (const [id,value] of [['red','12'],['green','34'],['blue','56']]) await field(id).fill(value)
  const large = PNG.sync.read(await download('1024'))
  assert.equal(large.width,1024)
  assert.equal(large.height,1024)
  assert.equal(bounds(large,0x0c2238).length,3)
  await page.getByText('Offset').click()
  await field('name').fill('Mixed Case')
  assert.equal(await field('art').locator('#Text-1').textContent(),'MIXED CASE')
  await field('upper').uncheck()
  assert.equal(await field('art').locator('#Text-1').textContent(),'Mixed Case')
  await field('name').fill('one\ntwo\nthree\nfour\nfive\nsix\nseven')
  assert.ok(await field('download').isDisabled())
  await field('name').fill('A\n'+ 'Long name '.repeat(18)+'\n<Hi & Bye>')
  const svg = (await download('svg')).toString()
  assert.match(svg,/&lt;Hi &amp; Bye&gt;/)
  assert.equal(svg.replaceAll('/>','></rect>'),await field('art').locator('svg').evaluate(el=>el.outerHTML))
  await field('red').fill('256')
  assert.ok(await field('download').isDisabled())
  await page.setViewportSize({width:375,height:812})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration())?.active)
  const prompt = page.waitForEvent('dialog')
  const reload = page.reload()
  const dialog = await prompt
  assert.equal(dialog.type(),'beforeunload')
  await dialog.accept()
  await reload
  assert.equal(await field('theme').inputValue(),'light')
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
  await page.context().setOffline(true)
  await page.reload()
  await field('art').locator('svg').waitFor()
  assert.equal(await page.getByText('Imprint').getAttribute('href'),'https://henrymeyer.de/legal/imprint/')
  await page.getByText('Privacy Policy').click()
  await page.getByRole('heading',{name:'Privacy Policy'}).waitFor()
  assert.equal(await field('theme').inputValue(),'light')
  await page.getByText('Generator',{exact:true}).click()
  await field('art').locator('svg').waitFor()
})
