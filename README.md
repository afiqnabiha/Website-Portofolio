# Afiq Portfolio — GitHub Pages + Supabase Admin

Paket ini mempertahankan desain dan isi dari `index.html` yang Anda berikan. Website tetap berjalan sebagai website statis di GitHub Pages. Supabase digunakan untuk login admin, menyimpan perubahan konten, dan menyimpan foto baru.

## Isi folder
- `index.html` — website utama, dengan desain asli.
- `admin.html` — panel admin visual.
- `app.js` — memuat konten tersimpan dari Supabase.
- `config.js` — tempat memasukkan Project URL dan anon/public key.
- `supabase-setup.sql` — tabel, kebijakan keamanan (RLS), dan bucket foto.

## 1. Buat project Supabase
1. Buka https://supabase.com/ dan buat akun/project baru.
2. Di project, buka **Project Settings → API** (atau bagian Data API/Connect sesuai tampilan dashboard).
3. Salin **Project URL** dan **anon/public key**. Jangan gunakan `service_role` atau secret key.
4. Buka file `config.js`, lalu ganti dua nilai `PASTE_...` dengan nilai project Anda.

Contoh format (gunakan nilai milik project Anda sendiri):
```js
window.SUPABASE_URL = 'https://project-id.supabase.co';
window.SUPABASE_ANON_KEY = 'eyJ...';
```

## 2. Siapkan database dan penyimpanan foto
1. Di Supabase, buka **SQL Editor → New query**.
2. Salin seluruh isi `supabase-setup.sql`, lalu klik **Run**.
3. Buka **Authentication → Users** dan buat user admin secara manual (email + password).
4. Matikan pendaftaran publik/sign-ups jika tersedia di pengaturan Authentication. Buat akun admin hanya dari dashboard.

Kebijakan SQL memberi akses baca publik untuk konten website. Hanya pengguna yang berhasil login yang dapat mengubah konten dan mengunggah foto. Karena kebijakan admin berlaku untuk pengguna yang terautentikasi, jangan mengaktifkan pendaftaran publik.

## 3. Unggah ke GitHub Pages
1. Ekstrak ZIP ini.
2. Unggah semua file dan folder di dalam `afiq-portfolio-admin` ke repository GitHub (bukan folder ZIP-nya).
3. Di repository, buka **Settings → Pages**.
4. Pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
5. Tunggu proses deploy selesai. Website utama berada di alamat GitHub Pages repository Anda.

## 4. Gunakan panel admin
Buka alamat website Anda dengan `/admin.html`, misalnya:
`https://username.github.io/nama-repository/admin.html`

Login dengan email dan password admin. Klik **Aktifkan edit**, lalu:
- klik teks di pratinjau untuk mengedit langsung;
- klik foto untuk memilih foto pengganti (maksimal 8 MB; JPG/PNG/WebP/GIF);
- klik **Simpan perubahan** untuk menyimpan ke Supabase.

Perubahan yang disimpan akan dimuat pada website utama saat pengunjung membuka atau memuat ulang halaman.

## Catatan penting
- Website utama tetap menampilkan konten asli jika Supabase belum dikonfigurasi atau belum ada konten tersimpan.
- `config.js` berisi anon/public key yang memang digunakan di browser. Keamanan ditangani oleh Row Level Security (RLS), bukan dengan menyembunyikan anon key.
- Jangan pernah mengunggah `service_role`/secret key ke GitHub atau file frontend.
- Editor ini adalah editor visual berbasis pratinjau. Edit teks dengan klik langsung. Untuk struktur layout/fitur yang lebih kompleks, perubahan kode masih perlu dilakukan pada file HTML/CSS/JS.
- Simpan salinan repository sebelum melakukan perubahan besar.
