import { STATUS_USULAN, PERAN_LABEL } from '../data/akses.js'
import StatusBadge from '../components/StatusBadge.jsx'
import { formatTanggalId } from '../utils/format.js'
import { ambilPengaturanSubmisi, statusJendelaSubmisi } from '../services/masterService.js'

// Beranda: ringkasan jumlah usulan per status - Draft, Menunggu
// Verifikasi, Usulan Diperbaiki, Usulan Diterima, Usulan Ditolak -
// serta daftar usulan terbaru. Untuk Pengusul yang tampil usulannya
// sendiri; untuk Admin/Ketua seluruh usulan (selain draft orang lain).
export default function BerandaPage({ user, usulan, onPilih, onDetail }) {
  const peran = user?.peran || 'pengusul'
  const tujuan = peran === 'pengusul' ? 'saya' : peran === 'admin' ? 'verifikasi' : 'persetujuan'
  const tujuanStatus = (id) => peran !== 'pengusul' ? tujuan
    : id === 'draft' ? 'draft' : id === 'diperbaiki' ? 'perbaiki' : 'saya'
  const hitung = (id) => usulan.filter((u) => u.status === id).length
  const pengaturan = ambilPengaturanSubmisi()
  const jendela = statusJendelaSubmisi(pengaturan)
  return (
    <div className="card">
      <h1>{peran === 'pengusul' ? 'Beranda' : 'Dashboard Overview'}</h1>
      <p className="lead">
        Selamat datang, <strong>{user?.nama}</strong> ({PERAN_LABEL[peran]}).
        {peran === 'pengusul'
          ? ' Berikut ringkasan status usulan Bantuan Publikasi Ilmiah Anda.'
          : ' Berikut ringkasan status seluruh usulan Bantuan Publikasi Ilmiah yang masuk ke P3M POLNES.'}
      </p>
      {pengaturan?.aktif && (
        <div className="catatan-box">
          <strong>Periode Submisi:</strong>{' '}
          {pengaturan.mulai ? formatTanggalId(pengaturan.mulai) : '...'} s.d.{' '}
          {pengaturan.selesai ? formatTanggalId(pengaturan.selesai) : '...'}{' - '}
          {jendela.pesan}
          {pengaturan.keterangan ? ' (' + pengaturan.keterangan + ')' : ''}
        </div>
      )}
      <section className="beranda-seksi">
      <div className="stat-grid">
        {STATUS_USULAN.filter((s) => peran === 'pengusul' || s.id !== 'draft').map((s) => (
          <button key={s.id} type="button" className={'stat-card ' + s.kelas}
            onClick={() => onPilih(tujuanStatus(s.id))}>
            <span className="angka">{hitung(s.id)}</span>
            <span className="lbl">{s.label}</span>
          </button>
        ))}
      </div>
      </section>
      <section className="beranda-seksi">
      <h2>Usulan Terbaru</h2>
      {usulan.length === 0 ? (
        <p className="petunjuk">Belum ada usulan.</p>
      ) : (
        usulan.slice(0, 3).map((u) => (
          <div key={u.id} className="usulan-item klik" onClick={() => onDetail && onDetail(u)} title="Klik untuk melihat detail usulan">
            <h3>{u.judul}</h3>
            <div className="usulan-meta">
              <span>{u.kategori || '-'}</span>
              <span>{u.nama} ({u.email})</span>
              <span>Diubah {formatTanggalId(String(u.diubah).slice(0, 10))}</span>
            </div>
            <StatusBadge status={u.status} disetujuiKetua={u.disetujuiKetua} tanggalKetua={u.tanggalKetua} />
          </div>
        ))
      )}
      {usulan.length > 3 && (
        <div className="aksi-row" style={{ marginTop: 12 }}>
          <button type="button" className="btn sekunder" onClick={() => onPilih(peran === 'pengusul' ? 'saya' : 'semua')}>
            Lihat Usulan Lainnya
          </button>
        </div>
      )}
      </section>
    </div>
  )
}
