import { useState } from 'react'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { ambilMasterJurusanProdi, ubahNamaProdi } from '../services/masterService.js'

// Master > Prodi (Tim Publikasi Ilmiah): hanya mengubah nama program studi
// pada jurusannya masing-masing.
export default function MasterProdiPage() {
  const [data, setData] = useState(() => ambilMasterJurusanProdi())
  const [kunciEdit, setKunciEdit] = useState('')
  const [nama, setNama] = useState('')
  const [pesan, setPesan] = useState('')
  const [error, setError] = useState('')

  function simpan(jurusan, prodiLama) {
    const hasil = ubahNamaProdi(jurusan, prodiLama, nama)
    if (!hasil.ok) { setError(hasil.pesan); toastGagal(hasil.pesan); return }
    setData(ambilMasterJurusanProdi())
    setKunciEdit(''); setError('')
    setPesan('Nama program studi berhasil diubah menjadi "' + nama.trim() + '".')
    toastSukses('Nama program studi berhasil diubah menjadi "' + nama.trim() + '".')
  }

  return (
    <div className="card">
      <h1>Master - Program Studi</h1>
      <p className="lead">Daftar program studi per jurusan. Pada menu ini Admin hanya dapat mengubah nama program studi.</p>
      {pesan && <p className="info-box">{pesan}</p>}
      {error && <p className="error-text">{error}</p>}
      {data.map((j) => (
        <div key={j.jurusan} style={{ marginBottom: 18 }}>
          <h2 style={{ marginBottom: 8 }}>{j.jurusan}</h2>
          {j.prodi.map((p) => {
            const kunci = j.jurusan + '|' + p
            return (
              <div key={kunci} className="usulan-item">
                {kunciEdit === kunci ? (
                  <div className="verif-kontrol">
                    <input type="text" value={nama} onChange={(e) => setNama(e.target.value)} style={{ flex: 1, minWidth: 220 }} />
                    <button type="button" className="btn primer kecil" onClick={() => simpan(j.jurusan, p)}>Simpan Nama</button>
                    <button type="button" className="btn sekunder kecil" onClick={() => setKunciEdit('')}>Batal</button>
                  </div>
                ) : (
                  <div className="baris-master">
                    <h3 style={{ margin: 0 }}>{p}</h3>
                    <button type="button" className="btn sekunder kecil"
                      onClick={() => { setKunciEdit(kunci); setNama(p); setError('') }}>Ubah Nama</button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
