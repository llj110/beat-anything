# Studio Skill: Spatial 3D WebGL Direction (Three.js)

- Import bundled Three.js cleanly with subpath-safe relative path: `import * as THREE from '../../../vendor/three.module.js';` (never external CDNs).
- Drive 3D perspective camera FOV, banking roll, and dynamic point-lights directly from `sdk.tick(dt)` audio bands (`sub`, `mid`, `high`, `beatPulse`, `dropPulse`).
- Ensure headless SwiftShader/WebGL compatibility: guard `WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true })` and cap `devicePixelRatio` at 2.
- Keep 3-accent palette discipline against deep backgrounds so 3D silhouettes stay immediately readable in `shot-notext.png`.
- Use distinct 3D geometry per threat archetype (prisms, rings, lances, hold rails) with glowing contact planes for crisp spatial timing.
