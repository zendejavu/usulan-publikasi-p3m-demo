import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ambilSemuaUser, perbaruiProfil, resetPasswordKeNidn, sudahGantiPassword,
  setPeranUser, setStatusUser, tambahUserBaru, hapusUser, apakahUserTambahan,
} from '../services/authService.js'
import { PERAN_LABEL } from '../data/akses.js'
import { ambilMasterJurusanProdi, prodiDariMaster } from '../services/masterService.js'
import { toastSukses, toastGagal } from '../utils/toast.js'

// Master > Users (Tim Publikasi Ilmiah) — Users Directory / Manajemen Data Pengguna.
// Dua tampilan (Cards Grid & Details Table) berbagi state yang sama:
// pencarian, filter (Peran, Status Akun, Status Password) + filter chips,
// dan multi-select checklist untuk aksi massal (ubah peran, aktif/nonaktif,
// reset password ke NIDN, export CSV, hapus) melalui floating bulk bar.
// Perubahan peran/status tersimpan sebagai override lokal di authService;
// user tambahan lokal tersimpan di localStorage dan langsung dapat login.
const PALET_AVATAR = ['#0b3c5d', '#0e7c7b', '#5b5bd6', '#9a6a00', '#8e3b46', '#33691e']

function inisial(nama) {
  const kata = String(nama || '?').replace(/,.*$/, '').trim().split(/\s+/).filter(Boolean)
  return ((kata[0]?.[0] || '?') + (kata[1]?.[0] || '')).toUpperCase()
}
function warnaAvatar(nama) {
  let h = 0
  for (const c of String(nama || '')) h = (h * 31 + c.charCodeAt(0)) % 997
  return PALET_AVATAR[h % PALET_AVATAR.length]
}
function Avatar({ u, besar }) {
  return (
    <span className={'ud-avatar' + (besar ? ' besar' : '')} style={{ background: warnaAvatar(u.nama) }} aria-hidden="true">
      {inisial(u.nama)}
      <span className={'ud-dot ' + (u.statusAkun === 'nonaktif' ? 'mati' : 'hidup')} />
    </span>
  )
}
function BadgePeran({ peran }) {
  return <span className={'ud-badge peran-' + (peran || 'pengusul')}>{PERAN_LABEL[peran || 'pengusul']}</span>
}
function BadgeStatus({ u }) {
  return u.statusAkun === 'nonaktif'
    ? <span className="ud-badge status-nonaktif">Nonaktif</span>
    : <span className="ud-badge status-aktif">Aktif</span>
}

export default function MasterUsersPage() {
  const [users, setUsers] = useState(() => ambilSemuaUser())
  const [master] = useState(() => ambilMasterJurusanProdi())
  const [pesan, setPesan] = useState('')
  const [memuat, setMemuat] = useState(true)
  const [cari, setCari] = useState('')
  const [fPeran, setFPeran] = useState('')
  const [fStatus, setFStatus] = useState('')
  const [fSandi, setFSandi] = useState('')
  const [tampilan, setTampilan] = useState('cards')
  const [terpilih, setTerpilih] = useState(() => new Set())
  const [menuUntuk, setMenuUntuk] = useState('')
  const [editUser, setEditUser] = useState(null)
  const [tambahBuka, setTambahBuka] = useState(false)
  const [konfirmasiHapus, setKonfirmasiHapus] = useState(null) // { emails: [] }
  const [peranMassal, setPeranMassal] = useState('pengusul')
  const cariRef = useRef(null)

  useEffect(() => { const t = setTimeout(() => setMemuat(false), 450); return () => clearTimeout(t) }, [])
  useEffect(() => {
    function pintas(e) {
      const target = e.target
      const sedangMengetik = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      if (sedangMengetik) return
      if (e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault(); cariRef.current?.focus()
      }
    }
    window.addEventListener('keydown', pintas)
    return () => window.removeEventListener('keydown', pintas)
  }, [])

  const segarkan = (teks) => { setUsers(ambilSemuaUser()); if (teks) { setPesan(teks); toastSukses(teks) } }

  const tersaring = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return users.filter((u) => {
      if (q && !`${u.nama} ${u.email} ${u.nidn}`.toLowerCase().includes(q)) return false
      if (fPeran && (u.peran || 'pengusul') !== fPeran) return false
      if (fStatus && (u.statusAkun || 'aktif') !== fStatus) return false
      if (fSandi === 'default' && sudahGantiPassword(u.email)) return false
      if (fSandi === 'diganti' && !sudahGantiPassword(u.email)) return false
      return true
    })
  }, [users, cari, fPeran, fStatus, fSandi])

  const chips = []
  if (cari.trim()) chips.push({ kunci: 'cari', label: `Cari: "${cari.trim()}"`, hapus: () => setCari('') })
  if (fPeran) chips.push({ kunci: 'peran', label: 'Peran: ' + PERAN_LABEL[fPeran], hapus: () => setFPeran('') })
  if (fStatus) chips.push({ kunci: 'status', label: 'Status: ' + (fStatus === 'aktif' ? 'Aktif' : 'Nonaktif'), hapus: () => setFStatus('') })
  if (fSandi) chips.push({ kunci: 'sandi', label: 'Password: ' + (fSandi === 'default' ? 'Default (NIDN/NUPTK)' : 'Sudah diganti'), hapus: () => setFSandi('') })
  const resetFilter = () => { setCari(''); setFPeran(''); setFStatus(''); setFSandi('') }

  const semuaTerpilih = tersaring.length > 0 && tersaring.every((u) => terpilih.has(u.email))
  const sebagianTerpilih = !semuaTerpilih && tersaring.some((u) => terpilih.has(u.email))
  function toggleSatu(email) {
    setTerpilih((s) => { const b = new Set(s); if (b.has(email)) b.delete(email); else b.add(email); return b })
  }
  function toggleSemua() {
    setTerpilih((s) => {
      const b = new Set(s)
      if (semuaTerpilih) tersaring.forEach((u) => b.delete(u.email))
      else tersaring.forEach((u) => b.add(u.email))
      return b
    })
  }
  const daftarTerpilih = users.filter((u) => terpilih.has(u.email))

  // ---- Aksi individu -------------------------------------------------------
  function simpanEdit(email, form) {
    perbaruiProfil(email, form)
    setPeranUser(email, form.peran)
    setStatusUser(email, form.statusAkun)
    setEditUser(null)
    segarkan('Profil ' + email + ' berhasil diperbarui.')
  }
  function resetSatu(u) {
    if (!window.confirm('Reset password ' + u.nama + ' kembali ke NIDN/NUPTK?')) return
    resetPasswordKeNidn(u.email)
    segarkan('Password ' + u.nama + ' telah di-reset ke setelan default (NIDN/NUPTK).')
  }
  function ubahStatusSatu(u) {
    const baru = u.statusAkun === 'nonaktif' ? 'aktif' : 'nonaktif'
    setStatusUser(u.email, baru)
    segarkan('Akun ' + u.nama + ' kini berstatus ' + (baru === 'aktif' ? 'Aktif' : 'Nonaktif') + '.')
  }

  // ---- Aksi massal ---------------------------------------------------------
  function massal(fn, teks) {
    daftarTerpilih.forEach((u) => fn(u))
    setTerpilih(new Set())
    segarkan(teks)
  }
  const ubahPeranMassal = () => massal((u) => setPeranUser(u.email, peranMassal),
    daftarTerpilih.length + ' pengguna diubah perannya menjadi ' + PERAN_LABEL[peranMassal] + '.')
  const aktifMassal = () => massal((u) => setStatusUser(u.email, 'aktif'), daftarTerpilih.length + ' pengguna diaktifkan.')
  const nonaktifMassal = () => massal((u) => setStatusUser(u.email, 'nonaktif'), daftarTerpilih.length + ' pengguna dinonaktifkan (tidak dapat login).')
  const resetMassal = () => { if (window.confirm('Reset password ' + daftarTerpilih.length + ' pengguna kembali ke NIDN/NUPTK masing-masing?')) massal((u) => resetPasswordKeNidn(u.email), 'Password ' + daftarTerpilih.length + ' pengguna di-reset ke NIDN/NUPTK.') }
  function eksporCsv() {
    const baris = [['Nama', 'Email', 'NIDN/NUPTK', 'NIP', 'Peran', 'Jurusan', 'Program Studi', 'Nomor HP', 'Status Akun', 'Status Password']]
    for (const u of daftarTerpilih) {
      baris.push([u.nama, u.email, u.nidn, u.nip || '', PERAN_LABEL[u.peran || 'pengusul'], u.jurusan || '', u.programStudi || '', u.nomorHp || '',
        u.statusAkun === 'nonaktif' ? 'Nonaktif' : 'Aktif', sudahGantiPassword(u.email) ? 'Sudah diganti' : 'Default (NIDN/NUPTK)'])
    }
    const csv = baris.map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }))
    a.download = 'users-p3m-polnes.csv'
    a.click()
    URL.revokeObjectURL(a.href)
    const teksEkspor = daftarTerpilih.length + ' pengguna diekspor ke users-p3m-polnes.csv.'
    setPesan(teksEkspor); toastSukses(teksEkspor)
  }
  function hapusTerkonfirmasi() {
    konfirmasiHapus.emails.forEach((e) => hapusUser(e))
    setTerpilih(new Set())
    setKonfirmasiHapus(null)
    segarkan(konfirmasiHapus.emails.length + ' pengguna dihapus dari daftar.')
  }

  const jumlahAktif = users.filter((u) => u.statusAkun !== 'nonaktif').length

  return (
    <div className="card ud">
      {/* ===== Header & Toolbar ===== */}
      <div className="ud-head">
        <div>
          <h1>Users <span className="ud-count">{jumlahAktif} pengguna aktif · {users.length} total</span></h1>
          <p className="lead">Direktori dan manajemen data pengguna aplikasi Usulan Bantuan Publikasi Ilmiah.
            Hanya Tim Publikasi Ilmiah yang dapat mengakses laman ini.</p>
        </div>
        <button type="button" className="btn primer" onClick={() => setTambahBuka(true)}>+ Tambah Pengguna</button>
      </div>

      <div className="ud-toolbar">
        <div className="ud-search">
          <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" /></svg>
          <input ref={cariRef} type="text" value={cari} onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama, email, atau NIDN/NUPTK pengguna..." aria-label="Cari pengguna" />
          <kbd>/</kbd><kbd>Ctrl K</kbd>
        </div>
        <select value={fPeran} onChange={(e) => setFPeran(e.target.value)} aria-label="Filter peran">
          <option value="">Semua Peran</option>
          <option value="pengusul">Pengusul</option>
          <option value="admin">Tim Publikasi Ilmiah</option>
          <option value="ketua">Ketua P3M</option>
        </select>
        <select value={fStatus} onChange={(e) => setFStatus(e.target.value)} aria-label="Filter status akun">
          <option value="">Semua Status</option>
          <option value="aktif">Aktif</option>
          <option value="nonaktif">Nonaktif</option>
        </select>
        <select value={fSandi} onChange={(e) => setFSandi(e.target.value)} aria-label="Filter status password">
          <option value="">Semua Password</option>
          <option value="default">Default (NIDN/NUPTK)</option>
          <option value="diganti">Sudah diganti</option>
        </select>
        <div className="ud-seg" role="group" aria-label="Pilih tampilan">
          <button type="button" className={tampilan === 'cards' ? 'aktif' : ''} aria-pressed={tampilan === 'cards'} onClick={() => setTampilan('cards')}>
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2" fill="currentColor" /><rect x="13" y="3" width="8" height="8" rx="2" fill="currentColor" /><rect x="3" y="13" width="8" height="8" rx="2" fill="currentColor" /><rect x="13" y="13" width="8" height="8" rx="2" fill="currentColor" /></svg>
            Kartu
          </button>
          <button type="button" className={tampilan === 'tabel' ? 'aktif' : ''} aria-pressed={tampilan === 'tabel'} onClick={() => setTampilan('tabel')}>
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
            Tabel
          </button>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="ud-chips">
          {chips.map((c) => (
            <span key={c.kunci} className="ud-chip">{c.label}
              <button type="button" onClick={c.hapus} aria-label={'Hapus filter ' + c.label}>×</button>
            </span>
          ))}
          <button type="button" className="ud-clear" onClick={resetFilter}>Hapus Semua</button>
        </div>
      )}

      {pesan && <p className="info-box">{pesan}</p>}

      {/* ===== Isi: skeleton / kosong / cards / tabel ===== */}
      {memuat ? (
        tampilan === 'cards'
          ? <div className="ud-grid">{[1, 2, 3, 4, 5, 6].map((i) => <div key={i} className="ud-skeleton kartu" />)}</div>
          : <div>{[1, 2, 3, 4, 5].map((i) => <div key={i} className="ud-skeleton baris" />)}</div>
      ) : tersaring.length === 0 ? (
        <div className="ud-empty">
          <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.6" /><path d="M8.5 11h5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <h3>Tidak ada pengguna yang cocok</h3>
          <p>Coba ubah kata kunci pencarian atau longgarkan filter yang aktif.</p>
          <button type="button" className="btn sekunder kecil" onClick={resetFilter}>Atur Ulang Filter</button>
        </div>
      ) : tampilan === 'cards' ? (
        <div className="ud-grid">
          {tersaring.map((u) => (
            <article key={u.email} className={'ud-card' + (terpilih.has(u.email) ? ' terpilih' : '')}>
              <div className="ud-card-top">
                <input type="checkbox" checked={terpilih.has(u.email)} onChange={() => toggleSatu(u.email)}
                  aria-label={'Pilih ' + u.nama} />
                <Kebab u={u} menuUntuk={menuUntuk} setMenuUntuk={setMenuUntuk}
                  onEdit={() => setEditUser(u)} onReset={() => resetSatu(u)}
                  onStatus={() => ubahStatusSatu(u)} onHapus={() => setKonfirmasiHapus({ emails: [u.email] })} />
              </div>
              <div className="ud-identitas">
                <Avatar u={u} besar />
                <strong>{u.nama}</strong>
                <span className="ud-email">{u.email}</span>
              </div>
              <div className="ud-badges">
                <BadgePeran peran={u.peran} /><BadgeStatus u={u} />
                {u.demo && <span className="ud-badge netral">Demo</span>}
                {apakahUserTambahan(u.email) && <span className="ud-badge netral">Lokal</span>}
              </div>
              <p className="ud-meta">{[u.jurusan, u.programStudi].filter(Boolean).join(' · ') || 'Jurusan/Prodi belum diisi'}</p>
              <div className="ud-card-foot">
                <span>Password: {sudahGantiPassword(u.email) ? 'Sudah diganti' : 'Default (NIDN/NUPTK)'}</span>
                <button type="button" className="ud-link" onClick={() => setEditUser(u)}>Lihat Detail</button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="ud-tabel-wrap">
          <table className="ud-table">
            <thead>
              <tr>
                <th>
                  <input type="checkbox" checked={semuaTerpilih} onChange={toggleSemua}
                    ref={(el) => { if (el) el.indeterminate = sebagianTerpilih }}
                    aria-label="Pilih semua pengguna pada hasil filter" />
                </th>
                <th>User</th><th>Role &amp; Jurusan</th><th>Status</th><th>Password</th><th aria-label="Aksi" />
              </tr>
            </thead>
            <tbody>
              {tersaring.map((u) => (
                <tr key={u.email} className={terpilih.has(u.email) ? 'terpilih' : ''}>
                  <td className="tanpa-label"><input type="checkbox" checked={terpilih.has(u.email)} onChange={() => toggleSatu(u.email)} aria-label={'Pilih ' + u.nama} /></td>
                  <td data-label="Pengguna">
                    <div className="ud-usercell">
                      <Avatar u={u} />
                      <div><strong>{u.nama}</strong><span>{u.email}</span><span className="ud-nidn">NIDN/NUPTK {u.nidn}</span></div>
                    </div>
                  </td>
                  <td data-label="Peran & Jurusan"><BadgePeran peran={u.peran} /><div className="ud-meta-sel">{[u.jurusan, u.programStudi].filter(Boolean).join(' · ') || '—'}</div></td>
                  <td data-label="Status Akun"><span className={'ud-dot inline ' + (u.statusAkun === 'nonaktif' ? 'mati' : 'hidup')} />{u.statusAkun === 'nonaktif' ? 'Nonaktif' : 'Aktif'}</td>
                  <td data-label="Password">{sudahGantiPassword(u.email) ? 'Sudah diganti' : 'Default (NIDN/NUPTK)'}</td>
                  <td className="tanpa-label">
                    <div className="ud-aksi-sel">
                      <button type="button" className="ud-ikon" title="Edit profil" onClick={() => setEditUser(u)}>✎</button>
                      <Kebab u={u} menuUntuk={menuUntuk} setMenuUntuk={setMenuUntuk}
                        onEdit={() => setEditUser(u)} onReset={() => resetSatu(u)}
                        onStatus={() => ubahStatusSatu(u)} onHapus={() => setKonfirmasiHapus({ emails: [u.email] })} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="ud-ringkasan">Menampilkan {tersaring.length} dari {users.length} pengguna
        {terpilih.size > 0 && <> · <strong>{terpilih.size} terpilih</strong></>}</p>

      {/* ===== Floating Bulk Action Bar ===== */}
      {terpilih.size > 0 && (
        <div className="ud-bulk" role="toolbar" aria-label="Aksi massal pengguna terpilih">
          <strong>{terpilih.size} users selected</strong>
          <button type="button" className="ud-link putih" onClick={() => setTerpilih(new Set())}>Deselect all</button>
          <span className="ud-bulk-sep" />
          <select value={peranMassal} onChange={(e) => setPeranMassal(e.target.value)} aria-label="Peran baru untuk aksi massal">
            <option value="pengusul">Pengusul</option>
            <option value="admin">Tim Publikasi Ilmiah</option>
            <option value="ketua">Ketua P3M</option>
          </select>
          <button type="button" className="btn sekunder kecil" onClick={ubahPeranMassal}>Change Role</button>
          <button type="button" className="btn sekunder kecil" onClick={aktifMassal}>Activate</button>
          <button type="button" className="btn sekunder kecil" onClick={nonaktifMassal}>Suspend</button>
          <button type="button" className="btn sekunder kecil" onClick={resetMassal}>Reset Password</button>
          <button type="button" className="btn sekunder kecil" onClick={eksporCsv}>Export CSV</button>
          <button type="button" className="btn bahaya kecil" onClick={() => setKonfirmasiHapus({ emails: daftarTerpilih.map((u) => u.email) })}>Delete</button>
        </div>
      )}

      {/* ===== Modal Edit ===== */}
      {editUser && (
        <ModalEdit u={editUser} master={master} onTutup={() => setEditUser(null)} onSimpan={simpanEdit} />
      )}
      {/* ===== Modal Tambah ===== */}
      {tambahBuka && (
        <ModalTambah onTutup={() => setTambahBuka(false)}
          onBerhasil={(user) => { setTambahBuka(false); segarkan('Pengguna baru ' + user.nama + ' (' + user.email + ') ditambahkan dan dapat langsung login dengan NIDN/NUPTK-nya.') }} />
      )}
      {/* ===== Modal Konfirmasi Hapus ===== */}
      {konfirmasiHapus && (
        <div className="ud-overlay" role="dialog" aria-modal="true" aria-label="Konfirmasi hapus pengguna">
          <div className="ud-modal">
            <h3>Hapus {konfirmasiHapus.emails.length} pengguna?</h3>
            <p className="lead">Pengguna yang dihapus hilang dari daftar dan tidak dapat login.
              User dari dataset SINTA ditandai terhapus secara lokal (pulih bila dataset disunting ulang);
              user tambahan lokal terhapus permanen dari penyimpanan lokal.</p>
            <div className="aksi-row">
              <button type="button" className="btn bahaya" onClick={hapusTerkonfirmasi}>Ya, Hapus</button>
              <button type="button" className="btn sekunder" onClick={() => setKonfirmasiHapus(null)}>Batal</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Kebab({ u, menuUntuk, setMenuUntuk, onEdit, onReset, onStatus, onHapus }) {
  const buka = menuUntuk === u.email
  return (
    <span className="ud-kebab">
      <button type="button" className="ud-ikon" aria-label={'Menu aksi ' + u.nama} aria-expanded={buka}
        onClick={() => setMenuUntuk(buka ? '' : u.email)}>⋯</button>
      {buka && (
        <>
          <span className="ud-kebab-tutup" onClick={() => setMenuUntuk('')} />
          <span className="ud-kebab-menu">
            <button type="button" onClick={() => { setMenuUntuk(''); onEdit() }}>Edit Profil</button>
            <button type="button" onClick={() => { setMenuUntuk(''); onReset() }}>Reset Password ke NIDN/NUPTK</button>
            <button type="button" onClick={() => { setMenuUntuk(''); onStatus() }}>{u.statusAkun === 'nonaktif' ? 'Aktifkan Akun' : 'Nonaktifkan Akun'}</button>
            <button type="button" className="merah" onClick={() => { setMenuUntuk(''); onHapus() }}>Hapus Pengguna</button>
          </span>
        </>
      )}
    </span>
  )
}

function ModalEdit({ u, master, onTutup, onSimpan }) {
  const [form, setForm] = useState({
    nama: u.nama || '', nip: u.nip || '', jurusan: u.jurusan || '', programStudi: u.programStudi || '',
    nomorHp: u.nomorHp || '', peran: u.peran || 'pengusul', statusAkun: u.statusAkun || 'aktif',
  })
  const ubah = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const daftarProdi = useMemo(() => prodiDariMaster(master, form.jurusan), [master, form.jurusan])
  const opsiProdi = daftarProdi.includes(form.programStudi) || !form.programStudi ? daftarProdi : [form.programStudi, ...daftarProdi]
  return (
    <div className="ud-overlay" role="dialog" aria-modal="true" aria-label={'Edit profil ' + u.nama}>
      <div className="ud-modal lebar">
        <h3>Edit Profil — {u.email}</h3>
        <div className="grid">
          <div className="field"><label>Nama Lengkap</label>
            <input type="text" value={form.nama} onChange={(e) => ubah('nama', e.target.value)} /></div>
          <div className="field"><label>NIP</label>
            <input type="text" value={form.nip} onChange={(e) => ubah('nip', e.target.value)} /></div>
          <div className="field"><label>Jurusan</label>
            <select value={form.jurusan} onChange={(e) => setForm((f) => ({ ...f, jurusan: e.target.value, programStudi: '' }))}>
              <option value="">-- Pilih Jurusan --</option>
              {master.map((j) => <option key={j.jurusan} value={j.jurusan}>{j.jurusan}</option>)}
            </select></div>
          <div className="field"><label>Program Studi</label>
            <select value={form.programStudi} disabled={!form.jurusan} onChange={(e) => ubah('programStudi', e.target.value)}>
              <option value="">-- Pilih Program Studi --</option>
              {opsiProdi.map((p) => <option key={p} value={p}>{p}</option>)}
            </select></div>
          <div className="field"><label>Nomor Telepon / HP</label>
            <input type="number" value={form.nomorHp} onChange={(e) => ubah('nomorHp', e.target.value)} /></div>
          <div className="field"><label>Peran (Hak Akses)</label>
            <select value={form.peran} onChange={(e) => ubah('peran', e.target.value)}>
              <option value="pengusul">Pengusul</option>
              <option value="admin">Tim Publikasi Ilmiah</option>
              <option value="ketua">Ketua P3M</option>
            </select></div>
          <div className="field"><label>Status Akun</label>
            <select value={form.statusAkun} onChange={(e) => ubah('statusAkun', e.target.value)}>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif (tidak dapat login)</option>
            </select></div>
          <div className="field"><label>NIDN/NUPTK (terkunci — username/password dasar)</label>
            <input type="text" value={u.nidn} disabled /></div>
        </div>
        <div className="aksi-row">
          <button type="button" className="btn primer" onClick={() => onSimpan(u.email, form)}>Simpan</button>
          <button type="button" className="btn sekunder" onClick={onTutup}>Batal</button>
        </div>
      </div>
    </div>
  )
}

function ModalTambah({ onTutup, onBerhasil }) {
  const [form, setForm] = useState({ nama: '', email: '', nidn: '', peran: 'pengusul' })
  const [error, setError] = useState('')
  const ubah = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  function simpan() {
    const hasil = tambahUserBaru(form)
    if (!hasil.ok) { setError(hasil.pesan); toastGagal(hasil.pesan); return }
    onBerhasil(hasil.user)
  }
  return (
    <div className="ud-overlay" role="dialog" aria-modal="true" aria-label="Tambah pengguna baru">
      <div className="ud-modal">
        <h3>Add User — Tambah Pengguna</h3>
        <div className="field"><label>Nama Lengkap</label>
          <input type="text" value={form.nama} onChange={(e) => ubah('nama', e.target.value)} /></div>
        <div className="field"><label>Email (utamanya @polnes.ac.id)</label>
          <input type="text" value={form.email} onChange={(e) => ubah('email', e.target.value)} placeholder="nama@polnes.ac.id" /></div>
        <div className="field"><label>NIDN/NUPTK (10 digit — menjadi password awal)</label>
          <input type="text" value={form.nidn} onChange={(e) => ubah('nidn', e.target.value)} /></div>
        <div className="field"><label>Peran (Hak Akses)</label>
          <select value={form.peran} onChange={(e) => ubah('peran', e.target.value)}>
            <option value="pengusul">Pengusul</option>
            <option value="admin">Tim Publikasi Ilmiah</option>
            <option value="ketua">Ketua P3M</option>
          </select></div>
        {error && <p className="error-text">{error}</p>}
        <div className="aksi-row">
          <button type="button" className="btn primer" onClick={simpan}>Tambah Pengguna</button>
          <button type="button" className="btn sekunder" onClick={onTutup}>Batal</button>
        </div>
      </div>
    </div>
  )
}
