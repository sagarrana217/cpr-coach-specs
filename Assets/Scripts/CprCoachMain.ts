/**
 * CprCoachMain — entry orchestrator for CPR Coach (attached to CprStage).
 * Owns: the step flow start -> call -> compressions -> breaths (-> compressions) -> swap,
 *       UI event wiring, the 2-minute cycle timer tick, transition/compression logging,
 *       and the public test getters used by LEAF.
 * Expects @inputs: beat, audio, stepCard, hud, chestPad (typed ScriptComponents) and
 *       compressionVisualsRoot (parent of HandTarget + BeatRing), wired by the bootstrap.
 * Must not: create Text / UIKit components, edit UI internals, or call siblings from onAwake.
 */
import { CprCoachState } from "./CprCoachState";
import { CprCoachBeatController } from "./CprCoachBeatController";
import { CprCoachAudioController } from "./CprCoachAudioController";
import { CprCoachStepCardUI } from "./CprCoachStepCardUI";
import { CprCoachCompressionHudUI } from "./CprCoachCompressionHudUI";
import { CprCoachChestPadUI } from "./CprCoachChestPadUI";
import { AUTHORED_FLOOR_Y, CprStep, STEP_COPY, cprLog } from "./CprCoachSceneContracts";

@component
export class CprCoachMain extends BaseScriptComponent {
    // Inspector toggle: wireframe every collider under CprStage (takes effect on preview restart).
    @input
    debugColliders: boolean = false;

    @ui.group_start("Settings")
    @input
    @widget(new SliderWidget(100, 120, 1))
    bpm: number = 110;

    @input
    compressionsPerSet: number = 30;

    @input
    cycleSeconds: number = 120;

    @input
    @hint("Fraction of the beat interval counted as 'on beat'")
    timingTolerance: number = 0.15;

    @input
    @hint("World Y of the floor; the stage root is shifted by (floorY - (-155))")
    floorY: number = -155;
    @ui.group_end

    @ui.group_start("References")
    @input
    beat!: CprCoachBeatController;

    @input
    audio!: CprCoachAudioController;

    @input
    stepCard!: CprCoachStepCardUI;

    @input
    hud!: CprCoachCompressionHudUI;

    @input
    chestPad!: CprCoachChestPadUI;

    @input
    compressionVisualsRoot!: SceneObject;

    @input
    @allowUndefined
    @hint("Optional: ChestPadOutline mesh root, hidden with the compression visuals")
    chestPadOutline: SceneObject;
    @ui.group_end

    private state!: CprCoachState;
    private started = false;
    private lastShownSecond = -1;

    onAwake(): void {
        if (!this.beat || !this.audio || !this.stepCard || !this.hud || !this.chestPad || isNull(this.compressionVisualsRoot)) {
            print("[CPR] CprCoachMain: required @input not wired (beat / audio / stepCard / hud / chestPad / compressionVisualsRoot). Check bootstrap wiring.");
            return;
        }
        this.state = new CprCoachState(this.compressionsPerSet, this.cycleSeconds);
        this.applyFloorOffset();
        if (this.debugColliders) {
            this.setColliderDebugAll(this.getSceneObject(), true);
        }
        // Everything cross-component happens in onStart (siblings have not awoken yet).
        this.createEvent("OnStartEvent").bind(() => this.onStart());
        this.createEvent("UpdateEvent").bind(() => this.onUpdate());
    }

    // ---------- public test surface ----------
    getStep(): string { return this.state ? this.state.getStep() : "start"; }
    getCompressionCount(): number { return this.state ? this.state.getCount() : 0; }
    isBeatRunning(): boolean { return this.started ? this.beat.isRunning() : false; }
    getLastFeedback(): string { return this.state ? this.state.getLastFeedback() : ""; }
    getCycleSecondsRemaining(): number { return this.state ? this.state.getCycleSecondsRemaining() : this.cycleSeconds; }
    /** Beats ticked since the current compression set started. */
    getBeatCount(): number { return this.started ? this.beat.getBeatCount() : 0; }

    /** Same paths the UI buttons drive; handy for LEAF / debugging. */
    pressPrimary(): void { this.onPrimary(); }
    pressChestPad(): void { this.onChestPress(); }
    pressReset(): void { this.onReset(); }

    // ---------- lifecycle ----------
    private onStart(): void {
        this.beat.setBpm(this.bpm);
        this.stepCard.onPrimary.add(() => this.onPrimary());
        this.stepCard.onReset.add(() => this.onReset());
        this.chestPad.onPress.add(() => this.onChestPress());
        this.started = true;
        this.state.reset();
        this.enterIdleStep();
    }

    private onUpdate(): void {
        if (!this.started) return;
        const s = this.state.getStep();
        if (s !== "compressions" && s !== "breaths") return;
        const expired = this.state.tickCycle(getDeltaTime());
        this.refreshTimer(false);
        if (expired) {
            this.beat.stop();
            this.setCompressionVisible(false);
            this.audio.playChime();
            this.showCard("swap");
            this.logTransition();
        }
    }

    // ---------- flow ----------
    private onPrimary(): void {
        if (!this.started) return;
        const step = this.state.getStep();
        let moved = false;
        if (step === "start") {
            moved = this.state.start();
            if (moved) { this.showCard("call"); }
        } else if (step === "call") {
            moved = this.state.confirmCalled();
            if (moved) this.enterCompressions();
        } else if (step === "breaths") {
            moved = this.state.breathsDone();
            if (moved && this.state.getStep() === "swap") {
                this.audio.playChime();
                this.showCard("swap");
            } else if (moved) {
                this.enterCompressions();
            }
        } else if (step === "swap") {
            moved = this.state.continueAfterSwap();
            if (moved) this.enterCompressions();
        }
        if (moved) {
            this.audio.playClick();
            this.logTransition();
        }
    }

    private onChestPress(): void {
        if (!this.started || this.state.getStep() !== "compressions") return;
        const feedback = this.beat.judge(getTime(), this.timingTolerance);
        const setComplete = this.state.addCompression(feedback);
        const count = this.state.getCount();
        this.hud.setCount(count, this.state.getSetSize());
        this.hud.flashFeedback(feedback);
        cprLog("compression=" + count + " feedback=" + feedback);
        if (setComplete) {
            this.beat.stop();
            this.setCompressionVisible(false);
            this.audio.playChime();
            this.showCard("breaths");
            this.logTransition();
        }
    }

    private onReset(): void {
        if (!this.started) return;
        this.state.reset();
        this.enterIdleStep();
        this.audio.playClick();
        this.logTransition();
    }

    private enterIdleStep(): void {
        this.beat.stop();
        this.setCompressionVisible(false);
        this.hud.setCount(0, this.state.getSetSize());
        this.refreshTimer(true);
        this.showCard("start");
    }

    private enterCompressions(): void {
        this.hud.setCount(this.state.getCount(), this.state.getSetSize());
        this.refreshTimer(true);
        this.setCompressionVisible(true);
        this.beat.resetJudge();
        this.beat.start();
        this.showCard("compressions");
    }

    // ---------- helpers ----------
    private showCard(step: CprStep): void {
        const copy = STEP_COPY[step];
        this.stepCard.showStep(copy.title, copy.body, copy.primaryLabel, copy.primaryIcon);
        this.stepCard.setPrimaryEnabled(copy.primaryEnabled);
    }

    private setCompressionVisible(visible: boolean): void {
        this.compressionVisualsRoot.enabled = visible;
        if (this.chestPadOutline && !isNull(this.chestPadOutline)) this.chestPadOutline.enabled = visible;
        this.chestPad.setVisible(visible);
        this.chestPad.setInteractable(visible);
        this.hud.setVisible(visible);
    }

    private refreshTimer(force: boolean): void {
        const remaining = Math.ceil(this.state.getCycleSecondsRemaining());
        if (force || remaining !== this.lastShownSecond) {
            this.lastShownSecond = remaining;
            this.hud.setTimer(remaining);
        }
    }

    private logTransition(): void {
        cprLog("step=" + this.state.getStep() + " count=" + this.state.getCount() + " beat=" + this.beat.isRunning());
    }

    private applyFloorOffset(): void {
        const dy = this.floorY - AUTHORED_FLOOR_Y;
        if (Math.abs(dy) < 0.001) return;
        const t = this.getSceneObject().getTransform();
        const p = t.getLocalPosition();
        t.setLocalPosition(new vec3(p.x, p.y + dy, p.z));
    }

    private setColliderDebugAll(obj: SceneObject, enable: boolean): void {
        const c = obj.getComponent("Physics.ColliderComponent") as ColliderComponent | null;
        if (c) c.debugDrawEnabled = enable;
        const b = obj.getComponent("Physics.BodyComponent") as ColliderComponent | null;
        if (b) b.debugDrawEnabled = enable;
        for (let i = 0; i < obj.getChildrenCount(); i++) {
            this.setColliderDebugAll(obj.getChild(i), enable);
        }
    }
}
