# Northgate Library Compass

Build the frontend of a website for a university library called "Northgate University Library". It is a React web app (frontend only, no backend). Use realistic mock data stored in a single mock-data file so the real API can replace it later. The website must look and feel like a real, warm, trustworthy library website, but keep everything SIMPLE and clean. Do not over-design. No fancy animations, no gradients everywhere, no clutter.

DESIGN STYLE

- Classic library feel: warm cream/paper background (#FAF6EE), deep forest green as the main color (#1F4D3A), warm brown or muted gold as the accent, dark charcoal text.

- Headings in an elegant serif font (like Playfair Display or Lora), body text in a clean sans-serif (like Inter).

- Book covers: since there are no real images, generate simple cover placeholders (a colored rectangle with the book title and author in serif text, a different muted color per book).

- Generous white space, rounded corners (small), soft shadows only on cards. Calm and readable.

- Fully responsive: desktop, tablet, mobile.

- All text in English, in simple language.

GLOBAL RULES

- Navigation bar on every page: library logo/name on the left; links on the right depending on role.

  - Visitor: Home, Catalog, Login, Register

  - Member: Home, Catalog, My Borrows, My Fines, Logout

  - Librarian: Home, Catalog, Dashboard, Logout

- Simulate login with mock accounts and a simple auth context (no real security). Provide a role switch through login only:

  - Member: university ID 20230001, password member123

  - Librarian: university ID LIB001,

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://northgate-library-compass.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/6c3632ed-d056-4bc0-b294-68ca028e1590).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
