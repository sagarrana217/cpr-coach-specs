// CprCoachAudioController — owns the "AudioRoot" SFX: metronome beat click,
// attention chime, and UI button click. Falls back to the generated WAVs when an
// AudioComponent has no track assigned. playBeat is hot (110x/min): no logging.
import { cprLog } from "./CprCoachSceneContracts";

const BEAT_TRACK = requireAsset("../GeneratedSFX/BeatClick.wav") as AudioTrackAsset;
const CHIME_TRACK = requireAsset("../GeneratedSFX/AttentionChime.wav") as AudioTrackAsset;
const CLICK_TRACK = requireAsset("../GeneratedSFX/ButtonClick.wav") as AudioTrackAsset;

@component
export class CprCoachAudioController extends BaseScriptComponent {
  @input beatAudio!: AudioComponent
  @input chimeAudio!: AudioComponent
  @input clickAudio!: AudioComponent
  @input beatVolume: number = 0.8
  @input chimeVolume: number = 1.0
  @input clickVolume: number = 0.7

  private prepared: boolean = false;
  private beatPlays = 0;
  private chimePlays = 0;

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.prepare());
  }

  /** Read-only play counters (test instrumentation for LEAF). */
  getBeatPlayCount(): number { return this.beatPlays; }
  getChimePlayCount(): number { return this.chimePlays; }

  playBeat(): void {
    this.beatPlays++;
    this.restart(this.beatAudio);
  }

  playChime(): void {
    this.chimePlays++;
    this.restart(this.chimeAudio);
    cprLog("chime");
  }

  playClick(): void {
    this.restart(this.clickAudio);
  }

  private prepare(): void {
    if (this.prepared) return;
    this.prepared = true;
    this.setup(this.beatAudio, BEAT_TRACK, this.beatVolume);
    this.setup(this.chimeAudio, CHIME_TRACK, this.chimeVolume);
    this.setup(this.clickAudio, CLICK_TRACK, this.clickVolume);
  }

  private setup(audio: AudioComponent, fallback: AudioTrackAsset, volume: number): void {
    if (isNull(audio)) return;
    if (isNull(audio.audioTrack) && !isNull(fallback)) {
      audio.audioTrack = fallback;
    }
    try {
      audio.playbackMode = Audio.PlaybackMode.LowLatency;
    } catch (e) {
      // Playback mode unsupported on this target; keep default.
    }
    audio.volume = volume;
  }

  private restart(audio: AudioComponent): void {
    if (!this.prepared) this.prepare();
    if (isNull(audio) || isNull(audio.audioTrack)) return;
    if (audio.isPlaying()) audio.stop(false);
    audio.play(1);
  }
}
