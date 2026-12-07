# Jason's photos

A photo site for family and friends: browse, download one photo or a zip of many, and make boards. Private boards need a password. Built with Next.js on Vercel, Neon Postgres, and S3-compatible storage (Cloudflare R2 now, Garage on TrueNAS later).

## Set it up (about 20 minutes)

### 1. Cloudflare R2 (where the photos live)

1. In the Cloudflare dashboard, open **R2 Object Storage** and turn it on. Cloudflare asks for a card even though the first 10 GB are free.
2. **Create bucket**, name it `family-photos`. Leave public access off.
3. **Manage API tokens** > **Create API token**. Permission: **Object Read & Write**, limited to the `family-photos` bucket.
4. Copy the **Access Key ID**, **Secret Access Key**, and the **S3 endpoint** (`https://<account id>.r2.cloudflarestorage.com`). The secret is shown only once.

### 2. Vercel and Neon

1. In Vercel, **Add New > Project** and import this GitHub repo.
2. Before the first deploy, open the project's **Storage** tab, **Create Database**, pick **Neon**, and connect it. That adds `DATABASE_URL` for you.
3. In **Settings > Environment Variables**, add:

   | Name | Value |
   | --- | --- |
   | `S3_ENDPOINT` | the R2 endpoint from step 1 |
   | `S3_REGION` | `auto` |
   | `S3_BUCKET` | `family-photos` |
   | `S3_ACCESS_KEY_ID` | from step 1 |
   | `S3_SECRET_ACCESS_KEY` | from step 1 |
   | `SESSION_SECRET` | a long random string (`openssl rand -base64 32`) |
   | `ADMIN_PASSWORD` | your own password for `/admin` |

4. Deploy. The build creates the database tables automatically.

### 3. Let browsers upload to the bucket

Uploads go straight from the browser to R2, so the bucket needs to allow your site's address. In Cloudflare, open the bucket > **Settings** > **CORS Policy** > **Add CORS policy**, and paste (with your real Vercel address):

```json
[
  {
    "AllowedOrigins": ["https://your-site.vercel.app"],
    "AllowedMethods": ["PUT", "GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 3600
  }
]
```

(Or from a computer with the repo: `npm run setup:bucket -- https://your-site.vercel.app`.)

### 4. Add your photos

- **From the site:** go to `/admin`, sign in, then **Upload** and pick **Main gallery**. You can type an album name.
- **A whole folder at once** (faster for hundreds of photos):

  ```bash
  npm run import -- "/path/to/Lake trip" --album "Lake trip"
  ```

  Files already on the site are skipped, so running it twice is safe.

## How it works

- **Main gallery:** your photos (added as admin). Family uploads only appear on the board they were added to.
- **Boards:** anyone can make one and save photos to it. Whoever can see a board can add to it. Only the creator (this browser keeps their edit key) or you can delete it.
- **Private boards:** listed by name only. The password is stored as an Argon2id hash. After a correct password the browser gets a signed cookie for 30 days. 5 wrong tries from one address locks that board for 15 minutes.
- **Images:** never public links. Every image request checks access, then redirects to a signed R2 link that expires in an hour.
- **Uploads:** JPG and PNG only, checked by file contents, 50 MB max. The original is kept untouched; a 2048 px web copy and a 640 px thumbnail are made with GPS and other metadata removed.
- **Zips:** streamed straight from storage, up to 300 photos per zip.

## Run it locally

You need Postgres and an S3-compatible store. The quickest local store is Garage in Docker (the same software planned for TrueNAS):

```bash
npm run dev
```

with `.env.local` pointing at them. `samples/` has 24 placeholder images: `npm run import -- ./samples`.

## Moving photos to TrueNAS later

Run Garage on TrueNAS behind a Cloudflare Tunnel, copy the bucket across (`rclone sync r2:family-photos garage:family-photos`), then change the five `S3_*` variables on Vercel. No code changes.
