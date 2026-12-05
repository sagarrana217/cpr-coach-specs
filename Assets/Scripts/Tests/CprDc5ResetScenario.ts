// DC5: Reset returns everything to the Start step (from mid-compressions and from breaths).
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName} from "Leaf.lspkg/Utils/common/Utils"
import {CprLeafInteractor, getCard, getHud, getMain, isVisibleInHierarchy, waitForLens} from "./CprLeafHelpers"

@component
export class CprDc5ResetScenario extends Scenario {
  private expectStart(): void {
    const main = getMain()
    const card = getCard()
    expect(main.getStep()).toBe("start")
    expect(main.getCompressionCount()).toBe(0)
    expect(main.isBeatRunning()).toBe(false)
    expect(main.getCycleSecondsRemaining()).toBe(120)
    expect(getHud().getCountText()).toBe("0 / 30")
    expect(card.getTitle()).toBe("CPR Coach - poolside practice")
    expect(card.getPrimaryLabel()).toBe("Start")
    expect(isVisibleInHierarchy(findSceneObjectByName("HandTarget"))).toBe(false)
    expect(isVisibleInHierarchy(findSceneObjectByName("HudHost"))).toBe(false)
  }

  async run(): Promise<void> {
    await waitForLens()
    const ui = new CprLeafInteractor()
    const main = getMain()

    // From mid-compressions.
    await ui.goToCompressions()
    await ui.pinchPad(5)
    expect(main.getCompressionCount()).toBe(5)
    await ui.tap("ResetButton", 300)
    this.expectStart()

    // From the breaths card.
    await ui.goToCompressions()
    await ui.pinchPad(30)
    expect(main.getStep()).toBe("breaths")
    await ui.tap("ResetButton", 300)
    this.expectStart()

    // Start works again after a reset.
    await ui.tap("PrimaryButton")
    expect(main.getStep()).toBe("call")
  }
}
