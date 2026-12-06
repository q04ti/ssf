# Art assets

All decorative art in SSF Unit Hub is generated in code. No external image, SVG file or font artwork is bundled.

- Gradient orbs, ribbon, mosaic dissolve, daisy, arches, suns, waves, stars, sparkles, dot grids: inline SVG in `src/components/Motifs.tsx` (SVG gradients, `feGaussianBlur`, `feTurbulence` grain).
- Ambient page background and grain overlay: CSS radial gradients and an inline `feTurbulence` data-URI in `src/index.css`.
- Composition inspiration comes from four reference images supplied by the project owner (pixel-mosaic daisy, soft green blobs, retro geometric sun pattern, grainy gradient ribbon). None of their pixels or vector data are reused.
- Fonts (Fraunces, Inter, Noto Sans Malayalam) are loaded from Google Fonts under the SIL Open Font License.

License: the generated art is part of this repository and covered by the repository license.
