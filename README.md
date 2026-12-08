# Tazkarti Event Tickets

A bilingual (Arabic and English) event and match ticketing prototype built with React, Vite, and React Router.

## Getting started

Install dependencies and start the local development server:

```sh
npm install
npm run dev
```

For Windows PowerShell, use `npm.cmd install` and `npm.cmd run dev` if script execution policy blocks `npm.ps1`.

## Available commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local development server |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |

## Project structure

```text
public/
  assets/
    backgrounds/      Home and matchday backgrounds
    branding/         Logo, QR, and ticket artwork
    clubs/            Club crests
    events/
      categories/     Event and venue category artwork
      posters/        Individual event posters
    featured/         Home carousel and featured event artwork
    venues/           Venue photos
    vendor/           GSAP animation libraries
  scripts/            Browser scripts used by the home page
src/
  components/         Shared React components
  data/               Event, match, and Arabic translation data
  styles/             Global and page-specific stylesheets
  App.jsx             Page components and route definitions
  i18n.jsx            Language state and document direction
  main.jsx            React entry point
  translate.js        Arabic content lookup
```
