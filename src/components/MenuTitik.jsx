import { useEffect, useRef, useState } from 'react'

// Menu luapan (⋯) untuk aksi sekunder pada kartu: satu tombol membuka
// panel berisi aksi lainnya, agar kartu cukup menampilkan aksi utama.
// Panel tertutup saat klik di luar, tombol Escape, atau setelah memilih.
export default function MenuTitik({ item, labelTombol = '', ariaLabel = 'Aksi lainnya' }) {
  const [buka, setBuka] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!buka) return undefined
    const klikLuar = (e) => { if (ref.current && !ref.current.contains(e.target)) setBuka(false) }
    const esc = (e) => { if (e.key === 'Escape') setBuka(false) }
    document.addEventListener('mousedown', klikLuar)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', klikLuar)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  if (!item || item.length === 0) return null
  return (
    <span className="menutitik" ref={ref}>
      <button type="button" className="btn sekunder kecil menutitik-btn"
        aria-haspopup="menu" aria-expanded={buka} aria-label={ariaLabel}
        onClick={() => setBuka((b) => !b)}>
        {labelTombol ? labelTombol + ' ▾' : '⋯'}
      </button>
      {buka && (
        <span className="menutitik-panel" role="menu">
          {item.map((it, i) => (
            <button key={i} type="button" role="menuitem"
              className={'menutitik-item' + (it.bahaya ? ' bahaya' : '')}
              onClick={() => { setBuka(false); it.onKlik() }}>
              {it.label}
            </button>
          ))}
        </span>
      )}
    </span>
  )
}
