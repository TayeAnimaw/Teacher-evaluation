import { useState } from 'react'

// Splits a list into pages. The page returns to 1 whenever the list length changes (a new search or filter).
export function usePaged(items, initialSize = 10) {
  const [st, setSt] = useState({ page: 1, size: initialSize, n: items.length })
  const size = st.size
  const pages = Math.max(1, Math.ceil(items.length / size))
  const page = st.n === items.length ? Math.min(st.page, pages) : 1
  const set = (p) => setSt({ page: Math.min(Math.max(1, p), pages), size, n: items.length })
  const setSize = (s) => setSt({ page: 1, size: s, n: items.length })
  return { rows: items.slice((page - 1) * size, page * size), pager: { page, pages, size, total: items.length, set, setSize } }
}

const range = (page, pages) => {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const out = [1]
  const a = Math.max(2, page - 1), b = Math.min(pages - 1, page + 1)
  if (a > 2) out.push('…')
  for (let i = a; i <= b; i++) out.push(i)
  if (b < pages - 1) out.push('…')
  out.push(pages)
  return out
}

export function Pager({ pager, sizes = [10, 25, 50] }) {
  const { page, pages, size, total, set, setSize } = pager
  if (total <= Math.min(...sizes)) return null
  const from = (page - 1) * size + 1, to = Math.min(total, page * size)
  return (
    <nav className="pager no-print" aria-label="Pagination">
      <span className="pager-info">Showing <b>{from}–{to}</b> of <b>{total}</b></span>
      <div className="pager-nav">
        <button type="button" className="pg" disabled={page <= 1} onClick={() => set(page - 1)} aria-label="Previous page">‹</button>
        {range(page, pages).map((p, i) => p === '…' ? <span key={'e' + i} className="pg-gap">…</span>
          : <button type="button" key={p} className={'pg' + (p === page ? ' on' : '')} aria-current={p === page ? 'page' : undefined} onClick={() => set(p)}>{p}</button>)}
        <button type="button" className="pg" disabled={page >= pages} onClick={() => set(page + 1)} aria-label="Next page">›</button>
      </div>
      <label className="pager-size">Rows <select value={size} onChange={(e) => setSize(+e.target.value)} aria-label="Rows per page">{sizes.map((s) => <option key={s} value={s}>{s}</option>)}</select></label>
    </nav>
  )
}
