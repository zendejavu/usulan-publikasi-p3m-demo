import { useEffect, useMemo, useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import TimelineProses from '../components/TimelineProses.jsx'
import { FIELD_IDENTITAS, FIELD_PER_KATEGORI, KATEGORI } from '../data/skema.js'
import { statusInfo } from '../data/akses.js'
import { formatTanggalId } from '../utils/format.js'
import { formatRp } from './AdminUsulanPage.jsx'
import { ambilBerkas } from '../utils/berkasCache.js'
import { ambilBerkasRecord, daftarFieldTersimpan } from '../utils/berkasStore.js'
import { adalahTautanBukti, urlPratinjauDrive } from '../utils/buktiDukung.js'

// Halaman Detail Usulan (hanya-baca) — dibuka dari menu Usulan Saya
// untuk SEMUA status, termasuk "Menunggu Verifikasi" yang tidak dapat
// diedit. Menampilkan ringkasan + riwayat status, identitas pengusul,
// detail publikasi, dan bukti dukung yang dapat dilihat (pratinjau di
// halaman yang sama), dicetak, dan diunduh per dokumen.
//
// Isi berkas dibaca dari penyimpanan berkas peramban (IndexedDB,
// lihat utils/berkasStore.js) atau cache sesi. Usulan lama dan data
// contoh yang dibuat sebelum penyimpanan berkas ada hanya tercatat
// nama berkasnya — tombolnya nonaktif dengan penjelasan.

const tanpaPrefiks = (label) => String(label || '').replace(/^\[[^\]]+\]\s*/, '')
const LABEL_RIWAYAT = { disetujui: 'Disetujui Ketua P3M', sk: 'SK Direktur Diterbitkan' }
const labelStatus = (s) => LABEL_RIWAYAT[s] || statusInfo(s).label
const tanggalWaktu = (iso) => {
  const s = String(iso || '')
  return formatTanggalId(s.slice(0, 10)) + (s.length > 10 ? ' · ' + s.slice(11, 16).replace(':', '.') : '')
}

function cetakUrl(url) {
  const ifr = document.createElement('iframe')
  ifr.style.display = 'none'
  ifr.src = url
  ifr.onload = () => setTimeout(() => {
    try { ifr.contentWindow.focus(); ifr.contentWindow.print() } catch (e) { window.open(url, '_blank') }
  }, 300)
  document.body.appendChild(ifr)
  setTimeout(() => ifr.remove(), 60000)
}

export default function DetailUsulanPage({ rec, onKembali, onEdit }) {
  const data = rec.data || {}
  const infoKategori = KATEGORI.find((k) => k.id === rec.kategoriId) || KATEGORI.find((k) => k.id === data.kategoriId)
  const fieldsSemua = FIELD_PER_KATEGORI[rec.kategoriId || data.kategoriId] || []
  const fieldsDetail = fieldsSemua.filter((f) => f.type !== 'file')
  const fieldsBerkas = fieldsSemua.filter((f) => f.type === 'file')

  const [tersimpan, setTersimpan] = useState(() => new Set())
  const [lihat, setLihat] = useState('')
  const [filePanel, setFilePanel] = useState(null)
  const [muatPanel, setMuatPanel] = useState(false)

  useEffect(() => {
    let hidup = true
    daftarFieldTersimpan(rec.id).then((s) => { if (hidup) setTersimpan(s) })
    return () => { hidup = false }
  }, [rec.id])

  useEffect(() => {
    let hidup = true
    if (!lihat) { setFilePanel(null); return }
    setMuatPanel(true)
    ambilBerkasRecord(rec.id, lihat).then((f) => {
      if (hidup) { setFilePanel(f); setMuatPanel(false) }
    })
    return () => { hidup = false }
  }, [lihat, rec.id])

  const urlPanel = useMemo(() => (filePanel ? URL.createObjectURL(filePanel) : ''), [filePanel])
  useEffect(() => () => { if (urlPanel) URL.revokeObjectURL(urlPanel) }, [urlPanel])

  const tersedia = (namaField) => tersimpan.has(namaField) || !!ambilBerkas(namaField)
  const fieldLihat = fieldsBerkas.find((f) => f.name === lihat)

  async function cetakDokumen(namaField) {
    const blob = await ambilBerkasRecord(rec.id, namaField)
    if (!blob) return
    const u = URL.createObjectURL(blob)
    cetakUrl(u)
    setTimeout(() => URL.revokeObjectURL(u), 60000)
  }

  async function unduhDokumen(namaField) {
    const blob = await ambilBerkasRecord(rec.id, namaField)
    if (!blob) return
    const u = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = u; a.download = String(data[namaField] || namaField); a.click()
    setTimeout(() => URL.revokeObjectURL(u), 4000)
  }

  async function unduhPdf() {
    const [mSurat, mPdf] = await Promise.all([
      import('../data/suratPernyataan.js'),
      import('../utils/generateSuratPdf.js'),
    ])
    const surat = mSurat.bangunSurat(data)
    const { blob, namaFile } = mPdf.generateSuratPdf(surat, data.idDokumen || rec.id)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = namaFile; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
  }

  return (
    <div className="card">
      <div className="dt-kepala">
        <button type="button" className="btn sekunder kecil" onClick={onKembali}>← Kembali ke Daftar Usulan</button>
        <StatusBadge status={rec.status} disetujuiKetua={rec.disetujuiKetua} tanggalKetua={rec.tanggalKetua} />
      </div>
      <h1>Detail Usulan</h1>
      <p className="lead">
        Rincian lengkap usulan Anda beserta bukti dukungnya. Halaman ini hanya-baca —
        perubahan hanya dapat dilakukan selama usulan berstatus Draft atau Usulan Diperbaiki.
      </p>

      <TimelineProses record={rec} />

      <div className="fu-seksi">
        <h3 className="fu-seksi-judul"><span className="fu-seksi-no">1</span> Ringkasan Usulan</h3>
        <div className="pv-kv">
          <div className="pv-baris"><span className="pv-label">Judul</span><span className="pv-nilai">{rec.judul || '—'}</span></div>
          <div className="pv-baris"><span className="pv-label">No. Registrasi</span><span className="pv-nilai">{rec.nomor || '—'}</span></div>
          <div className="pv-baris"><span className="pv-label">Kategori Bantuan</span><span className="pv-nilai">{infoKategori?.label || rec.kategori || data.kategori || '—'}</span></div>
          <div className="pv-baris"><span className="pv-label">Status Terakhir</span><span className="pv-nilai">{labelStatus(rec.status)}{rec.disetujuiKetua ? ' — sudah disetujui Ketua P3M' : ''}</span></div>
          <div className="pv-baris"><span className="pv-label">ID Dokumen</span><span className="pv-nilai">{data.idDokumen || rec.id}</span></div>
          <div className="pv-baris"><span className="pv-label">Dibuat</span><span className="pv-nilai">{tanggalWaktu(rec.dibuat)}</span></div>
          <div className="pv-baris"><span className="pv-label">Terakhir Diubah</span><span className="pv-nilai">{tanggalWaktu(rec.diubah)}</span></div>
          {rec.sk && (
            <div className="pv-baris"><span className="pv-label">SK Direktur</span><span className="pv-nilai">
              No. {rec.sk.nomor || '-'} · {rec.sk.tanggal ? formatTanggalId(rec.sk.tanggal) : '-'} · {rec.sk.batch || '-'} · Nominal {formatRp(Number(rec.sk.nominal) || 0)}
            </span></div>
          )}
        </div>
        {rec.catatan && (
          <div className="catatan-box"><strong>Catatan P3M:</strong> {rec.catatan}</div>
        )}
      </div>

      <div className="fu-seksi">
        <h3 className="fu-seksi-judul"><span className="fu-seksi-no">2</span> Identitas Pengusul</h3>
        <div className="pv-kv">
          {FIELD_IDENTITAS.map((f) => (
            <div className="pv-baris" key={f.name}>
              <span className="pv-label">{f.label}</span>
              <span className="pv-nilai">{String(data[f.name] || '').trim() || '—'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="fu-seksi">
        <h3 className="fu-seksi-judul"><span className="fu-seksi-no">3</span> Detail ({infoKategori?.label || 'Kategori'})</h3>
        <div className="pv-kv">
          {fieldsDetail.map((f) => (
            <div className="pv-baris" key={f.name}>
              <span className="pv-label">{tanpaPrefiks(f.label)}</span>
              <span className="pv-nilai">{String(data[f.name] || '').trim() || '—'}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="fu-seksi">
        <h3 className="fu-seksi-judul"><span className="fu-seksi-no">4</span> Bukti Dukung ({infoKategori?.label || 'Kategori'})</h3>
        <p className="petunjuk">
          Dokumen berbentuk berkas dapat dilihat (pratinjau di halaman ini), dicetak, atau
          diunduh bila isinya tersimpan pada peramban ini. Dokumen berbentuk tautan dibuka
          melalui tombol Buka Tautan atau dipratinjau sematan bila penyedianya mengizinkan.
        </p>
        <ul className="pv-cek">
          {fieldsBerkas.map((f) => {
            const nama = String(data[f.name] || '').trim()
            const tautan = !!nama && adalahTautanBukti(nama, data[f.name + '_mode'])
            const ada = !!nama && tersedia(f.name)
            return (
              <li key={f.name} className={lihat === f.name ? 'aktif' : ''}>
                <span className={'pv-cek-ikon' + (nama ? ' isi' : '')} aria-hidden="true">{nama ? '✓' : '○'}</span>
                <span className="pv-cek-teks">
                  <strong>{tanpaPrefiks(f.label)}{tautan && <span className="pv-lencana">Tautan Bukti</span>}</strong>
                  <small>{nama || 'Tidak ada berkas terlampir'}{nama && !tautan && !ada ? ' — isi berkas tidak tersimpan di peramban ini' : ''}</small>
                </span>
                {tautan ? (
                  <span className="dt-aksi-dok">
                    <a className="btn sekunder kecil" href={nama} target="_blank" rel="noopener noreferrer">Buka Tautan ↗</a>
                    <button type="button" className="btn sekunder kecil"
                      onClick={() => setLihat(lihat === f.name ? '' : f.name)}>
                      {lihat === f.name ? 'Tutup' : 'Pratinjau'}
                    </button>
                  </span>
                ) : (
                  <span className="dt-aksi-dok">
                    <button type="button" className="btn sekunder kecil" disabled={!ada}
                      title={!ada ? 'Isi berkas tidak tersimpan di peramban ini' : ''}
                      onClick={() => setLihat(lihat === f.name ? '' : f.name)}>
                      {lihat === f.name ? 'Tutup' : 'Lihat'}
                    </button>
                    <button type="button" className="btn sekunder kecil" disabled={!ada}
                      title={!ada ? 'Isi berkas tidak tersimpan di peramban ini' : ''}
                      onClick={() => cetakDokumen(f.name)}>Cetak</button>
                    <button type="button" className="btn sekunder kecil" disabled={!ada}
                      title={!ada ? 'Isi berkas tidak tersimpan di peramban ini' : ''}
                      onClick={() => unduhDokumen(f.name)}>Unduh</button>
                  </span>
                )}
              </li>
            )
          })}
        </ul>
        {lihat && (
          <div className="pv-panel">
            <div className="pv-panel-head">
              <strong>Pratinjau: {fieldLihat ? tanpaPrefiks(fieldLihat.label) : lihat}</strong>
              <button type="button" className="btn sekunder kecil" onClick={() => setLihat('')}>Tutup</button>
            </div>
            {fieldLihat && adalahTautanBukti(data[lihat], data[lihat + '_mode']) ? (
              <div className="pv-link">
                <p className="petunjuk">Bukti dukung ini berbentuk tautan: <strong>{data[lihat]}</strong></p>
                <p><a className="btn primer kecil" href={data[lihat]} target="_blank" rel="noopener noreferrer">Buka Tautan ↗</a></p>
                {urlPratinjauDrive(data[lihat])
                  ? <iframe title={'Pratinjau tautan ' + (data[lihat] || '')} src={urlPratinjauDrive(data[lihat])} className="pv-frame" />
                  : <p className="petunjuk">Pratinjau sematan tidak tersedia untuk tautan ini — gunakan tombol Buka Tautan di atas.</p>}
              </div>
            ) : muatPanel ? (
              <p className="petunjuk">Memuat berkas…</p>
            ) : filePanel ? (
              filePanel.type === 'application/pdf'
                ? <iframe title={'Pratinjau ' + (data[lihat] || '')} src={urlPanel} className="pv-frame" />
                : filePanel.type.startsWith('image/')
                  ? <img src={urlPanel} alt={'Pratinjau ' + (data[lihat] || '')} className="pv-img" />
                  : <p className="petunjuk">Pratinjau tidak tersedia untuk jenis berkas ini. Gunakan tombol Cetak atau Unduh. Nama berkas: <strong>{data[lihat]}</strong></p>
            ) : (
              <p className="petunjuk">
                Isi berkas <strong>{data[lihat]}</strong> tidak tersimpan di peramban ini, sehingga tidak
                dapat dipratinjau. Nama berkas tercatat: <strong>{data[lihat]}</strong>
              </p>
            )}
          </div>
        )}
      </div>

      <div className="aksi-row">
        {rec.status === 'draft' && (
          <button type="button" className="btn primer kecil" onClick={() => onEdit(rec)}>Lanjutkan Draft</button>
        )}
        {rec.status === 'diperbaiki' && (
          <button type="button" className="btn primer kecil" onClick={() => onEdit(rec)}>Perbaiki &amp; Kirim Ulang</button>
        )}
        {rec.status !== 'draft' && (
          <button type="button" className="btn sekunder kecil" onClick={unduhPdf}>Unduh Surat Pernyataan (PDF)</button>
        )}
        <button type="button" className="btn sekunder kecil" onClick={onKembali}>Kembali</button>
      </div>
    </div>
  )
}
