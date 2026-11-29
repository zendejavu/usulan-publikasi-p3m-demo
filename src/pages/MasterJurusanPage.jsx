import { useState } from 'react'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { ambilMasterJurusanProdi, ubahNamaJurusan } from '../services/masterService.js'

// Master > Jurusan (Tim Publikasi Ilmiah): hanya mengubah nama jurusan.
// Perubahan langsung berlaku pada select Jurusan di Update Profile
// dan Master Users.
export default function MasterJurusanPage() {
  const [data, setData] = useState(() => ambilMasterJurusanProdi())
  const [editIdx, setEditIdx] = useState(-1)
  const [nama, setNama] = useState('')
  const [pesan, setPesan] = useState('')
  const [error, setError] = useState('')

  function simpan(jurusanLama) {
    const hasil = ubahNamaJurusan(jurusanLama, nama)
    if (!hasil.ok) { setError(hasil.pesan); toastGagal(hasil.pesan); return }
    setData(ambilMasterJurusanProdi())
    setEditIdx(-1); setError('')
    setPesan('Nama jurusan berhasil diubah menjadi "' + nama.trim() + '".')
    toastSukses('Nama jurusan berhasil diubah menjadi "' + nama.trim() + '".')
  }

  return (
    <div className="card">
      <h1>Master - Jurusan</h1>
      <p className="lead">Daftar jurusan Politeknik Negeri Samarinda. Pada menu ini Admin hanya dapat mengubah nama jurusan.</p>
      {pesan && <p className="info-box">{pesan}</p>}
      {error && <p className="error-text">{error}</p>}
      {data.map((j, i) => (
        <div key={j.jurusan} className="usulan-item">
          {editIdx === i ? (
            <div className="verif-kontrol">
              <input type="text" value={nama} onChange={(e) => setNama(e.target.value)} style={{ flex: 1, minWidth: 220 }} />
              <button type="button" className="btn primer kecil" onClick={() => simpan(j.jurusan)}>Simpan Nama</button>
              <button type="button" className="btn sekunder kecil" onClick={() => setEditIdx(-1)}>Batal</button>
            </div>
          ) : (
            <div className="baris-master">
              <div>
                <h3>{j.jurusan}</h3>
                <div className="usulan-meta"><span>{j.prodi.length} program studi</span></div>
              </div>
              <button type="button" className="btn sekunder kecil"
                onClick={() => { setEditIdx(i); setNama(j.jurusan); setError('') }}>Ubah Nama</button>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
