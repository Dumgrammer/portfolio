# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

The main site is the pier in `pier/`, a small world to walk around in, at `/`. The 3D harbor in `3d/` is at `/3d`, and opens from the computer on the desk in the pier's room. `src/` holds what the two share.

- `index.html` - Vite HTML shell of the main site, loading `pier/src/main.tsx`
- `3d/index.html` - Vite HTML shell of the 3D harbor and the captain's log, loading `3d/src/main.tsx`
- `art/` - Blender scripts: the models for the pier, and the painted desk under the captain's log
- `pier/src/` - The pier (see The Pier)
- `3d/src/` - The 3D harbor (see The 3D Harbor)
- `src/data.ts` - All portfolio content (projects, experience, stack, certs, photos, contact links), for both sites
- `src/theme.tsx` - Day and night, for both sites
- `src/moved.ts` - Where addresses from earlier versions of the site are now
- `src/desk.ts` - Remembers that someone comes back from the harbor, so the pier opens at the desk
- `src/components/` - Atomic design layers (see below)
- `src/components/organisms/pages.tsx`, `src/pages.css` - The turning pages of both notebooks: two at a time, or one below 900px. What does not fit on a page goes on to the next by itself; pages are pulled over by mouse or finger and stay under it, or turn by the foot of the page, the arrow keys, or the space bar
- `scripts/pages.mjs` - Writes the file GitHub Pages serves for every address of both sites
- `pier/src/index.css`, `3d/src/index.css` - Global CSS entrypoint of each site and Tailwind CSS v4 import
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the aliases `@/` for `src` and `~/` for `3d/src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Component Layers

Components follow atomic design. Each layer may import only from itself and the layers above it in this list:

1. `atoms/` - Single-purpose elements and pixel sprites (`Dot`, `Manifest`, `ProjectArt`)
2. `molecules/` - Small groups of atoms (`Panel`, `ProjectPoster`, `RailStop`)
3. `organisms/` - Page regions (`HarborWorld`, `HarborRail`, `PierWorld`, `SpotPanel`)
4. `templates/` - Page layouts without content (`SiteShell`)

## The 3D Harbor

The portfolio as a voxel harbor, at `/3d`. It is built together with the pier (two entries in `vite.config.ts`) and shares its content and theme through `@/`. The whole of it is one scrolling journey; there are no page changes. Links move the camera, and scrolling keeps the address in step.

- Add or resize a section: edit `STAGES` in `3d/src/story/stages.ts`, add a `*-scene` organism, and list it in `3d/src/pages/harbor.tsx`. Its addresses start with `HARBOR`. Old names of sections map to new ones in `MOVED`. A section with several parts needs one entry per part in `STEPS`, so Next reaches all of them.
- The photos hang on a line over the ship (`photo-line.tsx`), pulled past by scrolling. `PHOTO_STOPS` in `stages.ts` are its stops, four photos each; add one when there are more than twelve.
- Addresses from when this site was at `/`, such as `/build`, are forwarded in `src/moved.ts`.
- `DeskLink` leads back to the computer on the pier. The still (`harbor-still`) is there from the first paint, because the view on the pier ends on the same picture.
- A new address needs its name in `scripts/pages.mjs`.
- The navigation is the mooring rail (`harbor-rail.tsx`): one square dot per stage, gathered by stop, down the right edge (along the top on phones). It follows `STAGES`, so a new section gets its dot on its own.
- Day and night switch by touching the sun or moon. The sky shader paints it; `ORB` in `engine.ts` must match where `sky` in `shaders.ts` draws it, and `sky-orb.tsx` keeps a button over it, or at the screen edge while it is out of view.
- `rail-stop.tsx` and `sky-orb.tsx` are in `src/components/molecules`, and their styles in `src/nav.css`.
- Change the camera: edit the keys in `3d/src/world/camera.ts`. Positions are measured in stages; `sailed` is how far along the harbor the whale is.
- Change models: everything is built from cubes with `Voxels` (`3d/src/world/voxels.ts`). The whale, containers, crates, and badges are in `fleet.ts`; cranes, lighthouses, and other surroundings are in `scenery.ts`.
- Keep it dark and calm. Surroundings fade towards the color of the air (`keep` in `voxelMaterial`), and only cubes colored `LAMP` shine at night. `#2496ed` is the one strong accent.
- The captain's log is the journal and calendar at `/log`: a notebook lying open on a desk, with a spread per entry at `/log/<name>`. Each entry is a Markdown file in `content/log/` (copy `_template.md`); `src/log/entries.ts` reads them and `src/log/markdown.ts` renders the text. A date still ahead puts an entry on the horizon. `3d/src/pages/logbook.tsx` binds the pages (calendar and contents first, then entries from oldest to newest), and `notebook.tsx` holds them. Keep it a notebook: it fits the window and its pages turn, it never scrolls; handwriting sits on the ruled lines, so spacing goes in steps of `--line`; pictures are taped in, and an entry without any gets an ink drawing from `doodle.tsx`. It is the only address outside the harbor's journey; `scripts/pages.mjs` writes a file for every entry on its own. The rail ends in a brass link to it.
- `public/harbor-day.png` and `public/harbor-night.png` are stills of the first view, shown while the scene loads and when WebGL is missing. The day or night one is also what the computer on the pier shows. Retake them if that view changes.

## The Pier

The main site, at `/`, is a small world to walk around in, in Three.js: Karl's room at the head of a pier, a door out, and a ship to board. The look to match is https://messenger.abeto.co/: two flat tones with a hard edge between them, thin dark ink lines, a teal sky with long two-tone clouds, no textures or gradients. Day is the default here. Karl walks up to things and they open up close. In the room are About me (the old chart), Projects (the shelf, with a small container for each), the Captain's log (the notebook on the desk), the computer (the 3D harbor), and Coffee chat; the front row of containers on the ship holds the other four.

- `pier/src/world/layout.ts` is the plan: where the room, pier, ship, and gangway are, what can be walked on, what is in the way, and `PLACES`, everything with a name tag. Its numbers are used by everything else, so change them there; `art/room.py` and the foam in `air.ts` have their own and must agree.
- Karl, the room, and the leaping whale are modeled in Blender by `art/karl.py`, `art/room.py`, and `art/whale.py`, with the shapes in `art/cel.py`. Run them as their headers say (Blender 5.3, about a second each); they write the `.glb` files in `public/pier/`. Never edit those by hand. Corners carry `_INK` (a line is drawn where two parts meet) and `_SWAY` (how far the wind moves them). Tell `add` which way a thin sheet faces with `away`, or it is lit from the wrong side. `cut` splits a shape along a line, so two colors can meet there with a hard edge. `fuse` grows closed shapes into one skin without a line where they meet; Karl's sleeves and shirt are made so, and the jeans.
- `rig.ts` turns bones about the model's own axes. `gait.ts` has the walk (Karl never jogs or runs, only walks brisker when it is far): smooth curves for thigh, knee, and foot, modeled on how people move. The body's height and how fast the legs go round are worked out from the foot on the ground, so planted feet stay put; change the curves, not those. `karl.ts` puts them on Karl with the hips, shoulders, arms, and head, and has breathing and the wave. The wave is small on purpose: elbow by the side, forearm folded up tight, only the hand moving. It also lets down the arms, which are modeled held out by `SPREAD`. `breach.ts` sends the small whale leaping past the window every few seconds, aimed through it from wherever the camera is.
- `engine.ts` runs it all: walking (arrow keys, WASD, or a click or tap), the camera (`frame`, one view per zone, with a little parallax), and the tags. Tags in `PINNED` (the ways out, and Projects) wait at the screen edge when their place is out of view, as it often is on a phone. No two tags ever overlap: `spread` moves them apart, those at the edge first.
- `ink.ts` draws the lines from depth, normals, and `_INK`. On people it leaves out the normals: they get an outline and a line between parts, never lines for folds. Give anything that should have none (steam, sky) the layer `NO_INK`. `paint.ts` has the palette and `cel`, the one material; night comes from the light in `air.ts`, not from other colors.
- The pier and the ship are built in code with `Sculpt` (`sculpt.ts`), which merges simple shapes and nudges every corner so nothing is quite straight.
- The ship (`ship.ts`) is half container ship, half Docker's whale, and made the way the containers are: ribbed steel in a frame. Flat deck, blunt bow, tail for a rudder, funnel for a blowhole, one brass porthole where the eye would be. Karl likes it as it is. The leaping whale is the same kind of ship. Never make either a living whale.
- Karl (`art/karl.py`) was picked by Karl from pages of choices, so leave the look alone: an oval face, smiling eyes (one arc each, so they never blink), hair parted in the middle, round wire glasses, headphones resting on the collar, an open blue work jacket over a white T-shirt, wide cuffed khakis, and big high-tops. Tall, with a short torso and long legs (`LEGS`, `TORSO`). Never whites, irises, or full lips.
- Karl's head is measured from the middle (`a = |x|`), so both halves are exactly the same; keep it so, and don't put it through `fuse`, which spoils that. What keeps the face from looking flat is its structure (`relief`: brow, sockets, cheekbones, nose, lips, chin) and the shade painted on its planes (`PLANES`), cut to a hard edge. The light itself never cuts across the face (`calm`), and `CLEAR_FACE` in `paint.ts` keeps its own shadows off it. Judge it from the front, at three quarters, and from the side. Parts that belong together share an `ink` number, so no line is drawn between them. The photo `public/Karl.png` is not in the room.
- While saying hello Karl stands at three quarters to the camera (`HELLO` in `engine.ts`), with the waving arm in front.
- Things are done from wherever Karl is within `REACH` of them (`layout.ts`): Karl only turns, and never shuffles to one exact spot. From farther off Karl walks up and stops short. Only the ways out (`WAYS`) and the seats lead to a set place. What Karl puts a hand on (`TOUCHES`: the lamp, and the lantern from one knee) is stepped up to from whichever side is closest. Keep it so for anything new.
- Karl sits down to the computer, the log, and coffee chat (`SITS` in `layout.ts`). `sitting.ts` does it in order: walk to the seat, take hold, bring it along, let it slide under, sit, move in; and back out on any key, tap, or other errand. The seat stays where Karl left it (`seatSpots`, which is also what cannot be walked through). Asking for the same thing again on the way skips to the end. At each seat the hands have something to do: typing, writing, a sip of coffee. `Chair`, `Stool`, and `Cup` are objects of their own in `art/room.py`, modeled round their own middle; the chair's back is low so Karl is seen over it.
- The chair is pulled by its back; the stool is dragged along the floor, never lifted: Karl bends down, takes the rim with both hands, and walks backward past `via`, clear of the table, then slides it round behind. The cup is held in the left hand, the one the camera sees, in a fist round its handle, and the rim on the lips (`lips` in `karl.ts`). `GRIP` in `sitting.ts` must agree with `mug` in `art/room.py` on where the handle is, and the handle has to stay large enough for four fingers. A `Hand` with `along` and `faces` sets which way the hand points and its palm faces; use it for anything that is gripped, and look at the grip from the real camera.
- Sitting, crouching, and kneeling are worked out in `karl.ts` from where the hips and the feet are, so the feet stay flat. An arm is only 0.45 long: before a hand is to hold something, check that the wrist gets there, or it floats. `reach` in `rig.ts` puts a hand on any point in the world; use it rather than angles for anything Karl touches.
- The computer on the desk is modeled in `art/room.py`, but what it shows is a still of the harbor put on in `room.ts`; `SCREEN` in `layout.ts` and `art/room.py` must agree on where the glass is. Karl sits down to it, then `dive` in `engine.ts` takes the camera into the glass until the still covers the view exactly as `background-size: cover` does, and the page goes to `/3d`. Coming back it runs the other way.
- No hover effects, except on the computer, which leads out of the world, and no lettering in the world: names are on the tags, which turn blue when Karl is next to them. What lies over the world is white card with a dark edge and a slate side; Bungee for names and titles, Patrick Hand SC for speech and tags, Patrick Hand for text.
- A section opens as the very thing Karl walked up to, held up close: the chart unrolls (`chart.tsx`, with the stats as islands on the way to the cross), the bookshelf has a small container per project (`shelf.tsx`), the notebook's cover turns over and its pages are leafed through, never scrolled (`notebook.tsx`, the only handwriting on the pier), and the coffee chat is the round table with its two mugs (`cafe-table.tsx`). Only the four sections on the ship are steel containers with doors (`crate.tsx`), each in the paint of its own. Never give a thing the material of another. They copy the shapes and colors in `art/room.py` and `BOXES`, so change them together. All of it is flat paint, dark edges, and hard shadows: no blur, no gradients, and no photo of Karl in About me.
- A new section needs an entry in `SPOTS` and `PLACES`, a body in `BODIES` that opens as what it is, and its name in `PIER` in `scripts/pages.mjs`. Its address is its id, unless it has a `path`: the notebook is at `/notebook`, since the whole log is at `/log`.
- With reduced motion Karl is simply there, the camera cuts, and no whale leaps. Without WebGL the menu stays open over a still. The stills are `public/pier/day.webp` and `night.webp`, taken of the first view; retake them if it changes.
- `art/logbook.py` paints the desk under the captain's log in Blender (`log-day.webp` and `log-night.webp`, which go to `public/log/desk-day.webp` and `desk-night.webp`), with `art/kit.py`.
- `/pier` and `/desk`, its first addresses, are forwarded in `src/moved.ts`, and so are `/2d` and `/classic`, where a 2D version used to be.

## Dependencies

- Runtime: React 19 and React DOM 19
- 3D: Three.js (only in `3d/` and `pier/`)
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. Each site's `index.css` imports Tailwind with `@import 'tailwindcss' source('.');`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in that site's `index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

Each site's `main.tsx` imports its own `index.css`, so global font wiring belongs there. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.
