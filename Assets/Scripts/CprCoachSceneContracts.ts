/**
 * CprCoachSceneContracts — shared constants and types for CPR Coach.
 * Owns: step ids, feedback strings, authored root names, asset paths, step-card copy, log helper.
 * Expects: nothing (plain TS, no @component).
 * Must not: touch the scene, create components, or import UIKit / IK.
 */

export const CPR_LOG_PREFIX = "[CPR]";

export type CprStep = "start" | "call" | "compressions" | "breaths" | "swap";

export type CprFeedback = "on beat" | "faster" | "slower";

export const FEEDBACK_ON_BEAT: CprFeedback = "on beat";
export const FEEDBACK_FASTER: CprFeedback = "faster";
export const FEEDBACK_SLOWER: CprFeedback = "slower";

/** Default tuning values. @input defaults are written as literals (mirroring these) so the editor serializes them correctly. */
export const CPR_DEFAULTS = {
    bpm: 110,
    compressionsPerSet: 30,
    cycleSeconds: 120,
    timingTolerance: 0.15,
    floorY: -155,
    ringMinCm: 10,
    ringMaxCm: 16,
};

/** Floor height the spatial layout was authored against (world cm). */
export const AUTHORED_FLOOR_Y = -155;

/** Authored SceneObject names (created by the bootstrap). */
export const ROOT_NAMES = {
    stage: "CprStage",
    trainingMat: "TrainingMat",
    mannequin: "CprMannequin",
    compressionVisuals: "CompressionVisuals",
    handTarget: "HandTarget",
    beatRing: "BeatRing",
    chestPadOutline: "ChestPadOutline",
    chestPad: "ChestPadRoot",
    hud: "CompressionHudRoot",
    stepCard: "StepCardRoot",
    audio: "AudioRoot",
};

/** Project asset paths (relative to project root). */
export const ASSET_PATHS = {
    meshes: {
        mannequin: "Assets/GeneratedMeshes/CprMannequin.glb",
        trainingMat: "Assets/GeneratedMeshes/TrainingMat.glb",
        handTarget: "Assets/GeneratedMeshes/HandTarget.glb",
        beatRing: "Assets/GeneratedMeshes/BeatRing.glb",
        chestPadOutline: "Assets/GeneratedMeshes/ChestPadOutline.glb",
    },
    sfx: {
        beatClick: "Assets/GeneratedSFX/BeatClick.wav",
        attentionChime: "Assets/GeneratedSFX/AttentionChime.wav",
        buttonClick: "Assets/GeneratedSFX/ButtonClick.wav",
    },
};

export interface StepCopy {
    title: string;
    body: string;
    primaryLabel: string;
    primaryIcon: string;
    primaryEnabled: boolean;
}

export const DISCLAIMER_TEXT =
    "Practice aid for mannequin training only, not medical guidance. Adult guideline: 100-120 per minute, 30 compressions to 2 breaths.";

/** Step-card copy per step. Icon names match Assets/Icons/<name>.png. */
export const STEP_COPY: { [K in CprStep]: StepCopy } = {
    start: {
        title: "CPR Coach - poolside practice",
        body: DISCLAIMER_TEXT,
        primaryLabel: "Start",
        primaryIcon: "play_arrow",
        primaryEnabled: true,
    },
    call: {
        title: "Check response and call emergency services",
        body: "Tap the shoulders and shout. Not breathing normally? Call emergency services now.",
        primaryLabel: "I've called for help",
        primaryIcon: "call",
        primaryEnabled: true,
    },
    compressions: {
        title: "Push hard and fast in the centre of the chest",
        body: "Pinch the chest pad on every beat. 30 compressions, then 2 breaths.",
        primaryLabel: "Keep going",
        primaryIcon: "timer",
        primaryEnabled: false,
    },
    breaths: {
        title: "Give 2 breaths",
        body: "Tilt the head back, lift the chin and give 2 breaths.",
        primaryLabel: "Breaths done",
        primaryIcon: "air",
        primaryEnabled: true,
    },
    swap: {
        title: "Swap rescuers now",
        body: "2 minutes done. Let a helper take over compressions.",
        primaryLabel: "Continue",
        primaryIcon: "swap_horiz",
        primaryEnabled: true,
    },
};

export function cprLog(message: string): void {
    print(CPR_LOG_PREFIX + " " + message);
}
