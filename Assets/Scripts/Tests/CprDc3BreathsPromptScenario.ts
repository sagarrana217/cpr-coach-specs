// DC3: on the 30th compression the beat stops, the target hides, a chime plays and
// the step card says "Give 2 breaths" with a "Breaths done" button.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CprLeafInteractor, getAudio, getCard, getMain, isVisibleInHierarchy, waitForLens} from "./CprLeafHelpers"

@component
export class CprDc3BreathsPromptScenario extends Scenario {
  async run(): Promise<void> {
    await waitForLens()
    const ui = new CprLeafInteractor()
    const main = getMain()
    const card = getCard()
    const audio = getAudio()
    const target = findSceneObjectByName("HandTarget")
    await ui.goToCompressions()

    await ui.pinchPad(29)
    expect(main.getCompressionCount()).toBe(29)
    expect(main.getStep()).toBe("compressions")
    expect(main.isBeatRunning()).toBe(true)
    const chimes0 = audio.getChimePlayCount()

    await ui.tapThatHides("PadButton") // 30th: hides the pad mid-press
    expect(main.getStep()).toBe("breaths")
    expect(main.isBeatRunning()).toBe(false)
    expect(isVisibleInHierarchy(target)).toBe(false)
    expect(audio.getChimePlayCount()).toBe(chimes0 + 1)
    expect(card.getTitle()).toBe("Give 2 breaths")
    expect(card.getPrimaryLabel()).toBe("Breaths done")
    expect(isVisibleInHierarchy(findSceneObjectByName("StepCardRoot"))).toBe(true)
    expect(isVisibleInHierarchy(findSceneObjectByName("PrimaryButton"))).toBe(true)

    // Beat really stopped: no new beats or clicks over a second.
    const b0 = main.getBeatCount()
    const c0 = audio.getBeatPlayCount()
    await sleep(1200)
    expect(main.getBeatCount()).toBe(b0)
    expect(audio.getBeatPlayCount()).toBe(c0)
  }
}
