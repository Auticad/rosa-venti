import katex from 'katex'

/** Una formula. I testi sono tutti dell'app, mai scritti dall'utente. */
export default function Tex({ children, block = false }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { displayMode: block, throwOnError: false })
  return block ? <div className="tex" dangerouslySetInnerHTML={{ __html: html }} /> : <span dangerouslySetInnerHTML={{ __html: html }} />
}
