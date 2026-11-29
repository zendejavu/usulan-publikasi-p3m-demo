import { useEffect, useMemo, useState } from 'react'
import { toastSukses, toastGagal } from '../utils/toast.js'
import ProgressSteps from '../components/ProgressSteps.jsx'
import ModalKategori from '../components/ModalKategori.jsx'
import FieldInput from '../components/FieldInput.jsx'
import { adalahTautanBukti, tautanValid, urlPratinjauDrive } from '../utils/buktiDukung.js'
import TombolIkon from '../components/TombolIkon.jsx'
import { KATEGORI, FIELD_IDENTITAS, FIELD_PER_KATEGORI, FIELD_UMUM, LANGKAH } from '../data/skema.js'
import { PERAN_LABEL } from '../data/akses.js'
import { kirimUsulan } from '../services/usulanService.js'
import { buatIdDokumen } from '../utils/idDokumen.js'

const KODE_KATEGORI = { jurnal: 'JURNAL', ojs: 'OJS', buku: 'BUKU', seminar: 'SEMINAR' }
// ID dokumen dipertahankan selama prefiks kategorinya masih sesuai;
// bila kategori draft diganti, ID dibuat ulang agar prefiksnya benar.
function idDokumenSesuai(idAda, kategori) {
  if (idAda && idAda.split('-')[3] === (KODE_KATEGORI[kategori] || 'UMUM')) return idAda
  return buatIdDokumen(kategori)
}
import { ambilPengaturanSubmisi, statusJendelaSubmisi, ambilMasterJurusanProdi, prodiDariMaster } from '../services/masterService.js'
import { normalisasiNomorWa } from '../utils/whatsapp.js'
import { ambilBerkasRecord, simpanBerkasRecord } from '../utils/berkasStore.js'

// Formulir Usulan Bantuan Publikasi Ilmiah — wizard 3 langkah:
//  1. Identitas Pengusul  — SELARAS profil users.js & Update Profile
//     (field, urutan, dan kontrol yang sama; email & NIDN terkunci dari
//     akun; jurusan/prodi select berjenjang dari data master).
//  2. Kategori & Detail   — kartu kategori + detail teks, lalu grup
//     Berkas Pendukung tersendiri.
//  3. Pratinjau dan Kirim Usulan — ringkasan identitas, kategori,
//     detail, dan checklist bukti dukung dengan pratinjau berkas pada
//     halaman yang sama; ditutup section Pernyataan (riwayat pengajuan,
//     catatan, dan centang pernyataan kebenaran) lalu tombol Kirim.
//     (Langkah keempat lama dihapus & digabung ke langkah ini, dan
//     field file Surat Permohonan + template unduhannya dihapus,
//     24 Nov 2026 atas permintaan pengguna.)
// Status Kepegawaian & Tahun Pengajuan Bantuan TIDAK lagi ditanyakan
// (dihapus 19 Nov 2026); kunci lama pada draft lama dibersihkan dari payload.
const FIELD_DIHAPUS = ['statusKepegawaian', 'tahunPengajuan']
const FIELD_JUDUL = { jurnal: 'judulArtikel', ojs: 'namaJurnalOjs', buku: 'judulBuku', seminar: 'judulMakalah' }

const svgIkon = { className: 'btn-ikon', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
function IkonSimpan() { return (<svg {...svgIkon}><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" /><polyline points="17 21 17 13 7 13 7 21" /><polyline points="7 3 7 8 15 8" /></svg>) }
function IkonKiri() { return (<svg {...svgIkon}><polyline points="15 18 9 12 15 6" /></svg>) }
function IkonKanan() { return (<svg {...svgIkon}><polyline points="9 18 15 12 9 6" /></svg>) }
function IkonKirim() { return (<svg {...svgIkon}><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>) }

function bersihPayload(data) {
  const p = { ...data }
  for (const k of FIELD_DIHAPUS) delete p[k]
  return p
}
function inisial(nama) {
  const kata = String(nama || '?').replace(/,.*$/, '').trim().split(/\s+/).filter(Boolean)
  return ((kata[0]?.[0] || '?') + (kata[1]?.[0] || '')).toUpperCase()
}

export default function FormUsulanPage({ user, onSukses, dataAwal, idUsulan, onSimpanDraft, onKeProfil }) {
  const [step, setStep] = useState(0)
  const [master] = useState(() => ambilMasterJurusanProdi())
  const [data, setData] = useState(() => {
    // Identitas pengusul terisi otomatis dari profil akun (users.js).
    const awal = {}
    if (user) {
      if (user.nama) awal.namaLengkap = user.nama
      if (user.nip) awal.nip = user.nip
      if (user.nidn) awal.nidn = user.nidn
      if (user.email) awal.email = user.email
      if (user.jurusan && user.jurusan !== '-') awal.jurusan = user.jurusan
      if (user.programStudi && user.programStudi !== '-') awal.programStudi = user.programStudi
      if (user.nomorHp) awal.nomorHp = user.nomorHp
    }
    // Mode edit: melanjutkan draft / memperbaiki usulan yang dikembalikan Admin.
    if (dataAwal) {
      const dasar = bersihPayload({ ...dataAwal })
      // Mode "Ajukan Kategori Ini" dari Beranda: dataAwal hanya membawa
      // kategoriId, identitas tetap terisi otomatis dari profil.
      return dasar.namaLengkap ? dasar : { ...awal, ...dasar }
    }
    return awal
  })
  const [kategori, setKategori] = useState(() => dataAwal?.kategoriId || '')
  // Modal Plafon & Syarat tampil otomatis hanya untuk usulan BARU —
  // tidak saat melanjutkan draft / memperbaiki usulan (kategori sudah ada).
  const [modalKategori, setModalKategori] = useState(() => !idUsulan && !dataAwal?.kategoriId)
  const [errors, setErrors] = useState({})
  const [setuju, setSetuju] = useState(false)
  const [mengirim, setMengirim] = useState(false)
  const [gagal, setGagal] = useState('')

  const jendela = statusJendelaSubmisi(ambilPengaturanSubmisi())
  const bolehSubmit = jendela.bolehSubmit
  const ubah = (name, value) => {
    setData((d) => ({ ...d, [name]: value }))
    // Tanda galat (border merah) hilang segera setelah field diisi.
    setErrors((e) => {
      if (!e[name]) return e
      const n = { ...e }; delete n[name]; return n
    })
  }
  const pilihKategori = (id) => {
    setKategori(id)
    setErrors((e) => {
      if (!e._kategori) return e
      const n = { ...e }; delete n._kategori; return n
    })
  }
  const fieldsKategori = useMemo(() => FIELD_PER_KATEGORI[kategori] || [], [kategori])
  const fieldsTeks = useMemo(() => fieldsKategori.filter((f) => f.type !== 'file'), [fieldsKategori])
  const fieldsBerkas = useMemo(() => fieldsKategori.filter((f) => f.type === 'file'), [fieldsKategori])
  const infoKategori = KATEGORI.find((k) => k.id === kategori)

  // Opsi jurusan/prodi dari data master — sama persis dengan Update Profile.
  const daftarProdi = useMemo(() => prodiDariMaster(master, data.jurusan), [master, data.jurusan])
  const opsiJurusan = useMemo(() => {
    const daftar = master.map((j) => j.jurusan)
    return daftar.includes(data.jurusan) || !data.jurusan ? daftar : [data.jurusan, ...daftar]
  }, [master, data.jurusan])
  const opsiProdi = useMemo(() => (
    daftarProdi.includes(data.programStudi) || !data.programStudi ? daftarProdi : [data.programStudi, ...daftarProdi]
  ), [daftarProdi, data.programStudi])
  const waTujuan = normalisasiNomorWa(data.nomorHp)
  const tanpaPrefiks = (label) => String(label || '').replace(/^\[[^\]]+\]\s*/, '')
  const [lihat, setLihat] = useState('')
  const [fileLihat, setFileLihat] = useState(null)
  const [muatLihat, setMuatLihat] = useState(false)
  const fieldLihat = fieldsBerkas.find((f) => f.name === lihat)
  useEffect(() => {
    let hidup = true
    if (!lihat) { setFileLihat(null); return }
    setMuatLihat(true)
    ambilBerkasRecord(data.idDokumen || '', lihat).then((f) => {
      if (hidup) { setFileLihat(f); setMuatLihat(false) }
    })
    return () => { hidup = false }
  }, [lihat, data.idDokumen])
  const urlLihat = useMemo(() => (fileLihat ? URL.createObjectURL(fileLihat) : ''), [fileLihat])
  useEffect(() => () => { if (urlLihat) URL.revokeObjectURL(urlLihat) }, [urlLihat])

  function validasi(fields, wajibKategori = false) {
    const e = {}
    if (wajibKategori && !kategori) e._kategori = 'Pilih salah satu kategori bantuan terlebih dahulu.'
    for (const f of fields) {
      if (f.required && !String(data[f.name] || '').trim()) e[f.name] = 'Wajib diisi.'
      if (f.type === 'file' && String(data[f.name] || '').trim()
        && adalahTautanBukti(data[f.name], data[f.name + '_mode']) && !tautanValid(data[f.name])) {
        e[f.name] = 'Tautan bukti tidak valid — gunakan URL lengkap diawali https:// (contoh: https://drive.google.com/...).'
      }
    }
    setErrors(e)
    return Object.keys(e).length === 0
  }
  function validasiIdentitas() {
    const e = {}
    for (const f of FIELD_IDENTITAS) {
      if (f.required && !String(data[f.name] || '').trim()) e[f.name] = 'Wajib diisi.'
    }
    if (data.nomorHp && !/^\d{9,15}$/.test(String(data.nomorHp).replace(/\D/g, ''))) {
      e.nomorHp = 'Nomor HP tidak valid. Isi dengan angka, contoh: 081234567890.'
    }
    setErrors(e)
    if (Object.keys(e).length > 0) toastGagal('Identitas pengusul belum lengkap. Periksa field yang ditandai.')
    return Object.keys(e).length === 0
  }

  function lanjut() {
    const ok =
      step === 0 ? validasiIdentitas() :
      step === 1 ? validasi(fieldsKategori, true) : true
    if (ok) {
      setStep((s) => Math.min(s + 1, LANGKAH.length - 1))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else if (step > 0) {
      toastGagal('Masih ada isian wajib yang kosong. Periksa field berbingkai merah.')
      setTimeout(() => {
        document.querySelector('.field-error, .kategori-grid.galat')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 60)
    }
  }

  async function kirim() {
    if (!bolehSubmit) { setGagal(jendela.pesan + ' Anda masih dapat menyimpan sebagai draft.'); toastGagal(jendela.pesan); return }
    if (!validasi(FIELD_UMUM)) {
      setGagal('Pernyataan riwayat pengajuan pada Langkah 3 belum dijawab.')
      toastGagal('Pernyataan riwayat pengajuan pada Langkah 3 belum dijawab.')
      setTimeout(() => document.querySelector('.field-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
      return
    }
    if (!setuju) { setGagal('Centang pernyataan kebenaran data terlebih dahulu.'); toastGagal('Centang pernyataan kebenaran data terlebih dahulu.'); return }
    setMengirim(true); setGagal('')
    try {
      const payload = { ...bersihPayload(data), kategori: infoKategori?.label || kategori, kategoriId: kategori, idDokumen: idDokumenSesuai(data.idDokumen, kategori) }
      const hasil = await kirimUsulan(payload, idUsulan || null)
      await simpanBerkasRecord(payload.idDokumen, payload)
      toastSukses('Usulan berhasil dikirim dan menunggu verifikasi Tim Publikasi Ilmiah.')
      onSukses(hasil, payload)
    } catch (err) {
      setGagal('Pengiriman gagal: ' + err.message)
      toastGagal('Pengiriman gagal: ' + err.message)
    } finally { setMengirim(false) }
  }

  function simpanDraft() {
    const payload = { ...bersihPayload(data), kategori: infoKategori?.label || data.kategori || '', kategoriId: kategori, idDokumen: idDokumenSesuai(data.idDokumen, kategori) }
    onSimpanDraft && onSimpanDraft(payload, idUsulan || null)
    simpanBerkasRecord(payload.idDokumen, payload)
  }

  const renderFields = (fields) => fields.map((f) => (
    <FieldInput key={f.name} field={f} value={data[f.name]} nilaiMode={data[f.name + '_mode']} onChange={ubah} error={errors[f.name]} />
  ))
  const berkasTerisi = fieldsBerkas.filter((f) => String(data[f.name] || '').trim()).length
  const berkasTotal = fieldsBerkas.length

  const kepalaLangkah = (judul, deskripsi) => (
    <div className="fu-head">
      <span className="fu-eyebrow">Langkah {step + 1} dari {LANGKAH.length} — {LANGKAH[step]}</span>
      <h2>{judul}</h2>
      <p className="petunjuk">{deskripsi}</p>
    </div>
  )

  return (
    <div className="card fu-page">
      {modalKategori && (
        <ModalKategori
          onPilih={(id) => { pilihKategori(id); setModalKategori(false) }}
          onTutup={() => setModalKategori(false)} />
      )}
      <h1>Formulir Usulan Bantuan Publikasi Ilmiah</h1>
      <p className="lead">
        Berdasarkan SK Bantuan Publikasi No. 046/PL7/PI/2026 - Ketentuan No. 16 Bagian (A), (E), (H), dan (I).
        Satu formulir untuk satu publikasi/kegiatan. Setelah terkirim, Anda akan menerima 1 file PDF
        Surat Pernyataan Program Bantuan Tahun 2026 sesuai kategori Anda - terisi otomatis dari data
        yang Anda input, disertai ID Dokumen yang dapat diverifikasi melalui kode QR pada surat tersebut.
      </p>
      <ProgressSteps langkah={LANGKAH} aktif={step} onPilih={(i) => { if (i < step) setStep(i) }} />
      {!bolehSubmit && (
        <div className="batas-box">
          <strong>Waktu submisi belum dibuka / telah berakhir.</strong> {jendela.pesan}
          Anda tetap dapat mengisi form dan menyimpannya sebagai draft.
        </div>
      )}
      {idUsulan && <p className="petunjuk">Anda sedang melanjutkan usulan tersimpan. Lengkapi atau perbaiki isian, lalu kirim - atau simpan kembali sebagai draft.</p>}

      {step === 0 && (
        <section>
          {kepalaLangkah('Identitas Pengusul', 'Data berikut diambil dari profil akun Anda (users.js) — sama persis dengan halaman Update Profile. Email dan NIDN terkunci karena merupakan identitas akun; field lain dapat disesuaikan untuk usulan ini.')}
          {user && (
            <div className="fu-profil">
              <span className="fu-avatar" aria-hidden="true">{inisial(user.nama)}</span>
              <div className="fu-profil-info">
                <strong>{user.nama}</strong>
                <span>{user.email} · {PERAN_LABEL[user.peran || 'pengusul']}{user.sintaId ? ' · ID SINTA ' + user.sintaId : ''}</span>
              </div>
              {onKeProfil && <button type="button" className="btn sekunder kecil" onClick={onKeProfil}>Update Profile</button>}
            </div>
          )}
          <div className="grid">
            <div className={'field' + (errors.namaLengkap ? ' field-error' : '')}>
              <label htmlFor="id-nama">Nama Lengkap (dengan gelar) *</label>
              <input id="id-nama" type="text" value={data.namaLengkap || ''} onChange={(e) => ubah('namaLengkap', e.target.value)} />
              {errors.namaLengkap && <small className="error-text">{errors.namaLengkap}</small>}
            </div>
            <div className="field">
              <label htmlFor="id-email">Email (Username - tidak dapat diubah)</label>
              <input id="id-email" type="text" value={data.email || ''} disabled />
            </div>
            <div className="field">
              <label htmlFor="id-nidn">NIDN (tidak dapat diubah)</label>
              <input id="id-nidn" type="text" value={data.nidn || ''} disabled />
            </div>
            <div className={'field' + (errors.nip ? ' field-error' : '')}>
              <label htmlFor="id-nip">NIP *</label>
              <input id="id-nip" type="text" value={data.nip || ''} onChange={(e) => ubah('nip', e.target.value)} />
              {errors.nip && <small className="error-text">{errors.nip}</small>}
            </div>
            <div className={'field' + (errors.jurusan ? ' field-error' : '')}>
              <label htmlFor="id-jurusan">Jurusan *</label>
              <select id="id-jurusan" value={data.jurusan || ''}
                onChange={(e) => { ubah('jurusan', e.target.value); ubah('programStudi', '') }}>
                <option value="">-- Pilih Jurusan --</option>
                {opsiJurusan.map((j) => <option key={j} value={j}>{j}</option>)}
              </select>
              {errors.jurusan && <small className="error-text">{errors.jurusan}</small>}
            </div>
            <div className={'field' + (errors.programStudi ? ' field-error' : '')}>
              <label htmlFor="id-prodi">Program Studi *</label>
              <select id="id-prodi" value={data.programStudi || ''} disabled={!data.jurusan}
                onChange={(e) => ubah('programStudi', e.target.value)}>
                <option value="">{data.jurusan ? '-- Pilih Program Studi --' : 'Pilih jurusan terlebih dahulu'}</option>
                {opsiProdi.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
              {errors.programStudi && <small className="error-text">{errors.programStudi}</small>}
            </div>
            <div className={'field' + (errors.nomorHp ? ' field-error' : '')}>
              <label htmlFor="id-hp">Nomor Telepon / HP (WhatsApp) *</label>
              <input id="id-hp" type="number" inputMode="numeric" value={data.nomorHp || ''}
                onChange={(e) => ubah('nomorHp', e.target.value)} placeholder="081234567890" />
              <small className="help">
                Nomor ini menerima notifikasi WhatsApp setiap hasil verifikasi Tim Publikasi Ilmiah, sebagai bukti transparansi proses usulan Anda.
                {waTujuan && <> Tujuan notifikasi: <strong>wa.me/{waTujuan}</strong></>}
              </small>
              {errors.nomorHp && <small className="error-text">{errors.nomorHp}</small>}
            </div>
          </div>
        </section>
      )}

      {step === 1 && (
        <section>
          {kepalaLangkah('Kategori & Detail Publikasi', 'Pilih SATU kategori — detail dan berkas yang diminta menyesuaikan otomatis dengan pilihan Anda pada bagian ini.')}
          <div className="fu-seksi">
            <h3 className="fu-seksi-judul"><span className="fu-seksi-no">1</span> Kategori</h3>
            <div className={'kategori-grid' + (errors._kategori ? ' galat' : '')}>
              {KATEGORI.map((k) => (
                <button type="button" key={k.id}
                  className={'kategori-card' + (kategori === k.id ? ' dipilih' : '')}
                  aria-pressed={kategori === k.id}
                  onClick={() => pilihKategori(k.id)}>
                  <strong>{k.label}</strong>
                  <span>{k.deskripsi}</span>
                  <small>{k.plafon}</small>
                </button>
              ))}
            </div>
            {errors._kategori && <p className="error-text">{errors._kategori}</p>}
          </div>
          {kategori && (
            <>
              <div className="fu-seksi">
                <h3 className="fu-seksi-judul"><span className="fu-seksi-no">2</span> Detail ({infoKategori.label})</h3>
                <div className="info-box fu-plafon">Plafon bantuan kategori ini: {infoKategori.plafon}</div>
                <div className="grid">{renderFields(fieldsTeks)}</div>
              </div>
              {fieldsBerkas.length > 0 && (
                <div className="fu-seksi">
                  <h3 className="fu-seksi-judul"><span className="fu-seksi-no">3</span> Berkas Pendukung ({infoKategori.label})</h3>
                  <p className="petunjuk">Untuk setiap bukti dukung, pilih Unggah Berkas (PDF/gambar, maks. 10 MB) atau masukkan Tautan Bukti Dukung (mis. Google Drive) yang dapat diakses. Berkas bertanda * wajib dilengkapi sebelum usulan dapat dikirim.</p>
                  <div className="fu-berkas">{renderFields(fieldsBerkas)}</div>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {step === 2 && (
        <section>
          {kepalaLangkah('Pratinjau dan Kirim Usulan', 'Periksa kembali seluruh isian Anda: identitas pengusul, pilihan kategori, detail publikasi, dan bukti dukung. Klik tombol Lihat Bukti Dukung untuk mempratinjau isi berkas di halaman ini juga. Terakhir, lengkapi Pernyataan pada section akhir lalu klik Kirim Usulan.')}
          <div className="fu-seksi">
            <h3 className="fu-seksi-judul"><span className="fu-seksi-no">1</span> Identitas Pengusul</h3>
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
            <h3 className="fu-seksi-judul"><span className="fu-seksi-no">2</span> Pilihan Kategori</h3>
            <div className="pv-kv">
              <div className="pv-baris"><span className="pv-label">Kategori Bantuan</span><span className="pv-nilai">{infoKategori?.label || data.kategori || '—'}</span></div>
              <div className="pv-baris"><span className="pv-label">Deskripsi</span><span className="pv-nilai">{infoKategori?.deskripsi || '—'}</span></div>
              <div className="pv-baris"><span className="pv-label">Plafon Bantuan</span><span className="pv-nilai">{infoKategori?.plafon || '—'}</span></div>
            </div>
          </div>
          <div className="fu-seksi">
            <h3 className="fu-seksi-judul"><span className="fu-seksi-no">3</span> Detail ({infoKategori?.label || 'Kategori'})</h3>
            <div className="pv-kv">
              {fieldsTeks.map((f) => (
                <div className="pv-baris" key={f.name}>
                  <span className="pv-label">{tanpaPrefiks(f.label)}</span>
                  <span className="pv-nilai">{String(data[f.name] || '').trim() || '—'}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="fu-seksi">
            <h3 className="fu-seksi-judul"><span className="fu-seksi-no">4</span> Bukti Dukung ({infoKategori?.label || 'Kategori'})</h3>
            <p className="petunjuk">Checklist kelengkapan bukti dukung kategori ini: {berkasTerisi} dari {berkasTotal} berkas terlampir.</p>
            <ul className="pv-cek">
              {fieldsBerkas.map((f) => {
                const terisi = String(data[f.name] || '').trim()
                const tautan = !!terisi && adalahTautanBukti(terisi, data[f.name + '_mode'])
                return (
                  <li key={f.name} className={lihat === f.name ? 'aktif' : ''}>
                    <span className={'pv-cek-ikon' + (terisi ? ' isi' : '')} aria-hidden="true">{terisi ? '✓' : '○'}</span>
                    <span className="pv-cek-teks">
                      <strong>{tanpaPrefiks(f.label)}{tautan && <span className="pv-lencana">Tautan Bukti</span>}</strong>
                      <small>{terisi || 'Belum dilengkapi'}</small>
                    </span>
                    <TombolIkon ikon="detail" disabled={!terisi}
                      label={lihat === f.name ? 'Tutup Pratinjau' : tautan ? 'Pratinjau Tautan' : 'Lihat Bukti Dukung'}
                      onClick={() => setLihat(lihat === f.name ? '' : f.name)} />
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
                      : <p className="petunjuk">Pratinjau sematan tidak tersedia untuk tautan ini — gunakan tombol Buka Tautan di atas. Pastikan izin tautan disetel publik agar Tim Publikasi Ilmiah dapat memverifikasi.</p>}
                  </div>
                ) : muatLihat ? (
                  <p className="petunjuk">Memuat berkas…</p>
                ) : fileLihat ? (
                  fileLihat.type === 'application/pdf'
                    ? <iframe title={'Pratinjau ' + (data[lihat] || '')} src={urlLihat} className="pv-frame" />
                    : fileLihat.type.startsWith('image/')
                      ? <img src={urlLihat} alt={'Pratinjau ' + (data[lihat] || '')} className="pv-img" />
                      : <p className="petunjuk">Pratinjau tidak tersedia untuk jenis berkas ini. Nama berkas: <strong>{fileLihat.name}</strong></p>
                ) : (
                  <p className="petunjuk">
                    Isi berkas <strong>{data[lihat]}</strong> tidak ditemukan di penyimpanan peramban ini.
                    Berkas tersimpan pada peramban yang sama saat diunggah dan usulan disimpan/dikirim.
                    Nama berkas tercatat: <strong>{data[lihat]}</strong>
                  </p>
                )}
              </div>
            )}
          </div>
          <div className="fu-seksi">
            <h3 className="fu-seksi-judul"><span className="fu-seksi-no">5</span> Pernyataan</h3>
            {renderFields(FIELD_UMUM)}
            <label className="pernyataan">
              <input type="checkbox" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} />
              <span>
                Ya, saya menyatakan data dan berkas yang saya unggah benar dan dapat
                dipertanggungjawabkan, publikasi ini tidak sedang menerima bantuan ganda
                atas judul yang sama, dan saya bersedia memperbaiki berkas dalam batas
                waktu revisi yang ditetapkan Tim Publikasi Ilmiah.
              </span>
            </label>
            {!setuju && <p className="petunjuk">Centang pernyataan di atas untuk mengaktifkan tombol Kirim Usulan.</p>}
            {gagal && <p className="error-text">{gagal}</p>}
          </div>
        </section>
      )}

      <div className="nav-buttons fu-nav">
        <button type="button" className="btn sekunder" disabled={step === 0 || mengirim}
          aria-label="Langkah sebelumnya"
          onClick={() => setStep((s) => Math.max(s - 1, 0))}><IkonKiri /><span className="btn-teks">Sebelumnya</span></button>
        {onSimpanDraft && (
          <button type="button" className="btn ghost" onClick={simpanDraft}
            aria-label="Simpan sebagai Draft"><IkonSimpan /><span className="btn-teks">Simpan sebagai Draft</span></button>
        )}
        {step < LANGKAH.length - 1 ? (
          <button type="button" className="btn primer" onClick={lanjut}
            aria-label="Langkah berikutnya"><span className="btn-teks">Berikutnya</span><IkonKanan /></button>
        ) : (
          <button type="button" className="btn primer" disabled={mengirim || !bolehSubmit || !setuju} onClick={kirim}
            aria-label="Kirim Usulan"
            title={!bolehSubmit ? jendela.pesan : !setuju ? 'Centang pernyataan kebenaran pada section Pernyataan terlebih dahulu.' : ''}>
            <span className="btn-teks">{mengirim ? 'Mengirim...' : 'Kirim Usulan'}</span><IkonKirim />
          </button>
        )}
      </div>
    </div>
  )
}
