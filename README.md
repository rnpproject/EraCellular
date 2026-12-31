# Era Cellular | PT Era Corp Digital

Situs Era Cellular menggunakan Next.js, Node.js 24, Supabase dan Cloudflare Turnstile. Untuk mencoba secara lokal, ikuti bagian 1. Untuk produksi, siapkan database dan widget sesuai bagian 2 dan 3 lalu pilih Vercel atau VPS. Bagian 4 sampai 7 khusus VPS.

## Publikasi melalui Vercel

1. Masuk ke Vercel, hubungkan GitHub dan impor [rnpproject/EraCellular](https://github.com/rnpproject/EraCellular) dari cabang main. Gunakan preset Next.js, direktori utama proyek dan Node.js 24. File [vercel.json](./vercel.json) menetapkan lokasi Functions ke [Singapura](https://vercel.com/docs/regions) dengan kode sin1. Ini tidak memindahkan database yang sudah ada.
2. Untuk penggunaan bisnis pilih paket yang mendukung situs komersial. [Ketentuan Vercel](https://vercel.com/legal/terms) membatasi Hobby untuk penggunaan pribadi atau nonkomersial, termasuk jika repositori GitHub bersifat publik.
3. Setelah menjalankan [supabase.sql](./supabase.sql) di proyek Supabase khusus, pastikan Data API dapat membaca tabel aplikasi melalui service role. Bucket applications harus privat dan menerima PDF, JPG dan PNG, masing-masing hingga 5 MiB. Proyek lama cukup menambahkan indeks application_lookup dari file SQL bila skema lainnya sudah sama.
4. Tambahkan keempat variabel pada bagian 6 di Settings, Environment Variables untuk Production. Gunakan nilai sensitif untuk kunci server. Jangan masukkan kredensial produksi ke Preview, terutama untuk pull request publik. Gunakan proyek uji terpisah. Hanya NEXT_PUBLIC_TURNSTILE_SITE_KEY yang dikirim ke browser.
5. Tambahkan hostname produksi ke pengaturan Turnstile. Pilih Deploy, buka Domains dan ikuti catatan DNS yang diberikan Vercel. Untuk domain bawaan, tambahkan juga hostname vercel.app yang spesifik ke widget. Pastikan HTTPS aktif. Deploy ulang jika variabel berubah. Uji sesuai bagian 8.
6. Pembaruan main akan memicu deployment setelah integrasi GitHub aktif. Periksa log build dan uji URL produksi. Jika perlu, pilih deployment terakhir yang berfungsi di Vercel untuk rollback. Cadangan database dan Storage dikelola terpisah.

## Email konfirmasi lamaran

Tambahkan variabel berikut di **Settings → Environment Variables** untuk Production di Vercel, atau di file privat `.env.production` pada VPS. Untuk pengembangan gunakan `.env.local`. Jangan mengisi nilai rahasia di `.env.example` atau mengunggahnya ke GitHub.

| Variabel | Nilai |
| --- | --- |
| `SMTP_HOST` | Host SMTP penyedia email |
| `SMTP_PORT` | 587 untuk STARTTLS atau 465 untuk TLS langsung |
| `SMTP_USER` | Nama pengguna SMTP |
| `SMTP_PASS` | Sandi aplikasi atau kredensial SMTP khusus dari penyedia |
| `SMTP_FROM` | Alamat pengirim terverifikasi tanpa nama tampilan |
| `APP_URL` | URL HTTPS resmi situs untuk tautan pelacakan, misalnya `https://example.com` |

Deploy ulang setelah konfigurasi berubah. Jika APP_URL kosong, aplikasi memakai VERCEL_PROJECT_PRODUCTION_URL bila tersedia. Tanpa URL, email tetap memuat petunjuk membuka menu Lacak lamaran. Periksa pengiriman dengan lamaran uji dan kotak masuk yang Anda kelola. Pastikan kode di email sama dengan kode di layar. SMTP yang belum disetel atau gagal tidak membatalkan pendaftaran. Mode demo dan tes otomatis tidak mengirim email ke pelamar.

## Pelacakan dan dokumen lamaran

Pelamar membuka **Karier → Lacak lamaran** di `/lacak-lamaran` dengan kode LAM dan email pendaftaran. Kode lama tetap didukung. Simpan kode setelah mengirim formulir. Kode dan email diperiksa melalui POST sehingga tidak dimasukkan ke URL.

Di **Admin → Lamaran**, pilih pelamar, atur tahap seleksi dan simpan. Saat pelamar masuk tahap **Interview** atau **Training**, sistem mengirim undangan melalui SMTP. Jadwal bersifat opsional dan menggunakan WIB. Pelamar dapat melihat jadwal tahap aktif di halaman pelacakan. Mengubah atau menghapus jadwal akan mengirim pemberitahuan baru. Menyimpan catatan saja tidak mengirim email.

Tahap **Diterima** dan **Ditolak** juga mengirim hasil seleksi. Konfirmasikan penolakan di dialog terlebih dahulu. Jika SMTP gagal, tahap tetap tersimpan. Periksa pesan di admin dan gunakan **Kirim ulang email** pada tahap tersimpan setelah masalah teratasi. Batas kirim ulang adalah tiga kali per lamaran dalam sepuluh menit. Penerimaan oleh server SMTP belum menjamin email masuk ke kotak masuk pelamar.

Pada empat tahap tersebut, admin dapat mengisi **Pesan untuk pelamar** hingga 2.000 karakter. Pesan muncul sebelum tanda tangan di email. Mengubah pesan saja lalu memilih **Simpan dan kirim email** juga mengirim pemberitahuan. Kirim ulang memakai pesan yang tersimpan untuk tahap aktif. Saat beralih ke tahap baru, kolom pesan mulai kosong. Pesan dan catatan internal lama tidak muncul di pelacakan atau ekspor CSV.

Admin dan Owner dapat membuka detail lamaran dan memilih **Hapus lamaran**. Periksa nama, posisi, dan kode sebelum memilih **Ya, hapus**. Tindakan ini menghapus lamaran, catatan, riwayat seleksi, CV, dan foto dari penyimpanan aktif. Pelacakan berhenti dan pelamar tidak menerima email penghapusan. Cadangan dan file yang sudah diunduh tidak ikut terhapus.

Saat Supabase digunakan, server memvalidasi Turnstile dan menyiapkan dua URL unggahan bertanda tangan untuk jalur acak. Browser mengunggah langsung ke Storage. Server memeriksa ukuran dan format kedua file sebelum mencatat lamaran. Sesi pendaftaran berlaku 30 menit. [URL unggahan Supabase](https://supabase.com/docs/reference/javascript/storage-from-createsigneduploadurl) berlaku dua jam. Bila unggahan terputus, tinjau file privat tanpa referensi lamaran setelah masa berlaku berakhir sebelum membersihkan melalui Storage. Jangan membagikan URL unggahan atau log berisi token.

## Alternatif VPS

Ganti `example.com` dengan domain toko dan `deploy@IP_VPS` dengan akun SSH nonroot yang memiliki akses sudo. Gunakan akun yang sama di semua langkah server. Perintah lokal menggunakan PowerShell, perintah VPS menggunakan Bash. Hentikan proses jika ada langkah yang gagal.

## 1. Periksa aplikasi di komputer lokal

Pasang Node.js 24 dan Google Chrome. Buka PowerShell di folder proyek. Hentikan server lokal sebelum memasang ulang dependensi.

```powershell
node -v
npm.cmd ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }
notepad .env.local
```

Isi `OWNER_EMAIL` dengan huruf kecil dan `OWNER_PASSWORD` dengan sandi unik. Kosongkan keempat variabel cloud untuk pengujian lokal. Jangan bagikan file ini.

```powershell
npm.cmd run dev -- --hostname 127.0.0.1
```

Buka [beranda lokal](http://127.0.0.1:3000) dan [admin lokal](http://127.0.0.1:3000/admin). Setelah mencoba login, tekan Ctrl+C dan jalankan kedua perintah berikut secara berurutan.

```powershell
npm.cmd run build
npm.cmd test
```

Tunggu pesan `Smoke test OK`. Tes memakai Chrome, port 3221 dan database sementara `.data/test.db`. Simulasi opsional melalui `npm.cmd run demo` memakai port 3222 dan database terpisah.

Data lokal ada di `.data/era.db`. Aplikasi membuat salinan mingguan saat database diakses. **Data lokal tidak otomatis dipindahkan ke Supabase.** Jika sudah ada data pelanggan atau perubahan cabang, cadangkan dahulu dan rencanakan pemindahan sebelum mengalihkan domain.

## 2. Siapkan database dan akun pemilik

1. Buat proyek Supabase khusus produksi. Simpan Project URL dan kunci server `service_role` secara privat. Lihat [panduan kunci Supabase](https://supabase.com/docs/guides/api/api-keys).
2. Di SQL Editor jalankan seluruh isi [supabase.sql](./supabase.sql). Periksa hasil sampai akhir, termasuk aktivasi pg_cron dan jadwal `era-weekly`. Jika extension belum tersedia, aktifkan pg_cron di Database Extensions lalu ulangi skrip.
3. Periksa tabel `branches`, `employee_reports`, `reviews` dan `job_applications`. Pastikan bucket Storage `applications` privat dengan batas 5 MiB per file dan RLS aktif pada tabel aplikasi.
4. Di Authentication, nonaktifkan pendaftaran publik. Buat pengguna pemilik dengan email terkonfirmasi dan kata sandi baru.
5. Jalankan SQL berikut sekali setelah mengganti email di kedua tempat. Pastikan hasilnya satu baris dengan peran Owner.

```sql
insert into public.users(k,v)
select id::text, jsonb_build_object(
  'id', id::text, 'name', 'Owner', 'email', email, 'role', 'Owner'
)
from auth.users where email = 'pemilik@example.com'
on conflict (k) do nothing;

select k, v->>'role' as role from public.users
where v->>'email' = 'pemilik@example.com';
```

Jika hasil kosong, periksa email di Authentication. Login produksi memerlukan akun Auth dan baris pengguna dengan ID yang sama.

## 3. Siapkan domain dan formulir lamaran

1. Arahkan DNS A domain ke IPv4 VPS. Tambahkan AAAA hanya jika IPv6 server aktif. Contoh ini memakai DNS langsung tanpa proxy CDN. Jika situs lama masih aktif, uji dahulu pada subdomain terpisah.
2. Izinkan koneksi masuk ke port 80 dan 443 serta akses SSH pengelola. Biarkan port 3000 hanya pada loopback.
3. Di Cloudflare Turnstile buat widget untuk hostname situs. Catat site key dan secret key. Tambahkan hostname uji jika digunakan. Formulir lamaran memakai [validasi Turnstile di server](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).

## 4. Kemas dan unggah dari PowerShell

Paket `era-cellular.tar.gz` dapat dibuat ulang dengan perintah ini. Daftar file eksplisit menjaga agar kredensial, database, dependensi lokal dan cache build tetap di komputer.

```powershell
tar.exe -czf era-cellular.tar.gz app lib public package.json package-lock.json next.config.mjs postcss.config.mjs tsconfig.json .env.example supabase.sql README.md vercel.json
tar.exe -tzf era-cellular.tar.gz
scp era-cellular.tar.gz deploy@IP_VPS:~/
ssh deploy@IP_VPS
```

## 5. Pasang runtime di VPS

Gunakan VPS baru. Jika Node.js 24 dan npm sudah tersedia di /usr/bin, lewati pemasangan NodeSource dan nodejs.

```bash
sudo apt update
sudo apt install -y ca-certificates curl caddy
curl -fsSL https://deb.nodesource.com/setup_24.x -o ~/setup-node24.sh
less ~/setup-node24.sh
sudo bash ~/setup-node24.sh
sudo apt install -y nodejs
/usr/bin/node -v
/usr/bin/npm -v
```

Pastikan Node menampilkan v24. Buat direktori rilis baru untuk setiap unggahan. Jalankan blok berikut dalam sesi SSH yang sama.

```bash
sudo install -d -o "$(id -un)" -g "$(id -gn)" /srv/era
cd /srv/era
release="/srv/era/$(date +%Y%m%d%H%M%S)"
mkdir "$release"
tar -xzf ~/era-cellular.tar.gz -C "$release"
cd "$release"
npm ci --include=dev
umask 077
touch /srv/era/.env.production
chmod 600 /srv/era/.env.production
nano /srv/era/.env.production
```

## 6. Konfigurasi produksi dan build

Isi empat nilai asli berikut. Jangan menyimpan sandi Owner lokal atau variabel demo di VPS. Hanya site key yang boleh menggunakan awalan NEXT_PUBLIC. URL Supabase yang kosong dapat membuat aplikasi beralih ke SQLite.

```dotenv
SUPABASE_URL=https://PROJECT_REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=GANTI_KUNCI_SERVER
NEXT_PUBLIC_TURNSTILE_SITE_KEY=GANTI_SITE_KEY
TURNSTILE_SECRET_KEY=GANTI_SECRET_KEY
```

Simpan dengan Ctrl+O, Enter lalu Ctrl+X. Salin konfigurasi privat ke rilis sebelum build agar Next.js menyertakan site key yang benar. Ulangi build saat site key berubah.

```bash
install -m 600 /srv/era/.env.production .env.production
npm run build
```

Lanjutkan hanya setelah build berhasil. Aktifkan rilis dan buat layanan agar situs kembali berjalan setelah VPS menyala.

```bash
ln -sfn "$release" /srv/era/current
sudo tee /etc/systemd/system/era.service >/dev/null <<EOF
[Unit]
Description=Era Cellular
After=network-online.target
Wants=network-online.target

[Service]
User=$(id -un)
WorkingDirectory=/srv/era/current
Environment=NODE_ENV=production
ExecStart=/usr/bin/node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3000
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF
sudo systemctl daemon-reload
sudo systemctl enable --now era
sudo systemctl status era --no-pager
curl -I http://127.0.0.1:3000/
```

Tunggu respons HTTP 200. Bila gagal, periksa `sudo journalctl -u era -n 80 --no-pager`.

## 7. Aktifkan HTTPS

Buka `sudo nano /etc/caddy/Caddyfile`. Pada VPS baru ganti blok sambutan bawaan dengan blok berikut. Pertahankan konfigurasi domain lain bila ada. Ganti example.com dengan domain sebenarnya.

```caddyfile
example.com {
    encode gzip
    reverse_proxy 127.0.0.1:3000 {
        header_up -X-Vercel-Forwarded-For
        header_up X-Real-IP {remote_host}
    }
}
```

Caddy meneruskan alamat pengunjung untuk pembatasan permintaan. Jika ada proxy lain, sesuaikan konfigurasi IP tepercaya. Pastikan semua lapisan menerima formulir hingga 12 MiB agar dua file berukuran 5 MiB beserta data formulir dan metadata multipart dapat dikirim bersama.

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl enable --now caddy
sudo systemctl reload caddy
curl -I https://example.com/
```

Pastikan HTTPS memberi respons 200 dan HTTP mengalihkan pengunjung ke HTTPS. Jika sertifikat belum terbit, cek DNS, firewall dan `sudo journalctl -u caddy -n 80 --no-pager`. Rujuk [panduan Next.js](https://nextjs.org/docs/app/guides/self-hosting) dan [konfigurasi Caddy](https://caddyserver.com/docs/caddyfile/directives/reverse_proxy).

## 8. Uji sebelum mengumumkan situs

Gunakan data simulasi dan berkas tanpa informasi pribadi. Uji dari HP serta komputer.

1. Masuk ke `/admin` dengan akun Supabase. Buat akun staf melalui Pengguna dan periksa pembatasan akses. Keluar dan pastikan sesi berakhir.
2. Periksa logo, foto, enam kategori produk, jam buka setiap hari pukul 06.00 sampai 02.00 WIB dan satu tombol WhatsApp. Pastikan nomor tujuan benar.
3. Buka Cabang, periksa sepuluh lokasi dan coba Edit. Cabang 6 memakai Street View, sedangkan cabang 9 dan 10 masih memakai tautan yang sama sesuai daftar awal. Perbarui jika tersedia tautan baru.
4. Kirim pengaduan di `/laporan`. Pastikan nama karyawan, waktu pelayanan dan keluhan masuk ke Kinerja serta tabel employee_reports. Coba kirim dengan dan tanpa nomor WhatsApp. Nomor opsional tersedia di Kinerja melalui Tindak lanjut untuk konfirmasi keluhan. Nomor tidak disertakan dalam ekspor CSV.
5. Kirim ulasan di `/ulasan` dan pastikan ulasan langsung terbit di beranda. Di menu Ulasan, pilih **Sembunyikan** untuk menghapus spam dari tampilan publik dan perhitungan nilai. Pilih **Terbitkan** untuk menampilkannya kembali. Ulasan terbaru tampil lebih dahulu. Periksa navigasi halaman saat jumlah ulasan melebihi kapasitas layar.
6. Aktifkan lowongan uji dan selesaikan Turnstile. Pastikan formulir menolak lamaran tanpa foto diri. Unggah kedua dokumen wajib, yaitu CV PDF maksimal 5 MiB dan foto diri JPG atau PNG maksimal 5 MiB. Periksa kode lamaran, akses dokumen melalui Lamaran dan status bucket privat. Uji pelacakan dengan email benar dan salah. Pastikan perubahan tahap terlihat setelah pengecekan ulang. Nonaktifkan lowongan uji.
7. Periksa identitas PT Era Corp Digital, kebijakan privasi, ketentuan garansi, produk dan lowongan. Bersihkan data simulasi sebelum membagikan domain dan memperbarui profil Google Business.

## 9. Pemeliharaan dan pemulihan

Periksa hasil pencadangan setelah jadwal mingguan pertama.

```sql
select start_time, status, return_message
from cron.job_run_details
where jobid = (select jobid from cron.job where jobname = 'era-weekly')
order by start_time desc limit 5;
```

Snapshot di era_archive.backups mencakup tabel bisnis dengan retensi sekitar empat minggu. Siapkan cadangan terpisah untuk database, Auth, dokumen Storage dan konfigurasi privat. Uji pemulihan di lingkungan terpisah. Tinjau retensi data pelamar dan laporan secara berkala.

Untuk memperbarui aplikasi, ulangi pengujian dan unggahan. Jalankan kembali langkah pembuatan direktori rilis pada bagian 5, instal dependensi, salin konfigurasi dan build sesuai bagian 6. Simpan lokasi rilis lama **sebelum** mengganti tautan current.

```bash
readlink -f /srv/era/current > /srv/era/previous.txt
ln -sfn "$release" /srv/era/current
sudo systemctl restart era
sudo systemctl status era --no-pager
```

Ulangi pemeriksaan HTTPS dan fungsi utama. Jika rilis bermasalah dan skema database masih kompatibel, kembalikan aplikasi ke rilis sebelumnya.

```bash
previous=$(cat /srv/era/previous.txt)
test -f "$previous/.next/BUILD_ID" && ln -sfn "$previous" /srv/era/current && sudo systemctl restart era
```

Pengembalian rilis hanya mengganti kode dan konfigurasi rilis. Perubahan data memerlukan proses pemulihan tersendiri. Lindungi rilis lama karena masing-masing menyimpan konfigurasi privat.
