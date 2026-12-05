import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {Frame} from "UIKit.lspkg/Scripts/Components/Frame/Frame"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {ElementContent, TextAlignment} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexDirection, FlexJustify, FlexAlign} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"
import {InteractableManipulation} from "InteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation"
import Event, {PublicApi} from "InteractionKit.lspkg/Utils/Event"

const DEFAULT_DISCLAIMER =
  "Practice aid for mannequin training only, not medical guidance. Adult guideline: 100-120 per minute, 30 compressions to 2 breaths."

const SOFT_WHITE = new vec4(0.95, 0.96, 0.94, 1)
const MINT = new vec4(0.7, 0.98, 0.85, 1)
const PALE_SKY = new vec4(0.72, 0.88, 1.0, 1)

const ICON_NAMES = ["play_arrow", "call", "air", "swap_horiz", "restart_alt", "timer"]

const CONTENT_W = 25
const CONTENT_H = 20

/**
 * Passive, always-visible step card. Renders the title/body/primary action pushed
 * by the controller and reports Primary/Reset intent. Holds no domain state.
 */
@component
export class CprCoachStepCardUI extends BaseScriptComponent {
  @input
  @hint("Safety caption shown on the Start step.")
  disclaimerText: string = DEFAULT_DISCLAIMER

  private primaryEvent = new Event<void>()
  public readonly onPrimary: PublicApi<void> = this.primaryEvent.publicApi()
  private resetEvent = new Event<void>()
  public readonly onReset: PublicApi<void> = this.resetEvent.publicApi()

  // Buffered state (applies before or after build).
  private title: string = "CPR Coach"
  private body: string = ""
  private primaryLabel: string = "Start"
  private primaryIcon: string = "play_arrow"
  private primaryEnabled: boolean = true
  private disclaimerForced: boolean | null = null

  private built = false
  private icons: {[name: string]: Texture} = {}

  private cardHost: SceneObject | null = null
  private titleContent: ElementContent | null = null
  private bodyContent: ElementContent | null = null
  private disclaimerContent: ElementContent | null = null
  private primaryButton: Button | null = null
  private primaryContent: ElementContent | null = null
  private resetButton: Button | null = null

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build())
  }

  // ---------------- Public API ----------------

  public showStep(title: string, body: string, primaryLabel: string, primaryIcon: string): void {
    this.title = title ?? ""
    this.body = body ?? ""
    this.primaryLabel = primaryLabel ?? ""
    this.primaryIcon = primaryIcon ?? ""
    this.applyContent()
  }

  public setPrimaryEnabled(enabled: boolean): void {
    this.primaryEnabled = !!enabled
    this.applyEnabled()
  }

  public setDisclaimerVisible(visible: boolean): void {
    this.disclaimerForced = !!visible
    this.applyDisclaimer()
  }

  public getTitle(): string {
    return this.title ?? ""
  }

  public getBody(): string {
    return this.body ?? ""
  }

  public getPrimaryLabel(): string {
    return this.primaryLabel ?? ""
  }

  // ---------------- Build ----------------

  private resolvedDisclaimer(): string {
    const t = this.disclaimerText
    return t && t.trim().length > 0 ? t : DEFAULT_DISCLAIMER
  }

  private loadIcons(): void {
    for (const name of ICON_NAMES) {
      try {
        let tex: Texture | null = null
        switch (name) {
          case "play_arrow":
            tex = requireAsset("../Icons/play_arrow.png") as Texture
            break
          case "call":
            tex = requireAsset("../Icons/call.png") as Texture
            break
          case "air":
            tex = requireAsset("../Icons/air.png") as Texture
            break
          case "swap_horiz":
            tex = requireAsset("../Icons/swap_horiz.png") as Texture
            break
          case "restart_alt":
            tex = requireAsset("../Icons/restart_alt.png") as Texture
            break
          case "timer":
            tex = requireAsset("../Icons/timer.png") as Texture
            break
        }
        if (tex) {
          this.icons[name] = tex
        }
      } catch (e) {
        print("[CprCoachStepCardUI] icon missing, text-only: " + name + " (" + e + ")")
      }
    }
  }

  private iconFor(name: string): Texture | null {
    if (!name) return null
    return this.icons[name] ?? null
  }

  private configureCollider(button: Button): void {
    const s = button.size
    button.colliderFitElement = false
    button.colliderSize = new vec3(s.x, s.y, 1)
    button.colliderCenter = new vec3(0, 0, -0.5)
  }

  private makeStandaloneLabel(
    name: string,
    parent: SceneObject,
    parentFlex: FlexLayout,
    width: number,
    height: number,
    textSize: number,
    color: vec4,
    wrap: boolean
  ): ElementContent {
    const obj = createChildSceneObjectWithParentLayer(name, parent)
    const ec = addContentToElement(obj, {
      text: "",
      textAlignment: TextAlignment.Left,
      textSize: textSize,
      sizeOverride: new vec2(width, height)
    })
    ec.wrapText = wrap
    ec.useTextColorOverride = true
    ec.textColorOverride = color
    const item = obj.createComponent(FlexItem.getTypeName()) as FlexItem
    item.overrideWidth = width
    item.overrideHeight = height
    item.flexShrink = 0
    parentFlex.addItems([item])
    return ec
  }

  private build(): void {
    if (this.built) return
    const root = this.getSceneObject()
    if (!root) {
      print("[CprCoachStepCardUI] no root SceneObject; aborting build")
      return
    }

    this.loadIcons()

    // Visible host carrying backing + content.
    const cardHost = createChildSceneObjectWithParentLayer("CardHost", root)
    this.cardHost = cardHost
    new CanvasController(cardHost).ensure(new vec2(33, 28))

    // Fixed Frame backing.
    const frame = cardHost.createComponent(Frame.getTypeName()) as Frame
    frame.autoShowHide = false
    frame.autoScaleContent = false
    frame.allowScaling = false
    frame.allowTranslation = false
    frame.interactionPlaneEnabled = false
    frame.onInitialized.add(() => {
      frame.innerSize = new vec2(CONTENT_W, CONTENT_H)
      const manip = cardHost.getComponent(InteractableManipulation.getTypeName()) as InteractableManipulation
      if (manip) {
        manip.setCanTranslate(false)
        manip.setCanRotate(false)
        manip.setCanScale(false)
        manip.enabled = false
      }
      // Re-assert button colliders after the frame settles.
      if (this.primaryButton) this.configureCollider(this.primaryButton)
      if (this.resetButton) this.configureCollider(this.resetButton)
    })

    // Content column in front of the frame plate.
    const content = createChildSceneObjectWithParentLayer("Content", cardHost)
    content.getTransform().setLocalPosition(new vec3(0, 0, 0.6))
    const col = content.createComponent(FlexLayout.getTypeName()) as FlexLayout
    col.autoDiscoverItemsOnStart = false
    col.direction = FlexDirection.Column
    col.width = CONTENT_W
    col.height = CONTENT_H
    col.justifyContent = FlexJustify.Start
    col.alignItems = FlexAlign.Stretch
    col.rowGap = 0.6

    // 1. Header row: title + Reset.
    const header = createChildSceneObjectWithParentLayer("Header", content)
    const headerItem = header.createComponent(FlexItem.getTypeName()) as FlexItem
    headerItem.overrideHeight = 3
    headerItem.flexShrink = 0
    col.addItems([headerItem])
    const row = header.createComponent(FlexLayout.getTypeName()) as FlexLayout
    row.autoDiscoverItemsOnStart = false
    row.direction = FlexDirection.Row
    row.width = CONTENT_W
    row.height = 3
    row.justifyContent = FlexJustify.SpaceBetween
    row.alignItems = FlexAlign.Center

    this.titleContent = this.makeStandaloneLabel("Title", header, row, 18, 3, 56, MINT, false)

    const resetObj = createChildSceneObjectWithParentLayer("ResetButton", header)
    const reset = resetObj.createComponent(Button.getTypeName()) as Button
    reset.setVariant({theme: "System3", shape: "Capsule", style: "Ghost"})
    reset.size = new vec3(6, 2.6, 1)
    reset.initialize()
    const resetEc = addContentToElement(resetObj, {text: "Reset", textSize: 34})
    const resetIcon = this.iconFor("restart_alt")
    if (resetIcon) {
      resetEc.leadingIcon = resetIcon
      resetEc.leadingIconSize = 1.4
    }
    reset.onTriggerUp.add(() => this.resetEvent.invoke())
    this.configureCollider(reset)
    this.resetButton = reset
    const resetItem = resetObj.createComponent(FlexItem.getTypeName()) as FlexItem
    resetItem.overrideWidth = 6
    resetItem.overrideHeight = 2.6
    resetItem.flexShrink = 0
    row.addItems([resetItem])

    // 2. Body text.
    this.bodyContent = this.makeStandaloneLabel("Body", content, col, CONTENT_W, 5, 40, SOFT_WHITE, true)

    // 3. Disclaimer caption.
    this.disclaimerContent = this.makeStandaloneLabel("Disclaimer", content, col, CONTENT_W, 3.2, 30, PALE_SKY, true)

    // 4. Primary button.
    const primaryObj = createChildSceneObjectWithParentLayer("PrimaryButton", content)
    const primary = primaryObj.createComponent(Button.getTypeName()) as Button
    primary.setVariant({theme: "System3", shape: "Capsule", style: "Primary"})
    primary.size = new vec3(CONTENT_W, 6, 1)
    primary.initialize()
    this.primaryContent = addContentToElement(primaryObj, {text: this.primaryLabel, textSize: 46})
    this.primaryContent.leadingIconSize = 2.2
    primary.onTriggerUp.add(() => {
      if (!this.primaryEnabled) return
      this.primaryEvent.invoke()
    })
    this.configureCollider(primary)
    this.primaryButton = primary
    const primaryItem = primaryObj.createComponent(FlexItem.getTypeName()) as FlexItem
    primaryItem.overrideWidth = CONTENT_W
    primaryItem.overrideHeight = 6
    primaryItem.flexShrink = 0
    col.addItems([primaryItem])

    row.refreshChildren()
    col.refreshChildren()

    this.built = true
    this.applyContent()
    this.applyEnabled()
    print("[CprCoachStepCardUI] built")
  }

  // ---------------- Apply buffered state ----------------

  private applyContent(): void {
    if (!this.built) return
    try {
      if (this.titleContent) this.titleContent.text = this.title
      if (this.bodyContent) this.bodyContent.text = this.body
      if (this.primaryContent) {
        this.primaryContent.text = this.primaryLabel
        this.primaryContent.leadingIcon = this.iconFor(this.primaryIcon)
      }
      this.applyDisclaimer()
    } catch (e) {
      print("[CprCoachStepCardUI] applyContent failed: " + e)
    }
  }

  private applyDisclaimer(): void {
    if (!this.built || !this.disclaimerContent) return
    try {
      const text = this.resolvedDisclaimer()
      const auto = this.primaryLabel === "Start" && this.body !== text
      const visible = this.disclaimerForced !== null ? this.disclaimerForced : auto
      this.disclaimerContent.text = text
      // Keep the slot (FlexItem height) so layout does not jump; hide rendering only.
      this.disclaimerContent.setRenderingEnabled(visible)
    } catch (e) {
      print("[CprCoachStepCardUI] applyDisclaimer failed: " + e)
    }
  }

  private applyEnabled(): void {
    if (!this.built || !this.primaryButton) return
    try {
      this.primaryButton.inactive = !this.primaryEnabled
    } catch (e) {
      print("[CprCoachStepCardUI] applyEnabled failed: " + e)
    }
  }
}
