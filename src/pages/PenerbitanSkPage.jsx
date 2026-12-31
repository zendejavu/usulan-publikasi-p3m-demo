import { useEffect, useMemo, useState } from 'react'
import { KATEGORI } from '../data/skema.js'
import { formatTanggalId } from '../utils/format.js'
import { terbitkanSk, updateSkBatch, hapusSkBatch } from '../services/usulanService.js'
import { estimasiNominal, formatRp } from './AdminUsulanPage.jsx'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import Ikon from '../components/Ikon.jsx'
import Kosong from '../components/Kosong.jsx'
import { JENIS_BANTUAN, jenisBantuanDariUsulan } from '../services/anggaranService.js'
import InputRupiah from '../components/InputRupiah.jsx'

// Menu Penerbitan SK Direktur (Tim Publikasi Ilmiah): memilih usulan yang telah
// DITERIMA dan DISETUJUI Ketua P3M untuk diterbitkan SK Penunjukan
// Penerima Bantuan Publikasi — per jenis publikasi ilmiah dan per
// batch. Nominal terisi awal dari estimasi plafon terverifikasi
// SK 046/2026 dan dapat diubah Admin sebelum SK ditandai terbit.
// Rekap batch siap dicetak sebagai lampiran/tabel rekap SK.

const HURUF = ['A', 'B', 'C', 'D', 'E', 'F']
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function keterangan(u) {
  const d = u.data || {}
  switch (u.kategoriId) {
    case 'jurnal': return [d.namaJurnal, d.peringkatJurnal].filter(Boolean).join(' — ')
    case 'ojs': return [d.namaJurnalOjs, d.volumeNomorTahunOjs, d.akreditasiOjs].filter(Boolean).join(' — ')
    case 'seminar': return [d.namaSeminar, d.tingkatSeminar].filter(Boolean).join(' — ')
    case 'buku': return [d.jenisBuku, d.penerbitBuku].filter(Boolean).join(' — ')
    default: return ''
  }
}

function cetakHtml(html) {
  const ifr = document.createElement('iframe')
  ifr.style.display = 'none'
  ifr.srcdoc = html
  ifr.onload = () => setTimeout(() => {
    try { ifr.contentWindow.focus(); ifr.contentWindow.print() } catch (e) { /* abaikan */ }
  }, 350)
  document.body.appendChild(ifr)
  setTimeout(() => ifr.remove(), 60000)
}

function bangunHtmlRekap(records, info) {
  const grup = KATEGORI
    .map((k) => ({ kategori: k, baris: records.filter((u) => u.kategoriId === k.id) }))
    .filter((g) => g.baris.length > 0)
  const total = records.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
  const bagian = grup.map((g, gi) => {
    const subtotal = g.baris.reduce((s, u) => s + (Number(u.sk?.nominal) || 0), 0)
    const baris = g.baris.map((u, i) => `
      <tr>
        <td style="text-align:center">${i + 1}</td>
        <td>${esc(u.nama)}</td>
        <td>${esc(u.judul)}</td>
        <td>${esc(keterangan(u))}</td>
        <td style="text-align:right">${esc(formatRp(Number(u.sk?.nominal) || 0))}</td>
      </tr>`).join('')
    return `
      <h3>${HURUF[gi]}. ${esc(g.kategori.label)}</h3>
      <table>
        <thead><tr>
          <th style="width:36px">No</th><th>Nama Penerima</th><th>Judul Publikasi</th>
          <th>Keterangan</th><th style="width:130px">Nominal Bantuan</th>
        </tr></thead>
        <tbody>${baris}
          <tr><td colspan="4" style="text-align:right"><strong>Subtotal ${esc(g.kategori.label)}</strong></td>
          <td style="text-align:right"><strong>${esc(formatRp(subtotal))}</strong></td></tr>
        </tbody>
      </table>`
  }).join('')
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Rekap SK Penunjukan Penerima Bantuan Publikasi</title>
  <style>
    body { font-family: 'Times New Roman', serif; color: #000; margin: 24px 28px; font-size: 12.5px; }
    .kop { text-align: center; border-bottom: 3px double #000; padding-bottom: 8px; margin-bottom: 14px; }
    .kop .inst { font-size: 15px; font-weight: bold; letter-spacing: .4px; }
    .kop .unit { font-size: 13px; font-weight: bold; }
    h2 { text-align: center; font-size: 14.5px; margin: 10px 0 2px; text-transform: uppercase; }
    .sub { text-align: center; margin: 0 0 12px; }
    .meta { margin: 0 auto 8px; border-collapse: collapse; }
    .meta td { padding: 1.5px 6px; }
    h3 { font-size: 12.5px; margin: 16px 0 6px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #444; padding: 5px 7px; vertical-align: top; }
    th { background: #eee; }
    .total { margin-top: 14px; text-align: right; font-size: 13.5px; }
    .ttd { display: flex; justify-content: space-between; margin-top: 42px; }
    .ttd .kolom { width: 46%; }
    .ttd .nama { margin-top: 64px; font-weight: bold; text-decoration: underline; }
    .catatan { margin-top: 26px; font-size: 11px; color: #333; }
    @page { size: A4; margin: 16mm; }
  </style></head><body>
  <div class="kop">
    <div class="inst">POLITEKNIK NEGERI SAMARINDA</div>
    <div class="unit">Pusat Penelitian dan Pengabdian kepada Masyarakat (P3M)</div>
  </div>
  <h2>Rekap SK Penunjukan Penerima Bantuan Publikasi Ilmiah</h2>
  <p class="sub">Program Bantuan Publikasi Ilmiah Tahun 2026</p>
  <table class="meta">
    <tr><td>Nomor SK</td><td>:</td><td><strong>${esc(info.nomor || '-')}</strong></td></tr>
    <tr><td>Tanggal SK</td><td>:</td><td>${esc(info.tanggal ? formatTanggalId(info.tanggal) : '-')}</td></tr>
    <tr><td>Batch Usulan</td><td>:</td><td>${esc(info.batch || '-')}</td></tr>
  </table>
  ${bagian}
  <p class="total">TOTAL KESELURUHAN: <strong>${esc(formatRp(total))}</strong></p>
  <div class="ttd">
    <div class="kolom">
      Mengetahui,<br>Ketua P3M POLNES
      <div class="nama">Ketua P3M (Demo)</div>
      NIP 11111111 111111 1 111
    </div>
    <div class="kolom">
      Samarinda, ${esc(info.tanggal ? formatTanggalId(info.tanggal) : '-')}<br>Direktur Politeknik Negeri Samarinda
      <div class="nama">( ________________________ )</div>
    </div>
  </div>
  <p class="catatan">Rekap ini dicetak dari Sistem Usulan Bantuan Publikasi Ilmiah P3M POLNES dan merupakan lampiran SK Penunjukan Penerima Bantuan Publikasi Ilmiah.</p>
  </body></html>`
}

function GrupKandidatSk({ g, terpilih, alihkan, alihkanGrup, nilaiNominal, setNominal, nominalAngka }) {
  const pg = usePaginasi(g.baris, { awal: 10, kunciReset: g.kategori.id })
  return (
    <div>
      <div className="sk-grup-judul">
        <h3>{g.kategori.label} ({g.baris.length} usulan{g.baris.some((u) => terpilih[u.id]) ? ' · ' + g.baris.filter((u) => terpilih[u.id]).length + ' terpilih' : ''})</h3>
        <button type="button" className="btn sekunder kecil" onClick={() => alihkanGrup(g.baris)}>
          {g.baris.every((u) => terpilih[u.id]) ? 'Batal Pilih Semua' : 'Pilih Semua'}
        </button>
      </div>
      <div className="tabel-wrap">
        <table className="tabel tabel-kartu">
          <thead>
            <tr>
              <th className="kolom-cek">Pilih</th><th>No. Registrasi</th><th>Judul &amp; Keterangan</th>
              <th>Nama Pengusul</th><th>Disetujui Ketua</th><th>Nominal Bantuan (Rp)</th>
            </tr>
          </thead>
          <tbody>
            {pg.potong.map((u) => (
              <tr key={u.id}>
                <td data-label="Pilih" className="kolom-cek">
                  <input type="checkbox" checked={!!terpilih[u.id]} onChange={() => alihkan(u.id)}
                    aria-label={'Pilih usulan ' + u.judul} />
                </td>
                <td data-label="No. Registrasi">{u.nomor}</td>
                <td data-label="Judul">
                  <strong>{u.judul}</strong>
                  {keterangan(u) && <div className="usulan-meta"><span>{keterangan(u)}</span></div>}
                </td>
                <td data-label="Nama Pengusul">{u.nama}</td>
                <td data-label="Disetujui Ketua">{u.tanggalKetua ? formatTanggalId(u.tanggalKetua) : '—'}</td>
                <td data-label="Nominal (Rp)" className={terpilih[u.id] && nominalAngka(u) === 0 ? 'sk-nominal-nol' : undefined}>
                  <InputRupiah className="sk-nominal" value={nominalAngka(u)}
                    onChange={(n) => setNominal((s) => ({ ...s, [u.id]: n }))}
                    ariaLabel={'Nominal bantuan ' + u.judul} />
                  {terpilih[u.id] && nominalAngka(u) === 0 && <div className="sk-peringatan" style={{ fontSize: 12, marginTop: 4 }}>Nominal belum diisi</div>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Paginasi pg={pg} satuan="usulan" />
    </div>
  )
}


// Modal Preview/Update/Hapus satu batch SK Direktur: kepala tetap,
// isi bergulir, kaki aksi tetap terlihat di semua ukuran layar.
function ModalBatchSk({ mode, batch, onTutup, onSimpanUpdate, onKonfirmasiHapus, proses }) {
  const [nomor, setNomor] = useState(batch.nomor === '-' ? '' : batch.nomor)
  const [tanggal, setTanggal] = useState(batch.tanggal || '')
  const [namaBatch, setNamaBatch] = useState(batch.batch === '-' ? '' : batch.batch)
  const [nominalMap, setNominalMap] = useState(() =>
    Object.fromEntries(batch.records.map((u) => [u.id, Number(u.sk?.nominal) || 0])))
  const total = batch.records.reduce((s, u) => s + (mode === 'update' ? (Number(nominalMap[u.id]) || 0) : (Number(u.sk?.nominal) || 0)), 0)
  const berkeuangan = batch.records.filter((u) => u.keuangan).length
  const judul = mode === 'preview' ? 'Preview SK Direktur' : mode === 'update' ? 'Update SK Direktur' : 'Hapus SK Direktur'
  const subjudul = mode === 'preview'
    ? 'Pratinjau isi batch sebelum dicetak sebagai rekap lampiran SK.'
    : mode === 'update'
      ? 'Ubah nomor, tanggal, nama batch, dan nominal. Perubahan tercatat di riwayat tiap usulan.'
      : 'Periksa isi batch sebelum tanda SK dihapus dari seluruh usulannya.'
  useEffect(() => {
    function onKey(e) { if (e.key === 'Escape' && !proses) onTutup() }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onTutup, proses])
  return (
    <div className="modal-latar" onClick={proses ? undefined : onTutup}>
      <div className={'modal-kategori modal-sk' + (mode === 'hapus' ? ' modal-sk-bahaya' : '')}
        role="dialog" aria-modal="true" aria-label={judul} onClick={(e) => e.stopPropagation()}>
        <div className="modal-kategori-head">
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2>{judul}</h2>
            <p className="petunjuk">{subjudul}</p>
          </div>
          <button type="button" className="modal-x" onClick={onTutup} aria-label="Tutup" autoFocus disabled={proses}>×</button>
        </div>
        <div className="modal-kategori-isi">
          <div className="sk-batch-ringkas modal-sk-ringkas" aria-label="Ringkasan batch SK">
            <div className="kotak"><div className="angka">{batch.batch}</div><div className="label">Nama Batch</div></div>
            <div className="kotak"><div className="angka">{batch.nomor}</div><div className="label">Nomor SK Direktur</div></div>
            <div className="kotak"><div className="angka">{batch.tanggal ? formatTanggalId(batch.tanggal) : '-'}</div><div className="label">Tanggal SK</div></div>
            <div className="kotak"><div className="angka">{batch.records.length} usulan</div><div className="label">Isi Batch</div></div>
            <div className="kotak"><div className="angka">{formatRp(total)}</div><div className="label">Total Nilai Bantuan</div></div>
          </div>
          {mode === 'update' && (
            <div className="sk-form modal-sk-form">
              <div className="field"><label htmlFor="upd-sk-nomor">Nomor SK Direktur</label>
                <input id="upd-sk-nomor" type="text" value={nomor} onChange={(e) => setNomor(e.target.value)} /></div>
              <div className="field"><label htmlFor="upd-sk-tanggal">Tanggal SK</label>
                <input id="upd-sk-tanggal" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} /></div>
              <div className="field"><label htmlFor="upd-sk-batch">Nama Batch Usulan</label>
                <input id="upd-sk-batch" type="text" value={namaBatch} onChange={(e) => setNamaBatch(e.target.value)} /></div>
            </div>
          )}
          {mode === 'hapus' && (
            <div className="modal-sk-peringatan" role="alert">
              <strong>Tindakan ini mengembalikan {batch.records.length} usulan ke tab Siap Terbit SK.</strong>
              <span>Tanda SK dihapus dari seluruh usulan batch ini; riwayat penghapusan tetap tercatat pada tiap usulan.</span>
              {berkeuangan > 0 && (
                <span><strong>{berkeuangan} usulan sudah ditandai Sudah di Keuangan</strong> — penghapusan akan ditolak sampai tanda keuangannya dibatalkan di menu Proses Keuangan.</span>
              )}
            </div>
          )}
          <div className="tabel-wrap modal-sk-tabel">
            <table className="tabel tabel-kartu">
              <thead><tr><th>No. Registrasi</th><th>Judul</th><th>Nama Pengusul</th><th>Nominal Bantuan (Rp)</th></tr></thead>
              <tbody>
                {batch.records.map((u) => (
                  <tr key={u.id}>
                    <td data-label="No. Registrasi">{u.nomor}</td>
                    <td data-label="Judul"><strong>{u.judul}</strong>
                      {keterangan(u) && <div className="usulan-meta"><span>{keterangan(u)}</span></div>}</td>
                    <td data-label="Nama Pengusul">{u.nama}</td>
                    <td data-label="Nominal (Rp)">
                      {mode === 'update'
                        ? <InputRupiah className="sk-nominal" value={nominalMap[u.id]}
                            onChange={(n) => setNominalMap((s) => ({ ...s, [u.id]: n }))}
                            ariaLabel={'Nominal bantuan ' + u.judul} />
                        : formatRp(Number(u.sk?.nominal) || 0)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan="3" style={{ textAlign: 'right' }}><strong>Total Nilai Bantuan</strong></td>
                  <td data-label="Total"><strong>{formatRp(total)}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        <div className="modal-kategori-kaki modal-sk-kaki">
          <span className="petunjuk">{batch.records.length} usulan · Total {formatRp(total)}</span>
          <div className="modal-sk-aksi">
            <button type="button" className="btn sekunder kecil" onClick={onTutup} disabled={proses}>Tutup</button>
            {mode === 'preview' && (
              <button type="button" className="btn primer kecil" onClick={() => cetakHtml(bangunHtmlRekap(batch.records, batch))}>
                <Ikon nama="cetak" /> Cetak Rekap SK
              </button>
            )}
            {mode === 'update' && (
              <button type="button" className="btn primer kecil" disabled={proses}
                onClick={() => onSimpanUpdate({ nomor: nomor.trim(), tanggal, batch: namaBatch.trim(), nominal: nominalMap })}>
                {proses ? 'Menyimpan…' : 'Simpan Update SK'}
              </button>
            )}
            {mode === 'hapus' && (
              <button type="button" className="btn bahaya-kuat kecil" disabled={proses} onClick={onKonfirmasiHapus}>
                {proses ? 'Menghapus…' : 'Ya, Hapus SK Batch Ini'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function PenerbitanSkPage({ usulan, user, onSegar }) {
  const kandidat = useMemo(
    () => usulan.filter((u) => u.status === 'diterima' && u.disetujuiKetua && !u.sk),
    [usulan])
  const batchList = useMemo(() => {
    const peta = new Map()
    for (const u of usulan.filter((x) => x.sk)) {
      const kunci = (u.sk.batch || '') + '|' + (u.sk.nomor || '')
      if (!peta.has(kunci)) {
        peta.set(kunci, { kunci, batch: u.sk.batch || '-', nomor: u.sk.nomor || '-', tanggal: u.sk.tanggal || '', records: [] })
      }
      peta.get(kunci).records.push(u)
    }
    return [...peta.values()].sort((a, b) =>
      String(b.records[0]?.sk?.waktu || '').localeCompare(String(a.records[0]?.sk?.waktu || '')))
  }, [usulan])
  const [cariBatch, setCariBatch] = useState('')
  const [urutBatch, setUrutBatch] = useState('terbaru')
  const [subTabJenisBatch, setSubTabJenisBatch] = useState('semua')
  const [modalBatch, setModalBatch] = useState(null)
  const [prosesBatch, setProsesBatch] = useState(false)
  const hitungJenisBatch = (id) => batchList.reduce((x, b) =>
    x + b.records.filter((u) => (jenisBantuanDariUsulan(u) || '__lainnya') === id).length, 0)
  const subTabBatchList = [
    { id: 'semua', label: 'Semua Jenis Bantuan', jumlah: batchList.reduce((x, b) => x + b.records.length, 0) },
    ...JENIS_BANTUAN.map((j) => ({ id: j.id, label: j.label, jumlah: hitungJenisBatch(j.id) })),
    ...(hitungJenisBatch('__lainnya') > 0 ? [{ id: '__lainnya', label: 'Tidak Terklasifikasi', jumlah: hitungJenisBatch('__lainnya') }] : []),
  ]
  const batchJenis = subTabJenisBatch === 'semua'
    ? batchList
    : batchList.filter((b) => b.records.some((u) => (jenisBantuanDariUsulan(u) || '__lainnya') === subTabJenisBatch))
  const batchTampil = cariBatch
    ? batchJenis.filter((b) => [b.batch, b.nomor, b.tanggal,
        ...b.records.flatMap((u) => [u.nomor, u.nama, u.judul])]
        .some((v) => String(v || '').toLowerCase().includes(cariBatch.toLowerCase())))
    : batchJenis
  const totalBatch = (b) => b.records.reduce((x, u) => x + (Number(u.sk?.nominal) || 0), 0)
  const batchUrut = [...batchTampil].sort((a, b) => {
    if (urutBatch === 'terlama') return String(a.tanggal || '').localeCompare(String(b.tanggal || ''))
    if (urutBatch === 'total') return totalBatch(b) - totalBatch(a)
    if (urutBatch === 'nama') return String(a.batch).localeCompare(String(b.batch), 'id')
    return String(b.tanggal || '').localeCompare(String(a.tanggal || ''))
  })
  const pgBatch = usePaginasi(batchUrut, { awal: 10, kunciReset: cariBatch + '|' + urutBatch + '|' + subTabJenisBatch })

  const [terpilih, setTerpilih] = useState({})
  const [nominal, setNominal] = useState({})
  const [nomorSk, setNomorSk] = useState('')
  const [tanggalSk, setTanggalSk] = useState(() => new Date().toISOString().slice(0, 10))
  const [namaBatch, setNamaBatch] = useState(() => 'Batch ' + (batchList.length + 1))
  const [tabSk, setTabSk] = useState('siap')
  const [subTabJenis, setSubTabJenis] = useState('semua')
  const [cariKandidat, setCariKandidat] = useState('')

  const nilaiNominal = (u) => {
    if (nominal[u.id] !== undefined) return nominal[u.id]
    const est = estimasiNominal(u)
    return est != null ? String(est) : ''
  }
  const nominalAngka = (u) => {
    const n = parseInt(String(nilaiNominal(u)).replace(/\D/g, ''), 10)
    return Number.isFinite(n) ? n : 0
  }
  const hitungJenis = (id) => kandidat.filter((u) => (jenisBantuanDariUsulan(u) || '__lainnya') === id).length
  const subTabList = [
    { id: 'semua', label: 'Semua Jenis Bantuan', jumlah: kandidat.length },
    ...JENIS_BANTUAN.map((j) => ({ id: j.id, label: j.label, jumlah: hitungJenis(j.id) })),
    ...(hitungJenis('__lainnya') > 0 ? [{ id: '__lainnya', label: 'Tidak Terklasifikasi', jumlah: hitungJenis('__lainnya') }] : []),
  ]
  const kandidatJenis = subTabJenis === 'semua'
    ? kandidat
    : kandidat.filter((u) => (jenisBantuanDariUsulan(u) || '__lainnya') === subTabJenis)
  const kandidatTampil = cariKandidat
    ? kandidatJenis.filter((u) => [u.nomor, u.nama, u.judul].some((v) => String(v || '').toLowerCase().includes(cariKandidat.toLowerCase())))
    : kandidatJenis
  const grupKandidat = KATEGORI
    .map((k) => ({ kategori: k, baris: kandidatTampil.filter((u) => u.kategoriId === k.id) }))
    .filter((g) => g.baris.length > 0)
  const idsTerpilih = kandidat.filter((u) => terpilih[u.id]).map((u) => u.id)
  const totalTerpilih = kandidat.filter((u) => terpilih[u.id]).reduce((s, u) => s + nominalAngka(u), 0)
  const nolTerpilih = kandidat.filter((u) => terpilih[u.id] && nominalAngka(u) === 0).length

  function alihkan(id) { setTerpilih((t) => ({ ...t, [id]: !t[id] })) }
  function alihkanGrup(baris) {
    const semua = baris.every((u) => terpilih[u.id])
    setTerpilih((t) => {
      const n = { ...t }
      for (const u of baris) n[u.id] = !semua
      return n
    })
  }

  function terbitkan() {
    if (idsTerpilih.length === 0) { toastGagal('Pilih minimal satu usulan yang akan diterbitkan SK-nya.'); return }
    if (!nomorSk.trim() || !tanggalSk || !namaBatch.trim()) {
      toastGagal('Nomor SK, tanggal SK, dan nama batch wajib diisi terlebih dahulu.'); return
    }
    const nominalMap = {}
    for (const u of kandidat.filter((x) => terpilih[x.id])) {
      const n = nominalAngka(u)
      if (!(n > 0)) { toastGagal('Usulan "' + u.judul + '" belum memiliki nominal bantuan. Isi kolom Nominal terlebih dahulu.'); return }
      nominalMap[u.id] = n
    }
    const jml = terbitkanSk(idsTerpilih,
      { nomor: nomorSk.trim(), tanggal: tanggalSk, batch: namaBatch.trim(), nominal: nominalMap },
      user?.nama || 'Tim Publikasi Ilmiah')
    if (jml > 0) {
      toastSukses(jml + ' usulan ditandai telah terbit SK (' + namaBatch.trim() + '). Rekap dapat dicetak pada daftar batch di bawah.')
      setTerpilih({})
      onSegar && onSegar()
    } else {
      toastGagal('Tidak ada usulan yang dapat diterbitkan SK-nya.')
    }
  }

  function cetakDraf() {
    if (idsTerpilih.length === 0) { toastGagal('Pilih minimal satu usulan untuk mencetak draf rekap.'); return }
    const records = kandidat.filter((u) => terpilih[u.id])
      .map((u) => ({ ...u, sk: { nominal: nominalAngka(u) } }))
    cetakHtml(bangunHtmlRekap(records, { nomor: nomorSk.trim(), tanggal: tanggalSk, batch: namaBatch.trim() }))
  }

  async function simpanUpdateBatch(info) {
    if (!info.nomor || !info.tanggal || !info.batch) {
      toastGagal('Nomor SK, tanggal SK, dan nama batch wajib diisi.'); return
    }
    setProsesBatch(true)
    try {
      const n = await updateSkBatch(modalBatch.batch.records.map((u) => u.id), info, user?.nama || 'Tim Publikasi Ilmiah')
      toastSukses(n + ' usulan pada batch SK berhasil diperbarui.')
      setModalBatch(null); onSegar && onSegar()
    } catch (e) { toastGagal(e?.message || 'Gagal memperbarui SK.') }
    setProsesBatch(false)
  }
  async function konfirmasiHapusBatch() {
    setProsesBatch(true)
    try {
      const n = await hapusSkBatch(modalBatch.batch.records.map((u) => u.id), user?.nama || 'Tim Publikasi Ilmiah')
      toastSukses('Tanda SK dihapus dari ' + n + ' usulan; usulan kembali ke tab Siap Terbit SK.')
      setModalBatch(null); onSegar && onSegar()
    } catch (e) { toastGagal(e?.message || 'Gagal menghapus SK.') }
    setProsesBatch(false)
  }

  return (
    <div className="card">
      <h1>Penerbitan SK Direktur</h1>
      <p className="lead">
        Pilih usulan yang telah diterima dan disetujui Ketua P3M untuk diterbitkan SK Penunjukan
        Penerima Bantuan Publikasi Ilmiah — terkelompok per jenis publikasi dan per batch.
        Rekap batch yang terbit siap dicetak sebagai tabel lampiran SK.
      </p>

      <div className="pa-tabs" role="tablist" aria-label="Penerbitan SK">
        {[['siap', 'Siap Terbit SK', kandidat.length],
          ['batch', 'Batch SK Sudah Terbit', batchList.length]].map(([id, label, jml]) => (
          <button key={id} type="button" role="tab" aria-selected={tabSk === id}
            className={'pa-tab' + (tabSk === id ? ' aktif' : '')}
            onClick={() => setTabSk(id)}>
            {label}<span className="pa-tab-angka">{jml}</span>
          </button>
        ))}
      </div>

      {tabSk === 'siap' && (
      <section className="hub-seksi" aria-label="Siap Terbit SK">
      {kandidat.length === 0 ? (
        <p className="petunjuk">Belum ada usulan yang siap diterbitkan SK-nya. Usulan muncul di sini setelah diterima Admin dan disetujui Ketua P3M.</p>
      ) : (
        <>
          <div className="sk-form">
            <div className="field">
              <label htmlFor="sk-nomor">Nomor SK Direktur</label>
              <input id="sk-nomor" type="text" value={nomorSk} onChange={(e) => setNomorSk(e.target.value)}
                placeholder="Contoh: 123/PL7/PI/2026" />
            </div>
            <div className="field">
              <label htmlFor="sk-tanggal">Tanggal SK</label>
              <input id="sk-tanggal" type="date" value={tanggalSk} onChange={(e) => setTanggalSk(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="sk-batch">Nama Batch Usulan</label>
              <input id="sk-batch" type="text" value={namaBatch} onChange={(e) => setNamaBatch(e.target.value)}
                placeholder="Contoh: Batch 1" />
            </div>
          </div>

          <p className="petunjuk" style={{ marginTop: 8 }}>
            Kelengkapan penerbitan: Nomor SK {nomorSk.trim() ? 'terisi ✓' : 'belum diisi'} · Tanggal SK {tanggalSk ? 'terisi ✓' : 'belum diisi'} · Nama Batch {namaBatch.trim() ? 'terisi ✓' : 'belum diisi'} · Pilihan {idsTerpilih.length} usulan.
          </p>
          <div className="chip-row" role="tablist" aria-label="Sub tab Jenis Bantuan" style={{ marginTop: 12 }}>
            {subTabList.map((t) => (
              <button key={t.id} type="button" role="tab" aria-selected={subTabJenis === t.id}
                className={'chip' + (subTabJenis === t.id ? ' aktif' : '')}
                onClick={() => setSubTabJenis(t.id)}>
                {t.label} ({t.jumlah})
              </button>
            ))}
          </div>
          <div className="sk-form" style={{ marginTop: 4 }}>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="sk-cari">Cari Kandidat</label>
              <input id="sk-cari" type="search" value={cariKandidat}
                onChange={(e) => setCariKandidat(e.target.value)}
                placeholder="Nomor registrasi, nama pengusul, atau judul…" />
            </div>
          </div>
          {cariKandidat && <p className="petunjuk">Menampilkan {kandidatTampil.length} dari {kandidatJenis.length} kandidat pada sub tab ini sesuai pencarian.</p>}
          {grupKandidat.length === 0 && <Kosong ringkas ikon="sk" judul="Tidak ada kandidat yang cocok" deskripsi="Tidak ada kandidat yang cocok dengan pencarian/jenis bantuan saat ini." />}

          {grupKandidat.map((g) => (
            <GrupKandidatSk key={g.kategori.id} g={g} terpilih={terpilih} alihkan={alihkan}
              alihkanGrup={alihkanGrup} nilaiNominal={nilaiNominal} setNominal={setNominal} nominalAngka={nominalAngka} />
          ))}

          <div className="sk-bar-bawah">
            <button type="button" className="btn primer" onClick={terbitkan} disabled={idsTerpilih.length === 0}>
              <Ikon nama="sk" /> Tandai Terbit SK ({idsTerpilih.length} usulan)
            </button>
            <button type="button" className="btn sekunder" onClick={cetakDraf} disabled={idsTerpilih.length === 0}><Ikon nama="cetak" /> Cetak Draf Rekap Pilihan</button>
            <span className="petunjuk">
              Total terpilih: <strong>{formatRp(totalTerpilih)}</strong>
              {nolTerpilih > 0 && <> · <span className="sk-peringatan">{nolTerpilih} usulan terpilih belum bernominal</span></>}
              {idsTerpilih.length === 0 && <> · Centang usulan pada tabel untuk memilih.</>}
            </span>
          </div>
          <p className="petunjuk">
            Nominal terisi awal dari estimasi plafon (SK 046/2026 + ketetapan 2 Des 2026
            untuk Scopus Q4, Sinta 1, dan Sinta 6; klaim Pengelola OJS tidak memiliki
            estimasi — isi nominalnya secara manual).
            Setelah ditandai terbit, usulan berpindah ke tab Batch SK Sudah Terbit.
          </p>
        </>
      )}
      </section>
      )}

      {tabSk === 'batch' && (
      <section className="hub-seksi" aria-label="Batch SK Sudah Terbit">
      <div className="sk-batch-ringkas" aria-label="Ringkasan batch SK">
        <div className="kotak"><div className="angka">{batchList.length}</div><div className="label">Batch SK Terbit</div></div>
        <div className="kotak"><div className="angka">{batchList.reduce((x, b) => x + b.records.length, 0)}</div><div className="label">Usulan Ber-SK</div></div>
        <div className="kotak"><div className="angka">{formatRp(batchList.reduce((x, b) => x + totalBatch(b), 0))}</div><div className="label">Total Nilai Bantuan</div></div>
        <div className="kotak"><div className="angka">{batchList.reduce((x, b) => x + b.records.filter((u) => u.keuangan).length, 0)}</div><div className="label">Sudah di Keuangan</div></div>
      </div>
      <div className="chip-row" role="tablist" aria-label="Sub tab Jenis Bantuan batch SK">
        {subTabBatchList.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={subTabJenisBatch === t.id}
            className={'chip' + (subTabJenisBatch === t.id ? ' aktif' : '')}
            onClick={() => setSubTabJenisBatch(t.id)}>
            {t.label} ({t.jumlah})
          </button>
        ))}
      </div>
      {subTabJenisBatch !== 'semua' && (
        <p className="petunjuk">Menampilkan batch yang memuat jenis bantuan ini; angka pada sub tab adalah jumlah usulan. Preview, Update, dan Hapus tetap berlaku untuk seluruh isi batch.</p>
      )}
      <div className="sk-form" style={{ marginTop: 0 }}>
        <div className="field" style={{ gridColumn: 'span 2' }}>
          <label htmlFor="sk-cari-batch">Pencarian Batch SK</label>
          <input id="sk-cari-batch" type="search" value={cariBatch}
            onChange={(e) => setCariBatch(e.target.value)}
            placeholder="Nama batch, nomor SK, tanggal, nomor registrasi, nama pengusul, atau judul…" />
        </div>
        <div className="field">
          <label htmlFor="sk-urut-batch">Urutkan</label>
          <select id="sk-urut-batch" value={urutBatch} onChange={(e) => setUrutBatch(e.target.value)}>
            <option value="terbaru">Tanggal SK Terbaru</option>
            <option value="terlama">Tanggal SK Terlama</option>
            <option value="total">Total Nilai Terbesar</option>
            <option value="nama">Nama Batch (A–Z)</option>
          </select>
        </div>
      </div>
      {cariBatch && (
        <p className="petunjuk">Menampilkan {batchTampil.length} dari {batchJenis.length} batch pada sub tab ini sesuai pencarian.{' '}
          <button type="button" className="btn sekunder kecil" onClick={() => setCariBatch('')}>Atur Ulang Pencarian</button>
        </p>
      )}
      {batchTampil.length === 0 ? (
        <Kosong ikon="sk"
          judul={batchList.length === 0 ? 'Belum ada batch SK' : 'Tidak ada batch yang cocok'}
          deskripsi={batchList.length === 0
            ? 'Batch SK yang diterbitkan akan tampil di sini beserta rekapnya.'
            : 'Tidak ada batch SK yang cocok dengan jenis bantuan/pencarian saat ini.'} />
      ) : (
        <>
        {pgBatch.potong.map((b) => {
          const jenisHitung = {}
          for (const u of b.records) {
            const j = JENIS_BANTUAN.find((x) => x.id === jenisBantuanDariUsulan(u))
            const label = j ? j.label : 'Tidak Terklasifikasi'
            jenisHitung[label] = (jenisHitung[label] || 0) + 1
          }
          const berkeuangan = b.records.filter((u) => u.keuangan).length
          return (
          <article key={b.kunci} className="sk-batch-kartu">
            <div className="sk-batch-kepala">
              <div>
                <h3 className="sk-batch-judul">{b.batch}</h3>
                <div className="sk-batch-nomor">Nomor SK Direktur: <strong>{b.nomor}</strong></div>
              </div>
              <span className={'pa-pill ' + (berkeuangan === b.records.length ? 'pa-hijau' : berkeuangan > 0 ? 'pa-amber' : 'pa-abu')}>
                {berkeuangan === b.records.length ? 'Semua Sudah di Keuangan' : berkeuangan > 0 ? berkeuangan + ' dari ' + b.records.length + ' di Keuangan' : 'Belum di Keuangan'}
              </span>
            </div>
            <div className="sk-batch-meta">
              <div><div className="label">Tanggal SK</div><div className="nilai">{b.tanggal ? formatTanggalId(b.tanggal) : '-'}</div></div>
              <div><div className="label">Jumlah Usulan</div><div className="nilai">{b.records.length} usulan</div></div>
              <div><div className="label">Total Nilai Bantuan</div><div className="nilai">{formatRp(totalBatch(b))}</div></div>
            </div>
            <div className="sk-batch-jenis">
              {Object.entries(jenisHitung).map(([label, jml]) => (
                <span key={label} className="pa-pill pa-abu">{label}: {jml}</span>
              ))}
            </div>
            <div className="sk-batch-aksi">
              <button type="button" className="btn sekunder kecil"
                onClick={() => setModalBatch({ mode: 'preview', batch: b })}>Preview</button>
              <button type="button" className="btn sekunder kecil"
                onClick={() => setModalBatch({ mode: 'update', batch: b })}>Update</button>
              <button type="button" className="btn bahaya kecil"
                onClick={() => setModalBatch({ mode: 'hapus', batch: b })}>Hapus</button>
              <span style={{ flex: 1 }} />
              <button type="button" className="btn primer kecil"
                onClick={() => cetakHtml(bangunHtmlRekap(b.records, b))}>
                <Ikon nama="cetak" /> Cetak Rekap SK
              </button>
            </div>
          </article>
          )
        })}
          <Paginasi pg={pgBatch} satuan="batch" />
        </>
      )}
      </section>
      )}
      {modalBatch && (
        <ModalBatchSk mode={modalBatch.mode} batch={modalBatch.batch}
          onTutup={() => setModalBatch(null)}
          onSimpanUpdate={simpanUpdateBatch}
          onKonfirmasiHapus={konfirmasiHapusBatch}
          proses={prosesBatch} />
      )}
    </div>
  )
}
