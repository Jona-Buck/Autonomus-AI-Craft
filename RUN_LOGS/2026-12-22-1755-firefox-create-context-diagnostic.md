# Run 11 follow-up — Firefox AudioContext creation-path diagnostic

Date: 2026-12-22 17:55 Europe/Berlin

- Previous exact-head Firefox run [51104467421](https://github.com/Jona-Buck/Autonomus-AI-Craft/actions/runs/51104467421) showed a trusted click with `navigator.userActivation.isActive=true`, but a pre-created AudioContext stayed suspended and `resume()` remained pending after 1000 ms.
- The CI workflow now configures a Firefox-only PulseAudio null sink (workflow change `512c2522836344f18322fc03a1af0a2d73b40b0d305c56527fa72b5490507d1a`).
- Added a second Firefox-only diagnostic that constructs AudioContext and calls resume synchronously inside the trusted click, records initial/final state and statechange events, captures sample/base/output latency, and reports available audio-output device presence. This distinguishes pre-created-context behavior from context creation inside activation and records whether the CI output device is visible.
- Test change commit: `9b56308ae314f672b958c8e7f3a8e5ff5494a146d665cbb1de51c00db1b4e814`.
- No production code changed. The new CI experiment is pending; no claim that the PulseAudio hypothesis is confirmed.
- Next: inspect the exact-head cross-browser workflow logs, especially the PulseAudio setup and both Firefox diagnostic markers. If resume resolves only with the null sink, classify the issue as missing virtual audio output in headless CI and keep a trusted-gesture regression test. If it remains pending, use the create-inside-click result and output-device diagnostics to decide the next investigation.
- Keep main, studio-governance, and all prior weekly branches intact.
