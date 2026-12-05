// Reachability (not a done criterion): an IK avatar reaches the step-card buttons and
// the chest pad the way a real user would. A trigger that fails to converge is a real
// placement finding about the Lens, not a test bug.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {createIKInteractor} from "Leaf.lspkg/Interactors/interactor/ik/visualizer/BitmojiAvatar"
import {getMain, waitForLens} from "./CprLeafHelpers"

@component
export class CprReachIKScenario extends Scenario {
  async run(): Promise<void> {
    await waitForLens()
    const ik = createIKInteractor()
    const main = getMain()

    await ik.trigger(findInteractableByName("PrimaryButton"), "left") // Start
    await sleep(500)
    expect(main.getStep()).toBe("call")
    await ik.trigger(findInteractableByName("PrimaryButton"), "left") // called
    await sleep(500)
    expect(main.getStep()).toBe("compressions")

    const pad = findInteractableByName("PadButton")
    print("[CPR-LEAF] pad indirect(right)=" + ik.right.isIndirect(pad))
    await ik.trigger(pad)
    await sleep(400)
    expect(main.getCompressionCount()).toBe(1)
  }
}
