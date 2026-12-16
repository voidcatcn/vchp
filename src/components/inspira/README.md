# Inspira UI components

The components in this directory are installed from the official Inspira UI registry:

- https://inspira-ui.com/r/aurora-background.json
- https://inspira-ui.com/r/card-spotlight.json
- https://inspira-ui.com/r/shimmer-button.json
- https://inspira-ui.com/r/border-beam.json
- https://inspira-ui.com/r/meteors.json
- https://inspira-ui.com/r/fluid-cursor.json
- https://inspira-ui.com/r/bg-silk.json
- https://inspira-ui.com/docs/r/shader-toy.json

Source repository: https://github.com/unovue/inspira-ui

Dependencies:

- `ogl` (used by `ShaderToy` / `SilkBackground`)

Local changes are limited to VoidCat palette tokens, semantic wrappers, explicit
`ShaderToy` imports (Nuxt auto-import does not apply here), WebGL-failure fallback and
optional frame-rate / pixel-ratio props for performance tuning.