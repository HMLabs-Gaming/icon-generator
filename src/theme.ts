import './style.css'
const theme = document.querySelector<HTMLSelectElement>('#theme')!
const systemTheme = matchMedia('(prefers-color-scheme: dark)')
function applyTheme() {
  document.documentElement.dataset.theme = theme.value === 'auto'
    ? (systemTheme.matches ? 'dark' : 'light')
    : theme.value
}
try {
  const saved = localStorage.getItem('theme')
  if (saved === 'dark' || saved === 'light') theme.value = saved
} catch {
  // Storage may be disabled in private browsing.
}
theme.onchange = () => {
  applyTheme()
  try {
    localStorage.setItem('theme',theme.value)
  } catch {
    // Keep the selected theme for this page.
  }
}
systemTheme.addEventListener('change',applyTheme)
applyTheme()


