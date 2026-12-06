# Jason's photos: design prototype

Front end only. Photos come from `public/photos`, boards are saved in your browser (localStorage), and nothing talks to a server yet. The TrueNAS (Garage) storage and Neon database come next.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Use your own photos

1. Delete the sample images in `public/photos` and copy in a handful of your own JPGs or PNGs.
2. Run `npm run photos` to re-index them (writes `lib/photos.json` with sizes).
3. Refresh the page.

The sample private boards use the password `summer2025`.

## What's in it

- `/` gallery: masonry grid, album filter, hover save and download, select mode with a zip download tray
- `/photo/[id]` viewer: full size, arrow keys, download original, save to board
- `/boards` public boards and the New board form (public or private with password)
- `/private` private boards listed by name, password gate on open
- `/upload` JPG/PNG check by file contents, 50 MB cap, board picker (no real upload yet)
