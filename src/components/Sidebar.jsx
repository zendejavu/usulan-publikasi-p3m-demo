import { useState } from 'react'
import { MENU_SIDEBAR, PERAN_LABEL } from '../data/akses.js'
import Ikon from './Ikon.jsx'
import IndikatorSinkron from './IndikatorSinkron.jsx'

// Sidebar dengan menu yang berbeda untuk tiap hak akses
// (Pengusul, Tim Publikasi Ilmiah, Ketua P3M). Item menu dapat berupa grup
// dengan submenu (mis. Master pada Tim Publikasi Ilmiah: Users, Jurusan, Prodi)
// dan dapat menampilkan lencana jumlah pekerjaan yang menunggu.
export default function Sidebar({ user, aktif, onPilih, lencana = {}, buka = false, onTutup }) {
  const peran = user?.peran || 'pengusul'
  const menu = MENU_SIDEBAR[peran] || MENU_SIDEBAR.pengusul
  const [grupBuka, setGrupBuka] = useState({})

  function renderItem(m, sub = false) {
    return (
      <button key={m.id} type="button"
        className={'side-item' + (sub ? ' sub' : '') + (aktif === m.id ? ' aktif' : '')}
        onClick={() => onPilih(m.id)}>
        <span className="side-ikon"><Ikon nama={m.ikon} ukuran={18} /></span>
        <span className="side-label">{m.label}</span>
        {m.badgeKey && lencana[m.badgeKey] > 0 && (
          <span className="side-badge">{lencana[m.badgeKey]}</span>
        )}
      </button>
    )
  }

  return (
    <aside className={"sidebar" + (buka ? " buka" : "")} aria-label="Menu navigasi utama">
      <div className="side-head">
        <button type="button" className="side-tutup" onClick={() => onTutup && onTutup()}
          aria-label="Tutup menu navigasi">×</button>
        <strong>{user?.nama || '-'}</strong>
        <span>{user?.email || ''}</span>
        <span className="side-peran">{PERAN_LABEL[peran] || peran}</span>
      </div>
      <nav className="side-nav">
        {menu.map((m, i) => {
          if (m.seksi) return <div key={'seksi-' + i} className="side-seksi">{m.seksi}</div>
          if (!m.anak) return renderItem(m)
          const adaAktif = m.anak.some((a) => a.id === aktif)
          const terbuka = grupBuka[m.id] ?? adaAktif
          return (
            <div key={m.id} className="side-grup">
              <button type="button" className={'side-item grup-head' + (adaAktif ? ' ada-aktif' : '')}
                onClick={() => setGrupBuka((g) => ({ ...g, [m.id]: !terbuka }))}>
                <span className="side-ikon"><Ikon nama={m.ikon} ukuran={18} /></span>
                <span className="side-label">{m.label}</span>
                <span className="panah">{terbuka ? '▴' : '▾'}</span>
              </button>
              {terbuka && m.anak.map((a) => renderItem(a, true))}
            </div>
          )
        })}
      </nav>
      <div className="side-sinkron"><IndikatorSinkron /></div>
    </aside>
  )
}
