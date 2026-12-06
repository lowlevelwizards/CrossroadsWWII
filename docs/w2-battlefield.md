# W2 — First living battlefield
Base W1d 0da3c14. Keep W0/W1 fixtures and regression semantics intact. First fictional rural district, not historical reconstruction.
## W2a
Adapt Crossroads data/terrain.js and terrain-semantics.js separation of speed/access, cover and LOS; do not import tabletop dice or inch values. Rectangle terrain types open, road, field, woodland, orchard, structure, water, wall. Typed passable terrain changes physical speed; anchor follows slowest local member factor. Solid geometry remains the navigation authority. Woodland attenuates sight by exact segment length; structures and walls block; water blocks movement but not sight. Cover is metadata pending combat. Route search still optimizes geometry, not travel time. Roads do not override overlapping slow patches. W1 legacy untyped rectangles remain solid. Visual patches consume semantic kind. No procedural settlement or polygon terrain yet.
## Next
W2b: simulation-owned observer knowledge and redacted player projection. W2c/d: abstract combat and morale with persistent personnel outcomes. W2e/f: objectives and autonomous opposition, battle completion and playtest.
