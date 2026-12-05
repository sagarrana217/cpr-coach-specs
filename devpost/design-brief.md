---
status: approved
---

# Design brief: CPR Coach

<!-- Filled in by plan-lens. Values the learner didn't choose explicitly are marked (default). -->

## The one spatial moment
I'm kneeling next to a CPR training mannequin on the floor with my hands on its chest. A glowing target sits on the lower half of the breastbone, right under my hands, and a ring around it pulses at 110 beats a minute with a soft click, so I push in time without looking anywhere else. A small count (1 to 30) floats just above the chest. At 30 the beat stops and a "Give 2 breaths" card appears next to the head.

## Why it belongs on glasses
- Uses: draws in the world, leaves your body free.
- Why it's better than the phone or laptop version: during CPR both hands are locked on the chest and your eyes need to stay on the patient. A phone metronome app has to be propped up somewhere and you have to look away to read it. Here the rhythm, the hand position and the next step sit on the body itself, at real size, where your hands already are.

## Product or overlay
- Type: product (a trainer) used with a mannequin. The mannequin is the real thing it sits on.
- What the real version would sense: the mannequin's position on the floor, and each compression from the movement of your hands.
- Stand-in for the preview: a virtual life-size mannequin on a mat on the floor. One pinch on the big chest pad counts as one compression. The Lens compares each pinch to the beat and says "on beat", "faster" or "slower". This keeps the stand-in obvious and lets the timing feedback work for real.

## Where things live
- Where the user is looking during the main task: down at the mannequin's chest, about 60 to 80 cm in front of and below their eyes.
- Mannequin + mat: lying on the floor about 70 cm in front of the user at start, head to the user's left, life size (about 1.7 m long, chest about 30 cm wide) (default).
- Hand target + beat ring: flat on the lower half of the breastbone. Target about 8 cm across; ring grows from 10 to 16 cm and back on every beat (default). Light green, glows brighter on the beat.
- Chest pad (the stand-in input): an invisible-ish 22 x 18 cm pinch target over the chest, with a faint outline (default).
- Compression count: large light text "12 / 30", about 12 cm above the chest, tilted to face the user (default).
- Cycle timer: small text "1:24" next to the count, counting the 2-minute rescuer cycle (default).
- Setting (learner's choice): poolside, as if a swimmer has just been pulled out of the water. A tiled pool deck under the mat, the pool edge with a strip of water about 1.5 m beyond the mannequin on the side away from the user, and a red-and-white lifebuoy on the deck past its feet. Kept low on the floor and away from the chest so it doesn't compete with the target; light colours so it reads on the additive display.
- Step card: a small panel about 25 cm wide, standing next to the mannequin's head (on the user's left), showing the current step and one big button (default).
- Start / Reset: one big button on the step card. Nothing else floats in the air.

## Hands and input
- Start, "I've called for help", "Breaths done", "Reset": big pinch buttons on the step card next to the head.
- Compressions: pinch the chest pad in time with the beat (stand-in for pushing).
- Targets are big and highlight when aimed at.
- Voice: none.

## When things show
- Step card: always visible but small, next to the head. Shows one step at a time: Start, then "Check response and call emergency services", then compressions, then "Give 2 breaths", then back to compressions.
- Hand target, beat ring and count: show only during compressions; hide during the breaths step.
- Timing feedback: flashes "on beat", "faster" or "slower" for about half a second under the count after each compression, then fades.
- "Swap with a helper" prompt: when the 2-minute timer finishes, a chime plays and the step card shows "Swap rescuers now" (default). The next cycle starts when the user presses Continue.
- If something needs attention out of view: a chime plays when the breaths card or swap prompt appears, since the user is looking at the chest, not the head.

## Done criteria
Each one can be checked in Lens Studio's preview.
1. Pressing Start, then "I've called for help", shows the green hand target on the mannequin's chest and starts the ring pulsing with a click at 110 beats a minute.
2. Each pinch on the chest pad adds one to the count above the chest and shows "on beat", "faster" or "slower".
3. On the 30th compression the beat stops, the target hides, a chime plays, and the step card next to the head says "Give 2 breaths" with a "Breaths done" button.
4. Pressing "Breaths done" resets the count to 0 and restarts the beat for the next set.
5. Reset returns everything to the Start step.

## Out of scope
- Measuring real compression depth or recoil.
- Recognizing a real mannequin or a real person.
- AED steps, rescue breath technique, and child or infant CPR.
- Voice commands.

## Risks and open questions
- The preview can't show real hand pushing; a pinch stands in for each compression. Feel unproven: whether the ring stays readable while your arms move above the chest.
- This is a practice aid for training on a mannequin, not medical guidance. It uses the common adult guideline numbers (100 to 120 compressions a minute, 30 compressions to 2 breaths); the Lens should say so on the Start card.
- Arms-down kneeling posture is realistic for CPR but the user's head will be tilted well down; content is kept low on purpose.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
