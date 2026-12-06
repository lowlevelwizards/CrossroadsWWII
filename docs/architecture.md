# Architecture contracts
- Coordinates: ground x/z meters, y reserved for elevation; seconds for time. Rendering scale is never physical scale.
- Authored data -> validate/compile -> session-owned world -> fixed-step simulation -> read-only presentation. Input emits commands, not actor mutations. No DOM inside simulation.
- Every individual has stable ID, side and squad membership. Squads own intent. No duplicate authoritative position store.
- Commands apply at tick boundaries, ordered by arrival; accepted commands are logged with tick and destination. Seed + commands enable deterministic reconstruction in the current version. No promise of cross-version replay compatibility.
- Fixed 20 Hz initial tick; bounded per-frame catch-up and explicit dropped wall-time metric. Pause does not accrue debt. Speed is external to world rules.
- Spatial index is derived, rebuilt from authoritative positions; exact radius check after broadphase. W0 uses it for selection and benchmark queries, not collision.
- No simulated outcomes may depend on rendering, frame rate or camera. Performance budgets must be measured before changing simulation semantics.
- Keep modules small, dependencies directed, tests behavior-based; one CI workflow. Batch changes on feature branches. Verify production served version when deployment is later configured.
- Future: terrain navigation, perception, knowledge, events/checkpoints, campaign settlement and presentation adapters with distinct ownership. No speculative abstraction framework until multiple concrete consumers exist.
