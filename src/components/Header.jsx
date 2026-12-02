import { useEffect, useMemo, useState } from 'react'
import { PERAN_LABEL } from '../data/akses.js'
import { formatTanggalId } from '../utils/format.js'
import { bangunNotifikasi } from '../utils/notifikasiDaftar.js'

// Top bar aplikasi. Di sisi kanan terdapat:
// - Tombol dropdown Hak Akses (hanya untuk akun multi-peran): pil
//   gradasi indigo berisi ikon + label peran aktif; dropdown-nya
//   menampilkan seluruh peran akun beserta keterangan singkatnya.
// - Nama pengguna sebagai tombol Dropdown Menu berisi: Mode Ramah
//   Lansia, Update Profile, Update Password, dan Logout.

const PERAN_DESK = {
  pengusul: 'Buat dan pantau usulan bantuan saya',
  admin: 'Kelola verifikasi, data master & rekap',
  ketua: 'Persetujuan akhir & rekap usulan',
}

function IkonPeran({ peran }) {
  const umum = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (peran === 'admin') {
    return (
      <svg {...umum}>
        <path d="M12 3l7 2.8v5.4c0 4.4-2.9 7.4-7 9.3-4.1-1.9-7-4.9-7-9.3V5.8L12 3z" />
        <path d="M9 11.6l2.1 2.1 3.9-4.2" />
      </svg>
    )
  }
  if (peran === 'ketua') {
    return (
      <svg {...umum}>
        <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5z" />
      </svg>
    )
  }
  return (
    <svg {...umum}>
      <path d="M4 20l1.2-4.2L16.6 4.4a2.05 2.05 0 012.9 0l.1.1a2.05 2.05 0 010 2.9L8.2 18.8 4 20z" />
      <path d="M14.8 6.2l2.9 2.9" />
    </svg>
  )
}

export default function Header({ user, onLogout, onUpdateProfil, onUpdatePassword, onGantiPeran, modeLansia, onToggleLansia, menuBuka, onToggleMenu, usulan, onBukaDetail }) {
  const [buka, setBuka] = useState(false)
  const [bukaPeran, setBukaPeran] = useState(false)
  const [bukaNotif, setBukaNotif] = useState(false)
  const [dibacaPada, setDibacaPada] = useState(() => {
    try { return localStorage.getItem('p3m-notif-dilihat:' + (user?.email || '')) || '' } catch { return '' }
  })
  const [kunciBaru, setKunciBaru] = useState(() => new Set())
  const notifikasi = useMemo(() => bangunNotifikasi(usulan || []), [usulan])
  const belumDibaca = notifikasi.filter((n) => n.waktu > dibacaPada).length
  const alihkanNotif = () => {
    const membuka = !bukaNotif
    setBukaNotif(membuka)
    setBuka(false)
    setBukaPeran(false)
    if (membuka) {
      setKunciBaru(new Set(notifikasi.filter((n) => n.waktu > dibacaPada).map((n) => n.kunci)))
      const kini = new Date().toISOString()
      setDibacaPada(kini)
      try { localStorage.setItem('p3m-notif-dilihat:' + (user?.email || ''), kini) } catch { /* abaikan */ }
    }
  }
  useEffect(() => {
    if (!buka && !bukaPeran && !bukaNotif) return
    const tutup = (e) => { if (e.key === 'Escape') { setBuka(false); setBukaPeran(false); setBukaNotif(false) } }
    document.addEventListener('keydown', tutup)
    return () => document.removeEventListener('keydown', tutup)
  }, [buka, bukaPeran, bukaNotif])
  function pilih(fn) {
    setBuka(false)
    if (fn) fn()
  }
  const daftarPeran = user?.peranList?.length ? user.peranList : (user ? [user.peran || 'pengusul'] : [])
  return (
    <header className="app-header">
      <div className="header-inner">
        {user && (
          <button type="button" className="tombol-menu" onClick={onToggleMenu}
            aria-label="Buka atau tutup menu navigasi" aria-expanded={!!menuBuka}>
            <span aria-hidden="true">☰</span>
          </button>
        )}
        <div className="brand">
          <div className="brand-badge">TERBIT</div>
          <div>
            <strong>P3M POLNES</strong>
            <span>Sistem Terpadu Bantuan Publikasi Ilmiah</span>
          </div>
        </div>
        <div className="header-kanan">
          <div className="header-title">Usulan Bantuan Publikasi Ilmiah - Tahun 2026</div>
          {user && (
            <div className="header-aksi">
              <div className="notif-wrap">
                <button type="button" className="notif-btn" onClick={alihkanNotif}
                  aria-haspopup="menu" aria-expanded={bukaNotif}
                  title="Notifikasi proses usulan" aria-label="Notifikasi proses usulan">
                  <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
                  {belumDibaca > 0 && <span className="notif-badge">{belumDibaca > 9 ? '9+' : belumDibaca}</span>}
                </button>
                {bukaNotif && (
                  <>
                    <div className="dropdown-backdrop" onClick={() => setBukaNotif(false)} />
                    <div className="notif-menu" role="menu" aria-label="Notifikasi proses usulan">
                      <div className="notif-menu-head">Notifikasi</div>
                      {notifikasi.length === 0 ? (
                        <p className="notif-kosong">Belum ada notifikasi.</p>
                      ) : notifikasi.map((n) => (
                        <button key={n.kunci} type="button" role="menuitem"
                          className={'notif-item' + (kunciBaru.has(n.kunci) ? ' baru' : '')}
                          onClick={() => { setBukaNotif(false); if (onBukaDetail) onBukaDetail(n.idUsulan) }}>
                          <strong>{n.label}</strong>
                          <span className="notif-judul">{n.judul}</span>
                          <span className="notif-meta">{n.nomor ? n.nomor + ' · ' : ''}{formatTanggalId(String(n.waktu).slice(0, 10))} pukul {String(n.waktu).slice(11, 16).replace(':', '.')} WIB{n.oleh ? ' · oleh ' + n.oleh : ''}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
              {daftarPeran.length > 1 && (
                <div className="peran-wrap">
                  <button type="button" className={'peran-btn peran-' + user.peran} aria-haspopup="menu" aria-expanded={bukaPeran}
                    onClick={() => { setBukaPeran((b) => !b); setBuka(false); setBukaNotif(false) }}
                    title="Ubah hak akses aktif" aria-label={'Hak akses aktif: ' + (PERAN_LABEL[user.peran] || user.peran)}>
                    <span className="peran-ikon"><IkonPeran peran={user.peran} /></span>
                    <span className="peran-teks">
                      <small>Hak Akses</small>
                      <strong>{PERAN_LABEL[user.peran] || user.peran}</strong>
                    </span>
                    <span className="peran-panah" aria-hidden="true">{bukaPeran ? '▴' : '▾'}</span>
                  </button>
                  {bukaPeran && (
                    <>
                      <div className="dropdown-backdrop" onClick={() => setBukaPeran(false)} />
                      <div className="peran-menu" role="menu" aria-label="Ubah hak akses">
                        <div className="peran-menu-head">
                          Ubah Hak Akses
                          <small>Satu akun, beberapa peran — menu dan tampilan menyesuaikan peran yang aktif.</small>
                        </div>
                        {daftarPeran.map((p) => (
                          <button key={p} type="button" role="menuitemradio" aria-checked={p === user.peran}
                            className={'peran-item' + (p === user.peran ? ' aktif' : '')}
                            onClick={() => { setBukaPeran(false); if (p !== user.peran && onGantiPeran) onGantiPeran(p) }}>
                            <span className={'peran-item-ikon peran-' + p}><IkonPeran peran={p} /></span>
                            <span className="peran-item-teks">
                              <strong>{PERAN_LABEL[p] || p}</strong>
                              <small>{PERAN_DESK[p] || ''}</small>
                            </span>
                            {p === user.peran && (
                              <span className="peran-cek" aria-hidden="true">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 12.5l5 5 10-11" /></svg>
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
              <div className="user-menu-wrap">
                <button type="button" className="user-chip-btn" onClick={() => { setBuka((b) => !b); setBukaPeran(false); setBukaNotif(false) }}
                  aria-haspopup="menu" aria-expanded={buka} title={user.nama} aria-label={'Menu pengguna ' + user.nama}>
                  <span className="user-chip-ikon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
                  </span>
                  <span className="user-chip">{user.nama}</span>
                  <span className="panah">{buka ? '▴' : '▾'}</span>
                </button>
                {buka && (
                  <>
                    <div className="dropdown-backdrop" onClick={() => setBuka(false)} />
                    <div className="dropdown" role="menu">
                      <div className="dropdown-head">
                        <strong>{user.nama}</strong>
                        <span>{user.email}</span>
                      </div>
                      <button type="button" role="menuitemcheckbox" aria-checked={!!modeLansia}
                        className="menu-lansia" onClick={() => onToggleLansia()}
                        title="Perbesar teks dan tombol agar lebih mudah dibaca dan ditekan">
                        <span aria-hidden="true" className="saklar-lansia-ikon">A</span>
                        <span className="menu-lansia-teks">Mode Aksesibilitas<small>{modeLansia ? 'Aktif — teks & tombol besar' : 'Nonaktif'}</small></span>
                        <span aria-hidden="true" className={"saklar-switch" + (modeLansia ? " nyala" : "")} />
                      </button>
                      <div className="dropdown-sep" />
                      <button type="button" role="menuitem" onClick={() => pilih(onUpdateProfil)}>Update Profile</button>
                      <button type="button" role="menuitem" onClick={() => pilih(onUpdatePassword)}>Update Password</button>
                      <div className="dropdown-sep" />
                      <button type="button" role="menuitem" className="bahaya" onClick={() => pilih(onLogout)}>Logout</button>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
