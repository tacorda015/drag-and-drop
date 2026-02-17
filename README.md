# Topic Activity Builder

## Run locally
Run the built-in local server (do not use `npx serve .`):

```powershell
node server.js
```

Then open:

- `http://localhost:5500`
- Or `http://<your-local-ip>:5500` (shown in terminal as `LAN:`)

## Important persistence behavior
- `Save Topic to JSON` writes directly to `data/topics.json` through `/api/topics`.
- Refreshing the page retrieves data from `data/topics.json` (no `localStorage`).
- `Reload JSON` (Topic List view) reloads current file content from disk.
- API uses dynamic host/IP with static port `5500`.

## Main UI flow
- Topic List view: `New Topic`, `Reload JSON`, `Update`, `Delete`, `Play`.
- Edit view:
  - Topic title, instruction, details
  - Item editor in its own container (image required + preview)
  - Zone editor in its own container (image optional + preview)
  - Friendly mapping UI
- Play view:
  - Items area on top
  - Drop zones below, using device width
  - Entire drop-zone card is droppable
  - Item border: green for correct, red for wrong

## Files
- `index.html`
- `styles.css`
- `app.js`
- `server.js`
- `data/topics.json`
