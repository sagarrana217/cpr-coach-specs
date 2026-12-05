import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {CprDc1BeatStartsScenario} from "./CprDc1BeatStartsScenario"
import {CprDc2CompressionCountScenario} from "./CprDc2CompressionCountScenario"
import {CprDc3BreathsPromptScenario} from "./CprDc3BreathsPromptScenario"
import {CprDc4BreathsDoneScenario} from "./CprDc4BreathsDoneScenario"
import {CprDc5ResetScenario} from "./CprDc5ResetScenario"
import {CprReachIKScenario} from "./CprReachIKScenario"

@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "dc1-beat-starts", typename: CprDc1BeatStartsScenario.getTypeName()},
    {id: "dc2-compression-count", typename: CprDc2CompressionCountScenario.getTypeName()},
    {id: "dc3-breaths-prompt", typename: CprDc3BreathsPromptScenario.getTypeName()},
    {id: "dc4-breaths-done", typename: CprDc4BreathsDoneScenario.getTypeName()},
    {id: "dc5-reset", typename: CprDc5ResetScenario.getTypeName()},
    {id: "reach-ik", typename: CprReachIKScenario.getTypeName()},
  ]
}
