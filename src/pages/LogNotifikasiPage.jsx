import { useEffect, useMemo, useState } from 'react'
import { ambilLogServer, kirimUlangNotifikasi } from '../services/notifikasiService.js'
import { formatTanggalId } from '../utils/format.js'
import { toastSukses, toastGagal } from '../utils/toast.js'
import Kosong from '../components/Kosong.jsx'

const LABEL_KEJADIAN = {
  terkirim: 'Usulan Terkirim',
  diterima: 'Usulan Diterima',
  diperbaiki: 'Usulan Perlu Diperbaiki',
  ditolak: 'Usulan Ditolak',
  disetujui: 'Disetujui Ketua',
  sk: 'SK Terbit',
}

const PILL_STATUS = {
  terkirim: { label: 'Terkirim', kelas: 'pa-hijau' },
  gagal: { label: 'Gagal', kelas: 'pa-merah' },
  tertunda: { label: 'Tertunda (SMTP belum aktif)', kelas: 'pa-amber' },
  simulasi: { label: 'Simulasi', kelas: 'pa-abu' },
}

export default function LogNotifikasiPage() {
  const [sumber, setSumber] = useState('lokal')
  const [entri, setEntri] = useState([])
  const [memuat, setMemuat] = useState(true)
  const [cari, setCari] = useState('')
  const [mengirimId, setMengirimId] = useState(null)

  async function muat() {
    setMemuat(true)
    try {
      const hasil = await ambilLogServer()
      setSumber(hasil.sumber)
      setEntri(hasil.entri)
    } finally {
      setMemuat(false)
    }
  }

  useEffect(() => { muat() }, [])

  const tampil = useMemo(() => {
    const q = cari.trim().toLowerCase()
    if (!q) return entri
    return entri.filter((e) =>
      [e.nomor, e.emailKe, e.subjek, e.kejadian, e.status]
        .join(' ').toLowerCase().includes(q))
  }, [entri, cari])

  async function kirimUlang(e) {
    setMengirimId(e.id)
    try {
      await kirimUlangNotifikasi(e.id)
      toastSukses('Email notifikasi terkirim ulang ke ' + e.emailKe + '.')
      await muat()
    } catch (err) {
      toastGagal(err.message || 'Pengiriman ulang gagal.')
    } finally {
      setMengirimId(null)
    }
  }

  return (
    <div className="card">
        <h2>Log Notifikasi Email</h2>
        <p className="lead">
          Riwayat email notifikasi proses usulan
          {sumber === 'server'
            ? ' dari server (200 entri terakhir). Entri berstatus Gagal atau Tertunda dapat dikirim ulang.'
            : ' dari peramban ini (mode lokal/simulasi — server belum mencatat).'}
        </p>

      <div className="pa-toolbar">
        <input
          className="kontrol"
          type="search"
          placeholder="Cari nomor usulan, email, subjek, status…"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
        />
        <button className="btn" onClick={muat} disabled={memuat}>
          {memuat ? 'Memuat…' : 'Muat Ulang'}
        </button>
      </div>

      {memuat ? (
        <p className="lead">Memuat log notifikasi…</p>
      ) : tampil.length === 0 ? (
        <Kosong
          judul="Belum ada log notifikasi"
          deskripsi="Email notifikasi yang terkirim, gagal, atau tertunda akan tercatat di sini."
        />
      ) : (
        <table className="tabel tabel-kartu">
            <thead>
              <tr>
                <th>Waktu</th>
                <th>Kejadian</th>
                <th>Usulan</th>
                <th>Email Tujuan</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {tampil.map((e) => {
                const pill = PILL_STATUS[e.status] || { label: e.status, kelas: 'pa-abu' }
                const bisaUlang = sumber === 'server'
                  && (e.status === 'gagal' || e.status === 'tertunda')
                return (
                  <tr key={e.id}>
                    <td data-label="Waktu">{formatTanggalId(e.waktu)}</td>
                    <td data-label="Kejadian">
                      {LABEL_KEJADIAN[e.kejadian] || e.kejadian || '—'}
                      {e.subjek ? <div className="petunjuk">{e.subjek}</div> : null}
                    </td>
                    <td data-label="Usulan">{e.nomor || '—'}</td>
                    <td data-label="Email Tujuan">{e.emailKe || '—'}</td>
                    <td data-label="Status">
                      <span className={'pa-pill ' + pill.kelas}>{pill.label}</span>
                      {e.keterangan
                        ? <div className="petunjuk">{e.keterangan}</div>
                        : null}
                    </td>
                    <td data-label="Aksi">
                      {bisaUlang ? (
                        <button
                          className="btn kecil"
                          disabled={mengirimId === e.id}
                          onClick={() => kirimUlang(e)}
                        >
                          {mengirimId === e.id ? 'Mengirim…' : 'Kirim Ulang'}
                        </button>
                      ) : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
      )}
    </div>
  )
}
