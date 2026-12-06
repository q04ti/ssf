# Assets

The design is flat and minimal: white canvas, SSF green and blue, neutral greys. There is no decorative art, texture or background imagery.

- Logo: rendered only by `src/components/SiteLogo.tsx`. The official SSF logo file is not in the repository yet, so a plain text wordmark is shown. To switch, add the image to `public/` and set `LOGO_SRC` in that file. Units have no logos.
- Colours: defined once in `src/index.css` (`@theme`).
- Fonts (Inter, Noto Sans Malayalam) are loaded from Google Fonts under the SIL Open Font License.
