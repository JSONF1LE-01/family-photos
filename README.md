# Jason's photos

A photo site for family and friends: browse, download one photo or a zip of many, and make boards. Private boards need a password. Built with Next.js on Vercel, Neon Postgres, and your TrueNAS for the photos.

## Set it up on TrueNAS (about 30 minutes)

Photos live on your TrueNAS in Garage (a small S3-compatible storage app). Tailscale Funnel gives it a public HTTPS address so the website on Vercel can reach it. Your family never needs Tailscale; they just open the website.

### 1. Tailscale admin console

1. **DNS** page: make sure **MagicDNS** and **HTTPS Certificates** are on.
2. **Settings > Keys > Generate auth key**. Leave reusable and ephemeral off. Copy the key (`tskey-auth-…`).
3. Funnel must be allowed for your devices. If it isn't, the first time the app starts the **Machines** page shows a prompt to enable it, or add this to **Access controls**:

   ```json
   "nodeAttrs": [{ "target": ["autogroup:member"], "attr": ["funnel"] }]
   ```

### 2. TrueNAS: folders and the app

1. **Datasets > Add Dataset** on your pool, name it `photosite`.
2. **System > Shell**, then (change `tank` to your pool name):

   ```sh
   mkdir -p /mnt/tank/photosite/tailscale /mnt/tank/photosite/garage-meta /mnt/tank/photosite/garage-data
   openssl rand -hex 32
   ```

   Keep the 64-character value it prints.
3. **Apps > Discover Apps > ⋮ > Install via YAML**. Name it `photo-storage` and paste [`deploy/truenas/compose.yaml`](deploy/truenas/compose.yaml) with three changes: your pool path, the Tailscale auth key, and the 64-character value as `rpc_secret`. Save and wait until it shows **Running**.
4. Back in **System > Shell**, paste the contents of [`deploy/truenas/setup-garage.sh`](deploy/truenas/setup-garage.sh). It creates the `photos` bucket and prints a **Key ID** and **Secret key**.
5. In the Tailscale **Machines** page, open `photos-s3`, choose **Disable key expiry** (so it never drops off), and note its full name, like `photos-s3.tail1234.ts.net`.

### 3. Vercel and the database

1. In Vercel, **Add New > Project** and import this repo.
2. Before deploying, open the project's **Storage** tab, **Create Database**, pick **Neon** (free) and connect it. That adds `DATABASE_URL`.
3. **Settings > Environment Variables**:

   | Name | Value |
   | --- | --- |
   | `S3_ENDPOINT` | `https://photos-s3.tail1234.ts.net` (your name from step 2.5) |
   | `S3_REGION` | `garage` |
   | `S3_BUCKET` | `photos` |
   | `S3_ACCESS_KEY_ID` | Key ID from step 2.4 |
   | `S3_SECRET_ACCESS_KEY` | Secret key from step 2.4 |
   | `SESSION_SECRET` | another `openssl rand -hex 32` value |
   | `ADMIN_PASSWORD` | your own password for `/admin` |

4. Deploy. The build creates the database tables.

### 4. Finish on the site

1. Open `https://your-site.vercel.app/admin`, sign in, and press **Check and set up storage**. All four steps should say Done.
2. **Upload**, pick **Main gallery**, add an album name, and drop in photos.

### Backups

In TrueNAS, **Data Protection > Periodic Snapshot Tasks**: snapshot `photosite` hourly, keep 2 weeks. Neon keeps its own history of the database.

### Using Cloudflare R2 instead

Create an R2 bucket and API token, then set `S3_ENDPOINT` to the R2 endpoint, `S3_REGION=auto`, and the bucket and keys. Everything else is the same.

## How it works

- **Main gallery:** your photos (added as admin). Family uploads only appear on the board they were added to.
- **Boards:** anyone can make one and save photos to it. Whoever can see a board can add to it. Only the creator (this browser keeps their edit key) or you can delete it.
- **Private boards:** listed by name only. The password is stored as an Argon2id hash. After a correct password the browser gets a signed cookie for 30 days. 5 wrong tries from one address locks that board for 15 minutes.
- **Images:** never public links. Every image request checks access, then redirects to a signed storage link that expires in an hour.
- **Uploads:** JPG and PNG only, checked by file contents, 50 MB max. The original is kept untouched; a 2048 px web copy and a 640 px thumbnail are made with GPS and other metadata removed.
- **Zips:** streamed straight from storage, up to 300 photos per zip.

## Run it locally

You need Postgres and an S3-compatible store. The quickest local store is Garage in Docker (the same software planned for TrueNAS):

```bash
npm run dev
```

with `.env.local` pointing at them. `samples/` has 24 placeholder images: `npm run import -- ./samples`.

