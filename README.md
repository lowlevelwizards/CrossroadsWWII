# CrossroadsWWII

A browser-first, real-time WWII miniature battlefield simulation. Command formations; simulate individuals.

## W3a — rural battlefield
A deliberately small, playable movement lab: 96 persistent individuals in 12 squads on a fictional 1 km square test field. Select a friendly company, platoon or squad, click/tap the map to assign a destination, pause or change simulation speed, reset to the same seed. Switch between top-down and oblique miniature diagnostic views. Drag to pan, zoom with controls or wheel, and focus on the selected squad. The software projection is not a production 3D renderer.

Requires Node 22+ for tests. No runtime dependencies or build step yet.
- `npm test` — deterministic simulation and contract tests.
- `npm run dev` — local static server, open http://localhost:8080.
- `npm run bench` — headless workload measurements (not browser FPS).
- `npm run audit:movement` — multi-squad arrival and obstacle course.
- `npm run audit:battle` — complete encounter outcome and CPU-cost audit.

See [design](docs/design.md), [architecture](docs/architecture.md), [inheritance audit](docs/inheritance.md), and [roadmap](docs/roadmap.md).

Static rectangular obstacles, clearance-aware routing, bounded heading changes, and compact passage fallback are now implemented. Soft inter-squad passing is implemented; guaranteed body separation and complex bottleneck handling are not. Typed terrain adds slow movement, cover metadata and optical attenuation. Side-specific sampled perception and remembered contacts conceal unobserved enemy positions and orders. Abstract simultaneous squad engagements, pressure, morale, casualties and leadership succession are implemented. Three capture objectives, autonomous red formations and final victory/defeat are implemented. No historical scenario fidelity,, historical scenario fidelity, production 3D renderer or campaign yet. See [W1 movement contract](docs/w1-movement.md). The first task is proving reliable world state and formation movement.
