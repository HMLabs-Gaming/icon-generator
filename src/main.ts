import './theme'
import { layout, svg, type Style, type Project } from './layout'
import { renderFile } from './export'

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const input = (id: string) => element<HTMLInputElement>(id)
const name = element<HTMLTextAreaElement>('name')
const download = element<HTMLButtonElement>('download')
const status = element('status')
const art = element('art')
const channels = ['red','green','blue'].map(input)
const context = document.createElement('canvas').getContext('2d')!
context.font = '100px monospace'
const standard = context.measureText('HMLabs').width
context.font = '100px Impact, monospace'
const impact = context.measureText('HMLabs').width !== standard
const font = impact ? 'Impact' : 'Arial Black, sans-serif'
element('font').textContent = impact ? font : 'Impact unavailable · System fallback'
const measure = (text:string,size:number) => {
  context.font = size + 'px ' + font
  return context.measureText(text)
}

const presets = {
  stack: {name:'Keybind\nStats', accent:'#ff47a6', padding:12},
  offset: {name:'BASIC\nPLAY', accent:'#facc15', padding:12}
}
let style:Style = 'stack'
let busy = false
let layers:ReturnType<typeof layout> = []
const defaults = {prefix:'HM',background:'#030303',ink:'#030303',prefixColor:'#ffffff',font}
for (const key of ['stack','offset'] as const) {
  const preset = presets[key]
  const project = {...defaults,...preset,style:key,lines:preset.name.split('\n')}
  element(key).innerHTML = svg(layout(project,measure),font)
}

function syncChannels() {
  const hex = input('accent').value
  channels.forEach((channel,i) => channel.value = String(parseInt(hex.slice(1+i*2,3+i*2),16)))
}

function update() {
  input('ink').disabled = input('linked').checked
  if (input('linked').checked) input('ink').value = input('background').value
  const lines = name.value.split('\n').map(line=>line.trim()).filter(Boolean)
  const project:Project = {
    style, font, prefix:input('prefix').value.trim(),
    lines: style === 'offset' && input('upper').checked ? lines.map(line=>line.toUpperCase()) : lines,
    accent:input('accent').value, background:input('background').value,
    ink:input('ink').value, prefixColor:input('prefixColor').value,
    padding:input('padding').valueAsNumber
  }
  element('amount').textContent = project.padding + ' px'
  const error = !lines.length ? 'Enter a project name.' : lines.length > 6 ? 'Use up to six lines.' :
    /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/.test(project.prefix + name.value) ? 'Remove unsupported control characters.' :
    channels.some(channel=>!channel.validity.valid) ? 'Enter whole RGB values from 0 to 255.' : ''
  status.textContent = error
  download.disabled = busy || !!error
  if (error) return
  layers = layout(project,measure)
  art.innerHTML = svg(layers,font)
  art.setAttribute('aria-label',[project.prefix,...project.lines].join(' '))
}

function select(next:Style, reset = false) {
  const previous = presets[style]
  if (reset || name.value === previous.name) name.value = presets[next].name
  if (reset || input('accent').value === previous.accent) input('accent').value = presets[next].accent
  style = next
  element('case').hidden = style !== 'offset'
  if (reset) {
    input('linked').checked = true
    input('upper').checked = true
    input('padding').value = '12'
    for (const id of ['prefix','background','ink','prefixColor']) input(id).value = input(id).defaultValue
  }
  syncChannels()
  update()
}
document.querySelectorAll<HTMLInputElement>('[name=style]').forEach(radio=>{
  radio.onchange = () => select(radio.value as Style)
})
const confirmReset = element<HTMLDialogElement>('confirmReset')
element('reset').onclick = () => {
  confirmReset.returnValue = 'cancel'
  confirmReset.showModal()
}
confirmReset.onclose = () => {
  if (confirmReset.returnValue === 'reset') {
    select(style,true)
    trackChanges()
  }
}
element('accent').oninput = syncChannels
for (const channel of channels) {
  channel.oninput = () => {
    if (channels.every(field=>field.validity.valid)) {
      input('accent').value = '#' + channels.map(field=>field.valueAsNumber.toString(16).padStart(2,'0')).join('')
    }
  }
}
document.querySelector('.editor')!.addEventListener('input',update)
download.onclick = async () => {
  const format = element<HTMLSelectElement>('format').value
  const slug = Array.from(name.value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-')).slice(0,64).join('').replace(/^-|-$/g,'') || 'icon'
  const suffix = ['svg','psd'].includes(format) ? '.' + format : '-' + format + '.png'
  busy = download.disabled = true
  try {
    const blob = await renderFile(layers,font,format)
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = 'hmlabs-' + slug + '-' + style + suffix
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  } catch {
    status.textContent = 'Export failed. Try another format.'
  } finally {
    busy = false
    download.disabled = !!status.textContent && !status.textContent.startsWith('Export failed')
  }
}
select('stack',true)

const controls = document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('.editor input, .editor textarea')
const editorState = () => JSON.stringify(Array.from(controls, field =>
  field.type === 'checkbox' || field.type === 'radio' ? (field as HTMLInputElement).checked : field.value
))
const initialState = editorState()
function confirmLeave(event: BeforeUnloadEvent) {
  event.preventDefault()
  event.returnValue = true
}
function trackChanges() {
  if (editorState() === initialState) window.removeEventListener('beforeunload',confirmLeave)
  else window.addEventListener('beforeunload',confirmLeave)
}
document.querySelector('.editor')!.addEventListener('input',trackChanges)
document.querySelector('.editor')!.addEventListener('change',trackChanges)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./offline.js').catch(()=>console.warn('Offline cache unavailable'))
}

