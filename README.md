# OpenJob RESTful API V2🚀
OpenJob adalah platform pencarian kerja berarsitektur *microservices-oriented* yang dibangun menggunakan **Node.js** dan **Express.js**. Proyek ini merupakan submission final untuk kelas **Belajar Fundamental Back-End dengan JavaScript** di Dicoding Indonesia. 
Proyek ini telah lulus kriteria penilaian dengan mengimplementasikan fitur *Message Broker* (RabbitMQ) dan *Caching* (Redis), serta menerapkan *Clean Architecture* dan relasi database yang kompleks menggunakan PostgreSQL.
---
## 🏗️ Arsitektur Proyek
Proyek ini terbagi menjadi 2 bagian utama:
1. **OpenJob API (Producer)**: RESTful API utama yang menangani request pengguna, manajemen database, upload file (PDF), dan bertugas mengirim pesan (publish) antrean ke RabbitMQ saat pelamar mengirim lamaran pekerjaan.
2. **OpenJob Consumer**: *Microservice* mandiri yang *listen* (mengkonsumsi) pesan dari antrean RabbitMQ, lalu memprosesnya untuk mengirimkan email notifikasi secara asinkronus menggunakan **Nodemailer**.
---
## ✨ Fitur Utama
- **Authentication & Authorization**: Registrasi, Login, dan proteksi *endpoint* menggunakan JWT Token (Access & Refresh Token).
- **Users**: Mendukung entitas pengguna sebagai Pelamar (Applicant) dan Pemilik Pekerjaan (Owner).
- **Companies & Jobs**: Manajemen lowongan pekerjaan yang saling berelasi dengan perusahaan (Company).
- **Bookmarks**: Menyimpan lowongan pekerjaan favorit pengguna.
- **File Upload (PDF)**: Mendukung pengunggahan dokumen *Resume/CV* menggunakan `multer` dengan validasi ekstensi PDF dan batasan ukuran 5 MB.
- **Server-Side Caching**: Peningkatan performa response menggunakan **Redis** pada endpoint *GET* (Detail dan List).
- **Message Broker & Email Notification**: Integrasi dengan **RabbitMQ** untuk mendelegasikan tugas pengiriman email notifikasi penerimaan lamaran ke *background process* menggunakan Mailtrap/SMTP.
- **Data Validation & Error Handling**: Divalidasi secara ketat dan memberikan *HTTP Response Code* yang presisi (400, 401, 403, 404, 500) sesuai standar REST.
---
## 🛠️ Tech Stack
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL (menggunakan paket `pg` / `node-postgres`)
- **Cache**: Redis
- **Message Broker**: RabbitMQ (menggunakan `amqplib`)
- **Email Service**: Nodemailer (dengan SMTP/Mailtrap)
- **File Upload**: Multer
- **Security**: JWT (`jsonwebtoken`), Bcrypt (`bcrypt`)
---
## ⚙️ Prasyarat (Prerequisites)
Pastikan layanan berikut sudah terpasang dan berjalan di sistem Anda:
- Node.js (versi LTS, disarankan v18 / v20 / v22)
- PostgreSQL (Berjalan pada port `5432`)
- Redis / Memurai (Berjalan pada port `6379`)
- RabbitMQ (Berjalan pada port `5672`)
- Akun [Mailtrap](https://mailtrap.io/) untuk pengetesan pengiriman email.
---
## 🚀 Cara Menjalankan Aplikasi Secara Lokal
### 1. Menjalankan OpenJob API (Producer)
1. Buka terminal, masuk ke *root* direktori proyek utama (OpenJob API).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Buat file `.env` di *root* proyek (Anda bisa menyalin dari `.env.example` jika tersedia), dan isi dengan kredensial berikut:
   ```env
   # Server Configuration
   HOST=localhost
   PORT=5000
   
   # PostgreSQL Connection
   PGUSER=postgres
   PGPASSWORD=password_db_anda
   PGDATABASE=openjob
   PGHOST=localhost
   PGPORT=5432
   
   # JWT Configuration
   ACCESS_TOKEN_KEY=rahasia_access_token_anda
   REFRESH_TOKEN_KEY=rahasia_refresh_token_anda
   ACCESS_TOKEN_AGE=1800
   
   # Message Broker Configuration (RabbitMQ)
   RABBITMQ_HOST=localhost
   RABBITMQ_PORT=5672
   RABBITMQ_USER=guest
   RABBITMQ_PASSWORD=guest
   
   # Redis Configuration
   REDIS_HOST=localhost
   REDIS_PORT=6379
   ```
4. Jalankan migrasi database jika Anda menggunakan sistem Node-PG-Migrate (opsional), atau biarkan API membuat tabel secara manual jika sudah terkonfigurasi.
5. Jalankan server:
   ```bash
   npm run start:dev
   ```
### 2. Menjalankan OpenJob Consumer (Microservice)
1. Buka terminal baru, navigasi ke dalam folder `openjob-consumer`:
   ```bash
   cd openjob-consumer
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Buat file `.env` di dalam folder `openjob-consumer`, lalu isi kredensial berikut:
   ```env
   # PostgreSQL Connection (Dibutuhkan untuk mengambil data user)
   PGUSER=postgres
   PGPASSWORD=password_db_anda
   PGDATABASE=openjob
   PGHOST=localhost
   PGPORT=5432
   
   # RabbitMQ Connection
   RABBITMQ_HOST=localhost
   RABBITMQ_PORT=5672
   RABBITMQ_USER=guest
   RABBITMQ_PASSWORD=guest
   
   # Nodemailer SMTP Configuration (Gunakan Mailtrap untuk testing)
   SMTP_HOST=sandbox.smtp.mailtrap.io
   SMTP_PORT=2525
   SMTP_USER=user_mailtrap_anda
   SMTP_PASSWORD=password_mailtrap_anda
   ```
4. Jalankan worker / consumer:
   ```bash
   npm run start:dev
   ```
5. Akan muncul log `Consumer running on amqp://guest:guest@localhost:5672, listening to queue: application_notification` yang menandakan bahwa *worker* sudah siap menarik dan memproses pesan pengiriman email.
---
## 🧪 Pengujian (Testing)
Aplikasi ini sudah lulus 100% (418 passed assertions) pengujian menggunakan kumpulan tes Postman (*Postman Collection*).
Untuk melakukan pengetesan mandiri:
1. Jalankan server API di `http://localhost:5000`
2. Jalankan server Consumer.
3. Gunakan **Postman / Newman** untuk menjalankan *Test Collection* (*Mandatory* dan *Optional*) sesuai dengan *Environment* yang disediakan.
---
## 📖 Lisensi
Proyek ini dibuat untuk keperluan edukasi pada platform **Dicoding Academy** - Belajar Fundamental Back-End dengan JavaScript. Silakan digunakan sebagai referensi belajar! 🎓
