export type Style = 'stack' | 'offset'
export interface Project {
  style: Style
  prefix: string
  lines: string[]
  accent: string
  background: string
  ink: string
  prefixColor: string
  padding: number
  font: string
}

export interface Metrics {
  actualBoundingBoxLeft: number
  actualBoundingBoxRight: number
  actualBoundingBoxAscent: number
  actualBoundingBoxDescent: number
}
export type Measure = (text: string, size: number) => Metrics
export interface Layer {
  name: string
  color: string
  x: number
  y: number
  width: number
  height: number
  text?: string
  size?: number
}

export function layout(project: Project, measure: Measure): Layer[] {
  const {style, prefix, lines, background, ink, prefixColor, accent, padding} = project
  const offset = style === 'offset'
  const layers: Layer[] = [{name:'Background', color:background, x:0, y:0, width:512, height:512}]
  const rows = lines.filter(line => line.trim())
  const count = rows.length
  const top = offset ? 128 : 171
  const available = offset ? 350.5 : 221
  const gap = offset ? 30.5 : 21
  const height = offset ? 160 : 100
  const block = height * count + gap * (count - 1)
  const scale = Math.min(1, available / block)
  const start = top + (available - block * scale) / 2

  function label(text: string, index: number) {
    const header = index < 0
    const base = header ? 97.5 : (offset ? 179.6 : 96) * scale
    const boxHeight = header ? 90 : height * scale
    const pad = header ? 0 : padding
    let size = base
    let bounds = measure(text, size)
    let width = 0
    let inkHeight = 0
    for (let attempt = 0; attempt < 8; attempt++) {
      width = bounds.actualBoundingBoxLeft + bounds.actualBoundingBoxRight
      inkHeight = bounds.actualBoundingBoxAscent + bounds.actualBoundingBoxDescent
      const fit = Math.min(1, (452 - pad * 2) / width, (boxHeight - 8) / inkHeight)
      if (fit >= 1) break
      size *= fit * 0.99
      bounds = measure(text, size)
    }
    if (!width || !inkHeight) return
    const boxWidth = width + pad * 2
    const shift = !header && offset && count > 1 ? (index % 2 ? 53 : -3) : 0
    const center = Math.max(30 + boxWidth / 2, Math.min(482 - boxWidth / 2, 256 + shift))
    const y = header ? 17.5 : start + index * (height + gap) * scale
    const preferred = boxHeight / 2 + size * (offset ? 0.396 : 0.35)
    const baseline = header ? 83.5 : Math.max(bounds.actualBoundingBoxAscent + 4,
      Math.min(preferred, boxHeight - bounds.actualBoundingBoxDescent - 4))
    if (!header) layers.push({
      name: 'Rectangle ' + (index + 1), color:accent, x:center - boxWidth / 2, y,
      width:boxWidth, height:boxHeight
    })
    layers.push({
      name:header ? 'Prefix' : 'Text ' + (index + 1), text, color:header ? prefixColor : ink,
      x:center - width / 2 + bounds.actualBoundingBoxLeft,
      y:Math.round(y + baseline),
      width, height:inkHeight, size
    })
  }
  if (prefix.trim()) label(prefix, -1)
  rows.forEach(label)
  return layers
}

const escape = (value:string) => value.replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;')

export function svg(layers: Layer[], font: string, size = 512) {
  const nodes = layers.map(({name,color,x,y,width,height,text,size}) => {
    const attrs = 'id="' + name.replaceAll(' ','-') + '" fill="' + color + '" x="' + x + '" y="' + y + '"'
    return text === undefined
      ? '<rect ' + attrs + ' width="' + width + '" height="' + height + '"/>'
      : '<text ' + attrs + ' font-family="' + escape(font) + '" font-size="' + size + '" xml:space="preserve">' + escape(text) + '</text>'
  })
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 512 512">\n' + nodes.join('\n') + '\n</svg>'
}
