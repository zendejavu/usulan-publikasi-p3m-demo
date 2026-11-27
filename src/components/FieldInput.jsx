// Merender satu field formulir berdasarkan definisinya di src/data/skema.js.
import { useState } from 'react'
import { ambilSemuaUser } from '../services/authService.js'
import { catatBerkas } from '../utils/berkasCache.js'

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

export default function FieldInput({ field, value, onChange, error }) {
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
    kontrol = (
      <div className="file-input">
        <input id={id} type="file" accept=".pdf,image/*,.doc,.docx"
          onChange={(e) => { const berkas = e.target.files?.[0]; if (berkas) catatBerkas(field.name, berkas); ubah(berkas?.name || '') }} />
        {value ? <span className="file-name">{value}</span> : <span className="file-name kosong">Belum ada berkas dipilih (PDF, maks. 10 MB)</span>}
      </div>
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
