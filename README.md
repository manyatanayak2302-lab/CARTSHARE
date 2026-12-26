# CartShare — Collaborative Shopping

CartShare is a responsive, browser-based shared shopping cart built with HTML, CSS and vanilla JavaScript.

## Features
- Create a unique six-character room code or join an existing room.
- Enter a display name; no account or server is required.
- Add items with price and quantity, and remove individual items.
- See the group total and total item quantity update automatically.
- See room members and a timestamped activity feed.
- Generate a clean, printable group receipt using the browser print dialog.
- Persist rooms and cart data in `localStorage`.
- Synchronise updates between tabs on the same browser profile using the `storage` event and `BroadcastChannel`.
- Responsive layout for desktop, tablet and mobile.

## Folder structure
```text
CartShare/
├── index.html
├── README.md
├── css/
│   └── style.css
├── js/
│   └── app.js
└── assets/
```

## Run locally
1. Download or clone this folder.
2. Open `index.html` in a modern browser.
3. Enter a name and choose **Create a room**.
4. Copy the room code and open the same deployed/local site in another tab.
5. Enter a different name, choose **Join with code**, and enter the room code.
6. Add or remove items in either tab to test collaboration.
7. Select **Generate group receipt** and print or save as PDF.

You can also run a local static server from this folder:
```bash
python -m http.server 8000
```
Then visit `http://localhost:8000`.

## Deploy
This is a static website and can be deployed on GitHub Pages, Netlify or Vercel:
- **GitHub Pages:** push the folder to a GitHub repository, then enable Pages for the main branch and root folder.
- **Netlify:** import the repository or drag the project folder into Netlify's deploy area.
- **Vercel:** import the repository and use the default static-site settings.

No build command or environment variables are required.

## Important collaboration note
This project follows the supplied brief's browser-storage approach. Room data synchronises across tabs/windows that share the **same browser profile and site origin**. `localStorage` is isolated by browser profile, device and origin, so two unrelated devices or browsers will not share data with this front-end-only version. For true internet-wide collaboration across different devices, replace the storage layer with a shared backend/database and real-time service (for example Firebase or Supabase). Do not treat browser local storage as a secure or permanent database.

## Data and privacy
Room information is stored in the browser's local storage. Clearing site data removes the locally stored rooms. Do not enter sensitive personal or payment information.
