// DC1: Start -> "I've called for help" shows the green hand target on the chest and
// starts the ring pulsing with a click at 110 beats a minute.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, nextFrame, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CprLeafInteractor, getAudio, getCard, getMain, isVisibleInHierarchy, waitForLens} from "./CprLeafHelpers"

@component
export class CprDc1BeatStartsScenario extends Scenario {
  async run(): Promise<void> {
    await waitForLens()
    const ui = new CprLeafInteractor()
    const main = getMain()
    const card = getCard()
    const target = findSceneObjectByName("HandTarget")
    const ring = findSceneObjectByName("BeatRing")

    expect(main.getStep()).toBe("start")
    expect(isVisibleInHierarchy(target)).toBe(false)

    await ui.tap("PrimaryButton") // Start
    expect(main.getStep()).toBe("call")
    expect(card.getPrimaryLabel()).toBe("I've called for help")
    expect(main.isBeatRunning()).toBe(false)

    await ui.tap("PrimaryButton") // I've called for help
    expect(main.getStep()).toBe("compressions")
    expect(isVisibleInHierarchy(target)).toBe(true)
    expect(isVisibleInHierarchy(ring)).toBe(true)
    expect(main.isBeatRunning()).toBe(true)

    // Target sits on the chest (lower sternum at world x=0, z=-70, chest top ~y=-133).
    const p = target.getTransform().getWorldPosition()
    expect(Math.abs(p.x) < 3).toBe(true)
    expect(Math.abs(p.z + 70) < 3).toBe(true)
    expect(Math.abs(p.y + 133.4) < 3).toBe(true)

    // Ring pulses 10 -> 16 cm: sample its scale across > 1 beat.
    let minS = 1e9
    let maxS = -1e9
    const tEnd = getTime() + 0.7
    while (getTime() < tEnd) {
      const s = ring.getTransform().getLocalScale().x
      minS = Math.min(minS, s)
      maxS = Math.max(maxS, s)
      await nextFrame()
    }
    print("[CPR-LEAF] ring scale min=" + minS.toFixed(3) + " max=" + maxS.toFixed(3) + " ratio=" + (maxS / minS).toFixed(2))
    expect(maxS / minS > 1.4).toBe(true)

    // Tempo: beats and clicks over a measured window should match 110 bpm.
    const audio = getAudio()
    const b0 = main.getBeatCount()
    const c0 = audio.getBeatPlayCount()
    const t0 = getTime()
    await sleep(6000)
    const dt = getTime() - t0
    const beats = main.getBeatCount() - b0
    const clicks = audio.getBeatPlayCount() - c0
    const bpm = (beats / dt) * 60
    print("[CPR-LEAF] beats=" + beats + " clicks=" + clicks + " over " + dt.toFixed(2) + "s -> " + bpm.toFixed(1) + " bpm")
    expect(Math.abs(bpm - 110) <= 12).toBe(true)
    expect(clicks).toBe(beats)
    expect(clicks > 0).toBe(true)
  }
}
