# Panduan Setup CI/CD GitHub Actions → Google Cloud Run

Repository ini menggunakan dua workflow GitHub Actions:
- **[`.github/workflows/ci.yml`](../.github/workflows/ci.yml)** — berjalan otomatis pada setiap **Pull Request** dan **push ke `main`** (cek sintaks backend, ESLint, unit test, dan build produksi frontend). Tidak butuh secrets apapun.
- **[`.github/workflows/cd.yml`](../.github/workflows/cd.yml)** — berjalan otomatis pada **push/merge ke `main`** (atau manual lewat tombol **Run workflow**). Hanya mem-build & mendeploy service yang berubah (`backend/**` → `kost-umik-api`, `frontend/**` → `kost-umik-web`) tanpa menimpa environment variables maupun koneksi Cloud SQL yang sudah terpasang di Cloud Run.

---

## 1. Buat Service Account Deployer di GCP (Sekali oleh Owner `umik-susi-kel`)

Jalankan di Cloud Shell menggunakan akun **Owner** project `umik-susi-kel`:

```bash
PROJECT_ID="umik-susi-kel"
SA_NAME="github-deployer"
SA_EMAIL="${SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud iam service-accounts create "${SA_NAME}" \
  --project="${PROJECT_ID}" \
  --display-name="GitHub Actions Cloud Run Deployer"

# Izin minimal untuk push image Artifact Registry & deploy Cloud Run
for ROLE in \
  roles/run.developer \
  roles/artifactregistry.writer \
  roles/iam.serviceAccountUser
do
  gcloud projects add-iam-policy-binding "${PROJECT_ID}" \
    --member="serviceAccount:${SA_EMAIL}" \
    --role="${ROLE}"
done
```

---

## 2. Pilih Salah Satu Metode Autentikasi GitHub → GCP

Workflow `cd.yml` mendukung **keduanya secara otomatis** — pilih salah satu saja:

### Opsi A (Recommended — Tanpa File Key JSON): Workload Identity Federation (WIF)

Jalankan di Cloud Shell (akun Owner):

```bash
PROJECT_ID="umik-susi-kel"
PROJECT_NUMBER="386787492191"
REPO="asah-a26-cs214/kost-umik-susi-katalog-asah-a26-cs214"
SA_EMAIL="github-deployer@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud services enable iamcredentials.googleapis.com --project="${PROJECT_ID}"

gcloud iam workload-identity-pools create "github-pool" \
  --project="${PROJECT_ID}" \
  --location="global" \
  --display-name="GitHub Actions Pool"

gcloud iam workload-identity-pools providers create-oidc "github-provider" \
  --project="${PROJECT_ID}" \
  --location="global" \
  --workload-identity-pool="github-pool" \
  --display-name="GitHub Provider" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository == '${REPO}'"

gcloud iam service-accounts add-iam-policy-binding "${SA_EMAIL}" \
  --project="${PROJECT_ID}" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github-pool/attribute.repository/${REPO}"

# Cetak nilai untuk GitHub Secret GCP_WORKLOAD_IDENTITY_PROVIDER
gcloud iam workload-identity-pools providers describe "github-provider" \
  --project="${PROJECT_ID}" \
  --location="global" \
  --workload-identity-pool="github-pool" \
  --format="value(name)"
```

Lalu buka **GitHub Repo → Settings → Secrets and variables → Actions → Repository secrets**, tambahkan:
- `GCP_WORKLOAD_IDENTITY_PROVIDER` = output perintah terakhir di atas
- `GCP_SERVICE_ACCOUNT` = `github-deployer@umik-susi-kel.iam.gserviceaccount.com`

---

### Opsi B (Lebih Cepat): Service Account JSON Key

Jika belum ingin menyiapkan WIF, buat key JSON sekali lalu simpan di GitHub Secrets:

```bash
gcloud iam service-accounts keys create github-deployer-key.json \
  --iam-account="github-deployer@umik-susi-kel.iam.gserviceaccount.com"
```

Lalu buka **GitHub Repo → Settings → Secrets and variables → Actions → Repository secrets**, tambahkan:
- `GCP_SA_KEY` = seluruh isi file `github-deployer-key.json`

Setelah disimpan ke GitHub Secrets, **segera hapus file `github-deployer-key.json`** dari komputer Anda (jangan pernah di-commit ke Git).

---

## 3. (Opsional) Variable Frontend di GitHub

Secara default, `cd.yml` memakai URL backend `https://kost-umik-api-occyelso6q-et.a.run.app`. Jika suatu saat memakai custom domain, cukup tambahkan di **GitHub Repo → Settings → Secrets and variables → Actions → Variables**:
- `VITE_API_BASE_URL` = URL backend baru

---

## 4. (Disarankan) Aktifkan Branch Protection di `main`

Buka **GitHub Repo → Settings → Branches → Add branch protection rule** untuk `main`:
- Centang **Require a pull request before merging**
- Centang **Require status checks to pass before merging**, lalu pilih:
  - `Backend Syntax & Dependencies`
  - `Frontend Lint, Test & Build`
