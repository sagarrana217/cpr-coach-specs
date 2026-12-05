// CprCoachState — owns the CPR flow state: step, compression count, set size,
// cycle elapsed seconds, and the last compression feedback string.
// Expects: the controller to drive transitions and call tickCycle(dt) each frame.
// Must not: touch the scene, log, or import UIKit / InteractionKit.
import { CprStep } from "./CprCoachSceneContracts";

export class CprCoachState {
  private step: CprStep = "start";
  private count = 0;
  private setSize = 30;
  private cycleSeconds = 120;
  private elapsed = 0;
  private lastFeedback = "";

  constructor(compressionsPerSet: number, cycleSeconds: number) {
    this.configure(compressionsPerSet, cycleSeconds);
  }

  configure(compressionsPerSet: number, cycleSeconds: number): void {
    this.setSize = Math.max(1, Math.floor(compressionsPerSet || 0));
    this.cycleSeconds = Math.max(1, cycleSeconds || 0);
  }

  getStep(): CprStep { return this.step; }
  getCount(): number { return this.count; }
  getSetSize(): number { return this.setSize; }
  getCycleSeconds(): number { return this.cycleSeconds; }
  getCycleSecondsRemaining(): number { return Math.max(0, this.cycleSeconds - this.elapsed); }
  getLastFeedback(): string { return this.lastFeedback; }

  start(): boolean {
    if (this.step !== "start") return false;
    this.step = "call";
    return true;
  }

  confirmCalled(): boolean {
    if (this.step !== "call") return false;
    this.beginSet(true);
    return true;
  }

  addCompression(feedback: string): boolean {
    if (this.step !== "compressions") return false;
    this.count += 1;
    this.lastFeedback = feedback;
    if (this.count >= this.setSize) {
      this.step = "breaths";
      return true;
    }
    return false;
  }

  /** Leaves the breaths card: next set, or the swap prompt if the 2-minute cycle ran out during breaths. */
  breathsDone(): boolean {
    if (this.step !== "breaths") return false;
    if (this.elapsed >= this.cycleSeconds) {
      this.step = "swap";
      return true;
    }
    this.beginSet(false);
    return true;
  }

  /**
   * Advances the 2-minute rescuer cycle. It runs through compressions AND the breaths card
   * (the cycle covers both). Returns true only when it expires mid-compressions (swap now);
   * an expiry on the breaths card waits for "Breaths done".
   */
  tickCycle(dt: number): boolean {
    if ((this.step !== "compressions" && this.step !== "breaths") || !(dt > 0)) return false;
    if (this.elapsed >= this.cycleSeconds) return false;
    this.elapsed = Math.min(this.cycleSeconds, this.elapsed + dt);
    if (this.elapsed >= this.cycleSeconds && this.step === "compressions") {
      this.step = "swap";
      return true;
    }
    return false;
  }

  cycleExpired(): boolean {
    if (this.step !== "compressions" && this.step !== "breaths") return false;
    this.step = "swap";
    this.elapsed = this.cycleSeconds;
    return true;
  }

  continueAfterSwap(): boolean {
    if (this.step !== "swap") return false;
    this.beginSet(true);
    return true;
  }

  reset(): void {
    this.step = "start";
    this.count = 0;
    this.elapsed = 0;
    this.lastFeedback = "";
  }

  private beginSet(resetCycle: boolean): void {
    this.step = "compressions";
    this.count = 0;
    this.lastFeedback = "";
    if (resetCycle) this.elapsed = 0;
  }
}
