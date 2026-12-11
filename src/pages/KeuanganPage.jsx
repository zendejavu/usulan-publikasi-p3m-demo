import { useMemo, useState } from 'react'
import { formatTanggalId } from '../utils/format.js'
import { tandaiKeuangan, batalkanKeuangan } from '../services/usulanService.js'
import { formatRp } from './AdminUsulanPage.jsx'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import Ikon from '../components/Ikon.jsx'
import Kosong from '../components/Kosong.jsx'

// Menu Proses Keuangan (Tim Publikasi Ilmiah): tahap akhir alur
// bantuan — menandai usulan yang sudah ber-SK Direktur sebagai
// "Sudah di Keuangan / Pencairan", lengkap dengan tanggalnya.
// Penandaan dapat dibatalkan bila keliru; keduanya tercatat pada
// riwayat usulan.

const cocokCari = (u, kata) => {
  if (!kata) return true
  const teks = [u.nomor, u.nama, u.email, u.judul, u.kategori, u.sk?.nomor, u.sk?.batch]
    .filter(Boolean).join(' ').toLowerCase()
  return kata.toLowerCase().split(/\s+/).every((k) => teks.includes(k))
}

export default function KeuanganPage({ usulan, user, onSegar }) {
  const [terpilih, setTerpilih] = useState({})
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10))
  const [cari, setCari] = useState('')
  const [proses, setProses] = useState(false)
  const [konfirmasiBatal, setKonfirmasiBatal] = useState(null)

  const menunggu = useMemo(
    () => usulan.filter((u) => u.status === 'diterima' && u.sk && !u.keuangan)
      .slice().sort((a, b) => String(a.sk.tanggal || '').localeCompare(String(b.sk.tanggal || ''))),
    [usulan])
  const selesai = useMemo(
    () => usulan.filter((u) => u.keuangan)
      .slice().sort((a, b) => String(b.keuangan.waktu || '').localeCompare(String(a.keuangan.waktu || ''))),
    [usulan])

  const menungguTampil = menunggu.filter((u) => cocokCari(u, cari))
  const selesaiTampil = selesai.filter((u) => cocokCari(u, cari))
  const pgMenunggu = usePaginasi(menungguTampil, { awal: 10, kunciReset: cari })
  const pgSelesai = usePaginasi(selesaiTampil, { awal: 10, kunciReset: cari })

  const idsTerpilih = menungguTampil.filter((u) => terpilih[u.id]).map((u) => u.id)
  const totalMenunggu = menunggu.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
  const totalSelesai = selesai.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
  const totalTerpilih = menungguTampil
    .filter((u) => terpilih[u.id])
    .reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)

  function alihkan(u) {
    setTerpilih((t) => ({ ...t, [u.id]: !t[u.id] }))
  }
  function alihkanSemua() {
    const semuaTerpilih = menungguTampil.length > 0 && menungguTampil.every((u) => terpilih[u.id])
    setTerpilih((t) => {
      const baru = { ...t }
      for (const u of menungguTampil) baru[u.id] = !semuaTerpilih
      return baru
    })
  }

  async function tandai() {
    if (!idsTerpilih.length || proses) return
    if (!tanggal) { toastGagal('Tanggal proses keuangan wajib diisi.'); return }
    setProses(true)
    try {
      const n = await tandaiKeuangan(idsTerpilih, tanggal, user?.nama)
      setTerpilih({})
      toastSukses(n + ' usulan ditandai Sudah di Keuangan per ' + formatTanggalId(tanggal) + '.')
      onSegar && onSegar()
    } catch (e) {
      toastGagal('Gagal menandai keuangan: ' + (e?.message || 'terjadi kesalahan.'))
    } finally {
      setProses(false)
    }
  }

  async function batalkan(u) {
    if (proses) return
    setProses(true)
    try {
      await batalkanKeuangan(u.id, user?.nama)
      setKonfirmasiBatal(null)
      toastSukses('Tanda Sudah di Keuangan untuk ' + u.nomor + ' dibatalkan.')
      onSegar && onSegar()
    } catch (e) {
      toastGagal('Gagal membatalkan tanda: ' + (e?.message || 'terjadi kesalahan.'))
    } finally {
      setProses(false)
    }
  }

  return (
    <div className="card">
      <h2>Proses Keuangan</h2>
      <p className="lead">
        Tahap akhir alur bantuan publikasi: usulan yang SK Direkturnya sudah terbit
        ditandai <strong>Sudah di Keuangan</strong> saat berkasnya masuk proses
        keuangan/pencairan, lengkap dengan tanggalnya. Penandaan tercatat pada
        riwayat usulan dan dapat dibatalkan bila keliru.
      </p>
      <div className="usulan-meta" style={{ marginBottom: 12 }}>
        <span className="pa-pill pa-amber">Menunggu: {menunggu.length} usulan · {formatRp(totalMenunggu)}</span>
        <span className="pa-pill pa-hijau">Sudah di Keuangan: {selesai.length} usulan · {formatRp(totalSelesai)}</span>
      </div>

      <div className="rekap-filter" style={{ marginBottom: 4 }}>
        <div className="field" style={{ flex: '1 1 260px' }}>
          <label htmlFor="keu-cari">Cari (nomor, pengusul, judul, nomor/batch SK)</label>
          <input id="keu-cari" type="search" value={cari} onChange={(e) => setCari(e.target.value)}
            placeholder="Ketik kata kunci…" />
        </div>
        <div className="field">
          <label htmlFor="keu-tanggal">Tanggal Proses Keuangan</label>
          <input id="keu-tanggal" type="date" value={tanggal}
            onChange={(e) => setTanggal(e.target.value)} />
        </div>
      </div>

      <h3 style={{ marginTop: 18 }}>Menunggu Proses Keuangan ({menungguTampil.length})</h3>
      {menungguTampil.length === 0 ? (
        <Kosong deskripsi={menunggu.length === 0
          ? 'Tidak ada usulan ber-SK yang menunggu proses keuangan. Usulan muncul di sini setelah SK Direkturnya diterbitkan.'
          : 'Tidak ada usulan menunggu yang cocok dengan pencarian.'} />
      ) : (
        <>
          <div className="tabel-wrap">
            <table className="tabel tabel-kartu">
              <thead>
                <tr>
                  <th className="kolom-cek">
                    <input type="checkbox" aria-label="Pilih semua"
                      checked={menungguTampil.every((u) => terpilih[u.id])}
                      onChange={alihkanSemua} />
                  </th>
                  <th>No. Registrasi</th><th>Judul &amp; Pengusul</th><th>Kategori</th>
                  <th>SK Direktur</th><th>Nominal</th>
                </tr>
              </thead>
              <tbody>
                {pgMenunggu.potong.map((u) => (
                  <tr key={u.id} className={terpilih[u.id] ? 'terpilih' : undefined}>
                    <td data-label="Pilih" className="kolom-cek">
                      <input type="checkbox" checked={!!terpilih[u.id]} onChange={() => alihkan(u)}
                        aria-label={'Pilih ' + u.nomor} />
                    </td>
                    <td data-label="No. Registrasi"><span className="nowrap">{u.nomor}</span></td>
                    <td data-label="Judul & Pengusul">
                      <strong>{u.judul}</strong>
                      <div className="usulan-meta"><span>{u.nama}</span></div>
                    </td>
                    <td data-label="Kategori">{u.kategori || '—'}</td>
                    <td data-label="SK Direktur">
                      {u.sk?.nomor || '—'}
                      <div className="usulan-meta">
                        <span>{u.sk?.batch || ''}{u.sk?.tanggal ? ' · ' + formatTanggalId(u.sk.tanggal) : ''}</span>
                      </div>
                    </td>
                    <td data-label="Nominal">{u.sk?.nominal ? formatRp(u.sk.nominal) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginasi pg={pgMenunggu} />
          <div className="sk-bar-bawah">
            <button type="button" className="btn primer" onClick={tandai}
              disabled={idsTerpilih.length === 0 || proses}>
              <Ikon nama="keuangan" /> Tandai Sudah di Keuangan ({idsTerpilih.length})
            </button>
            <span className="petunjuk">
              {idsTerpilih.length > 0
                ? 'Total terpilih ' + formatRp(totalTerpilih) + ', ditandai per ' + (tanggal ? formatTanggalId(tanggal) : '—') + '.'
                : 'Centang usulan yang berkasnya sudah masuk proses keuangan.'}
            </span>
          </div>
        </>
      )}

      <h3 style={{ marginTop: 26 }}>Sudah di Keuangan ({selesaiTampil.length})</h3>
      {selesaiTampil.length === 0 ? (
        <Kosong deskripsi={selesai.length === 0
          ? 'Belum ada usulan yang ditandai Sudah di Keuangan.'
          : 'Tidak ada usulan selesai yang cocok dengan pencarian.'} />
      ) : (
        <>
          <div className="tabel-wrap">
            <table className="tabel tabel-kartu">
              <thead>
                <tr>
                  <th>No. Registrasi</th><th>Judul &amp; Pengusul</th><th>SK Direktur</th>
                  <th>Nominal</th><th>Tanggal Keuangan</th><th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {pgSelesai.potong.map((u) => (
                  <tr key={u.id}>
                    <td data-label="No. Registrasi"><span className="nowrap">{u.nomor}</span></td>
                    <td data-label="Judul & Pengusul">
                      <strong>{u.judul}</strong>
                      <div className="usulan-meta"><span>{u.nama}</span></div>
                    </td>
                    <td data-label="SK Direktur">{u.sk?.nomor || '—'}</td>
                    <td data-label="Nominal">{u.sk?.nominal ? formatRp(u.sk.nominal) : '—'}</td>
                    <td data-label="Tanggal Keuangan">
                      {u.keuangan?.waktu ? formatTanggalId(String(u.keuangan.waktu).slice(0, 10)) : '—'}
                      {u.keuangan?.oleh && (
                        <div className="usulan-meta"><span>dicatat {u.keuangan.oleh}</span></div>
                      )}
                    </td>
                    <td data-label="Aksi" className="tanpa-label">
                      {konfirmasiBatal === u.id ? (
                        <>
                          <button type="button" className="btn bahaya kecil" disabled={proses}
                            onClick={() => batalkan(u)}>Yakin, batalkan</button>{' '}
                          <button type="button" className="btn sekunder kecil"
                            onClick={() => setKonfirmasiBatal(null)}>Tidak</button>
                        </>
                      ) : (
                        <button type="button" className="btn sekunder kecil"
                          onClick={() => setKonfirmasiBatal(u.id)}>Batalkan Tanda</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Paginasi pg={pgSelesai} />
        </>
      )}
    </div>
  )
}
