# CrossroadsWWII

A browser-first, real-time WWII miniature battlefield simulation. Command formations; simulate individuals.

## W1c — formation movement proving ground
A deliberately small, playable movement lab: 96 persistent individuals in 12 squads on a fictional 1 km square test field. Select a friendly squad, click/tap the map to assign a destination, pause or change simulation speed, reset to the same seed. The flat map is a diagnostic renderer, not the final miniature art direction.

Requires Node 22+ for tests. No runtime dependencies or build step yet.
- `npm test` — deterministic simulation and contract tests.
- `npm run dev` — local static server, open http://localhost:8080.
- `npm run bench` — headless workload measurements (not browser FPS).

See [design](docs/design.md), [architecture](docs/architecture.md), [inheritance audit](docs/inheritance.md), and [roadmap](docs/roadmap.md).

Static rectangular obstacles, clearance-aware routing, bounded heading changes, and compact passage fallback are now implemented. Soft inter-squad passing is implemented; guaranteed body separation and complex bottleneck handling are not. No combat, enemy decision-making, historical scenario fidelity, 3D renderer or campaign yet. See [W1 movement contract](docs/w1-movement.md). The first task is proving reliable world state and formation movement.
