# Lifeguard CPR Coach - SPECS Lens for Poolside CPR Practice

A Lens for Snap SPECS glasses that coaches CPR practice on a training mannequin, set poolside as if a swimmer has just been pulled from the water. The hand-position target, a 110 bpm beat and a compression count sit on the mannequin's chest. The next step ("Give 2 breaths", "Swap rescuers") appears on one small card next to its head. Your hands stay on the chest and your eyes stay on the patient.

Built for the Devpost hackathon **Learn AR with SPECS** (Round 2).

> Practice aid for mannequin training only. Not medical advice. It uses common adult guideline numbers (100 to 120 compressions a minute, 30 compressions to 2 breaths).

## How it works in the preview
- A life-size mannequin lies on a mat on a tiled pool deck in front of you, with the pool edge beyond it and a lifebuoy by its feet.
- **Start**, then **I've called for help**, on the step card by the head.
- A green target appears on the lower breastbone and a ring pulses at 110 bpm with a click.
- **Pinch the chest pad** once per compression (the preview stands in for real hand pushing). The count goes up and you get "on beat", "faster" or "slower".
- At 30, the beat stops, a chime plays and the card says **Give 2 breaths**. Press **Breaths done** for the next set.
- A 2-minute timer prompts a rescuer swap. **Reset** returns to the start.

## Requirements
- Windows 11 or macOS 12+
- [Lens Studio 5.25 or later](https://ar.snap.com/download) (built with 5.25.1)
- No SPECS glasses needed. Everything runs in Lens Studio's preview.

## Run it
1. Clone this repo.
2. Open `cpr-coach.esproj` in Lens Studio 5.25+. Let it finish installing packages and compiling TypeScript.
3. In the **Preview** panel, make sure the device is a SPECS device and the input is **Interactive**.
4. Click into the preview. Mouse click = pinch. WASD to move, Q/E down/up, right-drag to look around.
5. Look down at the mannequin and pinch **Start** on the card next to its head.

## Tests
LEAF scenarios for every done criterion in the brief are in `Assets/Scripts/Tests/`. Open the **LEAF** panel in Lens Studio and run them in the preview. All five pass:

| Done criterion | Result |
|---|---|
| 1. Start + "I've called for help" shows the target and starts the beat | Pass (measured 109.9 bpm, one click per beat) |
| 2. Each pinch adds one and shows on beat / faster / slower | Pass |
| 3. 30th pinch: beat stops, target hides, chime, "Give 2 breaths" | Pass |
| 4. "Breaths done" resets the count and restarts the beat | Pass |
| 5. Reset returns to Start | Pass |

Not covered by a test: the "Swap rescuers now" prompt after 2 minutes, which was checked by hand.

## Screenshots
See `devpost/screenshots/`.

## How it was made
1. **Planned** with the Devpost Learn skill pack (`npx skills add challengepost/learn-specs --all -y`, then `plan-lens`). The design brief is in [`devpost/design-brief.md`](devpost/design-brief.md).
2. **Built** with Snap's CLAD plugin (`ls-clad@ls-extensions`) running in Claude Code, connected to Lens Studio through the Lens Studio MCP. CLAD read the brief and created the scene, scripts and assets.
3. **Tested** in Lens Studio's preview with LEAF.

## Project layout
- `cpr-coach.esproj`: the Lens Studio project
- `Assets/`: scene, scripts and generated assets
- `Packages/`: InteractionKit, UIKit and other Lens Studio packages
- `Assets/Scripts/`: TypeScript (main flow, beat, audio, state, three UIKit UI modules) and LEAF tests
- `devpost/`: design brief, Devpost write-up draft, demo video script, screenshots
- `.clad/`: CLAD build plan and step reports

## Pre-existing work
Starts from Lens Studio's SPECS **Base Template** and uses Snap's InteractionKit, UIKit and LEAF packages (plus the Bitmoji 3D package that LEAF's test avatar needs). Everything else was made during the hackathon, including the meshes and sounds, which CLAD generated locally. The mannequin is built from simple shapes.

## License
MIT. See [LICENSE](LICENSE).
