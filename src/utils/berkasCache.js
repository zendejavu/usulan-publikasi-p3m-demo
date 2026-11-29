// Cache objek File berkas pendukung selama sesi aplikasi berjalan.
// Record usulan yang tersimpan (localStorage) hanya memuat NAMA berkas,
// sehingga pratinjau isi berkas pada Langkah Pratinjau hanya tersedia
// untuk berkas yang dipilih pada sesi yang sama.
const cache = new Map()

export function catatBerkas(namaField, file) {
  if (file) cache.set(namaField, file)
}

export function ambilBerkas(namaField) {
  return cache.get(namaField) || null
}

export function hapusBerkas(namaField) {
  cache.delete(namaField)
}
