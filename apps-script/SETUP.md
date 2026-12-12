# Sinkronisasi SiTUASI dengan Google Apps Script

Backend ini menyimpan daftar materi/tugas, pengumuman, akun, pengumpulan, lampiran, dan profil pengguna di Google Drive. Daftar akun hanya dapat dibaca dan dikelola dengan kunci admin; login memeriksa kredensial di Apps Script.

## 1. Buat dan siapkan Apps Script

1. Buka [script.google.com](https://script.google.com/) dan buat proyek baru.
2. Salin isi [`Code.gs`](./Code.gs) ke file `Code.gs`, menggantikan kode versi sebelumnya. File HTML Bridge tidak diperlukan.
3. Simpan proyek, pilih fungsi `setupSituasi` (tanpa garis bawah), lalu klik **Run**. Berikan izin Google Drive. Ini menyiapkan file data serta file akun cloud. Setelah selesai, buka panel **Execution log** atau **Executions** di editor dan cari baris `SITUASI_ADMIN_KEY=...`. Salin nilainya secara pribadi. Jika setup pernah dijalankan sebelumnya, jalankan lagi untuk mencetak kunci yang tersimpan.
4. Pilih **Deploy > Manage deployments**, edit deployment web app yang sudah ada, pilih **New version**, lalu deploy:
   - **Execute as:** Me
   - **Who has access:** Anyone
5. Pertahankan URL web app yang berakhiran `/exec` di `js/apps-script-config.js`.
6. Jika data cloud kosong atau rusak, halaman admin akan menampilkan pesan pemulihan dan tombol **Salin data lokal ke cloud**. Setelah memperbarui dan men-deploy `Code.gs`, muat ulang halaman admin, gunakan kunci sinkronisasi, lalu klik tombol tersebut untuk mengisi ulang cloud tanpa menghapus data lokal di browser admin.
7. Setelah memperbarui `Code.gs`, deploy **New version** seperti pada langkah 4, lalu unggah perubahan aplikasi. Deployment baru diperlukan agar pengumuman admin tersimpan di cloud dan tampil di dashboard mahasiswa, serta perubahan status pengumpulan tersinkron; dashboard yang sedang terbuka mendeteksi perubahan pada pembaruan berkala. Kartu dashboard menampilkan hingga tiga pengumuman terbaru. Setiap pengguna perlu logout dan login ulang satu kali agar sesi mendapat izin sinkronisasi profil. Foto, bio, sampul, dan pengingat kemudian tersimpan bersama akun dan dapat dibuka dari perangkat lain. Profil lokal lama akan disalin ke cloud saat profil dibuka, jika profil cloud belum pernah disimpan.

## 2. Hubungkan GitHub Pages

1. Buka [`js/apps-script-config.js`](../js/apps-script-config.js) dan isi URL deployment:

   ```js
   window.SiTUASI_APPS_SCRIPT_URL = "https://script.google.com/macros/s/ID_DEPLOYMENT/exec";
   ```

2. Unggah perubahan aplikasi ke repositori GitHub Pages dan tunggu deployment selesai.
3. Masuk sebagai admin, masukkan kunci dari execution log, lalu klik **Gunakan kunci**.
4. Saat cloud masih kosong, klik **Salin data lokal ke cloud** satu kali. Perubahan berikutnya pada tugas/materi akan tersinkron otomatis.
5. Saat admin mengklik **Gunakan kunci**, akun lama dari browser itu otomatis digabung ke cloud. Username yang sudah ada tidak ditimpa. Akun baru yang dibuat admin langsung disimpan ke cloud.
6. Mahasiswa login dari perangkat mana pun hanya dengan username dan password; mereka tidak memerlukan kunci admin.
7. Admin dapat menambah mata kuliah di tab **Mata Kuliah**. Tombol **Ganti isi dengan contoh PTI Jan 2026–Jan 2027** mengganti seluruh daftar mata kuliah, tugas, dan materi lokal/cloud dengan 13 contoh bulanan. Tindakan ini tidak menghapus akun atau riwayat pengumpulan; contoh tersebut bersifat ilustratif, bukan kurikulum resmi, dan tidak menyertakan berkas lampiran.

## Lampiran dan keamanan

- Unggahan langsung dari admin dibatasi 5 MB per file. File disimpan di Drive dan diatur agar dapat dibuka oleh siapa saja yang memiliki link.
- Pengumpulan tugas mahasiswa juga diproses lintas perangkat: nama berkas, status, riwayat, dan tautan Drive disimpan oleh Apps Script. Deploy ulang `Code.gs` diperlukan agar fitur pengumpulan aktif.
- Profil pengguna disimpan di file akun cloud dan hanya dapat dibaca/diubah dengan sesi yang diterbitkan setelah login. Foto profil disimpan sebagai gambar kecil hasil crop, bukan file publik Google Drive.
- File lebih besar dapat diunggah ke Drive secara manual, lalu link-nya ditempel pada kolom Google Drive.
- Jangan menaruh kunci admin di repositori atau membagikannya. Kunci disimpan di Script Properties pada Apps Script dan dimasukkan di admin saat dibutuhkan.
- Password tidak dikirim kembali saat daftar akun dimuat; Apps Script menyimpan salt dan hash password di file Drive yang tidak tersedia pada endpoint publik.
- Akun demo lokal lama hanya dapat dipakai untuk migrasi awal dari browser tempat akun tersebut dibuat. Salinan daftar lokal dihapus setelah admin memverifikasi kunci dan akun berhasil digabungkan ke cloud; login mahasiswa tidak menghapus akun admin lokal.
