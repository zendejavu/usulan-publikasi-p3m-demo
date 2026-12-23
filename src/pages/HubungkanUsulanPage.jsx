import { useEffect, useMemo, useState } from 'react'
import { ambilSemuaUser } from '../services/authService.js'
import { hubungkanUsulan, editDataUsulan } from '../services/usulanService.js'
import { DAFTAR_JURUSAN } from '../data/jurusanProdi.js'
import { statusInfo } from '../data/akses.js'
import { formatTanggalId } from '../utils/format.js'
import { toastSukses, toastGagal } from '../utils/toast.js'
import { usePaginasi } from '../utils/paginasi.js'
import Paginasi from '../components/Paginasi.jsx'
import Kosong from '../components/Kosong.jsx'

// Menu Pengaturan Master → Hubungkan Usulan (Tim Publikasi Ilmiah):
// (1) menghubungkan usulan yang emailnya kosong / tidak terdaftar
// sebagai akun ke akun pengusul yang benar, agar usulan terlihat
// oleh pemiliknya; (2) mengoreksi data dasar usulan (nama, email,
// judul, jurusan, program studi). Semua perubahan tercatat pada
// riwayat usulan sebagai koreksi data administrasi.

const TOKEN_GELAR = new Set([
  'st', 'mt', 'se', 'msi', 'phd', 'dr', 'prof', 'ir', 'sst', 'skom', 'mkom',
  'spd', 'mpd', 'ssi', 'mm', 'mhum', 'sh', 'mh', 'amd', 'apt', 'drs', 'dra',
  'h', 'hj', 's', 'm', 'd', 'b', 'sc', 'eng', 'ipm', 'asean',
])

function tokenNama(nama) {
  const bersih = String(nama || '').split(',')[0].toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z ]+/g, ' ')
  return new Set(bersih.split(/\s+/).filter((k) => k && !TOKEN_GELAR.has(k)))
}

// Usulan akun yang paling mungkin pemilik record, berdasarkan
// kemiripan nama. Hanya saran — admin yang memutuskan.
function saranAkun(rec, users) {
  const token = tokenNama(rec.nama)
  if (!token.size) return null
  let terbaik = null
  let skorTerbaik = 0
  for (const u of users) {
    const t = tokenNama(u.nama)
    if (!t.size) continue
    let sama = 0
    for (const k of token) if (t.has(k)) sama++
    const skor = sama / Math.max(token.size, t.size)
    if (skor > skorTerbaik) { skorTerbaik = skor; terbaik = u }
  }
  return skorTerbaik >= 0.6 ? terbaik : null
}


const LABEL_FIELD = {
  namaLengkap: 'Nama lengkap', email: 'Email', jurusan: 'Jurusan',
  programStudi: 'Program studi', judulArtikel: 'Judul artikel',
  judulBuku: 'Judul buku', judulMakalah: 'Judul makalah',
  namaJurnalOjs: 'Nama jurnal OJS', namaJurnal: 'Nama jurnal',
  doi: 'DOI', isbn: 'ISBN', isbnBuku: 'ISBN buku', isbnProsiding: 'ISBN prosiding',
  penerbit: 'Penerbit', tahunTerbit: 'Tahun terbit', namaSeminar: 'Nama seminar',
  tanggalSeminar: 'Tanggal seminar', penulis: 'Penulis', anggota: 'Anggota',
  indeksasi: 'Indeksasi', quartile: 'Quartile', sinta: 'Sinta',
}

// Preview detail ringkas satu usulan (tab Koreksi Data): identitas,
// status, SK/keuangan, isian data utama, dan riwayat terakhir —
// agar admin yakin record yang dikoreksi adalah yang dimaksud.
function PreviewDetail({ rec }) {
  const data = rec.data || {}
  const isian = Object.entries(LABEL_FIELD)
    .filter(([k]) => data[k] !== undefined && data[k] !== null && String(data[k]).trim() !== '')
    .map(([k, label]) => [label, String(data[k])])
  const riwayat = Array.isArray(rec.riwayat) ? rec.riwayat.slice(-5).reverse() : []
  return (
    <div className="hub-preview">
      <div className="hub-preview-grid">
        <div><span>Nomor</span><strong>{rec.nomor}</strong></div>
        <div><span>Status</span><strong>{statusInfo(rec.status).label}</strong></div>
        <div><span>Kategori</span><strong>{rec.kategori || '-'}</strong></div>
        <div><span>Pengusul</span><strong>{rec.nama || '-'}</strong></div>
        <div><span>Email record</span><strong>{rec.email || '— kosong —'}</strong></div>
        <div><span>Masuk</span><strong>{formatTanggalId(String(rec.dibuat || '').slice(0, 10))}</strong></div>
        <div><span>SK</span><strong>{rec.sk?.nomor ? rec.sk.nomor + (rec.sk.batch ? ' (' + rec.sk.batch + ')' : '') : 'belum terbit'}</strong></div>
        <div><span>Keuangan</span><strong>{rec.keuangan ? 'Sudah di Keuangan ' + formatTanggalId(rec.keuangan.waktu) : 'belum'}</strong></div>
      </div>
      {isian.length > 0 && (
        <dl className="hub-preview-isian">
          {isian.map(([label, nilai]) => (
            <div key={label}><dt>{label}</dt><dd>{nilai}</dd></div>
          ))}
        </dl>
      )}
      {riwayat.length > 0 && (
        <div className="hub-preview-riwayat">
          <strong>Riwayat terakhir</strong>
          <ul>
            {riwayat.map((r, i) => (
              <li key={i}>
                {formatTanggalId(String(r.waktu || '').slice(0, 10))} — {statusInfo(r.status)?.label || r.status}
                {r.oleh ? ' oleh ' + r.oleh : ''}{r.catatan ? ': ' + r.catatan : ''}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function PemilihAkun({ users, terpilih, onPilih }) {
  const [kata, setKata] = useState('')
  const hasil = useMemo(() => {
    const k = kata.trim().toLowerCase()
    if (k.length < 2) return []
    return users.filter((u) =>
      [u.nama, u.email, u.nidn].filter(Boolean).join(' ').toLowerCase().includes(k),
    ).slice(0, 8)
  }, [kata, users])
  if (terpilih) {
    return (
      <div className="pemilih-akun-terpilih">
        <span><strong>{terpilih.nama}</strong> · {terpilih.email}</span>
        <button type="button" className="btn sekunder kecil" onClick={() => onPilih(null)}>Ganti</button>
      </div>
    )
  }
  return (
    <div className="pemilih-akun">
      <input type="search" value={kata} onChange={(e) => setKata(e.target.value)}
        placeholder="Cari akun: nama / email / NIDN…" aria-label="Cari akun pengusul" />
      {hasil.length > 0 && (
        <ul className="pemilih-akun-hasil">
          {hasil.map((u) => (
            <li key={u.email}>
              <button type="button" onClick={() => { onPilih(u); setKata('') }}>
                <strong>{u.nama}</strong>
                <span>{u.email}{u.jurusan ? ' · ' + u.jurusan : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function BarisHubungkan({ rec, users, user, onSegar }) {
  const [akun, setAkun] = useState(null)
  const [proses, setProses] = useState(false)
  const saran = useMemo(() => saranAkun(rec, users), [rec, users])

  async function hubungkan() {
    if (!akun || proses) return
    setProses(true)
    try {
      await hubungkanUsulan(rec.id, akun.email, user?.nama)
      toastSukses(rec.nomor + ' terhubung ke akun ' + akun.email + '.')
      onSegar && onSegar()
    } catch (e) {
      toastGagal('Gagal menghubungkan: ' + (e?.message || 'terjadi kesalahan.'))
    } finally {
      setProses(false)
    }
  }

  return (
    <div className="usulan-item">
      <h3>{rec.judul}</h3>
      <div className="usulan-meta">
        <span>No. {rec.nomor}</span>
        <span>{rec.nama}</span>
        <span>{rec.email ? 'Email record: ' + rec.email : 'Email record: — kosong —'}</span>
        <span>{rec.kategori || '-'}</span>
        <span>{statusInfo(rec.status).label}</span>
        <span>Masuk {formatTanggalId(String(rec.dibuat).slice(0, 10))}</span>
      </div>
      {saran && !akun && (
        <p className="petunjuk" style={{ margin: '8px 0 0' }}>
          Kemungkinan pemilik: <strong>{saran.nama}</strong> ({saran.email}){' '}
          <button type="button" className="btn sekunder kecil" onClick={() => setAkun(saran)}>
            Pakai akun ini
          </button>
        </p>
      )}
      <div className="hubungkan-aksi">
        <PemilihAkun users={users} terpilih={akun} onPilih={setAkun} />
        <button type="button" className="btn primer kecil" disabled={!akun || proses}
          onClick={hubungkan}>
          Hubungkan ke Akun Ini
        </button>
      </div>
    </div>
  )
}

export default function HubungkanUsulanPage({ usulan, user, onSegar }) {
  const [users, setUsers] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [cari, setCari] = useState('')
  const [cariEdit, setCariEdit] = useState('')
  const [recEdit, setRecEdit] = useState(null)
  const [form, setForm] = useState({ nama: '', email: '', judul: '', jurusan: '', programStudi: '' })
  const [proses, setProses] = useState(false)
  const [tab, setTab] = useState('tanpa-akun')
  const [previewId, setPreviewId] = useState(null)

  useEffect(() => {
    let hidup = true
    Promise.resolve().then(() => ambilSemuaUser())
      .then((d) => { if (hidup) setUsers(d || []) })
      .catch(() => { if (hidup) setUsers([]) })
      .finally(() => { if (hidup) setMemuat(false) })
    return () => { hidup = false }
  }, [])

  const emailTerdaftar = useMemo(
    () => new Set(users.map((u) => String(u.email || '').toLowerCase())), [users])
  const tanpaAkun = useMemo(
    () => usulan.filter((u) => u.status !== 'draft' &&
      (!u.email || !emailTerdaftar.has(String(u.email).toLowerCase()))),
    [usulan, emailTerdaftar])
  const tanpaEmail = tanpaAkun.filter((u) => !u.email).length

  const cocok = (u, kata) => {
    if (!kata.trim()) return true
    const teks = [u.nomor, u.nama, u.email, u.judul, u.kategori]
      .filter(Boolean).join(' ').toLowerCase()
    return kata.toLowerCase().split(/\s+/).every((k) => teks.includes(k))
  }
  const tampil = tanpaAkun.filter((u) => cocok(u, cari))
  const pg = usePaginasi(tampil, { awal: 10, kunciReset: cari })
  const semuaKoreksi = useMemo(
    () => usulan.filter((u) => u.status !== 'draft' && cocok(u, cariEdit)),
    [usulan, cariEdit])
  const pgEdit = usePaginasi(semuaKoreksi, { awal: 10, kunciReset: cariEdit })

  function mulaiEdit(rec) {
    setRecEdit(rec)
    setForm({
      nama: rec.nama || '',
      email: rec.email || '',
      judul: rec.judul || '',
      jurusan: rec.data?.jurusan || '',
      programStudi: rec.data?.programStudi || '',
    })
  }

  async function simpanEdit() {
    if (!recEdit || proses) return
    setProses(true)
    try {
      await editDataUsulan(recEdit.id, form, user?.nama)
      toastSukses('Data ' + recEdit.nomor + ' diperbarui dan tercatat di riwayat.')
      setRecEdit(null)
      setCariEdit('')
      onSegar && onSegar()
    } catch (e) {
      toastGagal('Gagal menyimpan: ' + (e?.message || 'terjadi kesalahan.'))
    } finally {
      setProses(false)
    }
  }

  const emailFormTerdaftar = !form.email ||
    emailTerdaftar.has(form.email.trim().toLowerCase())

  return (
    <div className="card">
      <h2>Hubungkan Usulan &amp; Koreksi Data</h2>
      <p className="lead">
        Usulan hanya terlihat oleh pemiliknya bila email pada record sama dengan
        email akun terdaftar. Halaman ini menghubungkan usulan yang emailnya
        kosong atau tidak terdaftar ke akun yang benar, dan mengoreksi data
        dasar usulan. Setiap perubahan tercatat pada riwayat usulan.
      </p>

      <div className="pa-tabs" role="tablist" aria-label="Bagian Hubungkan Usulan" style={{ marginTop: 14 }}>
        <button type="button" role="tab" aria-selected={tab === 'tanpa-akun'}
          className={'pa-tab' + (tab === 'tanpa-akun' ? ' aktif' : '')}
          onClick={() => setTab('tanpa-akun')}>
          Usulan Tanpa Akun Terhubung
          <span className="pa-tab-angka">{memuat ? '…' : tanpaAkun.length}</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'koreksi'}
          className={'pa-tab' + (tab === 'koreksi' ? ' aktif' : '')}
          onClick={() => setTab('koreksi')}>
          Koreksi Data Usulan
          <span className="pa-tab-angka">{usulan.filter((u) => u.status !== 'draft').length}</span>
        </button>
      </div>

      {tab === 'tanpa-akun' && (
      <section className="hub-seksi" aria-label="Usulan Tanpa Akun Terhubung">
      <h3 className="hub-seksi-judul">
        Usulan Tanpa Akun Terhubung ({memuat ? '…' : tanpaAkun.length})
      </h3>
      {!memuat && (
        <p className="petunjuk">
          {tanpaEmail} usulan tanpa email dan {tanpaAkun.length - tanpaEmail} usulan
          beremail tidak terdaftar. Pilih akun pemilik yang benar untuk tiap usulan;
          saran nama hanya bantuan — keputusan tetap pada Tim Publikasi Ilmiah.
        </p>
      )}
      <div className="rekap-filter" style={{ marginBottom: 8 }}>
        <div className="field" style={{ flex: '1 1 280px' }}>
          <label htmlFor="hub-cari">Cari usulan (nomor, nama, judul)</label>
          <input id="hub-cari" type="search" value={cari}
            onChange={(e) => setCari(e.target.value)} placeholder="Ketik kata kunci…" />
        </div>
      </div>
      {memuat ? (
        <p className="petunjuk">Memuat daftar akun…</p>
      ) : tampil.length === 0 ? (
        <Kosong ikon="setuju" judul="Semua usulan sudah terhubung"
          deskripsi={tanpaAkun.length === 0
            ? 'Tidak ada usulan tanpa akun terhubung. Seluruh usulan terlihat oleh pemiliknya.'
            : 'Tidak ada usulan tanpa akun yang cocok dengan pencarian.'} />
      ) : (
        <>
          {pg.potong.map((rec) => (
            <BarisHubungkan key={rec.id} rec={rec} users={users} user={user} onSegar={onSegar} />
          ))}
          <Paginasi pg={pg} />
        </>
      )}

      </section>
      )}

      {tab === 'koreksi' && (
      <section className="hub-seksi" aria-label="Koreksi Data Usulan">
      <h3 className="hub-seksi-judul">Koreksi Data Usulan</h3>
      <p className="petunjuk">
        Cari usulan mana pun untuk mengoreksi nama pengusul, email, judul,
        jurusan, atau program studi — misalnya salah ketik dari impor spreadsheet.
      </p>
      {!recEdit && (
        <>
          <div className="rekap-filter" style={{ marginBottom: 8 }}>
            <div className="field" style={{ flex: '1 1 280px' }}>
              <label htmlFor="edit-cari">Cari usulan (nomor, nama, judul, email)</label>
              <input id="edit-cari" type="search" value={cariEdit}
                onChange={(e) => setCariEdit(e.target.value)} placeholder="Ketik kata kunci untuk menyaring…" />
            </div>
          </div>
          {semuaKoreksi.length === 0 ? (
            <Kosong judul="Tidak ada usulan yang cocok"
              deskripsi="Tidak ada usulan yang cocok dengan pencarian. Coba kata kunci lain." />
          ) : (
            <>
              {pgEdit.potong.map((rec) => (
                <div className="usulan-item" key={rec.id}>
                  <h3>{rec.judul}</h3>
                  <div className="usulan-meta">
                    <span>No. {rec.nomor}</span>
                    <span>{rec.nama}</span>
                    <span>{rec.email || '— tanpa email —'}</span>
                    <span>{rec.kategori || '-'}</span>
                    <span>{statusInfo(rec.status).label}</span>
                  </div>
                  {previewId === rec.id && <PreviewDetail rec={rec} />}
                  <div className="aksi-row">
                    <button type="button" className="btn sekunder kecil"
                      aria-expanded={previewId === rec.id}
                      onClick={() => setPreviewId(previewId === rec.id ? null : rec.id)}>
                      {previewId === rec.id ? 'Tutup Detail' : 'Lihat Detail'}
                    </button>
                    <button type="button" className="btn primer kecil" onClick={() => mulaiEdit(rec)}>
                      Koreksi Data
                    </button>
                  </div>
                </div>
              ))}
              <Paginasi pg={pgEdit} />
            </>
          )}
        </>
      )}
      {recEdit && (
        <div className="usulan-item">
          <h3>{recEdit.nomor} — {recEdit.kategori || 'Usulan'}</h3>
          <div className="sk-form" style={{ marginTop: 10 }}>
            <div className="field">
              <label htmlFor="edit-nama">Nama Pengusul</label>
              <input id="edit-nama" type="text" value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="edit-email">Email Pengusul</label>
              <input id="edit-email" type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="edit-judul">Judul / Kegiatan</label>
              <input id="edit-judul" type="text" value={form.judul}
                onChange={(e) => setForm({ ...form, judul: e.target.value })} />
            </div>
            <div className="field">
              <label htmlFor="edit-jurusan">Jurusan</label>
              <select id="edit-jurusan" value={form.jurusan}
                onChange={(e) => setForm({ ...form, jurusan: e.target.value })}>
                <option value="">— belum diisi —</option>
                {form.jurusan && !DAFTAR_JURUSAN.includes(form.jurusan) && (
                  <option value={form.jurusan}>{form.jurusan} (nilai lama)</option>
                )}
                {DAFTAR_JURUSAN.map((j) => <option key={j} value={j}>{j}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="edit-prodi">Program Studi</label>
              <input id="edit-prodi" type="text" value={form.programStudi}
                onChange={(e) => setForm({ ...form, programStudi: e.target.value })} />
            </div>
          </div>
          {!emailFormTerdaftar && (
            <p className="petunjuk" style={{ color: '#92400E' }}>
              Perhatian: email ini belum terdaftar sebagai akun, sehingga usulan
              belum akan terlihat oleh pemiliknya. Gunakan tab Usulan Tanpa Akun Terhubung untuk memilih akun yang benar.
            </p>
          )}
          <div className="aksi-row">
            <button type="button" className="btn primer kecil" disabled={proses} onClick={simpanEdit}>
              Simpan Koreksi
            </button>
            <button type="button" className="btn sekunder kecil" onClick={() => setRecEdit(null)}>
              Batal
            </button>
          </div>
        </div>
      )}
      </section>
      )}
    </div>
  )
}
