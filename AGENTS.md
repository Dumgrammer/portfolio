# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work
- `src/data.ts` - All portfolio content (projects, experience, stack, certs, contact links)
- `src/pages/harbor.tsx` - The only page: every section of the journey, in order
- `src/story/` - The journey: stops and stages with their addresses and scroll lengths, the steps Back and Next move through, shared-technology links, poster sizing, panel-to-scene signals
- `src/world/` - The voxel harbor behind the site (Three.js, no React); `engine.ts` is loaded on demand
- `src/theme.tsx` - Day and night
- `src/components/` - Atomic design layers (see below)
- `classic/` - The 2D version of the site, served at `/classic` (see The Classic)
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Component Layers

Components follow atomic design. Each layer may import only from itself and the layers above it in this list:

1. `atoms/` - Single-purpose elements and pixel sprites (`Dot`, `PixelIcon`, `TerminalWindow`, `Manifest`)
2. `molecules/` - Small groups of atoms (`NavTag`, `Panel`, `Scene`, `ProjectPoster`)
3. `organisms/` - Page regions (`HarborWorld`, `HarborNav`, `HarborConsole`, and one `*-scene` per stage)
4. `templates/` - Page layouts without content (`SiteShell`)

## The Harbor

The whole site is one scrolling journey; there are no page changes. Links move the camera, and scrolling keeps the address in step.

- Add or resize a section: edit `STAGES` in `src/story/stages.ts`, add a `*-scene` organism, and list it in `src/pages/harbor.tsx`. Old addresses map to new ones in `MOVED`. A section with several parts needs one entry per part in `STEPS`, so Next reaches all of them.
- Change the camera: edit the keys in `src/world/camera.ts`. Positions are measured in stages; `sailed` is how far along the harbor the whale is.
- Change models: everything is built from cubes with `Voxels` (`src/world/voxels.ts`). The whale, containers, crates, and badges are in `fleet.ts`; cranes, lighthouses, and other surroundings are in `scenery.ts`.
- Keep it dark and calm. Surroundings fade towards the color of the air (`keep` in `voxelMaterial`), and only cubes colored `LAMP` shine at night. `#2496ed` is the one strong accent.
- `public/harbor-day.png` and `public/harbor-night.png` are stills of the first view, shown while the scene loads and when WebGL is missing. Retake them if that view changes.

## The Classic

`/classic` is the same portfolio as separate pages on a flat, pixel-drawn ocean. It lives in `classic/` and is built together with the main site (two entries in `vite.config.ts`). In code, `@/` is `src/` and `~/` is `classic/src/`.

- **Never full 3D.** The ocean is a low-resolution 2D canvas (`classic/src/world/engine.ts`), and nothing here may import Three.js or `src/world/`. The page flythrough between ports is CSS.
- Keep the look: night palette by default, muted paints, `px-box`, `px-chip` and `px-btn` frames, Jersey 10 headings straight on the sky.
- Content comes from `src/data.ts`, shared with the main site. `classic/src/ports.ts` holds what only the pages need: address, title, terminal command, dock status, and coastline.
- Back and Next (`dock-pager.tsx`) go to every element with a `data-stop="Name"` attribute, then to the next port. Give new sections one.
- A new page needs an entry in `PORTS`, a route in `classic/src/App.tsx`, and its name in `scripts/pages.mjs`, which writes the file GitHub Pages serves for that address.
- Components follow the same layers as `src/components/`. Of the main site's components, only sprites (`ProjectArt`) are shared.

## Dependencies

- Runtime: React 19 and React DOM 19
- 3D: Three.js
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.
