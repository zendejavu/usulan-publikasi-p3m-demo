import { useMemo, useState } from 'react'
import { KATEGORI } from '../data/skema.js'
import { ambilAnggaran, simpanAnggaran } from '../services/anggaranService.js'
import { formatRp } from './AdminUsulanPage.jsx'
import InputRupiah from '../components/InputRupiah.jsx'
import { toastSukses } from '../utils/toast.js'

// Menu Anggaran Publikasi (khusus Tim Publikasi Ilmiah): mengatur
// total anggaran yang tersedia untuk tiap jenis bantuan publikasi
// ilmiah. Kolom Terpakai dihitung otomatis dari nominal SK Direktur
// yang telah diterbitkan pada aplikasi ini, sehingga sisa anggaran
// per jenis bantuan selalu terpantau.
export default function AnggaranPage({ usulan }) {
  const [nilai, setNilai] = useState(() => ambilAnggaran())
  const pakai = useMemo(() => {
    const p = {}
    for (const k of KATEGORI) p[k.id] = { terpakai: 0, jumlahSk: 0 }
    for (const u of usulan || []) {
      if (u.sk && p[u.kategoriId]) {
        p[u.kategoriId].terpakai += Number(u.sk.nominal) || 0
        p[u.kategoriId].jumlahSk += 1
      }
    }
    return p
  }, [usulan])
  const totalAnggaran = KATEGORI.reduce((s, k) => s + (Number(nilai[k.id]) || 0), 0)
  const totalPakai = KATEGORI.reduce((s, k) => s + pakai[k.id].terpakai, 0)
  const totalSk = KATEGORI.reduce((s, k) => s + pakai[k.id].jumlahSk, 0)
  const simpan = () => {
    simpanAnggaran(nilai)
    toastSukses('Total anggaran publikasi berhasil disimpan.')
  }
  return (
    <section>
      <h1>Anggaran Publikasi</h1>
      <p className="lead">
        Atur total anggaran yang tersedia untuk tiap jenis bantuan publikasi ilmiah.
        Kolom Terpakai dihitung otomatis dari nominal SK Direktur yang telah diterbitkan
        pada aplikasi ini.
      </p>
      <div className="tabel-wrap">
        <table className="tabel tabel-kartu">
          <thead>
            <tr>
              <th>Jenis Bantuan</th><th>Total Anggaran</th><th>Terpakai (SK Terbit)</th>
              <th>Sisa Anggaran</th><th>Usulan Ber-SK</th>
            </tr>
          </thead>
          <tbody>
            {KATEGORI.map((k) => {
              const total = Number(nilai[k.id]) || 0
              const sisa = total - pakai[k.id].terpakai
              return (
                <tr key={k.id}>
                  <td data-label="Jenis Bantuan"><strong>{k.label}</strong></td>
                  <td data-label="Total Anggaran">
                    <InputRupiah className="rp-kontrol" value={total}
                      ariaLabel={'Total anggaran ' + k.label}
                      onChange={(n) => setNilai((v) => ({ ...v, [k.id]: n }))} />
                  </td>
                  <td data-label="Terpakai (SK Terbit)">{formatRp(pakai[k.id].terpakai)}</td>
                  <td data-label="Sisa Anggaran">
                    {total === 0 ? 'Belum diatur'
                      : <span className={sisa < 0 ? 'rp-negatif' : ''}>{formatRp(sisa)}</span>}
                  </td>
                  <td data-label="Usulan Ber-SK">{pakai[k.id].jumlahSk}</td>
                </tr>
              )
            })}
            <tr className="baris-total">
              <td data-label="Jenis Bantuan"><strong>Total Keseluruhan</strong></td>
              <td data-label="Total Anggaran"><strong>{formatRp(totalAnggaran)}</strong></td>
              <td data-label="Terpakai (SK Terbit)"><strong>{formatRp(totalPakai)}</strong></td>
              <td data-label="Sisa Anggaran"><strong>{formatRp(totalAnggaran - totalPakai)}</strong></td>
              <td data-label="Usulan Ber-SK"><strong>{totalSk}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="petunjuk">
        Anggaran bersifat informasi pengelolaan bagi Tim Publikasi Ilmiah — pengisian atau
        perubahan total anggaran tidak mengunci penerbitan SK dan tidak mengubah SK yang
        sudah terbit.
      </p>
      <div className="aksi-row">
        <button type="button" className="btn primer" onClick={simpan}>Simpan Anggaran</button>
      </div>
    </section>
  )
}
