# Panduan Deploy & Koneksi ke Google Cloud Platform (GCP)

Panduan ini menyiapkan **Kost Umik Susi** di Google Cloud Platform menggunakan:
- **Cloud Run** — hosting container `backend` (Express 5) dan `frontend` (React + Nginx)
- **Cloud SQL (PostgreSQL)** — database utama
- **Google Cloud Storage (GCS)** — penyimpanan foto kamar persisten

---

## 1. Prasyarat di Lokal

1. Pastikan sudah memiliki akun GCP dengan Billing aktif (bisa memakai Google Cloud Free Trial / kredit mahasiswa).
2. Pasang **Google Cloud CLI (`gcloud`)** di Windows:
   - Unduh dari <https://cloud.google.com/sdk/docs/install> lalu jalankan installer.
   - Buka ulang terminal PowerShell, lalu verifikasi:
     ```powershell
     gcloud --version
     ```
3. Login dan pilih project GCP:
   ```powershell
   gcloud auth login
   gcloud config set project YOUR_PROJECT_ID
   ```

---

## 2. Aktifkan API GCP yang Diperlukan

Jalankan sekali per project (contoh region: `asia-southeast2` / Jakarta):

```powershell
$PROJECT_ID = "umik-susi-kel"
$REGION = "asia-southeast2"

gcloud services enable `
  run.googleapis.com `
  sqladmin.googleapis.com `
  storage.googleapis.com `
  cloudbuild.googleapis.com `
  artifactregistry.googleapis.com
```

Buat repository Artifact Registry untuk menyimpan image Docker:

```powershell
gcloud artifacts repositories create kost-umik `
  --repository-format=docker `
  --location=$REGION
```

---

## 3. Buat Cloud SQL (PostgreSQL) & Import Skema

1. Buat instance Cloud SQL PostgreSQL:
   ```powershell
   gcloud sql instances create kost-umik-db `
     --database-version=POSTGRES_16 `
     --tier=db-f1-micro `
     --region=$REGION `
     --root-password="GANTI_PASSWORD_DB_KUAT"
   ```
2. Buat database `kost_umik`:
   ```powershell
   gcloud sql databases create kost_umik --instance=kost-umik-db
   ```
3. Ambil **Connection Name** (`PROJECT_ID:asia-southeast2:kost-umik-db`):
   ```powershell
   gcloud sql instances describe kost-umik-db --format="value(connectionName)"
   ```
4. Import skema [backend/db/schema.sql](../backend/db/schema.sql):
   - **Cara termudah (Cloud Console):** Buka **Cloud SQL → kost-umik-db → Cloud SQL Studio**, login ke database `kost_umik`, lalu tempel & jalankan isi file `backend/db/schema.sql`.
   - **Atau via Cloud Storage + `gcloud`:**
     ```powershell
     gcloud storage cp backend/db/schema.sql gs://YOUR_BUCKET_NAME/tmp/schema.sql
     gcloud sql import sql kost-umik-db gs://YOUR_BUCKET_NAME/tmp/schema.sql --database=kost_umik
     ```

---

## 4. Buat Bucket Google Cloud Storage (Foto Kamar)

Nama bucket harus unik secara global (contoh: `kost-umik-photos-YOUR_PROJECT_ID`):

```powershell
$BUCKET_NAME = "kost-umik-photos-$PROJECT_ID"

gcloud storage buckets create "gs://$BUCKET_NAME" `
  --location=$REGION `
  --uniform-bucket-level-access

# Izinkan publik membaca foto kamar (read-only)
gcloud storage buckets add-iam-policy-binding "gs://$BUCKET_NAME" `
  --member="allUsers" `
  --role="roles/storage.objectViewer"
```

Pastikan service account default Cloud Run punya izin menulis ke bucket dan mengakses Cloud SQL:

```powershell
$PROJECT_NUMBER = gcloud projects describe $PROJECT_ID --format="value(projectNumber)"
$SA = "$PROJECT_NUMBER-compute@developer.gserviceaccount.com"

gcloud storage buckets add-iam-policy-binding "gs://$BUCKET_NAME" `
  --member="serviceAccount:$SA" `
  --role="roles/storage.objectAdmin"

gcloud projects add-iam-policy-binding $PROJECT_ID `
  --member="serviceAccount:$SA" `
  --role="roles/cloudsql.client"
```

---

## 5. Deploy Backend ke Cloud Run

Ganti nilai placeholder (`JWT_SECRET`, `DB_PASSWORD`, `CLOUD_SQL_CONNECTION_NAME`, `BUCKET_NAME`) sebelum menjalankan:

```powershell
$CONN_NAME = "$PROJECT_ID:$REGION:kost-umik-db"

gcloud run deploy kost-umik-api `
  --source backend `
  --region $REGION `
  --allow-unauthenticated `
  --add-cloudsql-instances $CONN_NAME `
  --set-env-vars "CLOUD_SQL_CONNECTION_NAME=$CONN_NAME,DB_USER=postgres,DB_PASSWORD=GANTI_PASSWORD_DB_KUAT,DB_NAME=kost_umik,JWT_SECRET=GANTI_STRING_ACAK_MIN_32_KARAKTER,COOKIE_SECURE=true,GCS_BUCKET_NAME=$BUCKET_NAME,CORS_ORIGIN=http://localhost:5173"
```

Catat URL backend yang tampil, misalnya `https://kost-umik-api-xxxxx-et.a.run.app`, lalu uji endpoint health:

```powershell
curl.exe https://kost-umik-api-xxxxx-et.a.run.app/health
```

Jika responsnya `{"ok":true}`, berarti Cloud Run sudah tersambung ke Cloud SQL.

---

## 6. Deploy Frontend ke Cloud Run

Karena Vite menyisipkan `VITE_API_BASE_URL` saat *build time*, build image frontend menggunakan [frontend/cloudbuild.yaml](../frontend/cloudbuild.yaml) lalu deploy ke Cloud Run:

```powershell
$BACKEND_URL = "https://kost-umik-api-xxxxx-et.a.run.app"
$FRONTEND_IMAGE = "$REGION-docker.pkg.dev/$PROJECT_ID/kost-umik/frontend:latest"

gcloud builds submit frontend `
  --config frontend/cloudbuild.yaml `
  --substitutions "_VITE_API_BASE_URL=$BACKEND_URL,_IMAGE=$FRONTEND_IMAGE"

gcloud run deploy kost-umik-web `
  --image $FRONTEND_IMAGE `
  --region $REGION `
  --allow-unauthenticated
```

---

## 7. Sinkronkan `CORS_ORIGIN` Backend

Setelah mendapat URL frontend (misalnya `https://kost-umik-web-xxxxx-et.a.run.app`), perbarui `CORS_ORIGIN` pada service backend agar cookie login admin (`SameSite=None; Secure`) berfungsi:

```powershell
$FRONTEND_URL = "https://kost-umik-web-xxxxx-et.a.run.app"

gcloud run services update kost-umik-api `
  --region $REGION `
  --update-env-vars "CORS_ORIGIN=$FRONTEND_URL"
```

---


## 8. Membuat Akun Admin Pertama di Cloud SQL

Jalankan [Cloud SQL Auth Proxy](https://cloud.google.com/sql/docs/postgres/sql-proxy) secara lokal agar `backend/scripts/create-admin.js` dapat terhubung ke Cloud SQL:

```powershell
# Terminal 1: buka tunnel ke Cloud SQL pada port 5432
cloud-sql-proxy $CONN_NAME --port 5432

# Terminal 2: buat akun admin (isi DATABASE_URL sementara ke 127.0.0.1:5432)
$env:DATABASE_URL = "postgresql://postgres:GANTI_PASSWORD_DB_KUAT@127.0.0.1:5432/kost_umik"
$env:PGSSL = "false"
npm --prefix backend run admin:create -- admin@kostumiksusi.com PasswordKuat123
```

---

## Catatan Keamanan
- Jangan pernah commit file `.env` atau password database ke Git.
- Untuk production lanjutan, pertimbangkan menyimpan `DB_PASSWORD` dan `JWT_SECRET` di **Google Secret Manager** lalu menyuntikkannya ke Cloud Run via `--set-secrets`.