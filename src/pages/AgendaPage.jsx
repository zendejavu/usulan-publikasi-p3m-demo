import { useEffect, useMemo, useState } from 'react'
import { ambilAgenda, simpanAgenda, hapusAgenda, kirimPengingatAgenda } from '../services/agendaService.js'
import { formatTanggalId } from '../utils/format.js'
import { toastSukses, toastGagal } from '../utils/toast.js'
import Kosong from '../components/Kosong.jsx'

// Menu Agenda Tahunan (Tim Publikasi Ilmiah, Fase 1): kalender dan
// daftar agenda publikasi ilmiah setahun, agenda terdekat 30 hari,
// kelola agenda, dan pengingat email manual ke dosen.
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli',
  'Agustus', 'September', 'Oktober', 'November', 'Desember']
const FORM_AWAL = { judul: '', tahapan: '', waktuTeks: '', tanggalMulai: '', pengingatOtomatis: true,
  tanggalSelesai: '', tautan: '', catatan: '' }

function urutAgenda(a, b) {
  const ka = a.tanggalMulai || '9999-99-99'
  const kb = b.tanggalMulai || '9999-99-99'
  return ka < kb ? -1 : ka > kb ? 1 : String(a.judul).localeCompare(String(b.judul))
}

function BarisAgenda({ a, aksi }) {
  return (
    <div className="usulan-item">
      <h3>{a.judul}</h3>
      <div className="usulan-meta">
        {a.tahapan && <span>{a.tahapan}</span>}
        <span>{a.waktuTeks || (a.tanggalMulai ? formatTanggalId(a.tanggalMulai) : 'tanggal belum ditetapkan')}</span>
        {a.tanggalMulai && a.tanggalSelesai && a.tanggalSelesai !== a.tanggalMulai && (
          <span>{formatTanggalId(a.tanggalMulai)} – {formatTanggalId(a.tanggalSelesai)}</span>
        )}
      </div>
      {a.catatan && <p className="petunjuk" style={{ margin: '6px 0 0' }}>{a.catatan}</p>}
      {a.tautan && (
        <p className="petunjuk" style={{ margin: '6px 0 0' }}>
          {a.tautan.split(';').map((t) => t.trim()).filter(Boolean).map((t, i) => (
            t.startsWith('http')
              ? <span key={i}><a href={t} target="_blank" rel="noreferrer">{t}</a>{' '}</span>
              : <span key={i}>{t}{' '}</span>
          ))}
        </p>
      )}
      {aksi}
    </div>
  )
}


const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']

function kunciTanggal(t) {
  return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') +
    '-' + String(t.getDate()).padStart(2, '0')
}

// Kalender bulan profesional: grid 7 kolom (Senin–Minggu), chip agenda
// pada tanggalnya (rentang multi-hari tampil di tiap tanggal), penanda
// hari ini, navigasi bulan, dan detail agenda hari terpilih di bawah.
function KalenderBulan({ agenda, tahun, setTahun, tahunList }) {
  const kini = new Date()
  const [bulan, setBulan] = useState(kini.getMonth())
  const [hariPilih, setHariPilih] = useState(kunciTanggal(kini))

  const agendaPada = (kunci) => agenda.filter((a) =>
    a.tanggalMulai && a.tanggalMulai <= kunci &&
    (a.tanggalSelesai || a.tanggalMulai) >= kunci)

  const awalBulan = new Date(tahun, bulan, 1)
  const geser = (awalBulan.getDay() + 6) % 7 // Senin = kolom pertama
  const jumlahHari = new Date(tahun, bulan + 1, 0).getDate()
  const sel = []
  for (let i = 0; i < geser; i++) sel.push(null)
  for (let d = 1; d <= jumlahHari; d++) sel.push(new Date(tahun, bulan, d))
  while (sel.length % 7) sel.push(null)

  function pindahBulan(delta) {
    const t = new Date(tahun, bulan + delta, 1)
    setTahun(t.getFullYear())
    setBulan(t.getMonth())
  }
  function keHariIni() {
    setTahun(kini.getFullYear())
    setBulan(kini.getMonth())
    setHariPilih(kunciTanggal(kini))
  }

  const agendaHariPilih = agendaPada(hariPilih)
  const tanpaTanggal = agenda.filter((a) => !a.tanggalMulai)

  return (
    <div>
      <div className="kal-kepala">
        <div className="kal-nav">
          <button type="button" className="btn sekunder kecil" aria-label="Bulan sebelumnya"
            onClick={() => pindahBulan(-1)}>‹</button>
          <h3 className="kal-judul">{BULAN[bulan]} {tahun}</h3>
          <button type="button" className="btn sekunder kecil" aria-label="Bulan berikutnya"
            onClick={() => pindahBulan(1)}>›</button>
          <button type="button" className="btn sekunder kecil" onClick={keHariIni}>Hari Ini</button>
        </div>
        <div className="field kal-tahun">
          <label htmlFor="agenda-tahun">Tahun</label>
          <select id="agenda-tahun" value={tahun}
            onChange={(e) => setTahun(Number(e.target.value))}>
            {tahunList.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      </div>

      <div className="kal-grid" role="grid" aria-label={'Kalender ' + BULAN[bulan] + ' ' + tahun}>
        {HARI.map((h) => <div key={h} className="kal-hari-nama">{h.slice(0, 3)}</div>)}
        {sel.map((t, i) => {
          if (!t) return <div key={'kosong-' + i} className="kal-sel kal-sel-kosong" />
          const kunci = kunciTanggal(t)
          const isi = agendaPada(kunci)
          const kelas = 'kal-sel' +
            (kunci === kunciTanggal(kini) ? ' kal-hari-ini' : '') +
            (kunci === hariPilih ? ' kal-terpilih' : '') +
            (t.getDay() === 0 ? ' kal-minggu' : '')
          return (
            <button key={kunci} type="button" className={kelas}
              aria-label={formatTanggalId(kunci) + (isi.length ? ', ' + isi.length + ' agenda' : '')}
              aria-pressed={kunci === hariPilih}
              onClick={() => setHariPilih(kunci)}>
              <span className="kal-tanggal">{t.getDate()}</span>
              {isi.slice(0, 2).map((a) => (
                <span key={a.id} className="kal-chip" title={a.judul}>{a.judul}</span>
              ))}
              {isi.length > 2 && <span className="kal-chip kal-chip-lebih">+{isi.length - 2} agenda lagi</span>}
            </button>
          )
        })}
      </div>
      <p className="petunjuk" style={{ marginTop: 8 }}>
        Klik tanggal untuk melihat agenda pada hari itu. Chip hijau adalah
        agenda Tim Publikasi Ilmiah; lingkaran penanda adalah hari ini.
      </p>

      <h3 className="hub-seksi-judul" style={{ marginTop: 16 }}>
        Agenda {formatTanggalId(hariPilih)}
      </h3>
      {agendaHariPilih.length === 0
        ? <p className="petunjuk">Tidak ada agenda pada tanggal ini.</p>
        : agendaHariPilih.map((a) => <BarisAgenda key={a.id} a={a} />)}

      {tanpaTanggal.length > 0 && (
        <div>
          <h3 className="hub-seksi-judul" style={{ marginTop: 16 }}>Tanggal Belum Ditetapkan</h3>
          {tanpaTanggal.map((a) => <BarisAgenda key={a.id} a={a} />)}
        </div>
      )}
    </div>
  )
}

export default function AgendaPage({ user, bacaSaja = false }) {
  const [agenda, setAgenda] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [tab, setTab] = useState('kalender')
  const [tahun, setTahun] = useState(new Date().getFullYear())
  const [form, setForm] = useState(null)
  const [proses, setProses] = useState(false)
  const [modalAgenda, setModalAgenda] = useState(null) // {jenis:'form'|'hapus'|'kirim', agenda?}

  useEffect(() => {
    if (!modalAgenda) return
    const tutup = (e) => { if (e.key === 'Escape' && !proses) { setModalAgenda(null); setForm(null) } }
    document.addEventListener('keydown', tutup)
    return () => document.removeEventListener('keydown', tutup)
  }, [modalAgenda, proses])

  async function muat() {
    try {
      const d = await ambilAgenda()
      setAgenda([...(d || [])].sort(urutAgenda))
    } catch (e) {
      toastGagal('Gagal memuat agenda: ' + (e?.message || 'terjadi kesalahan.'))
    } finally {
      setMemuat(false)
    }
  }
  useEffect(() => { muat() }, [])

  const tahunList = useMemo(() => {
    const s = new Set(agenda.map((a) => String(a.tanggalMulai || '').slice(0, 4)).filter(Boolean))
    s.add(String(new Date().getFullYear()))
    return [...s].sort()
  }, [agenda])

  const agendaTahun = agenda.filter((a) =>
    !a.tanggalMulai || String(a.tanggalMulai).startsWith(String(tahun)))
  const tanpaTanggal = agendaTahun.filter((a) => !a.tanggalMulai)

  const terdekat = useMemo(() => {
    const kini = new Date(); kini.setHours(0, 0, 0, 0)
    const batas = new Date(kini); batas.setDate(batas.getDate() + 30)
    return agenda.filter((a) => {
      if (!a.tanggalMulai) return false
      const t = new Date(a.tanggalMulai + 'T00:00:00')
      const s = a.tanggalSelesai ? new Date(a.tanggalSelesai + 'T00:00:00') : t
      return s >= kini && t <= batas
    })
  }, [agenda])

  async function simpan() {
    if (!form.judul.trim() || proses) return
    setProses(true)
    try {
      await simpanAgenda({ ...form, kategori: 'Publikasi Ilmiah' })
      toastSukses('Agenda tersimpan.')
      setForm(null)
      setModalAgenda(null)
      await muat()
    } catch (e) {
      toastGagal('Gagal menyimpan: ' + (e?.message || 'terjadi kesalahan.'))
    } finally {
      setProses(false)
    }
  }

  async function hapus(a) {
    setProses(true)
    try {
      await hapusAgenda(a.id)
      toastSukses('Agenda dihapus.')
      setModalAgenda(null)
      await muat()
    } catch (e) {
      toastGagal('Gagal menghapus: ' + (e?.message || 'terjadi kesalahan.'))
    } finally {
      setProses(false)
    }
  }

  async function kirimPengingat(a) {
    setProses(true)
    try {
      const r = await kirimPengingatAgenda(a.id)
      toastSukses('Pengingat terkirim ke ' + r.terkirim + ' alamat email' +
        (r.gagal ? ', ' + r.gagal + ' gagal (lihat Log Notifikasi Email)' : '') + '.')
      setModalAgenda(null)
    } catch (e) {
      toastGagal('Gagal mengirim pengingat: ' + (e?.message || 'terjadi kesalahan.'))
    } finally {
      setProses(false)
    }
  }

  const tombolKelola = (a) => (
    <div className="aksi-row">
      <button type="button" className="btn sekunder kecil"
        onClick={() => { setForm({ ...FORM_AWAL, ...a }); setModalAgenda({ jenis: 'form', agenda: a }) }}>
        Ubah
      </button>
      <button type="button" className="btn sekunder kecil"
        onClick={() => setModalAgenda({ jenis: 'hapus', agenda: a })}>
        Hapus
      </button>
      <button type="button" className="btn sekunder kecil"
        onClick={() => setModalAgenda({ jenis: 'kirim', agenda: a })}>
        Kirim Pengingat Email
      </button>
    </div>
  )

  const tutupModal = () => { if (!proses) { setModalAgenda(null); setForm(null) } }

  return (
    <div className="card">
      <h2>{bacaSaja ? 'Agenda Publikasi Ilmiah P3M POLNES' : 'Agenda Tahunan Tim Publikasi Ilmiah'}</h2>
      <p className="lead">
        Kalender agenda kegiatan publikasi ilmiah P3M POLNES setahun dan
        pengingatnya ke dosen. Data awal berasal dari worksheet Timeline
        P3M 2026 (bagian Publikasi Ilmiah).
      </p>
      <div className="pa-tabs" role="tablist" aria-label="Bagian Agenda Tahunan" style={{ marginTop: 14 }}>
        {[['kalender', 'Kalender Agenda'], ['daftar', 'Daftar Agenda'],
          ['terdekat', 'Terdekat 30 Hari'],
          ...(bacaSaja ? [] : [['kelola', 'Kelola Agenda']])].map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            className={'pa-tab' + (tab === id ? ' aktif' : '')} onClick={() => setTab(id)}>
            {label}
            {id === 'terdekat' && <span className="pa-tab-angka">{terdekat.length}</span>}
            {id === 'daftar' && <span className="pa-tab-angka">{agenda.length}</span>}
          </button>
        ))}
      </div>

      {memuat ? <p className="petunjuk">Memuat agenda…</p> : (
        <>
          {tab === 'kalender' && (
            <section className="hub-seksi" aria-label="Kalender Agenda">
              <KalenderBulan agenda={agenda} tahun={tahun} setTahun={setTahun}
                tahunList={tahunList} />
            </section>
          )}

          {tab === 'daftar' && (
            <section className="hub-seksi" aria-label="Daftar Agenda">
              {agenda.length === 0
                ? <Kosong judul="Belum ada agenda" deskripsi={bacaSaja ? "Agenda akan tampil di sini setelah ditetapkan Tim Publikasi Ilmiah." : "Tambahkan agenda lewat tab Kelola Agenda."} />
                : agenda.map((a) => <BarisAgenda key={a.id} a={a} />)}
            </section>
          )}

          {tab === 'terdekat' && (
            <section className="hub-seksi" aria-label="Agenda Terdekat 30 Hari">
              {terdekat.length === 0
                ? <Kosong judul="Tidak ada agenda terdekat"
                    deskripsi="Tidak ada agenda dalam 30 hari ke depan." />
                : terdekat.map((a) => <BarisAgenda key={a.id} a={a} />)}
            </section>
          )}

          {tab === 'kelola' && (
            <section className="hub-seksi" aria-label="Kelola Agenda">
              <div className="aksi-row" style={{ marginBottom: 12 }}>
                <button type="button" className="btn primer kecil"
                  onClick={() => { setForm({ ...FORM_AWAL }); setModalAgenda({ jenis: 'form' }) }}>
                  Tambah Agenda
                </button>
              </div>
              {agenda.map((a) => (
                <div key={a.id}>
                  <BarisAgenda a={a} aksi={tombolKelola(a)} />
                  <p className="petunjuk" style={{ margin: '0 0 10px' }}>
                    Pengingat otomatis H-7/H-3/H-1: {a.pengingatOtomatis === false ? 'nonaktif' : 'aktif'}
                    {(a.pengingatTerkirim || []).length > 0 &&
                      ' · sudah terkirim: ' + a.pengingatTerkirim.map((t) => 'H-' + t.h).join(', ')}
                  </p>
                </div>
              ))}
            </section>
          )}
        </>
      )}

      {modalAgenda && (
        <div className="modal-latar" onClick={tutupModal}>
          <div className="modal-kategori modal-agenda" role="dialog" aria-modal="true"
            aria-label={modalAgenda.jenis === 'form' ? 'Formulir agenda'
              : modalAgenda.jenis === 'hapus' ? 'Konfirmasi hapus agenda'
              : 'Konfirmasi kirim pengingat email'}
            onClick={(e) => e.stopPropagation()}>
            <div className="modal-kategori-head">
              <div style={{ flex: 1 }}>
                <h2>{modalAgenda.jenis === 'form'
                  ? (form?.id ? 'Ubah Agenda' : 'Tambah Agenda')
                  : modalAgenda.jenis === 'hapus' ? 'Hapus Agenda?'
                  : 'Kirim Pengingat Email?'}</h2>
                <p className="petunjuk">
                  {modalAgenda.jenis === 'form'
                    ? 'Isi data agenda Tim Publikasi Ilmiah. Tanggal boleh dikosongkan bila belum ditetapkan.'
                    : modalAgenda.jenis === 'hapus'
                      ? 'Agenda berikut akan dihapus permanen dari kalender.'
                      : 'Pengingat agenda berikut akan dikirim ke seluruh akun dosen aktif (deduplikasi per email) dari p3m@polnes.ac.id dan tercatat di Log Notifikasi Email.'}
                </p>
              </div>
              <button type="button" className="modal-x" onClick={tutupModal}
                aria-label="Tutup" autoFocus>×</button>
            </div>
            <div className="modal-kategori-isi">
              {modalAgenda.jenis === 'form' && form && (
                <div className="sk-form">
                  <div className="field" style={{ gridColumn: '1 / -1' }}>
                    <label htmlFor="ag-judul">Judul Agenda</label>
                    <input id="ag-judul" type="text" value={form.judul} autoFocus
                      onChange={(e) => setForm({ ...form, judul: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="ag-tahapan">Tahapan</label>
                    <input id="ag-tahapan" type="text" value={form.tahapan}
                      onChange={(e) => setForm({ ...form, tahapan: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="ag-waktu">Waktu (teks tampil)</label>
                    <input id="ag-waktu" type="text" value={form.waktuTeks}
                      placeholder="mis. 10 Mei 2026 (pemeriksaan artikel)"
                      onChange={(e) => setForm({ ...form, waktuTeks: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="ag-mulai">Tanggal Mulai</label>
                    <input id="ag-mulai" type="date" value={form.tanggalMulai || ''}
                      onChange={(e) => setForm({ ...form, tanggalMulai: e.target.value })} />
                  </div>
                  <div className="field">
                    <label htmlFor="ag-selesai">Tanggal Selesai</label>
                    <input id="ag-selesai" type="date" value={form.tanggalSelesai || ''}
                      onChange={(e) => setForm({ ...form, tanggalSelesai: e.target.value })} />
                  </div>
                  <div className="field" style={{ gridColumn: '1 / -1' }}>
                    <label htmlFor="ag-tautan">Tautan</label>
                    <input id="ag-tautan" type="text" value={form.tautan}
                      onChange={(e) => setForm({ ...form, tautan: e.target.value })} />
                  </div>
                  <div className="field" style={{ gridColumn: '1 / -1' }}>
                    <label>
                      <input type="checkbox" checked={form.pengingatOtomatis !== false}
                        onChange={(e) => setForm({ ...form, pengingatOtomatis: e.target.checked })} />
                      {' '}Kirim pengingat email otomatis H-7, H-3, dan H-1 ke semua dosen aktif
                    </label>
                  </div>
                  <div className="field" style={{ gridColumn: '1 / -1' }}>
                    <label htmlFor="ag-catatan">Catatan</label>
                    <input id="ag-catatan" type="text" value={form.catatan}
                      onChange={(e) => setForm({ ...form, catatan: e.target.value })} />
                  </div>
                </div>
              )}
              {modalAgenda.jenis !== 'form' && modalAgenda.agenda && (
                <BarisAgenda a={modalAgenda.agenda} />
              )}
            </div>
            <div className="modal-kategori-kaki">
              <p className="petunjuk">
                {modalAgenda.jenis === 'kirim'
                  ? 'Pastikan judul dan tanggal agenda sudah benar sebelum mengirim.'
                  : modalAgenda.jenis === 'hapus'
                    ? 'Tindakan ini tidak dapat dibatalkan.'
                    : 'Perubahan langsung tampil di kalender dan daftar agenda.'}
              </p>
              <div className="aksi-row" style={{ margin: 0 }}>
                <button type="button" className="btn sekunder kecil" disabled={proses}
                  onClick={tutupModal}>Batal</button>
                {modalAgenda.jenis === 'form' && (
                  <button type="button" className="btn primer kecil"
                    disabled={proses || !form?.judul.trim()} onClick={simpan}>
                    {proses ? 'Menyimpan…' : 'Simpan Agenda'}
                  </button>
                )}
                {modalAgenda.jenis === 'hapus' && (
                  <button type="button" className="btn primer kecil" disabled={proses}
                    onClick={() => hapus(modalAgenda.agenda)}>
                    {proses ? 'Menghapus…' : 'Yakin, Hapus'}
                  </button>
                )}
                {modalAgenda.jenis === 'kirim' && (
                  <button type="button" className="btn primer kecil" disabled={proses}
                    onClick={() => kirimPengingat(modalAgenda.agenda)}>
                    {proses ? 'Mengirim…' : 'Yakin, Kirim ke Semua Dosen'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
