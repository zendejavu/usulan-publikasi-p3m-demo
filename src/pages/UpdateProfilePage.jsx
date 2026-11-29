import { useMemo, useState } from 'react'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { perbaruiProfil } from '../services/authService.js'
import { ambilMasterJurusanProdi, prodiDariMaster } from '../services/masterService.js'
import { normalisasiNomorWa } from '../utils/whatsapp.js'
import { PERAN_LABEL } from '../data/akses.js'

// Halaman Update Profile (dari Dropdown Menu pada Top Bar).
// Jurusan dan Program Studi berupa input select sesuai daftar resmi
// POLNES pada polnes.ac.id (10 jurusan, 28 program studi); pilihan
// Prodi menyesuaikan Jurusan yang dipilih. Nomor Telepon/HP berupa
// input number dan dipakai untuk notifikasi WhatsApp (wa.me/+62)
// setiap hasil verifikasi Tim Publikasi Ilmiah.
export default function UpdateProfilePage({ user, onSimpan }) {
  // Daftar jurusan/prodi dibaca dari data master (dapat diubah Admin
  // melalui menu Master) agar selalu mengikuti perubahan nama terbaru.
  const [master] = useState(() => ambilMasterJurusanProdi())
  const DAFTAR_JURUSAN = master.map((j) => j.jurusan)
  const samakanProdi = (jurusan, nilai) => {
    if (!nilai) return ''
    const daftar = prodiDariMaster(master, jurusan)
    if (daftar.includes(nilai)) return nilai
    return daftar.find((p) => p.endsWith(nilai)) || nilai
  }
  const [form, setForm] = useState(() => {
    const jurusan = user?.jurusan || ''
    return {
      nama: user?.nama || '',
      nip: user?.nip || '',
      jurusan,
      programStudi: samakanProdi(jurusan, user?.programStudi || ''),
      nomorHp: user?.nomorHp || '',
    }
  })
  const [pesan, setPesan] = useState('')
  const [error, setError] = useState('')
  const ubah = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const daftarProdi = useMemo(() => prodiDariMaster(master, form.jurusan), [master, form.jurusan])
  // Nilai lama yang tidak ada pada daftar resmi tetap ditampilkan agar tidak hilang.
  const opsiJurusan = DAFTAR_JURUSAN.includes(form.jurusan) || !form.jurusan
    ? DAFTAR_JURUSAN : [form.jurusan, ...DAFTAR_JURUSAN]
  const opsiProdi = daftarProdi.includes(form.programStudi) || !form.programStudi
    ? daftarProdi : [form.programStudi, ...daftarProdi]
  const waTujuan = normalisasiNomorWa(form.nomorHp)

  function gantiJurusan(v) {
    setForm((f) => ({ ...f, jurusan: v, programStudi: '' }))
  }

  function simpan(e) {
    e.preventDefault()
    setError(''); setPesan('')
    if (!form.nama.trim()) { setError('Nama lengkap wajib diisi.'); toastGagal('Nama lengkap wajib diisi.'); return }
    if (form.nomorHp && !/^\d{9,15}$/.test(String(form.nomorHp).replace(/\D/g, ''))) {
      setError('Nomor Telepon / HP tidak valid. Isi dengan angka, contoh: 081234567890.')
      toastGagal('Nomor Telepon / HP tidak valid. Isi dengan angka, contoh: 081234567890.')
      return
    }
    const terbaru = perbaruiProfil(user.email, form)
    if (terbaru) {
      onSimpan && onSimpan(terbaru)
      setPesan('Profile berhasil diperbarui.')
      toastSukses('Profile berhasil diperbarui.')
    } else {
      setError('Profile gagal diperbarui.')
      toastGagal('Profile gagal diperbarui.')
    }
  }

  return (
    <div className="card form-sempit">
      <h1>Update Profile</h1>
      <p className="lead">Perbarui data profile Anda. Perubahan tersimpan pada perangkat ini dan langsung dipakai untuk mengisi identitas form usulan.</p>
      <form onSubmit={simpan}>
        <div className="field">
          <label htmlFor="pf-nama">Nama Lengkap (dengan gelar)</label>
          <input id="pf-nama" type="text" value={form.nama} onChange={(e) => ubah('nama', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="pf-email">Email (Username - tidak dapat diubah)</label>
          <input id="pf-email" type="text" value={user?.email || ''} disabled />
        </div>
        <div className="field">
          <label htmlFor="pf-nidn">NIDN (tidak dapat diubah)</label>
          <input id="pf-nidn" type="text" value={user?.nidn || ''} disabled />
        </div>
        <div className="field">
          <label htmlFor="pf-peran">Peran / Hak Akses (ditetapkan Tim Publikasi Ilmiah)</label>
          <input id="pf-peran" type="text" value={PERAN_LABEL[user?.peran || 'pengusul']} disabled />
        </div>
        <div className="field">
          <label htmlFor="pf-sinta">ID Author SINTA (dari data SINTA)</label>
          <input id="pf-sinta" type="text" value={user?.sintaId || '—'} disabled />
        </div>
        <div className="field">
          <label htmlFor="pf-nip">NIP</label>
          <input id="pf-nip" type="text" value={form.nip} onChange={(e) => ubah('nip', e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="pf-jurusan">Jurusan</label>
          <select id="pf-jurusan" value={form.jurusan} onChange={(e) => gantiJurusan(e.target.value)}>
            <option value="">-- Pilih Jurusan --</option>
            {opsiJurusan.map((j) => <option key={j} value={j}>{j}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="pf-prodi">Program Studi</label>
          <select id="pf-prodi" value={form.programStudi} disabled={!form.jurusan}
            onChange={(e) => ubah('programStudi', e.target.value)}>
            <option value="">{form.jurusan ? '-- Pilih Program Studi --' : 'Pilih jurusan terlebih dahulu'}</option>
            {opsiProdi.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="pf-hp">Nomor Telepon / HP (WhatsApp)</label>
          <input id="pf-hp" type="number" inputMode="numeric" value={form.nomorHp}
            onChange={(e) => ubah('nomorHp', e.target.value)} placeholder="081234567890" />
          <small className="bantuan-field">
            Nomor ini menerima notifikasi WhatsApp setiap hasil verifikasi Tim Publikasi Ilmiah,
            sebagai bukti transparansi proses usulan Anda.
            {waTujuan && <> Tujuan notifikasi: <strong>wa.me/{waTujuan}</strong></>}
          </small>
        </div>
        {error && <p className="error-text">{error}</p>}
        {pesan && <p className="info-box">{pesan}</p>}
        <button type="submit" className="btn primer">Simpan Profile</button>
      </form>
    </div>
  )
}
