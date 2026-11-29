import { useState } from 'react'
import { toastSukses, toastGagal } from '../utils/toast.js'
import {
  ambilPengaturanSubmisi, simpanPengaturanSubmisi, statusJendelaSubmisi,
} from '../services/masterService.js'
import { formatTanggalId } from '../utils/format.js'

// Atur Waktu Submisi (Tim Publikasi Ilmiah): membatasi periode pengusul dapat
// mengirim (submit) usulan. Di luar periode, tombol Kirim Usulan pada
// form pengusul dinonaktifkan - draft tetap dapat disimpan.
export default function AturWaktuPage() {
  const [form, setForm] = useState(() => {
    const p = ambilPengaturanSubmisi()
    return { aktif: p?.aktif ?? false, mulai: p?.mulai || '', selesai: p?.selesai || '', keterangan: p?.keterangan || '' }
  })
  const [pesan, setPesan] = useState('')
  const [error, setError] = useState('')
  const status = statusJendelaSubmisi(form)
  const ubah = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  function simpan(e) {
    e.preventDefault()
    setError(''); setPesan('')
    if (form.aktif && form.mulai && form.selesai && form.selesai < form.mulai) {
      setError('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.')
      toastGagal('Tanggal selesai tidak boleh lebih awal dari tanggal mulai.')
      return
    }
    simpanPengaturanSubmisi(form)
    setPesan('Pengaturan waktu submisi berhasil disimpan.')
    toastSukses('Pengaturan waktu submisi berhasil disimpan.')
  }

  return (
    <div className="card form-sempit">
      <h1>Atur Waktu Submisi</h1>
      <p className="lead">
        Batasi waktu pengusul (hak akses Pengusul) untuk melakukan submit usulan. Saat waktu submisi
        habis atau belum dibuka, pengusul tidak dapat menekan tombol Kirim Usulan - namun draft
        tetap dapat disimpan dan dilanjutkan setelah periode dibuka.
      </p>
      <form onSubmit={simpan}>
        <label className="pernyataan">
          <input type="checkbox" checked={form.aktif} onChange={(e) => ubah('aktif', e.target.checked)} />
          <span>Aktifkan batas waktu submisi</span>
        </label>
        <div className="field">
          <label htmlFor="w-mulai">Tanggal Mulai Submisi</label>
          <input id="w-mulai" type="date" value={form.mulai} disabled={!form.aktif}
            onChange={(e) => ubah('mulai', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="w-selesai">Tanggal Terakhir Submisi</label>
          <input id="w-selesai" type="date" value={form.selesai} disabled={!form.aktif}
            onChange={(e) => ubah('selesai', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="w-ket">Keterangan (opsional, tampil untuk pengusul)</label>
          <input id="w-ket" type="text" value={form.keterangan}
            onChange={(e) => ubah('keterangan', e.target.value)}
            placeholder="Contoh: Batch terakhir Tahun Anggaran 2026" />
        </div>
        {error && <p className="error-text">{error}</p>}
        {pesan && <p className="info-box">{pesan}</p>}
        <button type="submit" className="btn primer">Simpan Pengaturan</button>
      </form>
      <div className="catatan-box" style={{ marginTop: 18 }}>
        <strong>Keadaan saat ini:</strong> {status.pesan}
        {form.aktif && form.mulai && <> Periode: {formatTanggalId(form.mulai)} s.d. {form.selesai ? formatTanggalId(form.selesai) : '...'}</>}
      </div>
    </div>
  )
}
