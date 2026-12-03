import { useMemo, useState } from 'react'
import { JENIS_BANTUAN, ambilAnggaran, jenisBantuanDariUsulan, simpanAnggaran } from '../services/anggaranService.js'
import { formatRp } from './AdminUsulanPage.jsx'
import InputRupiah from '../components/InputRupiah.jsx'
import Ikon from '../components/Ikon.jsx'
import { toastSukses } from '../utils/toast.js'

// Menu Anggaran Publikasi (khusus Tim Publikasi Ilmiah): mengatur
// total anggaran yang tersedia untuk tiap jenis bantuan publikasi
// ilmiah sesuai ketentuan (8 jenis bantuan). Kolom Terpakai
// dihitung otomatis dari nominal SK Direktur yang telah
// diterbitkan pada aplikasi ini — setiap SK dipetakan ke jenis
// bantuannya dari data usulan (peringkat jurnal, tingkat seminar,
// akreditasi OJS, atau nama jurnal pengabdian) — sehingga sisa
// anggaran per jenis bantuan selalu terpantau.
export default function AnggaranPage({ usulan }) {
  const [nilai, setNilai] = useState(() => ambilAnggaran())
  const pakai = useMemo(() => {
    const p = {}
    for (const j of JENIS_BANTUAN) p[j.id] = { terpakai: 0, jumlahSk: 0 }
    const belum = { terpakai: 0, jumlahSk: 0 }
    let totalTerpakai = 0
    let totalSk = 0
    for (const u of usulan || []) {
      if (!u.sk) continue
      const nominal = Number(u.sk.nominal) || 0
      totalTerpakai += nominal
      totalSk += 1
      const jenisId = jenisBantuanDariUsulan(u)
      if (jenisId && p[jenisId]) {
        p[jenisId].terpakai += nominal
        p[jenisId].jumlahSk += 1
      } else {
        belum.terpakai += nominal
        belum.jumlahSk += 1
      }
    }
    return { perJenis: p, belum, totalTerpakai, totalSk }
  }, [usulan])
  const totalAnggaran = JENIS_BANTUAN.reduce((s, j) => s + (Number(nilai[j.id]) || 0), 0)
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
            {JENIS_BANTUAN.map((j) => {
              const total = Number(nilai[j.id]) || 0
              const sisa = total - pakai.perJenis[j.id].terpakai
              return (
                <tr key={j.id}>
                  <td data-label="Jenis Bantuan"><strong>{j.label}</strong></td>
                  <td data-label="Total Anggaran">
                    <InputRupiah className="rp-kontrol" value={total}
                      ariaLabel={'Total anggaran ' + j.label}
                      onChange={(n) => setNilai((v) => ({ ...v, [j.id]: n }))} />
                  </td>
                  <td data-label="Terpakai (SK Terbit)">{formatRp(pakai.perJenis[j.id].terpakai)}</td>
                  <td data-label="Sisa Anggaran">
                    {total === 0 ? 'Belum diatur'
                      : <span className={sisa < 0 ? 'rp-negatif' : ''}>{formatRp(sisa)}</span>}
                  </td>
                  <td data-label="Usulan Ber-SK">{pakai.perJenis[j.id].jumlahSk}</td>
                </tr>
              )
            })}
            <tr className="baris-total">
              <td data-label="Jenis Bantuan"><strong>Total Keseluruhan</strong></td>
              <td data-label="Total Anggaran"><strong>{formatRp(totalAnggaran)}</strong></td>
              <td data-label="Terpakai (SK Terbit)"><strong>{formatRp(pakai.totalTerpakai)}</strong></td>
              <td data-label="Sisa Anggaran"><strong>{formatRp(totalAnggaran - pakai.totalTerpakai)}</strong></td>
              <td data-label="Usulan Ber-SK"><strong>{pakai.totalSk}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      {pakai.belum.jumlahSk > 0 && (
        <p className="petunjuk">
          Catatan: {pakai.belum.jumlahSk} usulan ber-SK ({formatRp(pakai.belum.terpakai)}) belum
          terpetakan ke salah satu jenis bantuan karena data peringkat jurnalnya tidak
          terklasifikasi, sehingga hanya terhitung pada baris Total Keseluruhan.
        </p>
      )}
      <p className="petunjuk">
        Anggaran bersifat informasi pengelolaan bagi Tim Publikasi Ilmiah — pengisian atau
        perubahan total anggaran tidak mengunci penerbitan SK dan tidak mengubah SK yang
        sudah terbit.
      </p>
      <div className="aksi-row anggaran-bar-simpan">
        <button type="button" className="btn primer" onClick={simpan}><Ikon nama="simpan" /> Simpan Anggaran</button>
      </div>
    </section>
  )
}
