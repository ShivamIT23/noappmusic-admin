# NoAppMusic Admin Panel (Standalone)

Separate React + Vite admin dashboard located **outside** `Collab_Spotify_Project` so it cannot affect or break your main app.

## What You Can Edit
- **Hero & Photo:** Headline, subheading, primary/secondary buttons, hero image URL or local photo upload preview, pricing line.
- **Brand & Color:** Site name, logo URL, main accent color, default theme.
- **Menu Links:** Add, edit, or remove top navigation links.
- **Pricing Plans:** Edit plan names, monthly prices, descriptions, and features list.
- **Footer:** Copyright text and footer links.
- **Live Backend Save:** Sign in with your admin account (stored in D1 `admins` table) or `ADMIN_API_TOKEN`, then edit & save directly to Cloudflare D1 (`site_content`, `pricing_plans`) with full activity logging (`admin_audit_logs`).

## Run Locally
```bash
cd "T:\Test Projects\NoAppMusic_Admin"
npm install
npm run dev
```
Opens at **`http://localhost:5174`**.
