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
- `src/voyage.tsx` - Turns route changes into voyages: fade out, sail, reveal the new page
- `src/story/` - Home page story: stage order and scroll lengths, shared-technology links, poster sizing, panel-to-scene signals
- `src/world/deck/` - Three.js scene behind the home page (camera path, models, shaders); loaded only when home opens
- `src/world/` - Canvas ocean engine (sky, coastlines, whale, underwater); no React
- `src/pages/` - One file per route; pages only fill templates with data
- `src/components/` - Atomic design layers (see below)
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Component Layers

Components follow atomic design. Each layer may import only from itself and the layers above it in this list:

1. `atoms/` - Single-purpose elements and pixel sprites (`Chip`, `ButtonLink`, `Dot`, `ContainerSprite`)
2. `molecules/` - Small groups of atoms (`ProjectCard`, `PageHeader`, `ThemeToggle`)
3. `organisms/` - Standalone page regions (`OceanWorld`, `ContactPanel`, `DockerTerminal`, `SideNav`)
4. `templates/` - Page layouts without content (`SiteShell`, `PortTemplate`)

To add a page, add a port to `PORTS` in `src/data.ts`, a route in `src/App.tsx`, and a landmark painter in `src/world/landmarks.ts`.

To change the home page camera, edit the keys in `src/world/deck/camera.ts`; positions are measured in stages from `src/story/stages.ts`.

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
