# Sayan Chakraborty | Portfolio

## Open the portfolio

Extract the entire ZIP first. Open `preview/index.html` in a browser for a quick look. This copy includes the photos, fonts, page backgrounds and résumé. External links and form submissions require an internet connection. To test the contact form, use the development server or a hosted site permitted by your EmailJS account.

## Edit the site

The repository files match commit `cff573b1087847fac1982dfe828c5ae63d14ab83` of `Sayann18/sayanportfolio`. This guide and the standalone preview are extras for this download.

| Location | Contents |
| --- | --- |
| `index.html` | Page sections, headings, content, links and navigation |
| `src/portfolio.css` | Layout, typography, glass effects, themes and phone breakpoints |
| `src/portfolio.js` | Navigation, scrolling, theme transition, project selection and contact form |
| `public/assets/` | Current portrait, backgrounds, fonts and licence, logos, project images and résumé |
| `.env` | Public EmailJS client settings used by Vite |
| `package.json` and `package-lock.json` | Commands and pinned dependencies |
| `vite.config.js` | Build settings and the GitHub Pages base path |
| `.github/workflows/deploy.yml` | Existing GitHub Pages workflow triggered by pushes to main |

The earlier React components, sections and styles remain in `src/` with their original images in `public/images/`. The active page uses the HTML, CSS and JavaScript listed above.

## Run locally

Use Node.js 22.12 or a newer supported release with npm. Open a terminal in the folder containing `package.json` and run the following commands.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite, usually `http://localhost:5173/sayanportfolio/`. Keep the terminal open while editing. Press Ctrl+C to stop the server.

## Build for hosting

```sh
npm run build
npm run preview
```

The production build goes into `dist/`. The included `preview/` is a separate snapshot and stays unchanged when you edit the source or rebuild. Use the Vite preview to check your latest changes.

This archive omits Git history and installed dependencies. The included client configuration is public. Keep private credentials out of browser code and Vite client variables.
