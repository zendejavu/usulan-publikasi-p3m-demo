import { useState } from 'react'
import { verifikasiLogin, simpanSesi } from '../services/authService.js'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { GEDUNG_POLNES } from '../assets/gedungPolnes.js'

// Halaman Login SPA P3M POLNES — Design System v2: split-panel.
// Panel kiri = identitas institusi (POLNES → P3M → nama sistem +
// ringkasan layanan); panel kanan = formulir masuk.
// Username = email terdaftar, Password = NIDN (data pengguna diambil dari
// hasil scraping SINTA Author Verification - lihat src/data/users.js).
export default function LoginPage({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [proses, setProses] = useState(false)

  function masuk(e) {
    e.preventDefault()
    setProses(true); setError('')
    const hasil = verifikasiLogin(email, password)
    setProses(false)
    if (!hasil.ok) { setError(hasil.pesan); toastGagal(hasil.pesan); return }
    toastSukses('Login berhasil. Selamat datang, ' + hasil.user.nama + '.')
    simpanSesi(hasil.user)
    onLogin(hasil.user)
  }

  return (
    <div className="login-wrap">
      <div className="login-split">
        <aside className="login-panel" style={{ backgroundImage: `linear-gradient(102deg, rgba(6, 78, 59, .95) 22%, rgba(6, 95, 70, .78) 58%, rgba(5, 150, 105, .45) 100%), url(${GEDUNG_POLNES})` }}>
          <div className="brand-badge">TERBIT</div>
          <div className="login-panel-brand">
            <strong>P3M POLNES</strong>
            <span>Politeknik Negeri Samarinda</span>
          </div>
          <h2>Sistem Terpadu Bantuan Publikasi Ilmiah</h2>
          <p>
            Pusat Penelitian dan Pengabdian kepada Masyarakat (P3M) —
            pengajuan Bantuan Publikasi Tahun 2026 berdasarkan
            SK No. 046/PL7/PI/2026.
          </p>
          <ul className="login-fitur">
            <li>Pengajuan daring untuk Jurnal, Pengelola OJS, Buku, dan Seminar / Prosiding</li>
            <li>Status usulan transparan — terpantau dari pengajuan sampai pencairan</li>
            <li>Surat Pernyataan terbit otomatis sebagai PDF ber-ID Dokumen & kode QR</li>
          </ul>
          <small className="login-panel-kaki">
            Sistem resmi TERBIT — P3M POLNES. Gunakan akun institusi Anda dan jaga
            kerahasiaan kata sandi Anda.
          </small>
        </aside>
        <form className="login-form" onSubmit={masuk}>
          <h1>Masuk ke Akun Anda</h1>
          <p className="lead">
            Gunakan akun Anda yang terdaftar. Username adalah <strong>email
            terdaftar</strong> (umumnya email POLNES) dan password adalah{' '}
            <strong>NIDN/NUPTK</strong> Anda.
          </p>
          <div className="field">
            <label htmlFor="login-email">Username (Email terdaftar)</label>
            <input id="login-email" type="text" autoComplete="username"
              placeholder="nama@polnes.ac.id" value={email}
              onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="login-password">Password (NIDN/NUPTK)</label>
            <input id="login-password" type="password" autoComplete="current-password"
              placeholder="NIDN/NUPTK Anda, tanpa spasi" value={password}
              onChange={(e) => setPassword(e.target.value)} />
          </div>
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="btn primer lebar" disabled={proses}>
            {proses ? 'Memeriksa...' : 'Masuk'}
          </button>
          <p className="login-catatan">
            Data akun bersumber dari SINTA Author Verification Kemdiktisaintek.
            Bila akun Anda belum terdaftar, hubungi Tim Publikasi Ilmiah POLNES.
          </p>
        </form>
      </div>
    </div>
  )
}
