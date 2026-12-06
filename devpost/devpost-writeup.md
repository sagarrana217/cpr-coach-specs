# Lifeguard CPR Coach - SPECS Lens for Poolside CPR Practice

**Tagline:** Practice CPR on a life-size mannequin by the pool: the beat, hand target and next step sit on the body, so your hands stay on the chest and your eyes on the patient.

## Inspiration
CPR is a skill most people learn once and then forget. The part that slips first is the rhythm, and when you practice, your hands are busy and your eyes need to be on the chest, not on a phone propped up somewhere. That seemed like a good fit for glasses.

## What it does
CPR Coach is a practice Lens for SPECS, set poolside: a life-size training mannequin lies on a mat on a tiled pool deck in front of you, as if a swimmer has just been pulled from the water, with the pool edge behind it and a lifebuoy by its feet.

- A small step card stands next to the mannequin's head and shows one step at a time: start, check for a response and call for help, compressions, two breaths, and so on.
- During compressions, a green target sits on the lower half of the breastbone, where your hands go. A ring around it pulses at 110 beats a minute with a soft click.
- A count (1 to 30) floats just above the chest. After each compression the Lens says "on beat", "faster" or "slower".
- At 30 the beat stops, a chime plays, and the card says "Give 2 breaths" with one big "Breaths done" button. Then the next set starts.
- A two-minute timer prompts you to swap with a helper.

It uses the common adult guideline numbers (100 to 120 compressions a minute, 30 compressions to 2 breaths). It's a practice aid, not medical advice.

## Why glasses
It draws in the world and leaves your body free. During CPR both hands are locked on the chest. The rhythm, the hand position and the next step all live on the body, at real size, right where you're already looking. Nothing floats at eye level, and the only buttons are on one small card by the head.

## How we built it
- Planned with the Devpost Learn skill pack (`plan-lens`), which produced `devpost/design-brief.md`: the one spatial moment, where each element sits and at what size, what shows when, and five done criteria that can be checked in the preview.
- Built in Lens Studio 5.25 from the SPECS Base Template by Snap's CLAD agents in Claude Code, working through the Lens Studio MCP, with InteractionKit and UIKit for all interaction.
- CLAD planned the build, generated the meshes (mannequin, mat, hand target, beat ring, pad outline, and later a code-built pool deck, pool edge with water, and lifebuoy) and the sounds (beat click, chime, button click) locally, and wrote eight TypeScript scripts: a main flow, a beat controller, audio, shared state, and three UIKit UI modules (the step card, the count above the chest, and the chest pad). It wired the scene through the Lens Studio MCP and checked its work with preview captures and simulated pinches.
- Along the way it caught and fixed real bugs: a startup crash in the step card, a chest pad that rendered as an opaque white card and hid the target, and an on-beat glow that wasn't connected to the visible mesh.
- LEAF scenarios were written for all five done criteria and run in the preview. All five pass (the beat measured 109.9 a minute). The 2-minute swap prompt was checked by hand.

## Stand-ins for the preview
The preview can't sense real hands pushing on a real mannequin, so one pinch on the chest pad counts as one compression. The timing feedback is real: each pinch is compared against the beat. On glasses, the next step would be using hand tracking to count compressions directly.

## Challenges
- Getting the toolchain running on Windows took longer than the Lens itself: Lens Studio, the Claude Code CLI, the CLAD plugin and the Lens Studio MCP all have to be up, in the right folder, in the right order.
- The preview can't feel a real push, so the design had to make the stand-in (one pinch per compression) obvious while keeping the timing feedback real.
- SPECS has a narrow field of view and the user is looking down at a chest on the floor. Keeping the count, the target and the step card all in view at once, without anything floating at eye level, took a few rounds of placement.
- A few bugs only showed up in the preview, like the chest pad rendering as an opaque card that hid the hand target.

## What we learned
- Putting information on the thing it's about (the target on the breastbone) works better than a floating panel.
- Showing things only when they're needed: the target and count hide during the breaths step, and the chime points you to the card.
- Designing for the narrow field of view and a downward gaze.

## What's next
- Count compressions from real hand movement on the device.
- Depth and recoil feedback with a sensor-equipped mannequin.
- Child and infant versions, and AED steps.

## Built with
Lens Studio, SPECS, CLAD, Lens Studio MCP, InteractionKit, UIKit, LEAF, TypeScript, Claude Code, Devpost Learn skill pack.

## Links
- Repo: https://github.com/sagarrana217/cpr-coach-specs
- Video: https://youtu.be/ofF1dehRw-k
