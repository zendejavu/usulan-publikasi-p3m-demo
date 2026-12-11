import { useEffect, useMemo, useRef, useState } from 'react'
import { FIELD_IDENTITAS, FIELD_PER_KATEGORI, FIELD_UMUM } from '../data/skema.js'
import { ubahStatusUsulan, setujuiUsulanKetua, tolakUsulanKetua, tandaiDiperiksa } from '../services/usulanService.js'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { formatTanggalId } from '../utils/format.js'
import { PillStatus } from './AdminUsulanPage.jsx'
import { ambilBerkasRecord } from '../utils/berkasStore.js'
import { adalahTautanBukti, urlPratinjauDrive } from '../utils/buktiDukung.js'
import { cariKemungkinanDuplikat, LABEL_TINGKAT_DUPLIKAT } from '../utils/duplikat.js'
import { statusInfo } from '../data/akses.js'

// =============================================================
// PORTAL ADMIN — Halaman 2: Workspace Verifikasi Split-Screen
// Kiri 45% : checklist verifikasi, metadata terstruktur key-value,
//            riwayat audit, dan footer keputusan yang lengket.
// Kanan 55%: penampil dokumen bertab per berkas lampiran.
// Lebar panel dapat digeser (32%-68%). Navigasi antrean berurutan
// (Sebelumnya / Berikutnya) dan keputusan Setujui otomatis lanjut
// ke antrean berikutnya. Panel kanan menampilkan isi berkas dari
// penyimpanan peramban (berkasStore) bila berkas diunggah pada
// peramban yang sama, dan menampilkan tautan bukti (tombol buka +
// pratinjau sematan Drive) bila pengusul memilih mode tautan.
// =============================================================

const CHIP_CATATAN = [
  'Lampiran LoA tidak terbaca', 'Link DOI tidak valid',
  'Urutan penulis tidak sesuai naskah', 'Bukti indeksasi belum terlampir',
  'Surat permohonan belum ditandatangani',
  'Tautan bukti dukung tidak dapat diakses / masih terkunci',
]
const CEK_DASAR = [
  'Kesesuaian nama penulis & afiliasi pada naskah',
  'Kesesuaian data isian dengan dokumen lampiran',
  'Kelengkapan berkas wajib (Ketentuan No. 16)',
]
const CEK_PER_KATEGORI = {
  jurnal: ['Validitas tautan DOI aktif', 'Kesesuaian peringkat jurnal & bukti indeksasi SINTA/Scopus', 'Bukti Turnitin / iThenticate & hasil review terlampir'],
  ojs: ['Kesesuaian volume/nomor terbitan dengan portal jurnal', 'Akreditasi jurnal pada terbitan ini terverifikasi'],
  buku: ['Kesesuaian ISBN & halaman identitas buku', 'Kesesuaian jenis buku dengan isi'],
  seminar: ['Kelengkapan LoA & bukti pembayaran resmi', 'Kesesuaian tingkat & mode pelaksanaan seminar'],
}
const labelSingkat = (label) => String(label || '').replace(/^\[[^\]]+\]\s*/, '')

export default function PeriksaPage({ usulan, idAwal, user, onKembali, onSegar }) {
  const [idAktif, setIdAktif] = useState(idAwal)
  const [lebar, setLebar] = useState(45)
  const [catatan, setCatatan] = useState('')
  const [cek, setCek] = useState({})
  const [tabBerkas, setTabBerkas] = useState(0)
  const [modal, setModal] = useState(null) // 'tolak' | 'setujui'
  const bungkusRef = useRef(null)

  const u = usulan.find((x) => x.id === idAktif) || usulan[0]
  const antrean = useMemo(
    () => usulan.filter((x) => x.status === 'terkirim' || x.status === 'diperbaiki')
      .slice().sort((a, b) => String(a.dibuat).localeCompare(String(b.dibuat))),
    [usulan])
  const idxAntrean = u ? antrean.findIndex((x) => x.id === u.id) : -1
  const kandidatDuplikat = useMemo(
    () => (u ? cariKemungkinanDuplikat(u, usulan) : []), [u, usulan])
  const sebelumnya = idxAntrean > 0 ? antrean[idxAntrean - 1] : null
  const berikutnya = idxAntrean >= 0 && idxAntrean < antrean.length - 1 ? antrean[idxAntrean + 1] : null

  // Tandai "Sedang Diperiksa" saat workspace dibuka untuk usulan menunggu.
  useEffect(() => {
    if (u && u.status === 'terkirim' && !u.diperiksa && user?.peran === 'admin') {
      tandaiDiperiksa(u.id, user.nama)
      onSegar && onSegar()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idAktif])

  useEffect(() => { setCatatan(''); setTabBerkas(0) }, [idAktif])
  if (!u) return null

  const d = u.data || {}
  const fieldsMeta = [
    ...FIELD_IDENTITAS,
    ...(FIELD_PER_KATEGORI[u.kategoriId] || []).filter((f) => f.type !== 'file'),
    ...FIELD_UMUM.filter((f) => f.type !== 'file'),
  ]
  const fieldsBerkas = [
    ...(FIELD_PER_KATEGORI[u.kategoriId] || []).filter((f) => f.type === 'file'),
    ...FIELD_UMUM.filter((f) => f.type === 'file'),
  ]
  const berkasAktif = fieldsBerkas[Math.min(tabBerkas, Math.max(fieldsBerkas.length - 1, 0))]
  const nilaiAktif = berkasAktif ? String(d[berkasAktif.name] || '').trim() : ''
  const tautanAktif = !!nilaiAktif && adalahTautanBukti(nilaiAktif, d[berkasAktif.name + '_mode'])
  const urlSematan = tautanAktif ? urlPratinjauDrive(nilaiAktif) : null
  const [blobDok, setBlobDok] = useState(null)
  const [muatDok, setMuatDok] = useState(false)
  const [zoom, setZoom] = useState(100)
  useEffect(() => {
    let hidup = true
    setZoom(100)
    if (!berkasAktif || !nilaiAktif || tautanAktif) { setBlobDok(null); setMuatDok(false); return }
    setMuatDok(true)
    ambilBerkasRecord(u.id, berkasAktif.name).then((b) => { if (hidup) { setBlobDok(b); setMuatDok(false) } })
    return () => { hidup = false }
  }, [berkasAktif?.name, nilaiAktif, tautanAktif, u.id])
  const urlBlobDok = useMemo(() => (blobDok ? URL.createObjectURL(blobDok) : ''), [blobDok])
  useEffect(() => () => { if (urlBlobDok) URL.revokeObjectURL(urlBlobDok) }, [urlBlobDok])
  const unduhDokumenAktif = () => {
    if (!blobDok || !urlBlobDok) return
    const a = document.createElement('a')
    a.href = urlBlobDok
    a.download = nilaiAktif || 'dokumen'
    a.click()
  }
  const daftarCek = [...CEK_DASAR, ...(CEK_PER_KATEGORI[u.kategoriId] || [])]
  const cekRecord = cek[u.id] || {}

  function pindah(target) {
    if (!target) return
    setIdAktif(target.id)
  }
  function keputusan(status) {
    if ((status === 'diperbaiki' || status === 'ditolak') && !catatan.trim()) {
      toastGagal('Isi catatan terlebih dahulu — wajib untuk keputusan ' + (status === 'ditolak' ? 'penolakan' : 'pengembalian revisi') + '.')
      return
    }
    if (user.peran === 'ketua') {
      if (status === 'diterima') setujuiUsulanKetua(u.id, user.nama)
      else if (status === 'ditolak') tolakUsulanKetua(u.id, catatan, user.nama)
    } else {
      ubahStatusUsulan(u.id, status, catatan, user.nama)
    }
    setModal(null)
    onSegar && onSegar()
    const label = { diterima: 'disetujui & terverifikasi', diperbaiki: 'dikembalikan untuk revisi', ditolak: 'ditolak' }[status]
    toastSukses('Usulan ' + u.nomor + ' ' + label + '.')
    const sisa = antrean.filter((x) => x.id !== u.id)
    if (status === 'diterima' && sisa.length > 0) setIdAktif(sisa[0].id)
    else if (sisa.length === 0) { toastSukses('Antrean verifikasi selesai diproses.'); onKembali && onKembali() }
  }

  function mulaiGeser(e) {
    e.preventDefault()
    const el = bungkusRef.current
    if (!el) return
    const gerak = (ev) => {
      const r = el.getBoundingClientRect()
      const persen = ((ev.clientX - r.left) / r.width) * 100
      setLebar(Math.min(68, Math.max(32, Math.round(persen))))
    }
    const lepas = () => {
      window.removeEventListener('pointermove', gerak)
      window.removeEventListener('pointerup', lepas)
    }
    window.addEventListener('pointermove', gerak)
    window.addEventListener('pointerup', lepas)
  }

  const nilaiMeta = (f) => {
    const v = d[f.name]
    if (v === undefined || v === null || String(v).trim() === '') return <span className="pa-kv-kosong">— belum diisi —</span>
    if (f.name === 'doi') return <a href={'https://doi.org/' + v} target="_blank" rel="noreferrer">{v} ↗</a>
    if (/^(tautan|url|alamatUrl)/.test(f.name)) return <a href={String(v).startsWith('http') ? v : 'https://' + v} target="_blank" rel="noreferrer">{v} ↗</a>
    return String(v)
  }

  return (
    <div className="pa-wrap pa-periksa">
      <div className="pa-periksa-head">
        <button type="button" className="btn sekunder kecil" onClick={onKembali}>← Kembali ke Daftar</button>
        <div className="pa-periksa-judul">
          <strong>{u.judul}</strong>
          <span>No. {u.nomor} · {u.kategori} · {u.nama}</span>
        </div>
        <PillStatus u={u} />
        <div className="pa-navigasi">
          <span>{idxAntrean >= 0 ? 'Antrean ' + (idxAntrean + 1) + ' dari ' + antrean.length : 'Di luar antrean aktif'}</span>
          <button type="button" className="btn sekunder kecil" disabled={!sebelumnya} onClick={() => pindah(sebelumnya)}>← Sebelumnya</button>
          <button type="button" className="btn sekunder kecil" disabled={!berikutnya} onClick={() => pindah(berikutnya)}>Berikutnya →</button>
        </div>
      </div>

      <div className="pa-split" ref={bungkusRef}>
        <div className="pa-kiri" style={{ width: lebar + '%' }}>
          <div className="pa-kiri-isi">
            {kandidatDuplikat.length > 0 && (
              <div className="peringatan-duplikat" role="alert">
                <strong>Peringatan kemungkinan duplikat</strong>
                <p>
                  {kandidatDuplikat.length} usulan lain terdeteksi mirip dengan usulan ini.
                  Periksa sebelum memutuskan — bantuan ganda untuk karya yang sama
                  berisiko pembayaran dobel.
                </p>
                <ul>
                  {kandidatDuplikat.map(({ rec: lain, tingkat, alasan }) => (
                    <li key={lain.id}>
                      <div>
                        <strong>{lain.nomor}</strong> · {lain.judul}
                        <div className="usulan-meta">
                          <span>{lain.nama}</span>
                          <span>{statusInfo(lain.status).label}{lain.sk ? ' · SK ' + lain.sk.nomor : ''}{lain.keuangan ? ' · Sudah di Keuangan' : ''}</span>
                          <span>{LABEL_TINGKAT_DUPLIKAT[tingkat]} — {alasan}</span>
                        </div>
                      </div>
                      <button type="button" className="btn sekunder kecil"
                        onClick={() => setIdAktif(lain.id)}>Lihat</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <h3>Checklist Verifikasi Cepat</h3>
            <div className="pa-cek">
              {daftarCek.map((item) => (
                <label key={item} className={cekRecord[item] ? 'dicentang' : ''}>
                  <input type="checkbox" checked={!!cekRecord[item]}
                    onChange={(e) => setCek((c) => ({ ...c, [u.id]: { ...(c[u.id] || {}), [item]: e.target.checked } }))} />
                  {item}
                </label>
              ))}
            </div>

            <h3>Rincian Metadata Pengusul</h3>
            {u.kategoriId === 'jurnal' && d.posisiPenulis && (
              <p className="pa-penulis">Posisi pengusul pada artikel: <strong>{d.posisiPenulis}</strong>
                {d.namaSeluruhPenulis ? <> · Penulis: {d.namaSeluruhPenulis}</> : null}</p>
            )}
            <table className="pa-kv">
              <tbody>
                {fieldsMeta.map((f) => (
                  <tr key={f.name}><th>{labelSingkat(f.label)}</th><td>{nilaiMeta(f)}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="pa-tautan-cepat">
              {d.doi && <a className="btn sekunder kecil" href={'https://doi.org/' + d.doi} target="_blank" rel="noreferrer">Cek Tautan DOI ↗</a>}
              <a className="btn sekunder kecil" href="https://sinta.kemdiktisaintek.go.id" target="_blank" rel="noreferrer">Cek Indeksasi Sinta / Scopus ↗</a>
            </div>

            <h3>Riwayat Audit (Activity Log)</h3>
            <ul className="pa-audit">
              {(u.riwayat || []).map((r, i) => (
                <li key={i}>
                  <span className="pa-audit-waktu">{formatTanggalId(String(r.waktu).slice(0, 10))} · {String(r.waktu).slice(11, 16)}</span>
                  <strong>{r.oleh || '-'}</strong>
                  <span>{r.catatan || r.status}</span>
                </li>
              ))}
              {(u.riwayat || []).length === 0 && <li><span>Belum ada riwayat tercatat.</span></li>}
            </ul>
          </div>

          <div className="pa-keputusan">
            <div className="pa-chip-baris">
              {CHIP_CATATAN.map((c) => (
                <button key={c} type="button" className="pa-chip"
                  onClick={() => setCatatan((n) => (n ? n.replace(/[\s.]*$/, '') + '; ' + c.toLowerCase() + '.' : c + '.'))}>
                  + {c}
                </button>
              ))}
            </div>
            <textarea rows={3} aria-label="Catatan keputusan verifikasi" value={catatan} onChange={(e) => setCatatan(e.target.value)}
              placeholder="Catatan / komentar verifikator untuk pengusul (wajib bila dikembalikan atau ditolak)..." />
            <div className="pa-tombol-keputusan">
              <button type="button" className="btn pa-btn-tolak"
                onClick={() => { if (!catatan.trim()) { toastGagal('Isi catatan terlebih dahulu — penolakan wajib disertai alasan untuk pengusul.'); return } setModal('tolak') }}>Tolak Usulan</button>
              {user.peran !== 'ketua' && (
                <button type="button" className="btn pa-btn-revisi" onClick={() => keputusan('diperbaiki')}>Kembalikan untuk Revisi</button>
              )}
              <button type="button" className="btn pa-btn-setuju" onClick={() => setModal('setujui')}>
                {user.peran === 'ketua' ? 'Setujui (Ketua P3M)' : 'Setujui & Verifikasi'}
              </button>
            </div>
          </div>
        </div>

        <div className="pa-pemisah" onPointerDown={mulaiGeser} role="separator" aria-label="Geser untuk mengubah lebar panel" title="Geser untuk mengubah lebar panel" />

        <div className="pa-kanan">
          <div className="pa-doc-tabs" role="tablist" aria-label="Dokumen lampiran">
            {fieldsBerkas.map((f, i) => (
              <button key={f.name} type="button" role="tab" aria-selected={tabBerkas === i}
                className={'pa-doc-tab' + (tabBerkas === i ? ' aktif' : '') + (d[f.name] ? '' : ' kosong')}
                onClick={() => setTabBerkas(i)}>
                {i + 1}. {labelSingkat(f.label)}{d[f.name] ? '' : ' (belum ada)'}
              </button>
            ))}
          </div>
          <div className="pa-doc-toolbar" aria-label="Perkakas penampil dokumen">
            {tautanAktif ? (
              <>
                <span className="pv-lencana">Tautan Bukti</span>
                <a className="btn primer kecil" href={nilaiAktif} target="_blank" rel="noopener noreferrer">Buka Tautan Bukti ↗</a>
              </>
            ) : blobDok ? (
              <>
                <button type="button" onClick={() => setZoom((z) => Math.max(50, z - 10))} aria-label="Perkecil">−</button>
                <span>{zoom}%</span>
                <button type="button" onClick={() => setZoom((z) => Math.min(200, z + 10))} aria-label="Perbesar">+</button>
                <button type="button" onClick={unduhDokumenAktif}>Unduh</button>
                <span className="pa-doc-halaman">{nilaiAktif}</span>
              </>
            ) : (
              <>
                <button type="button" disabled title="Isi berkas tidak tersimpan di peramban ini">−</button>
                <span>100%</span>
                <button type="button" disabled title="Isi berkas tidak tersimpan di peramban ini">+</button>
                <button type="button" disabled title="Isi berkas tidak tersimpan di peramban ini">Unduh</button>
              </>
            )}
          </div>
          <div className="pa-doc-view">
            {!berkasAktif ? (
              <p>Tidak ada berkas lampiran pada kategori ini.</p>
            ) : !nilaiAktif ? (
              <>
                <div className="pa-doc-ikon" aria-hidden="true">PDF</div>
                <strong>Berkas belum diunggah pengusul</strong>
                <span>{labelSingkat(berkasAktif.label)}{berkasAktif.required ? ' · Wajib' : ''}</span>
              </>
            ) : tautanAktif ? (
              <div className="pa-doc-link">
                <strong>{labelSingkat(berkasAktif.label)}{berkasAktif.required ? ' · Wajib' : ''} — Tautan Bukti</strong>
                <span className="pa-doc-url">{nilaiAktif}</span>
                <a className="btn primer" href={nilaiAktif} target="_blank" rel="noopener noreferrer">Buka Tautan Bukti ↗</a>
                {urlSematan
                  ? <iframe title={'Pratinjau ' + nilaiAktif} src={urlSematan} className="pa-doc-frame" />
                  : <p>Pratinjau sematan tidak tersedia untuk tautan ini — gunakan tombol Buka Tautan Bukti. Bila tautan tidak dapat diakses atau masih terkunci, beri catatan dengan chip "Tautan bukti dukung tidak dapat diakses / masih terkunci".</p>}
              </div>
            ) : muatDok ? (
              <p>Memuat berkas…</p>
            ) : blobDok ? (
              blobDok.type === 'application/pdf' ? (
                <div className="pa-doc-zoomwrap">
                  <iframe title={'Pratinjau ' + nilaiAktif} src={urlBlobDok} className="pa-doc-frame"
                    style={{ width: zoom + '%', height: Math.round(520 * zoom / 100) + 'px' }} />
                </div>
              ) : blobDok.type.startsWith('image/') ? (
                <div className="pa-doc-zoomwrap">
                  <img src={urlBlobDok} alt={'Pratinjau ' + nilaiAktif} className="pa-doc-img" style={{ width: zoom + '%' }} />
                </div>
              ) : (
                <>
                  <div className="pa-doc-ikon" aria-hidden="true">DOC</div>
                  <strong>{nilaiAktif}</strong>
                  <span>{labelSingkat(berkasAktif.label)}{berkasAktif.required ? ' · Wajib' : ''}</span>
                  <p>Pratinjau tidak tersedia untuk jenis berkas ini — gunakan tombol Unduh pada perkakas di atas untuk membuka berkasnya.</p>
                </>
              )
            ) : (
              <>
                <div className="pa-doc-ikon" aria-hidden="true">PDF</div>
                <strong>{nilaiAktif}</strong>
                <span>{labelSingkat(berkasAktif.label)}{berkasAktif.required ? ' · Wajib' : ''}</span>
                <p>
                  Isi berkas tersimpan pada peramban yang dipakai pengusul saat mengunggah
                  (penyimpanan lokal per peramban). Pada peramban lain hanya nama berkas yang
                  tercatat — cocokkan metadata di panel kiri dengan berkas pada folder pengusul,
                  atau minta pengusul memakai mode Tautan Bukti agar dapat diverifikasi dari sini.
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {modal && (
        <div className="ud-overlay" role="dialog" aria-modal="true">
          <div className="ud-modal">
            <h3>{modal === 'tolak' ? 'Tolak usulan ini?' : 'Setujui usulan ini?'}</h3>
            <p>
              {modal === 'tolak'
                ? 'Usulan ' + u.nomor + ' akan ditolak' + (catatan.trim() ? ' dengan catatan: "' + catatan.trim() + '"' : ' — catatan masih kosong; penolakan wajib disertai alasan.') + ' Pengusul menerima keputusan ini beserta riwayatnya.'
                : 'Usulan ' + u.nomor + ' akan dinyatakan ' + (user.peran === 'ketua' ? 'disetujui Ketua P3M' : 'diterima & terverifikasi') + ', lalu workspace otomatis lanjut ke antrean berikutnya.'}
            </p>
            <div className="aksi-row">
              <button type="button" className="btn sekunder" onClick={() => setModal(null)}>Batal</button>
              <button type="button" className={'btn ' + (modal === 'tolak' ? 'bahaya' : 'primer')}
                onClick={() => keputusan(modal === 'tolak' ? 'ditolak' : 'diterima')}>
                {modal === 'tolak' ? 'Ya, Tolak Usulan' : 'Ya, Setujui'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
