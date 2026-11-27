import { statusInfo } from '../data/akses.js'
import { formatTanggalId } from '../utils/format.js'

export default function StatusBadge({ status, disetujuiKetua, tanggalKetua }) {
  const info = statusInfo(status)
  return (
    <>
      <span className={'badge ' + info.kelas}>{info.label}</span>
      {status === 'diterima' && disetujuiKetua && (
        <span className="badge ketua" title={tanggalKetua ? 'Disetujui ' + formatTanggalId(tanggalKetua) : ''}>
          Disetujui Ketua P3M
        </span>
      )}
    </>
  )
}
