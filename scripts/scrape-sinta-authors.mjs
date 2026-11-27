#!/usr/bin/env node
/**
 * scrape-sinta-authors.mjs — v3 (profil per Author ID, nilai dari field formulir)
 * ---------------------------------------------------------------------------
 * Mengambil data author dari SINTA Author Verification dalam DUA tahap:
 *
 *   Tahap 1 — Daftar author:
 *     https://sinta.kemdiktisaintek.go.id/authorverification/author/all?page=N
 *     Dipakai untuk enumerasi semua author + mengambil Author ID SINTA
 *     (sintaId) dari tautan profil pada setiap baris tabel.
 *
 *   Tahap 2 — Detail profil per author (BARU):
 *     https://sinta.kemdiktisaintek.go.id/authorverification/author/profile/<AuthorID>?view=profile
 *     Contoh: .../author/profile/6015326?view=profile
 *             6015326 = Author ID SINTA.
 *     Script mengganti <AuthorID> secara otomatis dengan sintaId milik
 *     SETIAP author yang ditemukan pada Tahap 1, membuka halaman profilnya,
 *     lalu mengambil data profil pengusul yang lebih lengkap dari halaman
 *     tersebut (nama, NIDN/NIDK, NIP, email, afiliasi, departemen/jurusan,
 *     program studi, ID Scopus/Garuda bila ada).
 *
 * Hasil akhir ditulis menjadi dataset login SPA `src/data/users.js`
 * (username = email POLNES, password = NIDN).
 *
 * PENTING - AKSES:
 * Kedua halaman TIDAK publik; keduanya mengalihkan ke halaman login
 * verifikator. Script ini hanya bekerja dengan sesi login verifikator
 * yang SAH milik Anda sendiri, melalui salah satu cara berikut:
 *
 *   Cara 1 — DISARANKAN, lewat FILE (menghindari error zsh
 *   "command too long" karena cookie utuh dari peramban sangat panjang):
 *     1. Buat file teks bernama `.sinta-cookie.txt` di folder proyek
 *        (folder yang berisi `scripts` dan `src`), misalnya dengan
 *        editor teks / VS Code — BUKAN lewat perintah terminal.
 *     2. Isi file itu HANYA dengan dua cookie sesi SINTA ini, diambil
 *        dari DevTools (F12 > Application > Cookies >
 *        sinta.kemdiktisaintek.go.id) setelah login verifikator:
 *          sinta_verif_sessions=<nilai>; sinta_public_sessions=<nilai>
 *        JANGAN sertakan cookie lain (_ga*, cf_clearance, _sd_*, dst.) —
 *        cookie lain itulah yang membuat perintah menjadi terlalu
 *        panjang. Script juga menyaringnya otomatis bila terlanjur ikut.
 *     3. Jalankan TANPA cookie di baris perintah sama sekali:
 *          node scripts/scrape-sinta-authors.mjs
 *        Script otomatis membaca `.sinta-cookie.txt` bila ada.
 *        Nama/lokasi lain: SINTA_COOKIE_FILE=/path/file.txt
 *     4. Hapus file itu setelah selesai. File ini sudah masuk .gitignore.
 *
 *   Cara 2 (cookie singkat langsung di terminal zsh/bash):
 *     export SINTA_COOKIE='sinta_verif_sessions=<nilai>; sinta_public_sessions=<nilai>'
 *     node scripts/scrape-sinta-authors.mjs
 *     Perhatikan: TANPA tanda `:` atau `;` di depan, nilai dibungkus
 *     tanda kutip TUNGGAL, dan perintah export dan node DIPISAH menjadi
 *     dua baris. Jangan memakai sintaks PowerShell ($env:) di zsh.
 *
 *   Cara 3 (login formulir dengan akun verifikator Anda):
 *     SINTA_USERNAME="..." SINTA_PASSWORD="..." node scripts/scrape-sinta-authors.mjs
 *     Kredensial hanya dibaca dari environment variable, TIDAK disimpan
 *     ke file mana pun oleh script ini.
 *
 * Opsi lain (environment variable):
 *   AFILIASI="Politeknik Negeri Samarinda"  kata kunci afiliasi untuk filter
 *   FILTER_AFILIASI=0                       matikan filter daftar
 *   SINTA_MAX_PAGES=50                      batas jumlah halaman daftar
 *   OUTPUT=src/data/users.js                lokasi file hasil
 *   SINTA_FETCH_PROFILE=0                   matikan Tahap 2 (hanya daftar)
 *   SINTA_PROFILE_DELAY_MS=700              jeda antar permintaan profil (ms)
 *   SINTA_ONLY_ID=6015326                   mode uji: hanya ambil SATU profil
 *                                           berdasarkan Author ID ini, cetak
 *                                           hasil parsingnya, tanpa menulis
 *                                           users.js (untuk memeriksa struktur
 *                                           halaman profil pertama kali)
 *   SINTA_DEBUG_PROFIL=1                    cetak peta label:nilai mentah dari
 *                                           halaman profil pertama
 *   SINTA_DUMP_HTML=1                       (mode uji) simpan HTML mentah
 *                                           profil ke file profil-<id>.html
 *   SINTA_COOKIE_FILE=.sinta-cookie.txt     file berisi cookie sesi (Cara 1);
 *                                           tanpa opsi ini pun file
 *                                           `.sinta-cookie.txt` di folder
 *                                           proyek dibaca otomatis bila ada
 *
 * CATATAN STRUKTUR PROFIL (dari hasil uji nyata 19 Nov 2026): halaman
 * profil verifikator BUKAN tabel label:nilai — keluaran v2 hanya menemukan
 * satu teks "Author ID" dari area header (diikuti skor SINTA), dan nama
 * sempat terbaca "751" (angka Sinta Score). Data sebenarnya tersimpan
 * sebagai NILAI FIELD FORMULIR: atribut `value="..."` pada <input>,
 * opsi terpilih pada <select>, dan isi <textarea>. Karena itu parser v3
 * membaca atribut field formulir TERLEBIH DAHULU (fungsi
 * ekstrakFieldFormulir), baru kemudian tabel label:nilai dan teks halaman
 * sebagai cadangan. Mengubah HTML menjadi teks saja (cara v2) membuang
 * semua nilai itu, sebab `value` adalah atribut, bukan teks halaman.
 * Jalankan dulu mode uji SINTA_ONLY_ID — kini juga mencetak semua field
 * formulir yang terbaca — dan atur SINTA_DUMP_HTML=1 bila ingin menyimpan
 * HTML mentah profil ke file `profil-<id>.html` untuk diperiksa.
 * ---------------------------------------------------------------------------
 */
import { writeFileSync, readFileSync, existsSync } from 'node:fs'

const BASE = 'https://sinta.kemdiktisaintek.go.id'
const URL_DAFTAR = BASE + '/authorverification/author/all'
const AFILIASI = process.env.AFILIASI || 'Politeknik Negeri Samarinda'
const FILTER = process.env.FILTER_AFILIASI !== '0'
const MAX_PAGES = parseInt(process.env.SINTA_MAX_PAGES || '50', 10)
const OUTPUT = process.env.OUTPUT || 'src/data/users.js'
const FETCH_PROFILE = process.env.SINTA_FETCH_PROFILE !== '0'
const PROFILE_DELAY_MS = parseInt(process.env.SINTA_PROFILE_DELAY_MS || '700', 10)
const ONLY_ID = String(process.env.SINTA_ONLY_ID || '').trim()
const DEBUG_PROFIL = process.env.SINTA_DEBUG_PROFIL === '1'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'

/**
 * Saring cookie: hanya cookie sesi SINTA yang dibutuhkan server.
 * Cookie pelacak (_ga*, cf_clearance, _sd_*, dst.) dibuang — selain tidak
 * diperlukan, cookie itulah yang membuat baris perintah zsh menjadi
 * "command too long". Bila tidak ada cookie sesi SINTA sama sekali,
 * kembalikan apa adanya agar pesan error tetap jujur.
 */
export function saringCookieSinta(mentah) {
  const pasang = String(mentah || '').split(';').map((s) => s.trim()).filter(Boolean)
  const penting = pasang.filter((p) => /^(sinta_verif_sessions|sinta_public_sessions)=/.test(p))
  return penting.length ? penting.join('; ') : String(mentah || '').trim()
}

/**
 * Baca cookie dari file (Cara 1). Mendukung isi file berupa:
 *  - string cookie mentah satu baris, atau
 *  - baris `SINTA_COOKIE=...` (dengan/tanpa kutip), atau
 *  - baris header `cookie: ...`
 */
export function bacaCookieDariFile(pathFile) {
  try {
    let isi = readFileSync(pathFile, 'utf8')
    isi = isi.split(/\r?\n/).map((s) => s.trim()).filter((s) => s && !s.startsWith('#')).join(' ')
    isi = isi.replace(/^cookie\s*:\s*/i, '').replace(/^SINTA_COOKIE\s*=\s*/i, '')
    if ((isi.startsWith('"') && isi.endsWith('"')) || (isi.startsWith("'") && isi.endsWith("'"))) {
      isi = isi.slice(1, -1)
    }
    return saringCookieSinta(isi.trim())
  } catch { return '' }
}

function muatCookieAwal() {
  if (process.env.SINTA_COOKIE) return saringCookieSinta(process.env.SINTA_COOKIE)
  const kandidat = [process.env.SINTA_COOKIE_FILE, '.sinta-cookie.txt', 'sinta-cookie.txt', 'scripts/.sinta-cookie.txt'].filter(Boolean)
  for (const p of kandidat) {
    if (existsSync(p)) {
      const c = bacaCookieDariFile(p)
      if (c) { console.log('Cookie sesi dibaca dari file:', p, '(hanya cookie sesi SINTA yang dipakai)'); return c }
    }
  }
  return ''
}

let cookieHeader = muatCookieAwal()

/** URL profil untuk satu Author ID SINTA — inti pembaruan v2. */
export function buatUrlProfil(sintaId) {
  return `${BASE}/authorverification/author/profile/${encodeURIComponent(String(sintaId).trim())}?view=profile`
}

// ---------------------------------------------------------------------------
// Daftar resmi Jurusan/Prodi POLNES (sama dengan src/data/jurusanProdi.js)
// Dipakai untuk menyamakan teks departemen/prodi dari SINTA ke label resmi
// aplikasi. Bila tidak ada kecocokan, teks asli SINTA tetap disimpan apa
// adanya agar tidak ada data yang hilang.
// ---------------------------------------------------------------------------
const DAFTAR_JURUSAN_PRODI = [
  { jurusan: 'Teknik Sipil', prodi: ['D4 - Teknologi Rekayasa Konstruksi Bangunan Gedung', 'D4 - Teknologi Rekayasa Konstruksi Bangunan Air', 'D4 - Rekayasa Jalan dan Jembatan', 'S2 Terapan - Rekayasa Perawatan dan Restorasi Jembatan'] },
  { jurusan: 'Teknik Mesin', prodi: ['D3 - Teknik Alat Berat', 'D3 - Perawatan dan Perbaikan Mesin', 'D4 - Teknik Mesin Produksi dan Perawatan'] },
  { jurusan: 'Teknik Elektro', prodi: ['D3 - Teknik Listrik', 'D4 - Teknik Listrik'] },
  { jurusan: 'Teknik Kimia', prodi: ['D3 - Petro dan Oleo Kimia', 'D4 - Teknologi Kimia Industri'] },
  { jurusan: 'Teknologi Informasi', prodi: ['D3 - Teknik Informatika', 'D3 - Teknik Komputer', 'D4 - Teknologi Rekayasa Komputer', 'D4 - Teknik Informatika Multimedia'] },
  { jurusan: 'Akuntansi', prodi: ['D3 - Akuntansi', 'D4 - Akuntansi Manajerial', 'D4 - Keuangan dan Perbankan'] },
  { jurusan: 'Administrasi Bisnis', prodi: ['D4 - Manajemen Pemasaran', 'D4 - Bisnis Digital', 'S2 Terapan - Pemasaran, Inovasi, dan Teknologi'] },
  { jurusan: 'Pariwisata', prodi: ['D3 - Pariwisata', 'D4 - Usaha Perjalanan Wisata'] },
  { jurusan: 'Kemaritiman', prodi: ['D3 - Nautika', 'D3 - Teknika', 'D3 - Ketatalaksanaan Pelayaran Niaga dan Kepelabuhan'] },
  { jurusan: 'Desain', prodi: ['D4 - Arsitektur Bangunan Gedung', 'D4 - Desain Produk Kayu dan Serat'] },
]

function normalTeks(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

/**
 * Samakan teks departemen/prodi dari profil SINTA ke jurusan + prodi resmi.
 * Mengembalikan { jurusan, programStudi } — kosong bila tidak ditemukan,
 * dalam hal ini pemanggil memakai teks mentah SINTA.
 */
function samakanJurusanProdi(teksDepartemen, teksProdi) {
  const gab = normalTeks(`${teksDepartemen || ''} ${teksProdi || ''}`)
  if (!gab) return { jurusan: '', programStudi: '' }
  // 1) Cari prodi yang nama intinya muncul di teks SINTA.
  //    Wajib kecocokan TERPANJANG dulu: "teknik informatika" adalah awalan
  //    dari "teknik informatika multimedia", jadi urutan daftar saja akan
  //    salah memilih D3 Teknik Informatika untuk prodi Multimedia.
  let terbaik = null
  for (const j of DAFTAR_JURUSAN_PRODI) {
    for (const p of j.prodi) {
      const inti = normalTeks(p.replace(/^(D3|D4|S2 Terapan) - /, ''))
      if (inti && gab.includes(inti) && (!terbaik || inti.length > terbaik.inti.length)) {
        terbaik = { inti, jurusan: j.jurusan, programStudi: p }
      }
    }
  }
  if (terbaik) return { jurusan: terbaik.jurusan, programStudi: terbaik.programStudi }
  // 2) Cari jurusan yang namanya muncul di teks SINTA.
  for (const j of DAFTAR_JURUSAN_PRODI) {
    if (gab.includes(normalTeks(j.jurusan))) {
      // Prodi: pakai teks prodi mentah bila ada, tanpa mengarang label.
      return { jurusan: j.jurusan, programStudi: '' }
    }
  }
  return { jurusan: '', programStudi: '' }
}

// ---------------------------------------------------------------------------
// Util teks / HTML
// ---------------------------------------------------------------------------
function decodeEntitas(s) {
  return String(s || '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)))
}

function teksSel(html) {
  return decodeEntitas(String(html || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
}

function gabungCookie(jar, setCookieList) {
  for (const sc of setCookieList || []) {
    const [pair] = sc.split(';')
    const [nama, ...sisa] = pair.split('=')
    if (nama) jar.set(nama.trim(), sisa.join('=').trim())
  }
  return [...jar.entries()].map(([k, v]) => `${k}=${v}`).join('; ')
}

async function loginFormulir() {
  const user = process.env.SINTA_USERNAME
  const pass = process.env.SINTA_PASSWORD
  if (!user || !pass) return false
  const jar = new Map()
  const r1 = await fetch(BASE + '/authorverification/login', { headers: { 'User-Agent': UA }, redirect: 'manual' })
  cookieHeader = gabungCookie(jar, r1.headers.getSetCookie ? r1.headers.getSetCookie() : [])
  const html = await r1.text()
  const token = (html.match(/name="_token"\s+value="([^"]+)"/) || [])[1] || ''
  const body = new URLSearchParams({ username: user, password: pass, _token: token })
  const r2 = await fetch(BASE + '/authorverification/login', {
    method: 'POST', redirect: 'manual',
    headers: { 'User-Agent': UA, 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookieHeader },
    body,
  })
  cookieHeader = gabungCookie(jar, r2.headers.getSetCookie ? r2.headers.getSetCookie() : [])
  console.log('Login formulir dicoba, status:', r2.status)
  return true
}

async function ambilUrl(url, keterangan) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Cookie: cookieHeader },
    redirect: 'manual',
  })
  if (res.status >= 300 && res.status < 400) {
    throw new Error(`Dialihkan ke halaman login (status ${res.status}) saat mengambil ${keterangan}. Sesi tidak valid - periksa SINTA_COOKIE / kredensial verifikator Anda.`)
  }
  if (!res.ok) throw new Error('HTTP ' + res.status + ' pada ' + keterangan)
  return res.text()
}

async function ambilHalaman(page) {
  return ambilUrl(`${URL_DAFTAR}?page=${page}`, 'halaman daftar ' + page)
}

async function ambilProfil(sintaId) {
  const url = buatUrlProfil(sintaId)
  return ambilUrl(url, `profil Author ID ${sintaId} (${url})`)
}

// ---------------------------------------------------------------------------
// Tahap 1 — pemetaan baris daftar
// ---------------------------------------------------------------------------
function petakanBaris(rowHtml) {
  const sel = [...rowHtml.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((m) => teksSel(m[1]))
  const gabungan = teksSel(rowHtml)
  const email = (gabungan.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [''])[0].toLowerCase()
  const nidn = (gabungan.match(/\b\d{10}\b/) || [''])[0]
  // Author ID SINTA: utamakan pola /profile/<angka> pada href baris ini,
  // karena itulah ID yang dipakai untuk membangun URL profil Tahap 2.
  let sintaId = ''
  const semuaHref = [...rowHtml.matchAll(/href="([^"]+)"/gi)].map((m) => m[1])
  for (const href of semuaHref) {
    const mProfil = href.match(/\/profile\/(\d{3,})/i) || href.match(/[?&]id=(\d{3,})/i)
    if (mProfil) { sintaId = mProfil[1]; break }
  }
  if (!sintaId) {
    for (const href of semuaHref) {
      if (/profile|author/i.test(href)) {
        const m = href.match(/(\d{4,})/)
        if (m) { sintaId = m[1]; break }
      }
    }
  }
  const kandidat = sel.filter((s) => /[A-Za-z]{3,}/.test(s) && !s.includes('@') && s !== AFILIASI)
  const nama = kandidat.sort((a, b) => b.length - a.length)[0] || ''
  return { nama, email, nidn, afiliasi: gabungan.includes(AFILIASI) ? AFILIASI : '', sintaId, sel }
}

// ---------------------------------------------------------------------------
// Tahap 2 — parser halaman profil
// ---------------------------------------------------------------------------
/**
 * Kumpulkan semua pasangan label:nilai dari HTML profil, dari berbagai
 * bentuk markup yang umum dipakai SINTA/Laravel:
 *  - baris tabel  <tr><td>Label</td><td>:</td><td>Nilai</td></tr>
 *  - baris tabel  <tr><th>Label</th><td>Nilai</td></tr>
 *  - daftar definisi <dt>Label</dt><dd>Nilai</dd>
 *  - teks berlabel "Label : Nilai" pada elemen blok
 * Kunci peta dinormalisasi (huruf kecil, tanpa tanda baca di ujung).
 */
function ekstrakPasanganLabelNilai(html) {
  const peta = new Map()
  const simpan = (label, nilai) => {
    const k = String(label || '').replace(/\s+/g, ' ').replace(/[:：]\s*$/, '').trim().toLowerCase()
    const v = String(nilai || '').replace(/\s+/g, ' ').trim()
    if (k && v && k.length <= 60 && !peta.has(k)) peta.set(k, v)
  }
  // Baris tabel dengan 2–3 sel.
  for (const m of html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const sel = [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((x) => teksSel(x[1]))
    if (sel.length === 2) simpan(sel[0], sel[1])
    else if (sel.length >= 3 && /^[:：-]?$/.test(sel[1])) simpan(sel[0], sel.slice(2).join(' '))
  }
  // Daftar definisi.
  for (const m of html.matchAll(/<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/gi)) {
    simpan(teksSel(m[1]), teksSel(m[2]))
  }
  // Elemen berlabel umum: pola "Label : Nilai" pada teks halaman.
  // Nilai dipotong pada frasa header halaman profil (Activated, Verified,
  // Sinta Score, Dashboard, dst.) — tanpa pemotongan ini, "Author ID"
  // menelan seluruh teks header sesudahnya (terjadi pada uji nyata).
  const teksUtuh = teksSel(html)
  for (const m of teksUtuh.matchAll(/(NIDN|NIDK|NIP|Email|E-mail|Afiliasi|Affiliation|Departemen|Department|Jurusan|Program Studi|Prodi|Scopus ID|Garuda ID|Google Scholar|SINTA ID|Sinta ID|Author ID|Nomor HP|No\.?\s*HP|Telepon|Phone)\s*[:：]\s*([^\n|]{2,120})/gi)) {
    const nilaiBersih = m[2].split(/\s+(Activated|Verified|Sinta Score|Request Score|Send Message|Dashboard|Sync)\b/i)[0].trim()
    if (nilaiBersih) simpan(m[1], nilaiBersih)
  }
  return peta
}

/** Ambil nilai satu atribut dari tag HTML (mendukung kutip ganda/tunggal/tanpa kutip). */
function atributHtml(tag, namaAttr) {
  const m = String(tag || '').match(new RegExp('\\b' + namaAttr + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i'))
  if (!m) return ''
  return decodeEntitas(m[1] ?? m[2] ?? m[3] ?? '').trim()
}

function kunciNormalForm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '')
}

/**
 * INTI v3 — ambil nilai dari FIELD FORMULIR halaman profil.
 * Halaman profil verifikator menampilkan data sebagai formulir:
 *   <label for="nidn">NIDN</label>
 *   <input type="text" id="nidn" name="nidn" value="0012345601">
 * Nilai hidup di atribut `value`, BUKAN di teks halaman — mengubah HTML
 * menjadi teks (cara v2) membuangnya. Fungsi ini membaca:
 *   - <input>    : atribut value (+ name/id/placeholder sebagai kunci)
 *   - <select>   : teks opsi yang ber-atribut `selected`
 *   - <textarea> : isi teks elemen
 * dan mengaitkan tiap field dengan teks <label for="...">-nya, atau label
 * terdekat sebelum field di dalam blok yang sama.
 * Mengembalikan daftar { kunci, label, nilai, sumber }.
 */
export function ekstrakFieldFormulir(html) {
  // Peta id -> teks label dari <label for="id">Teks</label>
  const labelFor = new Map()
  for (const m of html.matchAll(/<label[^>]*\bfor\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/label>/gi)) {
    labelFor.set(m[1], teksSel(m[2]))
  }
  // Label terdekat sebelum tiap posisi (untuk markup label-tanpa-for yang
  // diikuti input di blok form-group yang sama).
  const daftarLabel = [...html.matchAll(/<label[^>]*>([\s\S]*?)<\/label>/gi)]
    .map((m) => ({ idx: m.index, teks: teksSel(m[1]) }))
  const labelTerdekat = (idx) => {
    let hasil = ''
    for (const l of daftarLabel) { if (l.idx < idx) hasil = l.teks; else break }
    return hasil
  }

  const fields = []
  const tambah = (tagAtauNama, label, nilai, sumber, idx) => {
    const v = String(nilai || '').replace(/\s+/g, ' ').trim()
    if (!v) return
    const kunci = kunciNormalForm(tagAtauNama)
    const lab = String(label || '').trim() || labelTerdekat(idx || 0)
    fields.push({ kunci, label: lab, nilai: v, sumber })
  }

  for (const m of html.matchAll(/<input\b[^>]*>/gi)) {
    const tag = m[0]
    const type = (atributHtml(tag, 'type') || 'text').toLowerCase()
    if (['submit', 'button', 'reset', 'file', 'password'].includes(type)) continue
    if ((type === 'checkbox' || type === 'radio') && !/\bchecked\b/i.test(tag)) continue
    const nama = atributHtml(tag, 'name') || atributHtml(tag, 'id')
    if (!nama || nama === '_token') continue
    const label = labelFor.get(atributHtml(tag, 'id')) || atributHtml(tag, 'placeholder') || ''
    tambah(nama, label, atributHtml(tag, 'value'), 'input', m.index)
  }
  for (const m of html.matchAll(/<select\b[^>]*>([\s\S]*?)<\/select>/gi)) {
    const tagBuka = m[0].slice(0, m[0].indexOf('>') + 1)
    const nama = atributHtml(tagBuka, 'name') || atributHtml(tagBuka, 'id')
    if (!nama) continue
    const opsi = [...m[1].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi)]
    const terpilih = opsi.find((o) => /\bselected\b/i.test(o[1])) || opsi.find((o) => atributHtml(o[0], 'value'))
    if (!terpilih) continue
    const nilai = teksSel(terpilih[2]) || atributHtml(terpilih[0], 'value')
    const label = labelFor.get(atributHtml(tagBuka, 'id')) || ''
    tambah(nama, label, nilai, 'select', m.index)
  }
  for (const m of html.matchAll(/<textarea\b[^>]*>([\s\S]*?)<\/textarea>/gi)) {
    const tagBuka = m[0].slice(0, m[0].indexOf('>') + 1)
    const nama = atributHtml(tagBuka, 'name') || atributHtml(tagBuka, 'id')
    if (!nama) continue
    const label = labelFor.get(atributHtml(tagBuka, 'id')) || ''
    tambah(nama, label, teksSel(m[1]), 'textarea', m.index)
  }
  return fields
}

/** Petakan daftar field formulir ke data pengusul berdasarkan kunci/label. */
function petakanFieldFormulir(fields) {
  const hasil = {}
  const isi = (field, nilai) => { if (nilai && !hasil[field]) hasil[field] = nilai }
  for (const f of fields) {
    const gab = `${f.kunci} ${kunciNormalForm(f.label)}`
    const nilai = f.nilai
    if (/\bnidn\b|\bnidk\b/.test(gab)) isi('nidn', (nilai.match(/\b\d{10}\b/) || [nilai])[0])
    else if (/(^|_)nip(_|$)/.test(f.kunci) || kunciNormalForm(f.label) === 'nip') isi('nip', nilai.replace(/\D/g, ''))
    else if (gab.includes('email') || gab.includes('e_mail')) isi('email', (nilai.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [''])[0].toLowerCase())
    else if (gab.includes('scopus')) isi('scopusId', (nilai.match(/\d{8,}/) || [''])[0])
    else if (gab.includes('garuda')) isi('garudaId', nilai)
    else if (gab.includes('afiliasi') || gab.includes('affiliation') || gab.includes('institusi') || gab.includes('perguruan_tinggi')) isi('afiliasi', nilai)
    else if (gab.includes('program_studi') || gab.includes('prodi') || gab.includes('study_program')) isi('prodiMentah', nilai)
    else if (gab.includes('departemen') || gab.includes('department') || gab.includes('jurusan') || gab.includes('unit_kerja')) isi('departemen', nilai)
    else if (gab.includes('nomor_hp') || gab.includes('no_hp') || gab.includes('telepon') || gab.includes('phone') || gab.includes('whatsapp')) isi('nomorHp', nilai.replace(/[^\d+]/g, ''))
    else if (gab.includes('sinta') && gab.includes('id')) isi('sintaIdForm', nilai.match(/\d{3,}/)?.[0] || '')
    else if ((gab.includes('nama') || /(^|_)name(_|$)|full_name|author/.test(gab)) && !gab.includes('username') && !gab.includes('user_name')) isi('nama', nilai)
  }
  // Cadangan berbasis pola nilai: field tanpa nama jelas yang nilainya
  // berbentuk email / 10 digit / 18 digit.
  for (const f of fields) {
    if (!hasil.email) { const e = f.nilai.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/); if (e) hasil.email = e[0].toLowerCase() }
    if (!hasil.nip && /^\d{18}$/.test(f.nilai.replace(/\D/g, ''))) hasil.nip = f.nilai.replace(/\D/g, '')
    if (!hasil.nidn && /^\d{10}$/.test(f.nilai.trim())) hasil.nidn = f.nilai.trim()
  }
  return hasil
}

/** Nama hanya sah bila berupa huruf (bukan angka skor seperti "751"). */
function namaValid(s) {
  const v = String(s || '').trim()
  return v.length >= 3 && /[A-Za-z]{3,}/.test(v) && !/^\d+$/.test(v)
    && !/sinta score|dashboard|activated|verified/i.test(v)
}

function cariLabel(peta, kataKunciList) {
  for (const [k, v] of peta.entries()) {
    if (kataKunciList.some((kk) => k.includes(kk))) return v
  }
  return ''
}

/**
 * Parse satu halaman profil menjadi data pengusul.
 * `fallback` = data dari baris daftar (Tahap 1); nilai profil yang kosong
 * diisi dari fallback, nilai profil yang ada didahulukan.
 */
export function parseProfil(html, fallback = {}) {
  // Prioritas sumber: (1) field formulir, (2) tabel label:nilai,
  // (3) pola pada teks halaman, (4) data daftar (fallback).
  const fieldForm = ekstrakFieldFormulir(html)
  const dariForm = petakanFieldFormulir(fieldForm)
  const peta = ekstrakPasanganLabelNilai(html)
  const teks = teksSel(html)
  const semuaNilai = fieldForm.map((f) => f.nilai).join(' ')
  const teksDanNilai = `${teks} ${semuaNilai}`

  // Nama: field formulir dulu, lalu label, lalu heading — dan hanya bila
  // lolos namaValid() agar angka skor ("751") tidak terbaca sebagai nama.
  let nama = namaValid(dariForm.nama) ? dariForm.nama : ''
  if (!nama) { const c = cariLabel(peta, ['nama lengkap', 'nama author', 'nama']); if (namaValid(c)) nama = c }
  if (!nama) {
    for (const h of html.matchAll(/<h[123][^>]*>([\s\S]*?)<\/h[123]>/gi)) {
      const c = teksSel(h[1])
      if (namaValid(c)) { nama = c; break }
    }
  }

  const emailLabel = cariLabel(peta, ['email', 'e-mail'])
  const email = (dariForm.email || (emailLabel.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [])[0] || (teksDanNilai.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/) || [''])[0] || '').toLowerCase()

  // NIP (18 digit, boleh ber-spasi) dicari SEBELUM NIDN agar digit NIP
  // tidak terpotong menjadi NIDN.
  const nipLabel = cariLabel(peta, ['nip'])
  const nipMentah = nipLabel || teksDanNilai
  const nip = dariForm.nip || ((nipMentah.replace(/[^\d]/g, ' ').match(/\b\d{18}\b/) || [])[0] || (nipLabel.match(/\d[\d\s]{16,}\d/) || [''])[0].replace(/\D/g, '') || '')

  const nidnLabel = cariLabel(peta, ['nidn', 'nidk'])
  const nidn = dariForm.nidn || ((nidnLabel.match(/\b\d{10}\b/) || [])[0] || (teksDanNilai.match(/\b\d{10}\b/) || [''])[0] || '')

  const afiliasi = dariForm.afiliasi || cariLabel(peta, ['afiliasi', 'affiliation', 'institusi', 'perguruan tinggi']) || ''
  const departemen = dariForm.departemen || cariLabel(peta, ['departemen', 'department', 'jurusan', 'unit kerja', 'fakultas']) || ''
  const prodiMentah = dariForm.prodiMentah || cariLabel(peta, ['program studi', 'prodi', 'study program']) || ''
  const scopusId = dariForm.scopusId || (cariLabel(peta, ['scopus']) || '').match(/\d{8,}/)?.[0] || ''
  const garudaId = dariForm.garudaId || cariLabel(peta, ['garuda']) || ''
  const nomorHp = dariForm.nomorHp || (cariLabel(peta, ['nomor hp', 'no hp', 'telepon', 'phone', 'whatsapp']) || '').replace(/[^\d+]/g, '')

  const resmi = samakanJurusanProdi(departemen, prodiMentah)

  return {
    nama: nama || fallback.nama || '',
    email: email || fallback.email || '',
    nidn: nidn || fallback.nidn || '',
    nip: nip || fallback.nip || '',
    afiliasi: afiliasi || fallback.afiliasi || '',
    jurusan: resmi.jurusan || departemen || fallback.jurusan || '',
    programStudi: resmi.programStudi || prodiMentah || fallback.programStudi || '',
    departemenSinta: departemen,
    prodiSinta: prodiMentah,
    sintaId: String(fallback.sintaId || dariForm.sintaIdForm || ''),
    scopusId,
    garudaId,
    nomorHp: nomorHp || fallback.nomorHp || '',
    urlProfil: fallback.sintaId ? buatUrlProfil(fallback.sintaId) : '',
    _petaLabel: peta,
    _fieldFormulir: fieldForm,
  }
}

// ---------------------------------------------------------------------------
// Alur utama
// ---------------------------------------------------------------------------
async function pastikanSesi() {
  if (!cookieHeader) {
    const dicoba = await loginFormulir()
    if (!dicoba) {
      console.error('Tidak ada sesi. Cara termudah: buat file .sinta-cookie.txt di folder proyek berisi hanya "sinta_verif_sessions=<nilai>; sinta_public_sessions=<nilai>", lalu jalankan lagi node scripts/scrape-sinta-authors.mjs TANPA cookie di baris perintah. Alternatif: export SINTA_COOKIE=... (kutip tunggal, dua cookie itu saja), atau SINTA_USERNAME + SINTA_PASSWORD.')
      process.exit(1)
    }
  }
}

async function main() {
  await pastikanSesi()

  // --- Mode uji satu profil: SINTA_ONLY_ID=6015326 -------------------------
  if (ONLY_ID) {
    const url = buatUrlProfil(ONLY_ID)
    console.log('Mode uji satu profil.')
    console.log('URL profil:', url)
    const html = await ambilProfil(ONLY_ID)
    if (process.env.SINTA_DUMP_HTML === '1') {
      const namaDump = `profil-${ONLY_ID}.html`
      writeFileSync(namaDump, html)
      console.log('HTML mentah profil disimpan ke:', namaDump)
    }
    const hasil = parseProfil(html, { sintaId: ONLY_ID })
    const { _petaLabel, _fieldFormulir, ...bersih } = hasil
    console.log('Hasil parsing profil:', JSON.stringify(bersih, null, 2))
    console.log('Semua field formulir (input/select/textarea) terbaca:', JSON.stringify(_fieldFormulir, null, 2))
    console.log('Semua label:nilai terbaca:', JSON.stringify(Object.fromEntries(_petaLabel), null, 2))
    console.log('Periksa hasil di atas. Bila ada field kosong padahal di halaman ada isinya, kirim keluaran field formulir ini agar parser disesuaikan — atau jalankan dengan SINTA_DUMP_HTML=1 dan periksa file profil-' + ONLY_ID + '.html.')
    return
  }

  // --- Tahap 1: enumerasi daftar -------------------------------------------
  const kandidat = []
  const terlihat = new Set()
  let totalBaris = 0
  for (let page = 1; page <= MAX_PAGES; page++) {
    const html = await ambilHalaman(page)
    const baris = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map((m) => m[1])
      .filter((r) => /<td/i.test(r))
    if (baris.length === 0) { console.log('Halaman', page, 'kosong - berhenti.'); break }
    let baru = 0
    for (const r of baris) {
      totalBaris++
      const u = petakanBaris(r)
      if (page === 1 && totalBaris === 1) console.log('Contoh baris pertama (sel):', JSON.stringify(u.sel))
      if (FILTER && !u.afiliasi) continue
      if (!u.sintaId && !u.nama) continue
      const kunci = u.sintaId || u.email || u.nama
      if (terlihat.has(kunci)) continue
      terlihat.add(kunci)
      kandidat.push(u)
      baru++
    }
    console.log(`Halaman ${page}: ${baris.length} baris, ${baru} kandidat baru.`)
    await new Promise((r) => setTimeout(r, 500))
  }
  console.log(`Tahap 1 selesai: ${totalBaris} baris terbaca, ${kandidat.length} kandidat author.`)

  // --- Tahap 2: perkaya dari halaman profil per Author ID -------------------
  const hasil = new Map()
  let tanpaEmail = 0, profilGagal = 0, profilBerhasil = 0
  for (let i = 0; i < kandidat.length; i++) {
    const dasar = kandidat[i]
    let u = { ...dasar, nip: '', jurusan: '', programStudi: '', scopusId: '', garudaId: '', nomorHp: '', urlProfil: dasar.sintaId ? buatUrlProfil(dasar.sintaId) : '' }
    if (FETCH_PROFILE && dasar.sintaId) {
      try {
        const htmlProfil = await ambilProfil(dasar.sintaId)
        const dariProfil = parseProfil(htmlProfil, dasar)
        if (DEBUG_PROFIL && i === 0) {
          console.log('DEBUG peta label profil pertama:', JSON.stringify(Object.fromEntries(dariProfil._petaLabel), null, 2))
        }
        const { _petaLabel, _fieldFormulir, departemenSinta, prodiSinta, ...bersih } = dariProfil
        u = { ...u, ...bersih, departemenSinta, prodiSinta }
        profilBerhasil++
      } catch (e) {
        profilGagal++
        console.warn(`  Profil ${dasar.sintaId} (${dasar.nama || '-'}) gagal diambil: ${e.message} — memakai data daftar saja.`)
      }
      if (PROFILE_DELAY_MS > 0) await new Promise((r) => setTimeout(r, PROFILE_DELAY_MS))
    }
    if (!u.nama || !u.nidn) continue
    if (!u.email) { tanpaEmail++; continue }
    if (!hasil.has(u.email)) hasil.set(u.email, u)
    if ((i + 1) % 20 === 0 || i === kandidat.length - 1) {
      console.log(`Tahap 2: ${i + 1}/${kandidat.length} kandidat diproses (profil berhasil ${profilBerhasil}, gagal ${profilGagal}).`)
    }
  }

  const users = [...hasil.values()].sort((a, b) => a.nama.localeCompare(b.nama))
  console.log(`Total: pengguna tersimpan: ${users.length} | terlewat tanpa email: ${tanpaEmail} | profil gagal: ${profilGagal}`)
  if (users.length === 0) {
    console.error('Tidak ada pengguna yang cocok. Periksa AFILIASI, FILTER_AFILIASI, dan pemetaan kolom pada contoh baris di atas.')
    process.exit(2)
  }
  const isi = `// Dataset pengguna untuk Login SPA P3M POLNES.
// Username login  = field \`email\`  (email institusi @polnes.ac.id)
// Password login  = field \`nidn\`   (NIDN dosen, sesuai ketentuan P3M)
// Dihasilkan oleh scripts/scrape-sinta-authors.mjs v2 pada ${new Date().toISOString()}
// Sumber daftar : ${URL_DAFTAR} (afiliasi: ${AFILIASI})
// Sumber profil : ${BASE}/authorverification/author/profile/<AuthorID>?view=profile (per Author ID SINTA)

export const USERS = ${JSON.stringify(users.map((u) => ({
    nama: u.nama, email: u.email, nidn: u.nidn, nip: u.nip || '',
    jurusan: u.jurusan || '', programStudi: u.programStudi || '', sintaId: u.sintaId || '', nomorHp: u.nomorHp || '', peran: 'pengusul',
  })), null, 2)}
`
  writeFileSync(OUTPUT, isi)
  console.log('Dataset ditulis ke', OUTPUT)
}

const dijalankanLangsung = process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href
  || process.argv[1]?.endsWith('scrape-sinta-authors.mjs')
if (dijalankanLangsung) {
  main().catch((e) => { console.error('GAGAL:', e.message); process.exit(1) })
}
