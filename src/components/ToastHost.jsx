import { useEffect, useState } from 'react'
import { EVENT_TOAST } from '../utils/toast.js'
import { apakahModeLansia } from '../utils/lansia.js'

// Wadah toast notifikasi: menumpuk di KANAN ATAS layar, hilang otomatis
// setelah 4,5 detik atau saat tombol tutup ditekan. Dipasang sekali di
// App agar tampil di semua halaman, termasuk halaman login.
const DURASI_MS = 4500
const DURASI_SUKSES_LANSIA = 10000 // mode lansia: berhasil tampil 10 detik;
// toast GAGAL pada mode lansia tidak hilang otomatis (wajib ditutup manual)
function durasiUntuk(t) {
  if (!apakahModeLansia()) return DURASI_MS
  return t.jenis === 'gagal' ? 0 : DURASI_SUKSES_LANSIA
}

export default function ToastHost() {
  const [daftar, setDaftar] = useState([])

  useEffect(() => {
    const timer = new Map()
    function terima(e) {
      const t = e.detail
      if (!t || !t.pesan) return
      setDaftar((d) => [...d.slice(-3), t]) // maksimal 4 toast bertumpuk
      const durasi = durasiUntuk(t)
      if (durasi > 0) {
        timer.set(t.id, setTimeout(() => {
          setDaftar((d) => d.filter((x) => x.id !== t.id))
          timer.delete(t.id)
        }, durasi))
      }
    }
    window.addEventListener(EVENT_TOAST, terima)
    return () => {
      window.removeEventListener(EVENT_TOAST, terima)
      timer.forEach((t) => clearTimeout(t))
    }
  }, [])

  function tutup(id) {
    setDaftar((d) => d.filter((x) => x.id !== id))
  }

  if (daftar.length === 0) return null
  return (
    <div className="toast-wrap" aria-live="polite">
      {daftar.map((t) => (
        <div key={t.id} className={'toast ' + t.jenis} role={t.jenis === 'gagal' ? 'alert' : 'status'}>
          <span className="toast-ikon" aria-hidden="true">{t.jenis === 'gagal' ? '!' : '✓'}</span>
          <span className="toast-teks">
            <strong>{t.jenis === 'gagal' ? 'Gagal' : 'Berhasil'}</strong>
            {t.pesan}
          </span>
          <button type="button" className="toast-tutup" aria-label="Tutup notifikasi" onClick={() => tutup(t.id)}>×</button>
        </div>
      ))}
    </div>
  )
}
