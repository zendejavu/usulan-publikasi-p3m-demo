import { useMemo, useState } from 'react'
import StatusBadge from '../components/StatusBadge.jsx'
import Kosong from '../components/Kosong.jsx'
import { simpanIku6 } from '../services/usulanService.js'
import { toastSukses, toastGagal } from '../utils/toast.js'

// Menu khusus IKU 6 (Tim Publikasi Ilmiah & Ketua P3M): pencatatan
// 7 field IKU 6 per usulan publikasi (jurnal/seminar) dan perhitungan
// bobotnya. Bobot: Q1 1,00; Q2 0,75; Q3 0,50; Q4 0,25; prosiding
// Scopus 0,25; bonus kolaborasi internasional +0,25.
//
// Batas penyebut: persentase IKU 6 resmi memakai total seluruh
// publikasi POLNES, termasuk publikasi di luar usulan bantuan.
// Halaman ini hanya memuat usulan bantuan TERBIT, jadi persentase
// dari data TERBIT saja bukan angka resmi; penyebut total publikasi
// POLNES dapat dimasukkan manual untuk perhitungan yang lengkap.
const BOBOT_KUARTIL = { Q1: 1, Q2: 0.75, Q3: 0.5, Q4: 0.25 }
const BOBOT_PROSIDING = 0.25
const BONUS_KOLABORASI = 0.25

const FORM_AWAL = {
  doiAktif: '', kuartil: '', afiliasiPolnes: '',
  kolaborasiInternasional: '', mitraIndustri: '',
  jenisPublikasi: '', penerbit: '', tanggalCekIndeks: '',
}

function bobotIku6(iku6) {
  if (!iku6) return null
  let bobot = null
  if (iku6.jenisPublikasi === 'prosiding') bobot = BOBOT_PROSIDING
  else if (BOBOT_KUARTIL[iku6.kuartil] !== undefined) bobot = BOBOT_KUARTIL[iku6.kuartil]
  if (bobot === null) return null
  if (iku6.kolaborasiInternasional === true) bobot += BONUS_KOLABORASI
  return bobot
}

function terisi(iku6) {
  if (!iku6) return false
  return Boolean(iku6.kuartil || iku6.jenisPublikasi || iku6.penerbit
    || iku6.tanggalCekIndeks || iku6.doiAktif !== null && iku6.doiAktif !== undefined)
}

function formatBobot(n) {
  return n === null || n === undefined ? '—' : n.toFixed(2).replace('.', ',')
}

function keForm(u) {
  const d = u.data || {}
  const k = u.iku6 || {}
  const yaTidak = (v) => (v === true ? 'ya' : v === false ? 'tidak' : '')
  const kuartilDariData = /Scopus (Q[1-4])/.exec(String(d.peringkatJurnal || ''))?.[1] || ''
  return {
    doiAktif: yaTidak(k.doiAktif),
    kuartil: k.kuartil || kuartilDariData,
    afiliasiPolnes: yaTidak(k.afiliasiPolnes),
    kolaborasiInternasional: yaTidak(k.kolaborasiInternasional),
    mitraIndustri: yaTidak(k.mitraIndustri),
    jenisPublikasi: k.jenisPublikasi
      || (u.kategoriId === 'seminar' ? 'prosiding' : u.kategoriId === 'jurnal' ? 'jurnal' : ''),
    penerbit: k.penerbit || d.penerbitJurnal || d.penyelenggaraSeminar || '',
    tanggalCekIndeks: k.tanggalCekIndeks || '',
  }
}

function dariForm(f) {
  const yaTidak = (v) => (v === 'ya' ? true : v === 'tidak' ? false : null)
  return {
    doiAktif: yaTidak(f.doiAktif),
    kuartil: f.kuartil,
    afiliasiPolnes: yaTidak(f.afiliasiPolnes),
    kolaborasiInternasional: yaTidak(f.kolaborasiInternasional),
    mitraIndustri: yaTidak(f.mitraIndustri),
    jenisPublikasi: f.jenisPublikasi,
    penerbit: f.penerbit.trim(),
    tanggalCekIndeks: f.tanggalCekIndeks,
  }
}

function PilihanYaTidak({ label, nilai, onUbah }) {
  return (
    <label className="iku6-field">
      <span>{label}</span>
      <select value={nilai} onChange={(e) => onUbah(e.target.value)}>
        <option value="">Belum dicek</option>
        <option value="ya">Ya</option>
        <option value="tidak">Tidak</option>
      </select>
    </label>
  )
}

export default function Iku6Page({ usulan, user, onSegar }) {
  const [cari, setCari] = useState('')
  const [filterStatus, setFilterStatus] = useState('diterima')
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(FORM_AWAL)
  const [menyimpan, setMenyimpan] = useState(false)
  const [penyebutManual, setPenyebutManual] = useState('')

  const kandidat = useMemo(() => (usulan || []).filter((u) =>
    u.status !== 'draft' && (u.kategoriId === 'jurnal' || u.kategoriId === 'seminar')),
  [usulan])

  const diterima = kandidat.filter((u) => u.status === 'diterima')
  const terhitung = diterima.filter((u) => bobotIku6(u.iku6) !== null)
  const totalBobot = terhitung.reduce((s, u) => s + bobotIku6(u.iku6), 0)
  const penyebut = Number(penyebutManual) > 0 ? Number(penyebutManual) : null
  const persenTerbit = diterima.length ? (totalBobot / diterima.length) * 100 : null
  const persenPenyebut = penyebut ? (totalBobot / penyebut) * 100 : null

  const tampil = kandidat.filter((u) => {
    if (filterStatus !== 'semua' && u.status !== filterStatus) return false
    const q = cari.trim().toLowerCase()
    if (!q) return true
    return [u.nomor, u.nama, u.judul, u.iku6?.penerbit]
      .some((v) => String(v || '').toLowerCase().includes(q))
  })

  function mulaiEdit(u) {
    setEditId(u.id)
    setForm(keForm(u))
  }

  async function simpan(u) {
    setMenyimpan(true)
    try {
      await simpanIku6(u.id, dariForm(form), user?.nama)
      toastSukses('Field IKU 6 ' + u.nomor + ' berhasil disimpan.')
      setEditId(null)
      if (onSegar) onSegar()
    } catch (e) {
      toastGagal(e.message || 'Gagal menyimpan field IKU 6.')
    } finally {
      setMenyimpan(false)
    }
  }

  const ubah = (kunci) => (nilai) => setForm((f) => ({ ...f, [kunci]: nilai }))

  return (
    <div>
      <h2>Perhitungan IKU 6</h2>
      <p className="petunjuk">
        Menu khusus Tim Publikasi Ilmiah dan Ketua P3M untuk mencatat 7 field IKU 6
        (DOI aktif, kuartil tahun terbit, afiliasi POLNES, kolaborasi internasional,
        mitra industri, jurnal vs prosiding, penerbit + tanggal cek indeks) dan melihat
        hasil perhitungan bobotnya. Bobot: Q1 1,00 · Q2 0,75 · Q3 0,50 · Q4 0,25 ·
        prosiding Scopus 0,25 · bonus kolaborasi internasional +0,25.
      </p>

      <div className="iku6-ringkasan">
        <div className="iku6-kartu">
          <strong>{formatBobot(totalBobot)}</strong>
          <span>Total bobot IKU 6 dari {terhitung.length} usulan diterima yang fieldnya terisi</span>
        </div>
        <div className="iku6-kartu">
          <strong>{persenTerbit === null ? '—' : persenTerbit.toFixed(2).replace('.', ',') + '%'}</strong>
          <span>Terhadap {diterima.length} usulan bantuan jurnal/seminar berstatus diterima di TERBIT — bukan persentase resmi</span>
        </div>
        <div className="iku6-kartu">
          <strong>{persenPenyebut === null ? '—' : persenPenyebut.toFixed(2).replace('.', ',') + '%'}</strong>
          <span>{penyebut
            ? 'Terhadap total publikasi POLNES yang dimasukkan (' + penyebut + ')'
            : 'Isi total publikasi POLNES di bawah untuk persentase berpenyebut lengkap'}</span>
        </div>
      </div>

      <div className="catatan-box" style={{ margin: '12px 0' }}>
        <strong>Batas penyebut:</strong> persentase IKU 6 resmi dihitung terhadap total
        seluruh publikasi POLNES, termasuk publikasi di luar usulan bantuan. Data di
        halaman ini hanya usulan bantuan TERBIT, sehingga persentase dari data TERBIT
        saja belum mencakup publikasi di luar usulan bantuan dan tidak boleh dinyatakan
        sebagai angka IKU 6 resmi.
        <label className="iku6-field" style={{ marginTop: 10, maxWidth: 340 }}>
          <span>Total publikasi POLNES (penyebut, bila sudah diketahui)</span>
          <input type="number" min="0" inputMode="numeric" value={penyebutManual}
            onChange={(e) => setPenyebutManual(e.target.value)}
            placeholder="mis. 320" />
        </label>
      </div>

      <div className="iku6-saring">
        <input type="search" value={cari} onChange={(e) => setCari(e.target.value)}
          placeholder="Cari nomor, pengusul, judul, penerbit…" aria-label="Cari usulan IKU 6" />
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}
          aria-label="Filter status usulan">
          <option value="diterima">Status: Diterima</option>
          <option value="semua">Semua status (selain draft)</option>
          <option value="terkirim">Menunggu Verifikasi</option>
          <option value="diperbaiki">Usulan Diperbaiki</option>
          <option value="ditolak">Usulan Ditolak</option>
        </select>
      </div>
      <p className="petunjuk">
        Menampilkan {tampil.length} dari {kandidat.length} usulan jurnal/seminar.
        Hanya usulan berstatus diterima yang masuk total bobot di atas.
      </p>

      {tampil.length === 0 ? (
        <Kosong pesan="Tidak ada usulan jurnal/seminar yang cocok dengan saringan." />
      ) : tampil.map((u) => {
        const bobot = bobotIku6(u.iku6)
        const sedangEdit = editId === u.id
        return (
          <div className="usulan-item" key={u.id}>
            <h3>{u.judul}</h3>
            <div className="usulan-meta">
              <span>{u.nomor}</span>
              <span>{u.nama}</span>
              <span>{u.kategoriId === 'seminar' ? 'Seminar / Prosiding' : 'Jurnal'}</span>
              <StatusBadge status={u.status} />
              <span className="badge">{terisi(u.iku6)
                ? 'Bobot IKU 6: ' + formatBobot(bobot)
                : 'Field IKU 6 belum diisi'}</span>
            </div>
            {terisi(u.iku6) && !sedangEdit && (
              <p className="petunjuk" style={{ margin: '0 0 8px' }}>
                {[
                  u.iku6.jenisPublikasi === 'prosiding' ? 'Prosiding' : u.iku6.kuartil ? 'Jurnal ' + u.iku6.kuartil : '',
                  u.iku6.doiAktif === true ? 'DOI aktif' : u.iku6.doiAktif === false ? 'DOI belum aktif' : '',
                  u.iku6.afiliasiPolnes === true ? 'Afiliasi POLNES' : '',
                  u.iku6.kolaborasiInternasional === true ? 'Kolaborasi internasional (+0,25)' : '',
                  u.iku6.mitraIndustri === true ? 'Mitra industri' : '',
                  u.iku6.penerbit || '',
                  u.iku6.tanggalCekIndeks ? 'Cek indeks ' + u.iku6.tanggalCekIndeks : '',
                ].filter(Boolean).join(' · ')}
              </p>
            )}
            {!sedangEdit ? (
              <button type="button" className="btn sekunder kecil" onClick={() => mulaiEdit(u)}>
                {terisi(u.iku6) ? 'Ubah Field IKU 6' : 'Isi Field IKU 6'}
              </button>
            ) : (
              <div>
                <div className="iku6-form">
                  <PilihanYaTidak label="1. DOI aktif" nilai={form.doiAktif} onUbah={ubah('doiAktif')} />
                  <label className="iku6-field">
                    <span>2. Kuartil tahun terbit</span>
                    <select value={form.kuartil} onChange={(e) => ubah('kuartil')(e.target.value)}>
                      <option value="">Belum dicek / bukan jurnal Scopus</option>
                      <option value="Q1">Q1 (bobot 1,00)</option>
                      <option value="Q2">Q2 (bobot 0,75)</option>
                      <option value="Q3">Q3 (bobot 0,50)</option>
                      <option value="Q4">Q4 (bobot 0,25)</option>
                    </select>
                  </label>
                  <PilihanYaTidak label="3. Afiliasi POLNES" nilai={form.afiliasiPolnes} onUbah={ubah('afiliasiPolnes')} />
                  <PilihanYaTidak label="4. Kolaborasi internasional (+0,25)" nilai={form.kolaborasiInternasional} onUbah={ubah('kolaborasiInternasional')} />
                  <PilihanYaTidak label="5. Mitra industri" nilai={form.mitraIndustri} onUbah={ubah('mitraIndustri')} />
                  <label className="iku6-field">
                    <span>6. Jurnal vs prosiding</span>
                    <select value={form.jenisPublikasi} onChange={(e) => ubah('jenisPublikasi')(e.target.value)}>
                      <option value="">Belum dicek</option>
                      <option value="jurnal">Jurnal</option>
                      <option value="prosiding">Prosiding Scopus (bobot 0,25)</option>
                    </select>
                  </label>
                  <label className="iku6-field">
                    <span>7a. Penerbit</span>
                    <input type="text" value={form.penerbit}
                      onChange={(e) => ubah('penerbit')(e.target.value)}
                      placeholder="Nama penerbit / publisher" />
                  </label>
                  <label className="iku6-field">
                    <span>7b. Tanggal cek indeks</span>
                    <input type="date" value={form.tanggalCekIndeks}
                      onChange={(e) => ubah('tanggalCekIndeks')(e.target.value)} />
                  </label>
                </div>
                <p className="petunjuk" style={{ margin: '8px 0' }}>
                  Bobot dari isian ini: <strong>{formatBobot(bobotIku6(dariForm(form)))}</strong>
                  {u.status !== 'diterima' && ' (usulan belum berstatus diterima, belum masuk total)'}
                </p>
                <div className="iku6-aksi">
                  <button type="button" className="btn primer kecil" disabled={menyimpan}
                    onClick={() => simpan(u)}>
                    {menyimpan ? 'Menyimpan…' : 'Simpan Field IKU 6'}
                  </button>
                  <button type="button" className="btn sekunder kecil" disabled={menyimpan}
                    onClick={() => setEditId(null)}>Batal</button>
                </div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
