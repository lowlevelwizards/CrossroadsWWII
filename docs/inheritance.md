# Inheritance audit — W0
Source review: default branch trees, architectural documents and representative implementation excerpts, not exhaustive line-by-line review or runtime testing.

## Crossroads
[Repository](https://github.com/lowlevelwizards/Crossroads), tree ac4156a6eb1bd5ef9441b08a955294a3f7bda75f (343 entries).
- src/scenario-runtime/scenario-compiler.js and src/scenario/scenario-schema.js: normalized authored scenario and runtime compilation, with migrations and objective registry. Adapt the contract; do not carry turn counts or activation assumptions.
- src/generation/seeded-random.js: channel/coordinate-keyed hash; adapt with half-open [0,1) output (old divisor 4294967295 can yield 1, violating integer maxExclusive).
- src/rules/terrain-semantics.js: separate geometry, movement, cover and LOS; convert to metric data and validate independently from visuals.
- src/diorama/formation-layout.js: deterministic model slots and coherence; new positions must be simulation-owned rather than presentation-derived.
- src/diorama/scale-spec.js: separate physical footprints and miniature proportions; abandon tabletop inches.
- src/rules/combat-runtime.js: dependency injection is valuable but activation transaction, dice and turn-based callbacks are incompatible with real time.
- docs/ARCHITECTURE.md: shared viewport/coordinates and editor document vs transient UI boundaries; retain principles. Avoid classic window globals and parallel versioned battle clients.
- data/formations.js, data/faction-kits.js and data/scenarios.js identified as future historical content candidates; not yet validated in detail or imported.

## Fieldwork3D
[Repository](https://github.com/lowlevelwizards/Fieldwork3D), tree 752e4c391d9bb7f86c749e8270895abc56d204c2 (5,141 entries).
- src/breach-fixed-clock.ts: bounded fixed steps, overload slows rather than unbounded catchup. New W0 uses 20 Hz as a provisional measured design choice, not inherited 60 Hz.
- src/breach-spatial-index.ts: conservative site-scoped broadphase with exact narrowphase; new metric uniform grid for moving entities, not the old 80-unit geometry index.
- docs/release-a-current-architecture-ownership.md: simulation owns time, physics and knowledge; renderer never advances them. One session-scoped world and lifecycle.
- docs/roadmap2-stage3-visibility-contracts.md: physical optics, live perception, remembered knowledge, presentation and historical evidence are separate.
- docs/performance-p3-codebase-audit-20261119.md: measure cold start, live CPU, frame timing and renderer independently; software renderer timing is not mobile GPU evidence.
- docs/spatial-design-sd9.md: generation validates actual footprint, access, circulation, ownership and deterministic output; useful for future settlements, not imported yet.
- docs/hybrid-animation-ha23-waist-anchor.md: one pose authority, planted support, no competing clocks; simpler rigs and lower cadence for mass soldiers.
- docs/gameplay-step6-personnel-scope.md: stable IDs, verified outcomes, once-only settlement, no fabricated history or silent replacement.

## Decisions
No source files copied wholesale. Preserve algorithms and invariants through new small ES modules; document provenance before selectively porting code. Do not import thousands of stage-specific tests/workflows, legacy labs, global adapters, full operator kit systems or replay cinematics. Review historical assets and license/provenance before reuse. Old repositories remain unchanged.
