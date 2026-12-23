# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

The main site is the 3D harbor in `3d/`. The 2D ocean in `src/` is kept at `/2d`; it also holds what both sites share.

- `index.html` - Vite HTML shell of the main site, loading `3d/src/main.tsx`
- `2d/index.html` - Vite HTML shell of the 2D ocean, loading `src/main.tsx`
- `art/` - Blender scripts: the models for the pier, and the painted desk under the captain's log
- `pier/index.html` and `pier/src/` - The pier: a third version of the site, as a small world to walk around in (see The Pier)
- `3d/src/` - The 3D harbor (see The 3D Harbor)
- `src/data.ts` - All portfolio content (projects, experience, stack, certs, photos, contact links), for both sites
- `src/theme.tsx` - Day and night, for both sites
- `src/ports.ts` - The ports of the 2D ocean, in sailing order: address, title, terminal command, dock status, landmark, and coast
- `src/story/` - Its voyage: where every stop is (`route.ts`), how the view moves (`course.ts`), and what drives it (`journey.ts`)
- `src/pages/voyage.tsx` - Its one page, made of a `*-scene` organism per port
- `src/world/` - The pixel ocean behind it, drawn on a 2D canvas
- `src/components/` - Atomic design layers (see below)
- `scripts/pages.mjs` - Writes the file GitHub Pages serves for every address of both sites
- `src/index.css`, `3d/src/index.css` - Global CSS entrypoint of each site and Tailwind CSS v4 import
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the aliases `@/` for `src` and `~/` for `3d/src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Component Layers

Components follow atomic design. Each layer may import only from itself and the layers above it in this list:

1. `atoms/` - Single-purpose elements and pixel sprites (`Dot`, `Chip`, `Float`, `ProjectArt`)
2. `molecules/` - Small groups of atoms (`PageHeader`, `ProjectPoster`, `PhotoCard`)
3. `organisms/` - Page regions (`OceanWorld`, `VoyageRail`, `DockPager`, `ProjectsScene`)
4. `templates/` - Page layouts without content (`SiteShell`)

## The 2D Ocean

The site at `/2d` is one long voyage. Scrolling, or Next and Back, sails the whale from port to port; the content floats in one piece at a time and drifts off again. Positions are measured in screens of scrolling.

- **Side-on in port, a bird's-eye map under way.** While the whale lies side-on in port, so does the world around it: sky, horizon, and scenery in perspective (`profile/`). Once the bow swings ahead, the world is a map seen straight from above, and the two fade into each other during the turn. Everything is flat pixels on a 2D canvas or plain CSS. Nothing in `src/` may import Three.js or `3d/`.
- **The world really moves.** Everything on the shore or the water has a position (`along` the route, to one `side`) and is drawn where `view.ts` says. Never move scenery on its own; place it in the world and let the ship sail past.
- **Keep it slow.** Trips are meant to be savored: `LEG_MS` and friends in `journey.ts`, `cruise` in `course.ts`.
- Stops are the beats in `PLANS` in `route.ts`. To add one, add a beat there and a `Float` for it in the port's scene. Show one thing per beat rather than everything at once.
- `floats.ts` moves content the way the world moves: sideways in port, down from ahead under way. Posters start as the container on the ship and grow as they come over.
- Links to another port cross through fog, so the ship never sails backwards or races past what is between.
- In port the whale is the flat side view in `ship.ts`. Leave its look alone. Under way the bow swings ahead and the map turns with it (bow up, coast on the left); `turn.ts` draws that turn once, as a strip of sprites traced from the same outline.
- `view.ts` turns the map: `spot` puts a point of the world on the screen and `place` draws a sprite there. Sprites in `props.ts` and `landmarks.ts` are top-down, drawn with x along the route and y out to sea. The side-on world in `profile/` has its own view, props, and landmarks for the same places; a new kind of prop or landmark needs a drawing in both.
- Coasts are laid out in `coast.ts` from the sprites in `props.ts`, and `drawLand` paints the beach and fields; each port's landmark (lighthouse, city, terminal, and so on) stands on the shore just ahead of it and is in `landmarks.ts`. The crane and the tech stack are in `yard.ts`, certification badges in `badges.ts`, and the cables between containers in `cables.ts`.
- Panels and the scene point things out to each other through `signals.ts`.
- The navigation works as on the 3D harbor: a rail of square dots (`voyage-rail.tsx`), one per beat in `BEATS`, gathered by port, and the sun or moon to switch day and night. `engine.orb()` says where the side-on sky draws it; under way the button waits at the screen edge.
- With reduced motion there are only stops and cuts between them (`restingMoment`).
- Keep the look: night palette by default, muted paints, `px-box`, `px-chip` and `px-btn` frames, Jersey 10 headings straight on the sky.
- A new port needs an entry in `PORTS` and `PLANS`, a scene, and its name in `scripts/pages.mjs`.

## The 3D Harbor

The main site: the portfolio as a voxel harbor. It is built together with the 2D ocean (two entries in `vite.config.ts`) and shares its content, theme, and sprites through `@/`. The whole of it is one scrolling journey; there are no page changes. Links move the camera, and scrolling keeps the address in step.

- Add or resize a section: edit `STAGES` in `3d/src/story/stages.ts`, add a `*-scene` organism, and list it in `3d/src/pages/harbor.tsx`. Old addresses map to new ones in `MOVED`. A section with several parts needs one entry per part in `STEPS`, so Next reaches all of them.
- The photos hang on a line over the ship (`photo-line.tsx`), pulled past by scrolling. `PHOTO_STOPS` in `stages.ts` are its stops, four photos each; add one when there are more than twelve.
- Addresses from when this site was at `/3d` and the ocean at `/classic` are forwarded in `3d/src/moved.ts`.
- A new address needs its name in `scripts/pages.mjs`.
- The navigation is the mooring rail (`harbor-rail.tsx`): one square dot per stage, gathered by stop, down the right edge (along the top on phones). It follows `STAGES`, so a new section gets its dot on its own.
- Day and night switch by touching the sun or moon. The sky shader paints it; `ORB` in `engine.ts` must match where `sky` in `shaders.ts` draws it, and `sky-orb.tsx` keeps a button over it, or at the screen edge while it is out of view.
- Both sites share this navigation: `rail-stop.tsx` and `sky-orb.tsx` are in `src/components/molecules`, and their styles in `src/nav.css`, which each site's `index.css` imports.
- Change the camera: edit the keys in `3d/src/world/camera.ts`. Positions are measured in stages; `sailed` is how far along the harbor the whale is.
- Change models: everything is built from cubes with `Voxels` (`3d/src/world/voxels.ts`). The whale, containers, crates, and badges are in `fleet.ts`; cranes, lighthouses, and other surroundings are in `scenery.ts`.
- Keep it dark and calm. Surroundings fade towards the color of the air (`keep` in `voxelMaterial`), and only cubes colored `LAMP` shine at night. `#2496ed` is the one strong accent.
- The captain's log is the journal and calendar at `/log`: a notebook lying open on a desk, with a spread per entry at `/log/<name>`. Each entry is a Markdown file in `content/log/` (copy `_template.md`); `src/log/entries.ts` reads them and `src/log/markdown.ts` renders the text. A date still ahead puts an entry on the horizon. `3d/src/pages/logbook.tsx` binds the pages (calendar and contents first, then entries from oldest to newest), and `notebook.tsx` turns them. Keep it a notebook: handwriting sits on the ruled lines, so spacing goes in steps of `--line`; pictures are taped in, and an entry without any gets an ink drawing from `doodle.tsx`. It is the only address outside the harbor's journey; `scripts/pages.mjs` writes a file for every entry on its own. Both rails end in a brass link to it.
- `public/harbor-day.png` and `public/harbor-night.png` are stills of the first view, shown while the scene loads and when WebGL is missing. Retake them if that view changes.

## The Pier

The site at `/pier` is a small world to walk around in, in Three.js: Karl's room at the head of a pier, a door out, and a ship to board. The look to match is https://messenger.abeto.co/: two flat tones with a hard edge between them, thin dark ink lines, a teal sky with long two-tone clouds, no textures or gradients. Day is the default here. Karl walks up to things and they open up close. In the room are About me (the old chart), Projects (the shelf, with a small container for each), the Captain's log (the notebook on the desk), and Coffee chat; the front row of containers on the ship holds the other four.

- `pier/src/world/layout.ts` is the plan: where the room, pier, ship, and gangway are, what can be walked on, what is in the way, and `PLACES`, everything with a name tag. Its numbers are used by everything else, so change them there; `art/room.py` and the foam in `air.ts` have their own and must agree.
- Karl, the room, and the leaping whale are modeled in Blender by `art/karl.py`, `art/room.py`, and `art/whale.py`, with the shapes in `art/cel.py`. Run them as their headers say (Blender 5.3, about a second each); they write the `.glb` files in `public/pier/`. Never edit those by hand. Corners carry `_INK` (a line is drawn where two parts meet) and `_SWAY` (how far the wind moves them). Tell `add` which way a thin sheet faces with `away`, or it is lit from the wrong side. `cut` splits a shape along a line, so two colors can meet there with a hard edge. `fuse` grows closed shapes into one skin without a line where they meet; Karl's sleeves and shirt are made so, and the jeans.
- `rig.ts` turns bones about the model's own axes. `gait.ts` has the walk (Karl never jogs or runs, only walks brisker when it is far): smooth curves for thigh, knee, and foot, modeled on how people move. The body's height and how fast the legs go round are worked out from the foot on the ground, so planted feet stay put; change the curves, not those. `karl.ts` puts them on Karl with the hips, shoulders, arms, and head, and has breathing, blinking, and the wave. The wave is small on purpose: elbow by the side, forearm folded up tight, only the hand moving. It also lets down the arms, which are modeled held out by `SPREAD`. `breach.ts` sends the small whale leaping past the window every few seconds, aimed through it from wherever the camera is.
- `engine.ts` runs it all: walking (arrow keys, WASD, or a click or tap), the camera (`frame`, one view per zone, with a little parallax), and the tags. Tags in `PINNED` (the ways out, and Projects) wait at the screen edge when their place is out of view, as it often is on a phone.
- `ink.ts` draws the lines from depth, normals, and `_INK`. On people it leaves out the normals: they get an outline and a line between parts, never lines for folds. Give anything that should have none (steam, sky) the layer `NO_INK`. `paint.ts` has the palette and `cel`, the one material; night comes from the light in `air.ts`, not from other colors.
- The pier and the ship are built in code with `Sculpt` (`sculpt.ts`), which merges simple shapes and nudges every corner so nothing is quite straight.
- The ship (`ship.ts`) is half container ship, half Docker's whale, and made the way the containers are: ribbed steel in a frame. Flat deck, blunt bow, tail for a rudder, funnel for a blowhole, one brass porthole where the eye would be. Karl likes it as it is. The leaping whale is the same kind of ship. Never make either a living whale.
- Karl (`art/karl.py`) is drawn the way Messenger draws people, and was picked by Karl from a page of choices, so leave the look alone: plain black eyes under one thick line, straight brows, a mouth that is one line, and a clear profile (`PROFILE`: brow, nose, lips, chin), never whites, irises, or full lips. Side-parted hair, browline glasses, an open blue work jacket over a white T-shirt, wide cuffed khakis, and big high-tops. Tall, with a short torso and long legs (`LEGS`, `TORSO`). From the side the reference is Messenger too: a body with depth, the near arm drawn as a shape of its own, a lock of hair before the ear, and a face in one clean tone (`egg` turns its shading up, `CLEAR_FACE` in `paint.ts` keeps its own shadows off it). Parts that belong together share an `ink` number, so no line is drawn between them. The photo `public/Karl.png` is not in the room, and neither is a computer.
- No hover effects and no lettering in the world: names are on the tags, which turn blue when Karl is next to them. What lies over the world is white card with a dark edge and a slate side; Bungee for names and titles, Patrick Hand SC for speech and tags, Patrick Hand for text.
- A section opens as the very thing Karl walked up to, held up close: the chart unrolls (`chart.tsx`, with the stats as islands on the way to the cross), the bookshelf has a small container per project (`shelf.tsx`), the notebook's cover turns over (`notebook.tsx`, the only handwriting on the pier), and the coffee chat is the round table with its two mugs (`cafe-table.tsx`). Only the four sections on the ship are steel containers with doors (`crate.tsx`), each in the paint of its own. Never give a thing the material of another. They copy the shapes and colors in `art/room.py` and `BOXES`, so change them together. All of it is flat paint, dark edges, and hard shadows: no blur, no gradients, and no photo of Karl in About me.
- A new section needs an entry in `SPOTS` and `PLACES`, a body in `BODIES` that opens as what it is, and its name in `PIER` in `scripts/pages.mjs`.
- With reduced motion Karl is simply there, the camera cuts, and no whale leaps. Without WebGL the menu stays open over a still. The stills are `public/pier/day.webp` and `night.webp`, taken of the first view; retake them if it changes.
- `art/logbook.py` paints the desk under the captain's log in Blender (`log-day.webp` and `log-night.webp`, which go to `public/log/desk-day.webp` and `desk-night.webp`), with `art/kit.py`.
- `/desk`, its first address, is forwarded in `3d/src/moved.ts`.

## Dependencies

- Runtime: React 19 and React DOM 19
- 3D: Three.js (only in `3d/` and `pier/`)
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss' source('.');`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

Each site's `main.tsx` imports its own `index.css`, so global font wiring belongs there. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.
