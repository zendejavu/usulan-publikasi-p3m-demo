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
// Daftar checklist menunggu diambil dari usulan ber-SK yang masuk
// Batch SK Sudah Terbit, dapat disaring per batch SK. Penandaan
// dapat dibatalkan bila keliru; keduanya tercatat pada riwayat.

const cocokCari = (u, kata) => {
  if (!kata) return true
  const teks = [u.nomor, u.nama, u.email, u.judul, u.kategori, u.sk?.nomor, u.sk?.batch]
    .filter(Boolean).join(' ').toLowerCase()
  return kata.toLowerCase().split(/\s+/).every((k) => teks.includes(k))
}
const kunciBatch = (u) => (u.sk?.batch || '') + '|' + (u.sk?.nomor || '')

export default function KeuanganPage({ usulan, user, onSegar }) {
  const [tab, setTab] = useState('menunggu')
  const [terpilih, setTerpilih] = useState({})
  const [tanggal, setTanggal] = useState(() => new Date().toISOString().slice(0, 10))
  const [cari, setCari] = useState('')
  const [batch, setBatch] = useState('semua')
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

  const daftarBatch = useMemo(() => {
    const peta = new Map()
    for (const u of [...menunggu, ...selesai]) {
      const k = kunciBatch(u)
      if (!peta.has(k)) peta.set(k, { kunci: k, batch: u.sk?.batch || '-', nomor: u.sk?.nomor || '-', menunggu: 0, selesai: 0 })
      if (u.keuangan) peta.get(k).selesai++
      else peta.get(k).menunggu++
    }
    return [...peta.values()].sort((a, b) => String(a.batch).localeCompare(String(b.batch), 'id'))
  }, [menunggu, selesai])

  const saring = (daftar) => daftar.filter((u) =>
    (batch === 'semua' || kunciBatch(u) === batch) && cocokCari(u, cari))
  const menungguTampil = saring(menunggu)
  const selesaiTampil = saring(selesai)
  const pgMenunggu = usePaginasi(menungguTampil, { awal: 10, kunciReset: cari + '|' + batch })
  const pgSelesai = usePaginasi(selesaiTampil, { awal: 10, kunciReset: cari + '|' + batch })

  const idsTerpilih = menungguTampil.filter((u) => terpilih[u.id]).map((u) => u.id)
  const totalMenunggu = menunggu.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
  const totalSelesai = selesai.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
  const totalTerpilih = menungguTampil
    .filter((u) => terpilih[u.id])
    .reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)

  function alihkan(u) { setTerpilih((t) => ({ ...t, [u.id]: !t[u.id] })) }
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
    } finally { setProses(false) }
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
    } finally { setProses(false) }
  }

  const kolomSk = (u) => (
    <>
      {u.sk?.nomor || '—'}
      <div className="usulan-meta">
        <span>{u.sk?.batch || ''}{u.sk?.tanggal ? ' · ' + formatTanggalId(u.sk.tanggal) : ''}</span>
      </div>
    </>
  )

  return (
    <div className="card">
      <h2>Proses Keuangan</h2>
      <p className="lead">
        Tahap akhir alur bantuan publikasi: usulan yang SK Direkturnya sudah terbit
        ditandai <strong>Sudah di Keuangan</strong> saat berkasnya masuk proses
        keuangan/pencairan, lengkap dengan tanggalnya. Daftar checklist diambil dari
        usulan yang masuk Batch SK Sudah Terbit dan dapat disaring per batch.
      </p>

      <div className="sk-batch-ringkas" aria-label="Ringkasan proses keuangan">
        <div className="kotak"><div className="angka">{menunggu.length} usulan</div><div className="label">Menunggu Proses Keuangan</div></div>
        <div className="kotak"><div className="angka">{formatRp(totalMenunggu)}</div><div className="label">Nilai Menunggu</div></div>
        <div className="kotak"><div className="angka">{selesai.length} usulan</div><div className="label">Sudah di Keuangan</div></div>
        <div className="kotak"><div className="angka">{formatRp(totalSelesai)}</div><div className="label">Nilai Sudah di Keuangan</div></div>
      </div>

      <div className="pa-tabs" role="tablist" aria-label="Proses Keuangan">
        {[['menunggu', 'Menunggu Proses Keuangan', menunggu.length],
          ['selesai', 'Sudah di Keuangan', selesai.length]].map(([id, label, jml]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            className={'pa-tab' + (tab === id ? ' aktif' : '')} onClick={() => setTab(id)}>
            {label}<span className="pa-tab-angka">{jml}</span>
          </button>
        ))}
      </div>

      <section className="hub-seksi" aria-label={tab === 'menunggu' ? 'Menunggu Proses Keuangan' : 'Sudah di Keuangan'}>
        <div className="sk-form" style={{ marginTop: 0 }}>
          <div className="field" style={{ gridColumn: 'span 2' }}>
            <label htmlFor="keu-cari">Pencarian</label>
            <input id="keu-cari" type="search" value={cari} onChange={(e) => setCari(e.target.value)}
              placeholder="Nomor registrasi, pengusul, judul, nomor/batch SK…" />
          </div>
          <div className="field">
            <label htmlFor="keu-batch">Filter Batch SK Terbit</label>
            <select id="keu-batch" value={batch} onChange={(e) => setBatch(e.target.value)}>
              <option value="semua">Semua Batch SK ({daftarBatch.length} batch)</option>
              {daftarBatch.map((b) => (
                <option key={b.kunci} value={b.kunci}>
                  {b.batch} — SK {b.nomor} (menunggu {b.menunggu} · selesai {b.selesai})
                </option>
              ))}
            </select>
          </div>
          {tab === 'menunggu' && (
            <div className="field">
              <label htmlFor="keu-tanggal">Tanggal Proses Keuangan</label>
              <input id="keu-tanggal" type="date" value={tanggal}
                onChange={(e) => setTanggal(e.target.value)} />
            </div>
          )}
        </div>
        {(cari || batch !== 'semua') && (
          <p className="petunjuk">
            Menampilkan {tab === 'menunggu' ? menungguTampil.length : selesaiTampil.length} usulan sesuai pencarian/filter.{' '}
            <button type="button" className="btn sekunder kecil"
              onClick={() => { setCari(''); setBatch('semua') }}>Atur Ulang Filter</button>
          </p>
        )}

        {tab === 'menunggu' && (menungguTampil.length === 0 ? (
          <Kosong ikon="keuangan"
            judul={menunggu.length === 0 ? 'Tidak ada yang menunggu proses keuangan' : 'Tidak ada usulan yang cocok'}
            deskripsi={menunggu.length === 0
              ? 'Usulan muncul di sini setelah SK Direkturnya diterbitkan pada Batch SK Sudah Terbit.'
              : 'Tidak ada usulan menunggu yang cocok dengan pencarian/filter batch saat ini.'} />
        ) : (
          <>
            <div className="tabel-wrap">
              <table className="tabel tabel-kartu">
                <thead>
                  <tr>
                    <th className="kolom-cek">
                      <input type="checkbox" aria-label="Pilih semua usulan tampil"
                        checked={menungguTampil.every((u) => terpilih[u.id])}
                        onChange={alihkanSemua} />
                    </th>
                    <th>No. Registrasi</th><th>Judul &amp; Pengusul</th><th>Kategori</th>
                    <th>SK Direktur (Batch Terbit)</th><th>Nominal</th>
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
                      <td data-label="SK Direktur">{kolomSk(u)}</td>
                      <td data-label="Nominal">{u.sk?.nominal ? formatRp(u.sk.nominal) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Paginasi pg={pgMenunggu} satuan="usulan" />
            <div className="sk-bar-bawah">
              <button type="button" className="btn primer" onClick={tandai}
                disabled={idsTerpilih.length === 0 || proses}>
                <Ikon nama="keuangan" /> {proses ? 'Menandai…' : 'Tandai Sudah di Keuangan (' + idsTerpilih.length + ')'}
              </button>
              <span className="petunjuk">
                {idsTerpilih.length > 0
                  ? 'Total terpilih ' + formatRp(totalTerpilih) + ', ditandai per ' + (tanggal ? formatTanggalId(tanggal) : '—') + '.'
                  : 'Centang usulan yang berkasnya sudah masuk proses keuangan — gunakan Filter Batch SK untuk memilih satu batch sekaligus.'}
              </span>
            </div>
          </>
        ))}

        {tab === 'selesai' && (selesaiTampil.length === 0 ? (
          <Kosong ikon="keuangan"
            judul={selesai.length === 0 ? 'Belum ada yang sudah di keuangan' : 'Tidak ada usulan yang cocok'}
            deskripsi={selesai.length === 0
              ? 'Usulan yang ditandai Sudah di Keuangan akan tampil di sini beserta tanggalnya.'
              : 'Tidak ada usulan selesai yang cocok dengan pencarian/filter batch saat ini.'} />
        ) : (
          <>
            <div className="tabel-wrap">
              <table className="tabel tabel-kartu">
                <thead>
                  <tr>
                    <th>No. Registrasi</th><th>Judul &amp; Pengusul</th><th>SK Direktur (Batch Terbit)</th>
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
                      <td data-label="SK Direktur">{kolomSk(u)}</td>
                      <td data-label="Nominal">{u.sk?.nominal ? formatRp(u.sk.nominal) : '—'}</td>
                      <td data-label="Tanggal Keuangan">
                        {u.keuangan?.waktu ? formatTanggalId(String(u.keuangan.waktu).slice(0, 10)) : '—'}
                        {u.keuangan?.oleh && (
                          <div className="usulan-meta"><span>dicatat {u.keuangan.oleh}</span></div>
                        )}
                      </td>
                      <td data-label="Aksi" className="tanpa-label">
                        {konfirmasiBatal === u.id ? (
                          <span className="aksi-row" style={{ gap: 6, flexWrap: 'wrap' }}>
                            <button type="button" className="btn bahaya kecil" disabled={proses}
                              onClick={() => batalkan(u)}>Yakin, batalkan</button>
                            <button type="button" className="btn sekunder kecil"
                              onClick={() => setKonfirmasiBatal(null)}>Tidak</button>
                          </span>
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
            <Paginasi pg={pgSelesai} satuan="usulan" />
          </>
        ))}
      </section>
    </div>
  )
}
