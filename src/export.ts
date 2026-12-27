import { writePsd } from 'ag-psd'
import { svg, type Layer } from './layout'

async function raster(layers: Layer[], font: string, size: number) {
  const url = URL.createObjectURL(new Blob([svg(layers,font,size)], {type:'image/svg+xml'}))
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    canvas.getContext('2d')!.drawImage(image,0,0)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function renderFile(layers: Layer[], font: string, format: string) {
  if (format === 'svg') return new Blob([svg(layers,font)], {type:'image/svg+xml'})
  const size = format === '1024' ? 1024 : 512
  const canvas = await raster(layers,font,size)
  if (format === 'psd') {
    const children = []
    for (const layer of layers) {
      children.push({name:layer.name, canvas:await raster([layer],font,size)})
    }
    return new Blob([writePsd({width:size,height:size,canvas,children}, {trimImageData:true})], {type:'image/vnd.adobe.photoshop'})
  }
  return new Promise<Blob>((resolve,reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed'))))
}
