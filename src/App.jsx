import { useCallback, useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import { migrasiSekali } from './services/migrasiDb.js'
import { mulaiSinkron } from './services/syncEngine.js'
import Sidebar from './components/Sidebar.jsx'
import BottomNav from './components/BottomNav.jsx'
import LoginPage from './pages/LoginPage.jsx'
import BerandaPage from './pages/BerandaPage.jsx'
import FormUsulanPage from './pages/FormUsulanPage.jsx'
import UsulanSayaPage from './pages/UsulanSayaPage.jsx'
import VerifikasiPage from './pages/VerifikasiPage.jsx'
import PersetujuanPage from './pages/PersetujuanPage.jsx'
import MasterUsersPage from './pages/MasterUsersPage.jsx'
import HubungkanUsulanPage from './pages/HubungkanUsulanPage.jsx'
import LogNotifikasiPage from './pages/LogNotifikasiPage.jsx'
import MasterJurusanPage from './pages/MasterJurusanPage.jsx'
import MasterProdiPage from './pages/MasterProdiPage.jsx'
import AturWaktuPage from './pages/AturWaktuPage.jsx'
import RekapPage from './pages/RekapPage.jsx'
import UpdateProfilePage from './pages/UpdateProfilePage.jsx'
import UpdatePasswordPage from './pages/UpdatePasswordPage.jsx'
import SuksesPage from './pages/SuksesPage.jsx'
import DetailUsulanPage from './pages/DetailUsulanPage.jsx'
import PenerbitanSkPage from './pages/PenerbitanSkPage.jsx'
import KeuanganPage from './pages/KeuanganPage.jsx'
import AnggaranPage from './pages/AnggaranPage.jsx'
import BesaranPage from './pages/BesaranPage.jsx'
import PanduanPage from './pages/PanduanPage.jsx'
import AgendaPage from './pages/AgendaPage.jsx'
import Iku6Page from './pages/Iku6Page.jsx'
import { hapusBerkasRecord } from './utils/berkasStore.js'
import AdminUsulanPage from './pages/AdminUsulanPage.jsx'
import PeriksaPage from './pages/PeriksaPage.jsx'
import ToastHost from './components/ToastHost.jsx'
import { toastSukses } from './utils/toast.js'
import { apakahModeLansia, simpanModeLansia } from './utils/lansia.js'
import { userAktif, logout, simpanSesi, cariUser, ambilSemuaUser } from './services/authService.js'
import { PERAN_LABEL } from './data/akses.js'
import {
  ambilSemuaUsulan, simpanDraft, ubahStatusUsulan,
  setujuiUsulanKetua, tolakUsulanKetua, hapusUsulan,
} from './services/usulanService.js'

// SPA ringan: pergantian halaman memakai state, tanpa library router.
// Setelah login, tampilan memakai Sidebar dengan menu sesuai hak akses
// (Pengusul / Tim Publikasi Ilmiah / Ketua P3M).
export default function App() {
  // Fase 2: migrasi localStorage → IndexedDB sekali jalan, lalu
  // nyalakan Sync Engine (offline-first + Outbox).
  useEffect(() => {
    migrasiSekali().catch(() => {}).finally(() => mulaiSinkron())
  }, [])
  const [user, setUser] = useState(() => {
    const u = userAktif()
    if (!u) return null
    // Segarkan data akun dari dataset (termasuk peranList multi-peran),
    // sambil mempertahankan peran aktif yang dipilih pada sesi ini.
    const segarUser = cariUser(u.email)
    if (!segarUser) return { ...u, peran: u.peran || 'pengusul', peranList: u.peranList || [u.peran || 'pengusul'] }
    const daftar = segarUser.peranList || [segarUser.peran]
    return { ...segarUser, peran: daftar.includes(u.peran) ? u.peran : segarUser.peran }
  })
  const [halaman, setHalaman] = useState('beranda')
  const [usulan, setUsulan] = useState([])
  const [edit, setEdit] = useState(null)
  const [hasil, setHasil] = useState(null)
  const [periksaId, setPeriksaId] = useState(null)
  const [detailId, setDetailId] = useState(null)
  const [modeLansia, setModeLansia] = useState(() => apakahModeLansia())
  const [menuBuka, setMenuBuka] = useState(false)
  const [asalPeriksa, setAsalPeriksa] = useState('semua')
  const [dataTerkirim, setDataTerkirim] = useState(null)
  // Setiap berganti tampilan, mulai dari atas halaman agar judul tidak
  // tertutup header yang melekat (sticky).
  const kunciTampilan = periksaId ? 'periksa' : detailId ? 'detail' : hasil ? 'sukses' : halaman
  useEffect(() => { window.scrollTo(0, 0) }, [kunciTampilan])
  // Drawer navigasi dapat ditutup dengan tombol Escape.
  useEffect(() => {
    if (!menuBuka) return
    const tutup = (e) => { if (e.key === 'Escape') setMenuBuka(false) }
    document.addEventListener('keydown', tutup)
    return () => document.removeEventListener('keydown', tutup)
  }, [menuBuka])

  const segar = useCallback(() => setUsulan(ambilSemuaUsulan()), [])
  // Daftar email akun terdaftar (admin) untuk lencana usulan tanpa akun.
  const [emailTerdaftar, setEmailTerdaftar] = useState(null)
  useEffect(() => {
    if (!user || user.peran !== 'admin') { setEmailTerdaftar(null); return }
    let hidup = true
    Promise.resolve().then(() => ambilSemuaUser())
      .then((d) => { if (hidup) setEmailTerdaftar(new Set((d || []).map((u) => String(u.email || '').toLowerCase()))) })
      .catch(() => { if (hidup) setEmailTerdaftar(null) })
    return () => { hidup = false }
  }, [user, usulan])
  useEffect(() => { if (user) segar() }, [user, segar])
  // Tautan QR Surat Pernyataan (?usulan=NOMOR): simpan tujuannya sampai
  // pengguna login dan data usulan termuat, lalu buka detailnya. Detail
  // hanya terbuka bila usulan ada pada daftar sesuai hak akses akun.
  useEffect(() => {
    try {
      const q = new URLSearchParams(window.location.search).get('usulan')
      if (q) {
        sessionStorage.setItem('p3m-usulan-tautan', q)
        window.history.replaceState(null, '', window.location.pathname)
      }
    } catch (e) { /* abaikan */ }
  }, [])
  useEffect(() => {
    if (!user || usulan.length === 0) return
    let tujuan = null
    try { tujuan = sessionStorage.getItem('p3m-usulan-tautan') } catch (e) { /* abaikan */ }
    if (!tujuan) return
    try { sessionStorage.removeItem('p3m-usulan-tautan') } catch (e) { /* abaikan */ }
    const rec = daftar.find((u) => u.nomor === tujuan || u.id === tujuan)
    if (rec) { setDetailId(rec.id); setHasil(null) }
    else toastSukses('Usulan ' + tujuan + ' tidak ditemukan pada hak akses akun Anda.')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, usulan])

  const peran = user?.peran || 'pengusul'
  // Pengusul hanya melihat usulannya sendiri (termasuk draft).
  // Admin/Ketua melihat seluruh usulan selain draft milik pengusul.
  const daftar = !user ? [] : peran === 'pengusul'
    ? usulan.filter((u) => u.email === user.email)
    : usulan.filter((u) => u.status !== 'draft')
  const recDetail = detailId ? daftar.find((u) => u.id === detailId) || null : null
  const lencana = {
    verifikasi: usulan.filter((u) => u.status === 'terkirim').length,
    persetujuan: usulan.filter((u) => u.status === 'diterima' && !u.disetujuiKetua).length,
    draftSaya: daftar.filter((u) => u.status === 'draft').length,
    perbaikiSaya: daftar.filter((u) => u.status === 'diperbaiki').length,
    siapSk: usulan.filter((u) => u.status === 'diterima' && u.disetujuiKetua && !u.sk).length,
    siapKeuangan: usulan.filter((u) => u.status === 'diterima' && u.sk && !u.keuangan).length,
    tanpaAkun: emailTerdaftar
      ? usulan.filter((u) => u.status !== 'draft' && (!u.email || !emailTerdaftar.has(String(u.email).toLowerCase()))).length
      : usulan.filter((u) => u.status !== 'draft' && !u.email).length,
  }

  function pilih(id) {
    setDetailId(null)
    setHasil(null)
    if (id === 'baru') setEdit(null)
    setHalaman(id)
  }
  function mulaiEdit(rec) {
    setDetailId(null)
    setEdit({ id: rec.id, data: rec.data })
    setHasil(null)
    setHalaman('baru')
  }
  function selesaiKirim(h, d) {
    segar()
    setEdit(null)
    setDataTerkirim(d)
    setHasil(h)
  }
  function simpanDraftDariForm(payload, idAda) {
    simpanDraft(payload, idAda || edit?.id || null)
    toastSukses('Draft usulan berhasil disimpan.')
    segar()
    setEdit(null)
    setHalaman('saya')
  }
  function gantiPeran(p) {
    if (!user || p === user.peran || !(user.peranList || []).includes(p)) return
    const u = { ...user, peran: p }
    setUser(u)
    simpanSesi(u)
    setHasil(null)
    setEdit(null)
    setPeriksaId(null)
    setHalaman('beranda')
    toastSukses('Hak akses diubah ke ' + (PERAN_LABEL[p] || p) + '. Menu dan tampilan disesuaikan dengan peran baru.')
  }
  function keluar() {
    logout()
    setUser(null)
    setHasil(null)
    setEdit(null)
    setHalaman('beranda')
  }

  return (
    <div className={"app" + (modeLansia ? " lansia" : "")}>
      <ToastHost />
      <Header user={user} onLogout={keluar} modeLansia={modeLansia} menuBuka={menuBuka}
        onToggleMenu={() => setMenuBuka((b) => !b)}
        onToggleLansia={() => { const v = !modeLansia; setModeLansia(v); simpanModeLansia(v); toastSukses(v ? 'Mode Aksesibilitas aktif: teks dan tombol diperbesar.' : 'Mode Aksesibilitas dimatikan.') }}
        onGantiPeran={gantiPeran}
        onUpdateProfil={() => { setDetailId(null); setPeriksaId(null); setHasil(null); setHalaman('profil') }}
        onUpdatePassword={() => { setDetailId(null); setPeriksaId(null); setHasil(null); setHalaman('password') }}
        usulan={daftar} onBukaDetail={(id) => setDetailId(id)} />
      {!user ? (
        <main className="container">
          <LoginPage onLogin={(u) => { setUser({ ...u, peran: u.peran || 'pengusul' }); setHalaman('beranda') }} />
        </main>
      ) : periksaId ? (
        <main className="container pa-lebar">
          <PeriksaPage usulan={daftar} idAwal={periksaId} user={user}
            onSegar={segar}
            onKembali={() => { setPeriksaId(null); setHalaman(asalPeriksa) }} />
        </main>
      ) : (
        <main className="container layout">
          {menuBuka && <div className="sidebar-latar" onClick={() => setMenuBuka(false)} aria-hidden="true" />}
          <Sidebar user={user} aktif={hasil ? '' : halaman} buka={menuBuka}
            onTutup={() => setMenuBuka(false)}
            onPilih={(id) => { pilih(id); setMenuBuka(false) }} lencana={lencana} />
          <div className="konten">
            {recDetail ? (
              <DetailUsulanPage rec={recDetail} onKembali={() => setDetailId(null)} onEdit={mulaiEdit} peran={user.peran} />
            ) : hasil ? (
              <SuksesPage hasil={hasil} data={dataTerkirim || {}}
                onBaru={() => { setHasil(null); setEdit(null); setHalaman('baru') }}
                onBeranda={() => { setHasil(null); setHalaman('beranda') }} />
            ) : halaman === 'beranda' ? (
              <BerandaPage user={user} usulan={daftar} onPilih={pilih} onDetail={(u) => setDetailId(u.id)} />
            ) : halaman === 'baru' ? (
              <FormUsulanPage key={edit?.id || 'baru'} user={user}
                dataAwal={edit?.data} idUsulan={edit?.id}
                onSukses={selesaiKirim} onSimpanDraft={simpanDraftDariForm}
                onKeProfil={() => { setHasil(null); setHalaman('profil') }} />
            ) : halaman === 'saya' ? (
              <UsulanSayaPage usulan={daftar} onEdit={mulaiEdit} onDetail={(u) => setDetailId(u.id)}
                onHapus={(id) => { hapusUsulan(id); hapusBerkasRecord(id); segar() }} />
            ) : halaman === 'draft' ? (
              <UsulanSayaPage usulan={daftar} statusTetap="draft" onEdit={mulaiEdit} onDetail={(u) => setDetailId(u.id)}
                onHapus={(id) => { hapusUsulan(id); hapusBerkasRecord(id); segar() }} />
            ) : halaman === 'perbaiki' ? (
              <UsulanSayaPage usulan={daftar} statusTetap="diperbaiki" onEdit={mulaiEdit} onDetail={(u) => setDetailId(u.id)}
                onHapus={(id) => { hapusUsulan(id); hapusBerkasRecord(id); segar() }} />
            ) : halaman === 'sk' ? (
              <PenerbitanSkPage usulan={daftar} user={user} onSegar={segar} />
            ) : halaman === 'keuangan' ? (
              <KeuanganPage usulan={daftar} user={user} onSegar={segar} />
            ) : halaman === 'anggaran' ? (
              <AnggaranPage usulan={daftar} />
            ) : halaman === 'besaran' ? (
              <BesaranPage />
            ) : halaman === 'semua' ? (
              <AdminUsulanPage usulan={daftar} user={user} onSegar={segar}
                onPeriksa={(id) => { setAsalPeriksa('semua'); setPeriksaId(id) }} />
            ) : halaman === 'verifikasi' ? (
              <VerifikasiPage usulan={daftar} namaAdmin={user.nama}
                onPeriksa={(id) => { setAsalPeriksa('verifikasi'); setPeriksaId(id) }}
                onUbahStatus={(id, s, c) => { ubahStatusUsulan(id, s, c, user.nama); segar(); toastSukses('Hasil verifikasi berhasil disimpan.') }} />
            ) : halaman === 'persetujuan' ? (
              <PersetujuanPage usulan={daftar.filter((u) => u.status === 'diterima')}
                onDetail={(u) => setDetailId(u.id)}
                onSetujui={(id) => { setujuiUsulanKetua(id, user.nama); segar(); toastSukses('Usulan disetujui Ketua P3M.') }}
                onTolak={(id, c) => { tolakUsulanKetua(id, c, user.nama); segar(); toastSukses('Usulan ditolak Ketua P3M dan dikembalikan dengan catatan.') }} />
            ) : halaman === 'panduan' ? (
              <PanduanPage user={user} />
            ) : halaman === 'profil' ? (
              <UpdateProfilePage user={user} onSimpan={(u) => { setUser(u); simpanSesi(u) }} />
            ) : halaman === 'password' ? (
              <UpdatePasswordPage user={user} />
            ) : halaman === 'master-users' ? (
              <MasterUsersPage />
            ) : halaman === 'master-hubungkan' ? (
              <HubungkanUsulanPage usulan={daftar} user={user} onSegar={segar} />
            ) : halaman === 'master-log-notifikasi' ? (
              <LogNotifikasiPage />
            ) : halaman === 'master-jurusan' ? (
              <MasterJurusanPage />
            ) : halaman === 'master-prodi' ? (
              <MasterProdiPage />
            ) : halaman === 'waktu' ? (
              <AturWaktuPage />
            ) : halaman === 'agenda-tahunan' ? (
              <AgendaPage user={user} />
            ) : halaman === 'agenda-publikasi' ? (
              <AgendaPage user={user} bacaSaja />
            ) : halaman === 'iku6' && (peran === 'admin' || peran === 'ketua') ? (
              <Iku6Page usulan={daftar} user={user} onSegar={segar} />
            ) : halaman === 'rekap' ? (
              <RekapPage usulan={daftar} />
            ) : (
              <BerandaPage user={user} usulan={daftar} onPilih={pilih} onDetail={(u) => setDetailId(u.id)} />
            )}
          </div>
        </main>
      )}
      {user && !periksaId && (
        <BottomNav user={user} aktif={hasil ? '' : halaman} lencana={lencana}
          onPilih={(id) => pilih(id)} onMenu={() => setMenuBuka(true)} />
      )}
      <footer className="app-footer">
        <strong>TERBIT — Sistem Terpadu Bantuan Publikasi Ilmiah</strong>
        <span>Pusat Penelitian dan Pengabdian kepada Masyarakat (P3M) - Politeknik Negeri Samarinda</span>
      </footer>
    </div>
  )
}
