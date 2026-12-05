// DC4: pressing "Breaths done" resets the count to 0 and restarts the beat.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CprLeafInteractor, getAudio, getHud, getMain, isVisibleInHierarchy, waitForLens} from "./CprLeafHelpers"

@component
export class CprDc4BreathsDoneScenario extends Scenario {
  async run(): Promise<void> {
    await waitForLens()
    const ui = new CprLeafInteractor()
    const main = getMain()
    const hud = getHud()
    const audio = getAudio()
    await ui.goToCompressions()
    await ui.pinchPad(30)
    expect(main.getStep()).toBe("breaths")
    expect(main.isBeatRunning()).toBe(false)

    await ui.tap("PrimaryButton", 300) // Breaths done
    expect(main.getStep()).toBe("compressions")
    expect(main.getCompressionCount()).toBe(0)
    expect(hud.getCountText()).toBe("0 / 30")
    expect(main.isBeatRunning()).toBe(true)
    expect(isVisibleInHierarchy(findSceneObjectByName("HandTarget"))).toBe(true)

    const c0 = audio.getBeatPlayCount()
    await sleep(1500)
    expect(audio.getBeatPlayCount() - c0 >= 2).toBe(true)

    // Next set counts from zero again.
    await ui.tap("PadButton", 150)
    expect(main.getCompressionCount()).toBe(1)
  }
}
