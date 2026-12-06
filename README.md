# CrossroadsWWII

A browser-first, real-time WWII miniature battlefield simulation. Command formations; simulate individuals.

## W4 visual foundation — rural battlefield
A deliberately small, playable movement lab: 96 persistent individuals in 12 squads on a fictional 1 km square test field. Select a friendly company, platoon or squad, click/tap the map to assign a destination, pause or change simulation speed, reset to the same seed. Switch between top-down map and native WebGL2 miniature view (software fallback). Drag to pan, zoom with controls or wheel, and focus on the selected squad. The 3D spike uses depth-tested instanced primitive geometry; heroic silhouette primitives and sampled locomotion/posture; deterministic terrain detailing and separated static/dynamic GPU batches; not final artwork.

Requires Node 22+ for tests. No runtime dependencies or build step yet.
- `npm test` — deterministic simulation and contract tests.
- `npm run dev` — local static server, open http://localhost:8080.
- `npm run bench` — headless workload measurements (not browser FPS).
- `npm run audit:movement` — multi-squad arrival and obstacle course.
- `npm run audit:battle` — complete encounter outcome and CPU-cost audit.

See [design](docs/design.md), [architecture](docs/architecture.md), [inheritance audit](docs/inheritance.md), and [roadmap](docs/roadmap.md).

Static rectangular obstacles, clearance-aware routing, bounded heading changes, and compact passage fallback are now implemented. Soft inter-squad passing is implemented; guaranteed body separation and complex bottleneck handling are not. Typed terrain adds slow movement, cover metadata and optical attenuation. Side-specific sampled perception and remembered contacts conceal unobserved enemy positions and orders. Abstract simultaneous squad engagements, pressure, morale, casualties and leadership succession are implemented. Three capture objectives, autonomous red formations and final victory/defeat are implemented. No historical scenario fidelity, final 3D artwork or campaign yet. Company/platoon commands, cohesion, fatigue and regroup are available. See [W1 movement contract](docs/w1-movement.md). The first task is proving reliable world state and formation movement.

Browser verification (development-only): `npm install --no-save --package-lock=false playwright@1.56.1`, `npx playwright install chromium`, then `node scripts/browser-smoke.mjs`. CI publishes desktop and compact-viewport screenshots when available. Browser tests use software WebGL, not mobile device performance evidence.

Use **New field** to start a deterministic generated rural district with the next seed; Reset replays the current field. The original rural encounter remains the default reference fixture.

`npm run bench:battle` measures a concentrated 256/1,024-individual full simulation workload with movement, perception, combat and human behavior. No rendering; compare mean and p95, not just mean. CI also checks public Pages file bytes against current main on PRs as a non-blocking release-preflight report.

Generated districts now include low metric hills affecting travel speed, optical visibility, 3D ground mesh and ground picking; original regression encounter remains flat.

Zoom-dependent friendly squad/platoon symbols, observed-contact clusters, selection and pressure cues share the same map hit-testing rules. Close 3D uses warm shading and cosmetic contact marks.

Large populations (256+ individuals) use a deterministic four-phase observation schedule at the same per-observer cadence; the benchmark compares both observation modes.

**Transport lab** is a separate non-combat prototype: select a vehicle and map destination, or select nearby infantry and use Board nearest / Disembark. Stable passenger and crew identities, capacity, terrain footprint and bounded motion are implemented; infantry encounter remains the default. See [W5 transport contract](docs/w5-units.md).

W5 logistics adds normalized vehicle readiness, crew availability, finite depot resources and explicit service commands in a separate non-combat scenario.

**Logistics lab**: select a vehicle, move into a friendly service area, stop and use Service vehicle. Finite stock and vehicle readiness are shown. This is normalized game-resource accounting, not historical engineering.

Supply cargo can be loaded at one depot and delivered to another. Cargo and depot stock are conserved by the transfer commands; vehicle travel consumes its separate energy store.
