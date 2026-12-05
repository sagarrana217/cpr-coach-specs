import {ElementContent, TextAlignment} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexAlign, FlexDirection, FlexJustify} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {CanvasController} from "UIKit.lspkg/Scripts/Utility/CanvasController"
import {createChildSceneObjectWithParentLayer} from "UIKit.lspkg/Scripts/Utility/SceneUtilities"

const HUD_WIDTH = 20
const HUD_HEIGHT = 12
const FADE_SECONDS = 0.3
const DEFAULT_FEEDBACK_SECONDS = 0.5
const SOFT_WHITE = new vec4(0.95, 0.96, 0.94, 1)
const MINT = new vec4(0.7, 0.98, 0.85, 1)
const PALE_SKY = new vec4(0.72, 0.88, 1.0, 1)

/**
 * Frameless compression HUD: count, timer, and transient feedback text.
 * Passive view — renders pushed state only.
 */
@component
export class CprCoachCompressionHudUI extends BaseScriptComponent {
  @input
  feedbackSeconds: number = DEFAULT_FEEDBACK_SECONDS

  @input
  @widget(new ColorWidget())
  textColor: vec4 = new vec4(0.95, 0.96, 0.94, 1)

  // Buffered state
  private visible: boolean = false
  private countText: string = "0 / 30"
  private timerText: string = "2:00"
  private feedbackText: string = ""
  private flashActive: boolean = false
  private flashStart: number = 0

  // Built pieces
  private built: boolean = false
  private hudHost: SceneObject | null = null
  private countContent: ElementContent | null = null
  private timerContent: ElementContent | null = null
  private feedbackContent: ElementContent | null = null

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.build())
  }

  // ---------- Public API ----------

  public setVisible(visible: boolean): void {
    this.visible = !!visible
    if (this.hudHost) this.hudHost.enabled = this.visible
  }

  public setCount(count: number, total: number): void {
    const c = isFinite(count) ? Math.floor(count) : 0
    const t = isFinite(total) ? Math.floor(total) : 0
    this.countText = `${c} / ${t}`
    if (this.countContent) this.countContent.text = this.countText
  }

  public setTimer(secondsRemaining: number): void {
    let s = isFinite(secondsRemaining) ? Math.floor(secondsRemaining) : 0
    if (s < 0) s = 0
    const m = Math.floor(s / 60)
    const r = s % 60
    this.timerText = `${m}:${r < 10 ? "0" : ""}${r}`
    if (this.timerContent) this.timerContent.text = this.timerText
  }

  public flashFeedback(text: string): void {
    this.feedbackText = text == null ? "" : String(text)
    this.flashActive = true
    this.flashStart = getTime()
    this.applyFeedback()
  }

  public getCountText(): string {
    return this.countText
  }

  public getFeedbackText(): string {
    return this.feedbackText
  }

  // ---------- Internals ----------

  private resolvedTextColor(): vec4 {
    const c = this.textColor
    if (!c || c.w <= 0) return SOFT_WHITE
    return c
  }

  private resolvedFeedbackSeconds(): number {
    const s = this.feedbackSeconds
    return s > 0 && isFinite(s) ? s : DEFAULT_FEEDBACK_SECONDS
  }

  private feedbackColor(text: string): vec4 {
    const t = text.toLowerCase()
    if (t.indexOf("on beat") >= 0) return MINT
    if (t.indexOf("faster") >= 0 || t.indexOf("slower") >= 0) return PALE_SKY
    return this.resolvedTextColor()
  }

  private applyFeedback(): void {
    const fc = this.feedbackContent
    if (!fc) return
    fc.text = this.feedbackText
    fc.textColorOverride = this.feedbackColor(this.feedbackText)
    fc.opacity = this.flashActive ? 1 : 0
  }

  private onUpdate(): void {
    if (!this.flashActive || !this.feedbackContent) return
    const elapsed = getTime() - this.flashStart
    const hold = this.resolvedFeedbackSeconds()
    if (elapsed <= hold) {
      this.feedbackContent.opacity = 1
    } else if (elapsed < hold + FADE_SECONDS) {
      this.feedbackContent.opacity = 1 - (elapsed - hold) / FADE_SECONDS
    } else {
      this.feedbackContent.opacity = 0
      this.flashActive = false
    }
  }

  private makeRow(
    parent: SceneObject,
    flex: FlexLayout,
    name: string,
    height: number,
    text: string,
    textSize: number,
    icon: Texture | null
  ): ElementContent | null {
    const obj = createChildSceneObjectWithParentLayer(name, parent)
    const config: {
      text: string
      textAlignment: TextAlignment
      textSize: number
      sizeOverride: vec2
      leadingIcon?: Texture
    } = {
      text: text,
      textAlignment: TextAlignment.Center,
      textSize: textSize,
      sizeOverride: new vec2(HUD_WIDTH, height)
    }
    if (icon) config.leadingIcon = icon
    const content = addContentToElement(obj, config)
    if (!content) return null
    content.useTextColorOverride = true
    content.textColorOverride = this.resolvedTextColor()
    const item = obj.createComponent(FlexItem.getTypeName()) as FlexItem
    item.overrideHeight = height
    flex.addItems([item])
    return content
  }

  private build(): void {
    if (this.built) return
    const root = this.getSceneObject()

    let timerIcon: Texture | null = null
    try {
      timerIcon = requireAsset("../Icons/timer.png") as Texture
    } catch (e) {
      print("[CprCoachCompressionHudUI] timer icon missing, text-only: " + e)
      timerIcon = null
    }

    const host = createChildSceneObjectWithParentLayer("HudHost", root)
    this.hudHost = host
    new CanvasController(host).ensure(new vec2(HUD_WIDTH, HUD_HEIGHT))

    const flex = host.createComponent(FlexLayout.getTypeName()) as FlexLayout
    if (!flex) {
      print("[CprCoachCompressionHudUI] FlexLayout creation failed")
      return
    }
    flex.autoDiscoverItemsOnStart = false
    flex.direction = FlexDirection.Column
    flex.width = HUD_WIDTH
    flex.height = HUD_HEIGHT
    flex.alignItems = FlexAlign.Stretch
    flex.justifyContent = FlexJustify.Center
    flex.rowGap = 0.4

    this.countContent = this.makeRow(host, flex, "Count", 5, this.countText, 110, null)
    this.timerContent = this.makeRow(host, flex, "Timer", 2.4, this.timerText, 44, timerIcon)
    if (this.timerContent && timerIcon) this.timerContent.leadingIconSize = 1.8
    this.feedbackContent = this.makeRow(host, flex, "Feedback", 3, "", 60, null)
    if (this.feedbackContent) this.feedbackContent.opacity = 0

    if (!this.countContent || !this.timerContent || !this.feedbackContent) {
      print("[CprCoachCompressionHudUI] ElementContent creation failed")
      return
    }

    this.createEvent("UpdateEvent").bind(() => this.onUpdate())

    this.built = true
    // Re-apply buffered state
    this.countContent.text = this.countText
    this.timerContent.text = this.timerText
    this.applyFeedback()
    host.enabled = this.visible

    print("[CprCoachCompressionHudUI] built")
  }
}
