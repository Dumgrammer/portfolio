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
- `src/ports.ts` - The pages, in sailing order: address, title, terminal command, dock status, and coastline
- `src/pages/` - One file per page
- `src/world/` - The pixel ocean behind every page, drawn on a 2D canvas
- `src/components/` - Atomic design layers (see below)
- `src/theme.tsx` - Day and night
- `3d/` - The 3D version of the site, served at `/3d` (see The 3D Version)
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the aliases `@/` for `src` and `~/` for `3d/src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Component Layers

Components follow atomic design. Each layer may import only from itself and the layers above it in this list:

1. `atoms/` - Single-purpose elements and pixel sprites (`Dot`, `Chip`, `Seal`, `ProjectArt`)
2. `molecules/` - Small groups of atoms (`PageHeader`, `ProjectPoster`, `SealCard`)
3. `organisms/` - Page regions (`OceanWorld`, `TopNav`, `DockPager`, `CraneYard`)
4. `templates/` - Page layouts without content (`SiteShell`, `PortTemplate`)

## The Ocean

Every page is a port. Following a link sails the whale there: the old page flies past, the coast changes, and the new page flies in.

- **It feels 3D but never is.** Everything is flat pixels on a 2D canvas or plain CSS. Nothing in `src/` may import Three.js or `3d/`.
- Depth on the canvas comes from `lean` and `tip`, where the viewer stands. In `engine.ts`, each layer shifts by its own amount: the moon least, the ship most.
- In port the whale is the flat side view in `ship.ts`. Leave its look alone. Under way the bow swings ahead and the view rises above it, so it always faces the way it travels; `turn.ts` draws that turn once, as a strip of sprites traced from the same outline.
- Depth on the page comes from `px-tilt` (cards lean towards the pointer and show their edge; add `px-tilt-wide` to full-width ones), `px-float` (art standing off its card), and `sky-title` (thick letters).
- Keep the look: night palette by default, muted paints, `px-box`, `px-chip` and `px-btn` frames, Jersey 10 headings straight on the sky.
- Back and Next (`dock-pager.tsx`) go to every element with a `data-stop="Name"` attribute, then to the next port. Give new sections one.
- A new page needs an entry in `PORTS`, a route in `src/App.tsx`, and its name in `scripts/pages.mjs`, which writes the file GitHub Pages serves for that address.
- Old addresses (`/classic/...` and those of the 3D site) are forwarded in `src/moved.ts`.

## The 3D Version

`/3d` is the same portfolio as a voxel harbor. It is built together with the main site (two entries in `vite.config.ts`) and shares its content, theme, and sprites through `@/`. The whole of it is one scrolling journey; there are no page changes. Links move the camera, and scrolling keeps the address in step.

- Add or resize a section: edit `STAGES` in `3d/src/story/stages.ts`, add a `*-scene` organism, and list it in `3d/src/pages/harbor.tsx`. Old addresses map to new ones in `MOVED`. A section with several parts needs one entry per part in `STEPS`, so Next reaches all of them.
- Change the camera: edit the keys in `3d/src/world/camera.ts`. Positions are measured in stages; `sailed` is how far along the harbor the whale is.
- Change models: everything is built from cubes with `Voxels` (`3d/src/world/voxels.ts`). The whale, containers, crates, and badges are in `fleet.ts`; cranes, lighthouses, and other surroundings are in `scenery.ts`.
- Keep it dark and calm. Surroundings fade towards the color of the air (`keep` in `voxelMaterial`), and only cubes colored `LAMP` shine at night. `#2496ed` is the one strong accent.
- `public/harbor-day.png` and `public/harbor-night.png` are stills of the first view, shown while the scene loads and when WebGL is missing. Retake them if that view changes.

## Dependencies

- Runtime: React 19 and React DOM 19
- 3D: Three.js (only in `3d/`)
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss' source('.');`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.
