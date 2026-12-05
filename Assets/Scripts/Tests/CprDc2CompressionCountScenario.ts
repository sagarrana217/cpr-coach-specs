// DC2: each pinch on the chest pad adds one to the count above the chest and
// shows "on beat", "faster" or "slower".
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CprLeafInteractor, FEEDBACKS, getHud, getMain, waitForLens} from "./CprLeafHelpers"

@component
export class CprDc2CompressionCountScenario extends Scenario {
  async run(): Promise<void> {
    await waitForLens()
    const ui = new CprLeafInteractor()
    const main = getMain()
    const hud = getHud()
    await ui.goToCompressions()

    // Each pinch: +1 on the count, HUD text "<n> / 30", one of the three feedback words.
    for (let i = 0; i < 3; i++) {
      const before = main.getCompressionCount()
      await ui.tap("PadButton", 150)
      const after = main.getCompressionCount()
      expect(after).toBe(before + 1)
      expect(hud.getCountText()).toBe(after + " / 30")
      const fb = hud.getFeedbackText()
      print("[CPR-LEAF] pinch " + after + " feedback=" + fb)
      expect(FEEDBACKS.indexOf(fb) >= 0).toBe(true)
      expect(fb).toBe(main.getLastFeedback())
    }

    // Rapid compressions (much faster than 110/min) -> "slower". A LEAF trigger takes ~0.5 s,
    // about one beat, so two pad triggers can't be fast enough; fire two compressions in the
    // same frame through Main.pressChestPad(), the handler the pad's onPress calls.
    main.pressChestPad()
    main.pressChestPad()
    await sleep(100)
    print("[CPR-LEAF] rapid feedback=" + hud.getFeedbackText())
    expect(hud.getFeedbackText()).toBe("slower")

    // Slow pinches (1.5 s apart) -> "faster".
    await sleep(1500)
    await ui.tap("PadButton", 100)
    print("[CPR-LEAF] slow feedback=" + hud.getFeedbackText())
    expect(hud.getFeedbackText()).toBe("faster")

    // Paced at the beat interval (60/110 s) -> mostly "on beat".
    const interval = 60 / 110
    let onBeat = 0
    let next = getTime() + interval
    for (let i = 0; i < 4; i++) {
      const wait = Math.max(0, next - getTime())
      if (wait > 0.005) await sleep(wait * 1000)
      await ui.tap("PadButton", 0)
      next += interval
      if (i > 0 && hud.getFeedbackText() === "on beat") onBeat++
    }
    print("[CPR-LEAF] paced on-beat " + onBeat + "/3")
    expect(onBeat >= 2).toBe(true)
  }
}
