// CprLeafHelpers — shared lookups + actions for the CPR Coach LEAF scenarios.
// Drives the Lens only through the real UIKit/IK interactables (PrimaryButton,
// ResetButton, PadButton); reads state through CprCoachMain's public test getters.
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {findSceneObjectByName, nextFrame, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {CprCoachMain} from "../CprCoachMain"
import {CprCoachCompressionHudUI} from "../CprCoachCompressionHudUI"
import {CprCoachStepCardUI} from "../CprCoachStepCardUI"
import {CprCoachAudioController} from "../CprCoachAudioController"

export const FEEDBACKS = ["on beat", "faster", "slower"]

export function getMain(): CprCoachMain {
  const so = findSceneObjectByName("CprStage")
  if (!so) throw new Error("CprStage not found")
  const c = so.getComponent(CprCoachMain.getTypeName()) as CprCoachMain
  if (!c) throw new Error("CprCoachMain not on CprStage")
  return c
}

export function getHud(): CprCoachCompressionHudUI {
  return findSceneObjectByName("CompressionHudRoot").getComponent(
    CprCoachCompressionHudUI.getTypeName(),
  ) as CprCoachCompressionHudUI
}

export function getCard(): CprCoachStepCardUI {
  return findSceneObjectByName("StepCardRoot").getComponent(
    CprCoachStepCardUI.getTypeName(),
  ) as CprCoachStepCardUI
}

export function getAudio(): CprCoachAudioController {
  return findSceneObjectByName("AudioRoot").getComponent(
    CprCoachAudioController.getTypeName(),
  ) as CprCoachAudioController
}

/** True when the object and every ancestor is enabled. */
export function isVisibleInHierarchy(so: SceneObject): boolean {
  let cur: SceneObject | null = so
  while (cur) {
    if (!cur.enabled) return false
    cur = cur.getParent()
  }
  return true
}

export class CprLeafInteractor extends DefaultLeafInteractor {
  async tap(name: string, settleMs: number = 250): Promise<void> {
    const it = findInteractablesByName(name, undefined, true)[0]
    if (!it) throw new Error(`Interactable "${name}" not found or not enabled`)
    await this.trigger(it)
    if (settleMs > 0) await sleep(settleMs)
    else await nextFrame()
  }

  /** Fresh lens (LEAF resets it) -> Start -> "I've called for help" -> compressions. */
  async goToCompressions(): Promise<void> {
    const main = getMain()
    if (main.getStep() !== "start") await this.tap("ResetButton")
    await this.tap("PrimaryButton")
    await this.tap("PrimaryButton")
    if (main.getStep() !== "compressions") {
      throw new Error("Expected compressions step, got " + main.getStep())
    }
  }

  /**
   * Tap a button whose press hides/disables that same button (the 30th compression hides the
   * chest pad). LEAF's trigger() then never sees its trigger-end and would wait forever, so wait
   * for whichever comes first: the trigger finishing, or timeoutMs.
   */
  async tapThatHides(name: string, timeoutMs: number = 1500): Promise<void> {
    const it = findInteractablesByName(name, undefined, true)[0]
    if (!it) throw new Error(`Interactable "${name}" not found or not enabled`)
    await Promise.race([this.trigger(it), sleep(timeoutMs)])
    await sleep(200)
  }

  /** Pinch the chest pad `times` times; the 30th of a set uses tapThatHides. */
  async pinchPad(times: number, gapMs: number = 60): Promise<void> {
    const main = getMain()
    for (let i = 0; i < times; i++) {
      if (main.getCompressionCount() === 29) await this.tapThatHides("PadButton")
      else await this.tap("PadButton", gapMs)
    }
  }
}

export async function waitForLens(): Promise<void> {
  // UI modules build their UIKit content in OnStartEvent; give IK time to register them.
  await sleep(1500)
}
