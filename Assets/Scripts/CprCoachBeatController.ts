/**
 * CprCoachBeatController — compression metronome on "CompressionVisuals".
 * Owns: beat timing (UpdateEvent + getTime), BeatRing pulse (10 -> 16 -> 10 cm), HandTarget glow,
 *       audio.playBeat() per beat, press-timing judgement.
 * Expects: beatRing / handTarget SceneObjects, CprCoachAudioController sibling (playBeat()).
 * Must not: print per beat, import UIKit, create Text, enable/disable SceneObjects (Main owns visibility),
 *           or call into `audio` from onAwake.
 */
import { CprCoachAudioController } from "./CprCoachAudioController";
import { CprFeedback, FEEDBACK_ON_BEAT, FEEDBACK_FASTER, FEEDBACK_SLOWER } from "./CprCoachSceneContracts";

@component
export class CprCoachBeatController extends BaseScriptComponent {
    @input beatRing!: SceneObject
    @input handTarget!: SceneObject
    @input audio!: CprCoachAudioController
    @input ringMinCm: number = 10
    @input ringMaxCm: number = 16
    @input @widget(new ColorWidget()) glowColor: vec4 = new vec4(0.72, 1.0, 0.82, 1.0)
    // Set by CprCoachMain.setBpm; Main.bpm is the single Inspector source (audit fix).
    private bpm: number = 110

    private running: boolean = false;
    private beatCount: number = 0;
    private nextBeatTime: number = 0;
    private lastBeatTime: number = -1;
    private prevPress: number = -1;
    private listener: ((beatIndex: number) => void) | null = null;

    private basesCaptured: boolean = false;
    private ringBaseScale: vec3 = vec3.one();
    private handBaseScale: vec3 = vec3.one();
    private handMaterial: Material | null = null;
    private handBaseColor: vec4 | null = null;

    onAwake(): void {
        this.bpm = this.clampBpm(this.bpm);
        this.createEvent("UpdateEvent").bind(() => this.onUpdate());
    }

    setBpm(bpm: number): void { this.bpm = this.clampBpm(bpm); }
    getBeatIntervalSeconds(): number { return 60 / this.bpm; }
    setBeatListener(cb: ((beatIndex: number) => void) | null): void { this.listener = cb; }
    isRunning(): boolean { return this.running; }
    getBeatCount(): number { return this.beatCount; }
    resetJudge(): void { this.prevPress = -1; }

    start(): void {
        this.captureBases();
        this.running = true;
        this.beatCount = 0;
        this.lastBeatTime = -1;
        this.nextBeatTime = getTime();
        this.resetJudge();
    }

    stop(): void {
        this.running = false;
        this.applyVisuals(0);
    }

    judge(pressTime: number, tolerance: number): CprFeedback {
        const interval = this.getBeatIntervalSeconds();
        let result: CprFeedback = FEEDBACK_ON_BEAT;
        if (this.prevPress >= 0) {
            const d = pressTime - this.prevPress;
            if (d < interval * (1 - tolerance)) result = FEEDBACK_SLOWER;
            else if (d > interval * (1 + tolerance)) result = FEEDBACK_FASTER;
        } else if (this.lastBeatTime >= 0) {
            let raw = (pressTime - this.lastBeatTime) % interval;
            if (raw < 0) raw += interval;
            const offset = raw > interval / 2 ? raw - interval : raw;
            if (Math.abs(offset) <= tolerance * interval) result = FEEDBACK_ON_BEAT;
            else result = offset < 0 ? FEEDBACK_SLOWER : FEEDBACK_FASTER;
        }
        this.prevPress = pressTime;
        return result;
    }

    private onUpdate(): void {
        if (!this.running) return;
        const now = getTime();
        const interval = this.getBeatIntervalSeconds();
        if (now - this.nextBeatTime > interval * 2) {
            this.nextBeatTime = now + interval;
        }
        while (this.running && now >= this.nextBeatTime) {
            this.beatCount++;
            this.lastBeatTime = this.nextBeatTime;
            this.nextBeatTime += interval;
            if (this.audio) this.audio.playBeat();
            if (this.listener) this.listener(this.beatCount);
        }
        if (!this.running || this.lastBeatTime < 0) return;
        const p = Math.min(Math.max((now - this.lastBeatTime) / interval, 0), 0.999);
        const min = this.ringMinCm;
        const max = this.ringMaxCm;
        let sizeCm = min;
        if (p < 0.2) sizeCm = this.lerp(min, max, p / 0.2);
        else if (p < 0.6) sizeCm = this.lerp(max, min, (p - 0.2) / 0.4);
        const range = max - min;
        this.applyVisuals(range > 0 ? (sizeCm - min) / range : 0, sizeCm);
    }

    private applyVisuals(pulse: number, sizeCm: number = this.ringMinCm): void {
        if (!this.basesCaptured) return;
        if (this.beatRing && !isNull(this.beatRing)) {
            const k = this.ringMinCm > 0 ? sizeCm / this.ringMinCm : 1;
            const b = this.ringBaseScale;
            this.beatRing.getTransform().setLocalScale(new vec3(b.x * k, b.y, b.z * k));
        }
        if (this.handTarget && !isNull(this.handTarget)) {
            const h = 1 + 0.08 * pulse;
            const b = this.handBaseScale;
            this.handTarget.getTransform().setLocalScale(new vec3(b.x * h, b.y, b.z * h));
            if (this.handMaterial && this.handBaseColor) {
                try {
                    const c = this.handBaseColor;
                    const g = this.glowColor;
                    this.handMaterial.mainPass.baseColor = new vec4(
                        this.lerp(c.x, g.x, pulse), this.lerp(c.y, g.y, pulse),
                        this.lerp(c.z, g.z, pulse), this.lerp(c.w, g.w, pulse));
                } catch (e) { /* material may not expose baseColor */ }
            }
        }
    }

    private captureBases(): void {
        if (this.basesCaptured) return;
        if (this.beatRing && !isNull(this.beatRing)) {
            this.ringBaseScale = this.beatRing.getTransform().getLocalScale();
        }
        if (this.handTarget && !isNull(this.handTarget)) {
            this.handBaseScale = this.handTarget.getTransform().getLocalScale();
            try {
                const rmv = this.handTarget.getComponent("Component.RenderMeshVisual");
                if (rmv && !isNull(rmv) && rmv.mainMaterial) {
                    const mat = rmv.mainMaterial.clone();
                    rmv.mainMaterial = mat;
                    const base = mat.mainPass.baseColor;
                    if (base) {
                        this.handMaterial = mat;
                        this.handBaseColor = new vec4(base.x, base.y, base.z, base.w);
                    }
                }
            } catch (e) { /* no baseColor — glow scale only */ }
        }
        this.basesCaptured = true;
    }

    private clampBpm(v: number): number {
        if (typeof v !== "number" || isNaN(v)) return 110;
        return Math.min(240, Math.max(30, v));
    }

    private lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
}
