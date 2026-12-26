/** Salva un file dal browser. */
export function download(name: string, data: Blob | string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(typeof data === 'string' ? new Blob(['\uFEFF', data], { type }) : data), a = document.createElement('a')
  a.href = url; a.download = name; a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
/** CSV per Excel in italiano: separatore ; e virgola decimale. */
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map((c) => (typeof c === 'number' ? String(Math.round(c * 1e4) / 1e4).replace('.', ',') : /[;"\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c)).join(';')).join('\r\n')
export const fileName = (...parts: string[]) => parts.join('-').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9.]+/g, '-')

/** Trasforma un SVG in PNG con sfondo bianco, al doppio della risoluzione. */
export async function savePng(svg: SVGSVGElement, name: string) {
  const { width, height } = svg.viewBox.baseVal, copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); copy.setAttribute('width', String(width)); copy.setAttribute('height', String(height))
  const img = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }))
  try {
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url })
    const c = document.createElement('canvas'); c.width = width * 2; c.height = height * 2
    const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height)
    const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, 'image/png')); if (blob) download(name, blob)
  } finally { URL.revokeObjectURL(url) }
}
