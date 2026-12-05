import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {RoundedRectangle, RoundedRectBlendMode} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"
import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"

/**
 * Passive chest pad: a nearly invisible 22 x 18 cm pinch target lying on the mannequin chest.
 * Each pinch (Button onTriggerDown) reports one compression intent through onPress.
 * Holds no domain state; visibility and interactability are pushed in.
 */
@component
export class CprCoachChestPadUI extends BaseScriptComponent {
  private static readonly PAD_W = 22
  private static readonly PAD_H = 18

  private readonly pressEvent = new Event<void>()
  public readonly onPress: PublicApi<void> = this.pressEvent.publicApi()

  // Buffered state (callable before build).
  private visible = false
  private interactable = true
  private pressCount = 0
  private hovered = false
  private pulsing = false

  private built = false
  private host: SceneObject | null = null
  private outline: RoundedRectangle | null = null
  private button: Button | null = null
  private pulseEvent: DelayedCallbackEvent | null = null

  // Preallocated colors (no per-frame / per-press allocation).
  private readonly restBorder = new vec4(0.95, 0.96, 0.94, 0.35)
  private readonly restFill = new vec4(1, 1, 1, 0)
  private readonly hoverBorder = new vec4(0.7, 0.98, 0.85, 0.9)
  private readonly hoverFill = new vec4(0.7, 0.98, 0.85, 0.12)
  private readonly pulseBorder = new vec4(0.7, 0.98, 0.85, 1)
  private readonly pulseFill = new vec4(0.7, 0.98, 0.85, 0.28)
  private readonly colliderSize = new vec3(CprCoachChestPadUI.PAD_W, CprCoachChestPadUI.PAD_H, 2)
  private readonly colliderCenter = new vec3(0, 0, 0)

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build())
  }

  // ---------------- Public API ----------------

  public setVisible(visible: boolean): void {
    this.visible = !!visible
    if (!this.visible) {
      this.hovered = false
    }
    this.applyVisible()
  }

  public setInteractable(enabled: boolean): void {
    this.interactable = !!enabled
    if (!this.interactable) {
      this.hovered = false
    }
    this.applyInteractable()
  }

  public isVisible(): boolean {
    return this.visible
  }

  public getPressCount(): number {
    return this.pressCount
  }

  // ---------------- Build ----------------

  private build(): void {
    if (this.built) {
      return
    }
    const root = this.getSceneObject()
    if (!root) {
      print("[CprCoachChestPadUI] missing root; abort build")
      return
    }

    const w = CprCoachChestPadUI.PAD_W
    const h = CprCoachChestPadUI.PAD_H

    const host = createChildSceneObjectWithParentLayer("PadHost", root)
    this.host = host
    new CanvasController(host).ensure(new vec2(w, h))

    // 1. Outline FIRST in hierarchy at z 0 (draws behind the button).
    const outlineObj = createChildSceneObjectWithParentLayer("Outline", host)
    outlineObj.getTransform().setLocalPosition(new vec3(0, 0, 0))
    const outline = outlineObj.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    if (!outline) {
      print("[CprCoachChestPadUI] failed to create outline; abort build")
      return
    }
    outline.size = new vec2(w, h)
    outline.cornerRadius = 2
    outline.gradient = false
    // Default blend mode is Disabled (opaque): the transparent fill rendered as a solid white card.
    outline.blendMode = RoundedRectBlendMode.Normal
    outline.backgroundColor = this.restFill
    outline.border = true
    outline.borderSize = 0.25
    outline.borderColor = this.restBorder
    this.outline = outline

    // 2. Ghost button at +0.1 z: provides Interactable + collider for hand/ray/LEAF/mouse.
    const buttonObj = createChildSceneObjectWithParentLayer("PadButton", host)
    buttonObj.getTransform().setLocalPosition(new vec3(0, 0, 0.1))
    const button = buttonObj.createComponent(Button.getTypeName()) as Button
    if (!button) {
      print("[CprCoachChestPadUI] failed to create button; abort build")
      return
    }
    button.setVariant({theme: "System3", shape: "Rectangle", style: "Ghost"})
    button.size = new vec3(w, h, 1)
    button.initialize()
    this.button = button
    this.applyCollider()
    button.onInitialized.add(() => {
      this.applyCollider()
      this.applyInteractable()
    })

    button.onHoverEnter.add(() => {
      if (!this.interactable) {
        return
      }
      this.hovered = true
      this.applyOutlineColors()
    })
    button.onHoverExit.add(() => {
      this.hovered = false
      this.applyOutlineColors()
    })
    button.onTriggerDown.add(() => {
      if (!this.interactable || !this.visible) {
        return
      }
      this.pressCount++
      this.startPulse()
      this.pressEvent.invoke()
    })

    // One reusable delayed event for the press pulse.
    this.pulseEvent = this.createEvent("DelayedCallbackEvent") as DelayedCallbackEvent
    this.pulseEvent.bind(() => {
      this.pulsing = false
      this.applyOutlineColors()
    })

    this.built = true

    // Re-apply all buffered state.
    this.applyOutlineColors()
    this.applyInteractable()
    this.applyVisible()

    print("[CprCoachChestPadUI] built")
  }

  // ---------------- Apply helpers ----------------

  private applyCollider(): void {
    const button = this.button
    if (!button) {
      return
    }
    button.colliderFitElement = false
    button.colliderSize = this.colliderSize
    button.colliderCenter = this.colliderCenter
  }

  private applyVisible(): void {
    if (!this.built || !this.host) {
      return
    }
    this.host.enabled = this.visible
    if (!this.visible) {
      this.pulsing = false
      this.applyOutlineColors()
    }
  }

  private applyInteractable(): void {
    if (!this.built || !this.button) {
      return
    }
    this.button.inactive = !this.interactable
    this.applyOutlineColors()
  }

  private startPulse(): void {
    if (!this.pulseEvent) {
      return
    }
    this.pulsing = true
    this.applyOutlineColors()
    this.pulseEvent.reset(0.12)
  }

  private applyOutlineColors(): void {
    const outline = this.outline
    if (!outline) {
      return
    }
    if (this.pulsing) {
      outline.borderColor = this.pulseBorder
      outline.backgroundColor = this.pulseFill
    } else if (this.hovered && this.interactable) {
      outline.borderColor = this.hoverBorder
      outline.backgroundColor = this.hoverFill
    } else {
      outline.borderColor = this.restBorder
      outline.backgroundColor = this.restFill
    }
  }
}
