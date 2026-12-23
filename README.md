# Joe Heffer's CV website

[![CI](https://github.com/Joe-Heffer/heffer.info/actions/workflows/ci.yml/badge.svg)](https://github.com/Joe-Heffer/heffer.info/actions/workflows/ci.yml)
[![Accessibility Audit](https://github.com/Joe-Heffer/heffer.info/actions/workflows/accessibility.yml/badge.svg)](https://github.com/Joe-Heffer/heffer.info/actions/workflows/accessibility.yml)
[![Link Check](https://github.com/Joe-Heffer/heffer.info/actions/workflows/links.yml/badge.svg)](https://github.com/Joe-Heffer/heffer.info/actions/workflows/links.yml)

Personal CV & portfolio website for [Joe Heffer](https://heffer.info).

## Structure

```
index.html            # All page content
assets/
  css/styles.css      # Design system + all styling (colors live in :root)
  fonts/              # Self-hosted Archivo variable font (SIL OFL)
  js/main.js          # Theme toggle, mobile nav, hero graphic, scroll spy
  favicon.svg          # "JH" monogram favicon
CNAME                 # Custom domain for GitHub Pages (heffer.info)
.nojekyll             # Tells GitHub Pages to serve /assets untouched
```

## Editing content

All content lives directly in `index.html`. To change the color theme, edit
the `--brand-1/2/3` variables and the light and dark theme blocks at the top of
`assets/css/styles.css`.

## Run locally

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## License

[MIT](LICENSE) © Joe Heffer
