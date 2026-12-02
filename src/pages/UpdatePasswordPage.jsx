import { useState } from 'react'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { gantiPassword, resetPasswordKeNidn, sudahGantiPassword } from '../services/authService.js'

// Halaman Update Password (dari Dropdown Menu pada Top Bar).
// Password bawaan adalah NIDN; setelah diganti, password baru yang
// berlaku sampai pengguna me-reset-nya kembali ke NIDN.
export default function UpdatePasswordPage({ user }) {
  const [lama, setLama] = useState('')
  const [baru, setBaru] = useState('')
  const [konfirmasi, setKonfirmasi] = useState('')
  const [pesan, setPesan] = useState('')
  const [error, setError] = useState('')
  const [pernahGanti, setPernahGanti] = useState(() => sudahGantiPassword(user?.email))

  function simpan(e) {
    e.preventDefault()
    setError(''); setPesan('')
    const hasil = gantiPassword(user.email, lama, baru, konfirmasi)
    if (!hasil.ok) { setError(hasil.pesan); toastGagal(hasil.pesan); return }
    setPesan(hasil.pesan)
    toastSukses(hasil.pesan)
    setLama(''); setBaru(''); setKonfirmasi('')
    setPernahGanti(true)
  }

  function reset() {
    if (!window.confirm('Kembalikan password ke NIDN/NUPTK Anda?')) return
    resetPasswordKeNidn(user.email)
    setPernahGanti(false)
    setError('')
    setPesan('Password telah dikembalikan ke bawaan (NIDN/NUPTK).')
    toastSukses('Password telah dikembalikan ke bawaan (NIDN/NUPTK).')
  }

  return (
    <div className="card form-sempit">
      <h1>Update Password</h1>
      <p className="lead">
        Password bawaan akun Anda adalah <strong>NIDN/NUPTK</strong>.
        {pernahGanti
          ? ' Anda sudah pernah mengganti password, sehingga password baru Anda yang berlaku saat ini.'
          : ' Bila diganti, password baru berlaku untuk login berikutnya dan NIDN/NUPTK tidak lagi dipakai sampai password di-reset.'}
      </p>
      <form onSubmit={simpan}>
        <div className="field">
          <label htmlFor="pw-lama">Password Saat Ini</label>
          <input id="pw-lama" type="password" autoComplete="current-password" value={lama}
            onChange={(e) => setLama(e.target.value)} placeholder="NIDN/NUPTK atau password baru Anda saat ini" />
        </div>
        <div className="field">
          <label htmlFor="pw-baru">Password Baru (minimal 6 karakter)</label>
          <input id="pw-baru" type="password" autoComplete="new-password" value={baru}
            onChange={(e) => setBaru(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="pw-konfirmasi">Konfirmasi Password Baru</label>
          <input id="pw-konfirmasi" type="password" autoComplete="new-password" value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)} />
        </div>
        {error && <p className="error-text">{error}</p>}
        {pesan && <p className="info-box">{pesan}</p>}
        <div className="aksi-row">
          <button type="submit" className="btn primer">Simpan Password Baru</button>
          {pernahGanti && (
            <button type="button" className="btn sekunder" onClick={reset}>Reset ke NIDN/NUPTK</button>
          )}
        </div>
      </form>
    </div>
  )
}
