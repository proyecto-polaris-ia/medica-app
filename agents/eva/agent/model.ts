import {
  createAgentDynamicModel as createCentralDynamicModel,
  resolveAgentModelConfig,
  type AgentEnv,
  type AgentModelConfig,
} from "../../../src/lib/agent/model-config";

/**
 * Eva's thin wrapper around the central per-agent model configuration
 * (issue #219). Eva resolves `EVA_AGENT_LLM_*` first, falls back to the
 * legacy shared `WHATSAPP_AGENT_LLM_*`, then to the shared default.
 *
 * Environment variables are read lazily per call, never at module load.
 */

export type ModelConfig = AgentModelConfig;

export function resolveModelConfig(env: AgentEnv): ModelConfig {
  return resolveAgentModelConfig("eva", env);
}

export function createDynamicModel() {
  return createCentralDynamicModel("eva");
}
