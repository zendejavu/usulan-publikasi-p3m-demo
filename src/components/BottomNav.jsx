import Ikon from './Ikon.jsx'

// Navigasi bawah khusus smartphone (≤900px): lima tujuan tersering
// menurut hak akses, item terakhir membuka drawer menu lengkap.
// Di layar besar komponen ini disembunyikan oleh CSS (.bottomnav).
const ITEM = {
  pengusul: [
    { id: 'beranda', label: 'Beranda', ikon: 'beranda' },
    { id: 'baru', label: 'Buat', ikon: 'tambah' },
    { id: 'saya', label: 'Usulan', ikon: 'daftar' },
    { id: 'perbaiki', label: 'Perbaiki', ikon: 'perbaiki', badgeKey: 'perbaikiSaya' },
  ],
  admin: [
    { id: 'beranda', label: 'Dashboard', ikon: 'beranda' },
    { id: 'semua', label: 'Semua', ikon: 'daftar' },
    { id: 'verifikasi', label: 'Verifikasi', ikon: 'periksa', badgeKey: 'verifikasi' },
    { id: 'sk', label: 'SK', ikon: 'sk', badgeKey: 'siapSk' },
  ],
  ketua: [
    { id: 'beranda', label: 'Dashboard', ikon: 'beranda' },
    { id: 'persetujuan', label: 'Setuju', ikon: 'setuju', badgeKey: 'persetujuan' },
    { id: 'semua', label: 'Semua', ikon: 'daftar' },
    { id: 'rekap', label: 'Rekap', ikon: 'rekap' },
  ],
}

export default function BottomNav({ user, aktif, lencana = {}, onPilih, onMenu }) {
  const peran = user?.peran || 'pengusul'
  const item = ITEM[peran] || ITEM.pengusul
  return (
    <nav className="bottomnav" aria-label="Navigasi bawah">
      {item.map((m) => (
        <button key={m.id} type="button" className={aktif === m.id ? 'aktif' : ''}
          onClick={() => onPilih(m.id)}>
          <Ikon nama={m.ikon} ukuran={22} />
          <span>{m.label}</span>
          {m.badgeKey && lencana[m.badgeKey] > 0 && (
            <span className="bn-badge">{lencana[m.badgeKey]}</span>
          )}
        </button>
      ))}
      <button type="button" onClick={onMenu} aria-label="Buka menu lengkap">
        <Ikon nama="menu" ukuran={22} />
        <span>Menu</span>
      </button>
    </nav>
  )
}
