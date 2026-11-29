// Merender satu field formulir berdasarkan definisinya di src/data/skema.js.
import { useRef, useState } from 'react'
import { ambilSemuaUser } from '../services/authService.js'
import { ambilBerkas, catatBerkas, hapusBerkas } from '../utils/berkasCache.js'
import { adalahTautanBukti, formatUkuran, galatBerkas, kebijakanModeBukti } from '../utils/buktiDukung.js'
import { toastGagal } from '../utils/toast.js'
import InputRupiah from './InputRupiah.jsx'
import { parseRupiahInput } from '../utils/rupiah.js'

// Pisahkan string daftar penulis menjadi nama-nama individual.
// Gelar (S.T., M.Kom., Ph.D., dst.) mengandung koma, jadi fragmen yang
// merupakan gelar digabung kembali ke nama sebelumnya.
const AWALAN_GELAR = /^(S\.|M\.|Dr\.?|Ir\.|Prof\.|Ph\.D|Drs\.|Dra\.|H\.|Hj\.|A\.Md|SST\.?)/
export function parseDaftarPenulis(teks) {
  if (!teks) return []
  const hasil = []
  for (let frag of String(teks).split(',')) {
    frag = frag.trim().replace(/^dan\s+/i, '')
    if (!frag) continue
    if (hasil.length && AWALAN_GELAR.test(frag)) hasil[hasil.length - 1] += ', ' + frag
    else hasil.push(frag)
  }
  return hasil
}

// Modal pemilih penulis: daftar dari data user SINTA (ambilSemuaUser)
// + penambahan nama secara manual bila penulis tidak ditemukan.
function ModalPilihPenulis({ nilaiAwal, onSimpan, onTutup }) {
  const [cari, setCari] = useState('')
  const [manual, setManual] = useState('')
  const [terpilih, setTerpilih] = useState(() => parseDaftarPenulis(nilaiAwal).map((nama) => ({ nama })))
  const users = ambilSemuaUser().filter((u) => u.statusAkun !== 'nonaktif')
  const sudah = (nama) => terpilih.some((p) => p.nama.toLowerCase() === nama.toLowerCase())
  const tambah = (nama, sumberManual = false) => {
    const n = (nama || '').trim()
    if (!n || sudah(n)) return
    setTerpilih((t) => [...t, { nama: n, manual: sumberManual }])
  }
  const hasilCari = users.filter((u) => {
    const q = cari.trim().toLowerCase()
    if (!q) return true
    return (u.nama + ' ' + (u.jurusan || '') + ' ' + (u.programStudi || '')).toLowerCase().includes(q)
  })
  return (
    <div className="ud-overlay" role="dialog" aria-modal="true" aria-label="Pilih penulis / anggota"
      onClick={(e) => { if (e.target === e.currentTarget) onTutup() }}>
      <div className="pp-modal">
        <div className="pp-kepala">
          <h3>Pilih Penulis / Anggota</h3>
          <button type="button" className="pp-tutup" aria-label="Tutup" onClick={onTutup}>✕</button>
        </div>
        <p className="pp-petunjuk">
          Pilih dari daftar user SINTA di bawah ini. Bila nama penulis tidak ditemukan,
          tambahkan secara manual pada kolom di bagian bawah modal.
        </p>
        {terpilih.length > 0 && (
          <div className="pp-terpilih" aria-label="Penulis terpilih">
            {terpilih.map((p) => (
              <span key={p.nama} className="pp-chip">
                {p.nama}{p.manual ? ' (manual)' : ''}
                <button type="button" aria-label={'Hapus ' + p.nama}
                  onClick={() => setTerpilih((t) => t.filter((x) => x.nama !== p.nama))}>×</button>
              </span>
            ))}
          </div>
        )}
        <input type="text" className="pp-cari" placeholder="Cari nama pada daftar user SINTA…"
          value={cari} onChange={(e) => setCari(e.target.value)} />
        <div className="pp-daftar">
          {hasilCari.length === 0 && (
            <p className="pp-kosong">Tidak ada user yang cocok dengan pencarian. Silakan tambahkan nama secara manual di bawah.</p>
          )}
          {hasilCari.map((u) => (
            <div key={u.email} className="pp-baris">
              <div className="pp-info">
                <strong>{u.nama}</strong>
                <small>{[u.jurusan, u.programStudi].filter(Boolean).join(' • ') || u.email}</small>
              </div>
              {sudah(u.nama)
                ? <span className="pp-sudah">✓ Ditambahkan</span>
                : <button type="button" className="btn pp-tambah" onClick={() => tambah(u.nama)}>+ Tambah</button>}
            </div>
          ))}
        </div>
        <div className="pp-manual">
          <input type="text" placeholder="Nama penulis tidak terdaftar (beserta gelar bila ada)"
            value={manual} onChange={(e) => setManual(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); tambah(manual, true); setManual('') } }} />
          <button type="button" className="btn" onClick={() => { tambah(manual, true); setManual('') }}>Tambah Manual</button>
        </div>
        <div className="pp-kaki">
          <button type="button" className="btn" onClick={onTutup}>Batal</button>
          <button type="button" className="btn primer"
            onClick={() => onSimpan(terpilih.map((p) => p.nama).join(', '))}>
            Simpan Daftar Penulis ({terpilih.length})
          </button>
        </div>
      </div>
    </div>
  )
}

// Kontrol bukti dukung dual-mode untuk field bertipe 'file':
// pengusul memilih Unggah Berkas (validasi format + maks. 10 MB,
// info ukuran, tombol Hapus) atau Tautan Bukti (input URL + tombol
// Uji Buka Tautan + pesan izin publik). Kebijakan per field dari
// skema (modeBukti): 'keduanya' menampilkan pemilih mode; 'file' /
// 'link' mengunci ke satu mode. Nilai tersimpan tetap string pada
// data[field.name] + penanda data[field.name + '_mode'].
function KontrolBukti({ field, value, nilaiMode, onChange, id }) {
  const kebijakan = kebijakanModeBukti(field)
  const kunciMode = field.name + '_mode'
  const [mode, setMode] = useState(() => {
    if (kebijakan === 'file') return 'file'
    if (kebijakan === 'link') return 'link'
    if (nilaiMode === 'link' || nilaiMode === 'file') return nilaiMode
    return adalahTautanBukti(value) ? 'link' : 'file'
  })
  // Nilai sementara per mode agar berpindah mode tidak mencampur
  // nama berkas ke kolom URL atau sebaliknya.
  const simpanan = useRef(null)
  if (simpanan.current === null) {
    simpanan.current = { file: '', link: '' }
    if (value) simpanan.current[adalahTautanBukti(value, nilaiMode) ? 'link' : 'file'] = value
  }
  const [berkasFile, setBerkasFile] = useState(() => ambilBerkas(field.name))
  const gantiMode = (m) => {
    if (m === mode) return
    simpanan.current[mode] = value || ''
    setMode(m)
    onChange(field.name, simpanan.current[m] || '')
    onChange(kunciMode, m)
  }
  const pilihBerkas = (e) => {
    const berkas = e.target.files?.[0]
    e.target.value = ''
    if (!berkas) return
    const galat = galatBerkas(berkas)
    if (galat) { toastGagal(galat); return }
    catatBerkas(field.name, berkas)
    setBerkasFile(berkas)
    simpanan.current.file = berkas.name
    onChange(field.name, berkas.name)
    onChange(kunciMode, 'file')
  }
  const hapusBerkasTerpilih = () => {
    hapusBerkas(field.name)
    setBerkasFile(null)
    simpanan.current.file = ''
    onChange(field.name, '')
    onChange(kunciMode, 'file')
  }
  const isiTautan = (v) => {
    simpanan.current.link = v
    onChange(field.name, v)
    onChange(kunciMode, 'link')
  }
  return (
    <div className="bukti">
      {kebijakan === 'keduanya' && (
        <div className="bukti-mode" role="group" aria-label="Mode bukti dukung">
          <button type="button" className={mode === 'file' ? 'aktif' : ''} aria-pressed={mode === 'file'}
            onClick={() => gantiMode('file')}>Unggah Berkas</button>
          <button type="button" className={mode === 'link' ? 'aktif' : ''} aria-pressed={mode === 'link'}
            onClick={() => gantiMode('link')}>Tautan / Link</button>
        </div>
      )}
      {mode === 'file' ? (
        <div className="file-input">
          <input id={id} type="file" accept=".pdf,image/*,.doc,.docx" onChange={pilihBerkas} />
          {value
            ? <span className="file-name">{value}{berkasFile ? ' · ' + formatUkuran(berkasFile.size) : ''}</span>
            : <span className="file-name kosong">Belum ada berkas dipilih (PDF/gambar/Word, maks. 10 MB)</span>}
          {value && (
            <button type="button" className="btn sekunder kecil" onClick={hapusBerkasTerpilih}>Hapus Berkas</button>
          )}
        </div>
      ) : (
        <div className="bukti-link">
          <input id={id} type="url" inputMode="url" placeholder="https://drive.google.com/..."
            value={value || ''} onChange={(e) => isiTautan(e.target.value)} />
          <div className="bukti-link-aksi">
            <button type="button" className="btn sekunder kecil" disabled={!value}
              onClick={() => window.open(value, '_blank', 'noopener')}>Uji Buka Tautan ↗</button>
            {value && (
              <button type="button" className="btn sekunder kecil" onClick={() => isiTautan('')}>Hapus Tautan</button>
            )}
          </div>
          <small className="help">
            Pastikan izin tautan (Google Drive / OneDrive) disetel publik / "anyone with the link
            can view" agar Tim Publikasi Ilmiah dapat memverifikasi.
          </small>
        </div>
      )}
    </div>
  )
}

export default function FieldInput({ field, value, onChange, error, nilaiMode }) {
  const id = 'f-' + field.name
  const ubah = (v) => onChange(field.name, v)
  const [modal, setModal] = useState(false)

  let kontrol
  if (field.type === 'textarea') {
    kontrol = (
      <textarea id={id} rows={3} value={value || ''} placeholder={field.placeholder || ''}
        onChange={(e) => ubah(e.target.value)} />
    )
  } else if (field.type === 'select') {
    kontrol = (
      <select id={id} value={value || ''} onChange={(e) => ubah(e.target.value)}>
        <option value="">- Pilih -</option>
        {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    )
  } else if (field.type === 'penulis') {
    kontrol = (
      <>
        <input id={id} type="text" readOnly className="pp-input" value={value || ''}
          placeholder="Klik untuk memilih penulis dari daftar user SINTA…"
          onClick={() => setModal(true)} />
        {modal && (
          <ModalPilihPenulis nilaiAwal={value} onTutup={() => setModal(false)}
            onSimpan={(v) => { ubah(v); setModal(false) }} />
        )}
      </>
    )
  } else if (field.type === 'file') {
    kontrol = <KontrolBukti field={field} value={value} nilaiMode={nilaiMode} onChange={onChange} id={id} />
  } else if (field.rupiah) {
    kontrol = (
      <InputRupiah id={id} value={parseRupiahInput(value)}
        onChange={(n) => ubah(n ? String(n) : '')} />
    )
  } else {
    kontrol = (
      <input id={id} type={field.type === 'date' ? 'date' : 'text'} value={value || ''}
        placeholder={field.placeholder || ''} onChange={(e) => ubah(e.target.value)} />
    )
  }

  return (
    <div className={'field' + (error ? ' field-error' : '')}>
      <label htmlFor={id}>{field.label}{field.required ? ' *' : ''}</label>
      {kontrol}
      {field.help && <small className="help">{field.help}</small>}
      {error && <small className="error-text">{error}</small>}
    </div>
  )
}
