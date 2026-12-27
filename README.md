# Voices of Heritage

A community-controlled endangered language archive with multi-tier access controls (`private`, `family`, `community`, `public`), human-reviewed transcripts, and an approximate regional map.

- **GitHub Repository:** https://github.com/dhanyasri0714-debug/voices-of-heritage
- **Live Demo (Vercel):** *(paste your copied Vercel link here)*

## Features
- **Multi-Tier Access Control:** Records are filtered based on viewer perspective (`Authorized Reviewer` vs `Public Visitor`).
- **Community Review Queue:** Reviewers can approve or restrict newly contributed entries with an audit log.
- **Consent-First Contribution:** Contributors select access level and consent before submitting words.
- **Approximate Map:** Displays regional language origins without exposing exact private locations.

## Tech Stack
- **Frontend:** React (Vite) in `client/`
- **Backend:** Node.js & Express in `server/`
- **Deployment:** Vercel (frontend + serverless `/api/*` routing via `vercel.json`)

## Project Structure
voices-of-heritage/
├── api/          # Vercel serverless entry point
├── client/       # React (Vite) frontend
├── server/       # Express REST API (in-memory JSON store for prototype)
├── vercel.json   # Build and API routing config
└── README.md
## Run Locally
### 1. Start the Backend
```bash
cd server
npm install
npm start
### 2. Start the Frontend
```bash
cd client
npm install
npm run dev