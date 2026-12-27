import { test } from 'node:test'
import assert from 'node:assert/strict'
import { layout, svg } from '../src/layout.ts'

const measure = (text,size) => ({
  actualBoundingBoxLeft: -size * 0.04,
  actualBoundingBoxRight: size * (text.length * 0.6 + 0.03),
  actualBoundingBoxAscent: size * 0.8,
  actualBoundingBoxDescent: size * 0.2
})

for (const style of ['stack','offset']) {
  test(style + ' keeps the measured ink inside each block', () => {
    for (const count of [1,2,3,6]) {
      for (const padding of [4,12,40]) {
        const project = {
          style, padding, prefix:'H'.repeat(24), lines:Array.from({length:count},(_,i)=>i ? 'A' : 'W'.repeat(200)),
          ink:'#123456', accent:'#ff47a6', background:'#030303', prefixColor:'#ffffff', font:'Impact'
        }
        const layers = layout(project,measure)
        assert.equal(layers.length,2+count*2)
        const prefix = layers[1]
        assert.ok(prefix.x-prefix.size*-.04>=30 && prefix.y+prefix.size*.2<128)
        let bottom = 128
        for (let i=2;i<layers.length;i+=2) {
          const [box,label] = layers.slice(i,i+2)
          const metrics = measure(label.text,label.size)
          assert.ok(box.x>=29.99 && box.x+box.width<=482.01)
          assert.ok(box.y>=bottom)
          bottom = box.y+box.height
          assert.ok(bottom<=479)
          assert.ok(label.y-metrics.actualBoundingBoxAscent>=box.y)
          assert.ok(label.y+metrics.actualBoundingBoxDescent<=bottom)
          assert.ok(Math.abs(label.x-metrics.actualBoundingBoxLeft-box.x-padding)<.01)
          assert.ok(Math.abs(label.x+metrics.actualBoundingBoxRight-box.x-box.width+padding)<.01)
          assert.equal(label.color,project.ink)
        }
        assert.equal(svg(layers,project.font),svg(layout(project,measure),project.font))
      }
    }
  })
}
