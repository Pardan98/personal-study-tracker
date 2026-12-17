# Personal Study Tracker (8 Minggu)

Aplikasi web tracker belajar personal berbasis **Next.js (App Router) + TypeScript + Tailwind CSS** dan **PostgreSQL (Supabase)** untuk kurikulum 8 minggu (Senin–Jumat, 08:00–22:00 WIB) dengan fallback otomatis ke `localStorage` jika variabel lingkungan database belum diisi.

## Fitur Utama
- **Filter Minggu (1–8) & Hari (Senin–Jumat)** + **Filter Track** & toggle tampilkan/sembunyikan `Break`.
- **Tombol Lompat ke Hari Ini / Minggu Aktif** berbasis zona waktu `Asia/Jakarta` (WIB), lengkap dengan penyorotan **Sesi Sekarang** jika berada di jam aktif dan pengaturan tanggal mulai Minggu 1.
- **Badge Warna per Track**: `Cyber Security & VDP`, `Python`, `C++`, `English`, `IoT`, dan `Break`.
- **Checkbox Interaktif (`is_completed`)** pada setiap sesi dan item `evaluation_checklist` mingguan dengan update optimistis + penyimpanan ke Supabase atau `localStorage`.
- **Progress Bar Harian & Mingguan** (persentase sesi selesai, durasi belajar selesai, serta breakdown per track).
- **Rekap Mingguan Otomatis & Evaluasi Jumat**: menghitung persentase, jumlah sesi, total menit belajar per track, daftar topik selesai, berdampingan dengan `weekly_recap`, `evaluation_checklist`, dan salin ringkasan Markdown.
- **Focus Timer & Alarm**: countdown berbasis `target_end_at` (akurat saat tab tidak aktif), dapat dipicu langsung dari sesi atau diatur manual, alarm Web Audio API + Browser Notification + modal pengingat dengan tombol cepat `Tandai Sesi Selesai`.
- **Seed Idempoten (`scripts/seed.ts`)**: mengimpor seluruh `weeks`, `days/sessions`, dan `weekly_recap` dari `data/schedule_seed.json` tanpa duplikasi dan tetap menjaga progress yang sudah dicentang.

## Setup Cepat (Mode Fallback `localStorage`)
```bash
npm install
npm run dev
```
Buka `http://localhost:3000`. Tanpa file `.env.local`, aplikasi otomatis berjalan menggunakan `data/schedule_seed.json` dan menyimpan progress di `localStorage`.

## Setup Database PostgreSQL / Supabase
1. Buat project baru di [Supabase](https://supabase.com).
2. Jalankan SQL migration dari `supabase/migrations/001_init_study_tracker.sql` (dan opsional `supabase/migrations/002_add_focus_logs.sql` untuk menyimpan log Focus Timer) melalui **Supabase SQL Editor** (atau `supabase db push`).
3. Salin `.env.example` menjadi `.env.local` lalu isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY`.
4. Jalankan script seed idempoten:
   ```bash
   npm run seed
   ```
5. Jalankan aplikasi:
   ```bash
   npm run dev
   ```
