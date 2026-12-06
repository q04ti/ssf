# Assets

The design is flat and minimal: white canvas, SSF green and blue, neutral greys. There is no decorative art, texture or background imagery.

- Logo: rendered only by `src/components/SiteLogo.tsx`. The official logo is `public/ssf-logo.jpg`; set `LOGO_SRC` to `null` in that file to fall back to a text wordmark (Alfa Slab One, chosen in `docs/wordmark-comparison.png`). Units have no logos.
- Colours: defined once in `src/index.css` (`@theme`).
- Fonts (Inter, Noto Sans Malayalam) are loaded from Google Fonts under the SIL Open Font License.

## Generated assets

All decorative assets live in `src/components/Assets.tsx`. They are drawn in code (inline SVG and CSS gradients), so no external image, font file or licence is involved. Colours are limited to SSF green, SSF blue, white and greys. Every asset is `aria-hidden` and hidden in print (`no-print`).

- `StripeBand`: three horizontal rounded bars of rising length in blue tones, then a green pill. Colours come from theme tokens. Generic shapes, not the SSF mark. Hidden in print unless `printable` is set (used on the certificate).
- `BandDivider`: the stripe band followed by a fading hairline. Used above page and section titles and in the footer.
- `HeroBackdrop` / `HeroSurface`: soft green and blue blurred wash with faint diagonal stripes behind page headers, the unit header, auth screens and the home hero.
- `IconTile`: rounded square tint tile with a lucide icon, used for section titles and empty states.
