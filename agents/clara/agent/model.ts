import {
  createAgentDynamicModel as createCentralDynamicModel,
  resolveAgentModelConfig,
  type AgentEnv,
  type AgentModelConfig,
} from "../../../src/lib/agent/model-config";

/**
 * Clara's thin wrapper around the central per-agent model configuration
 * (issue #219). Clara resolves `CLARA_AGENT_LLM_*` first, falls back to the
 * legacy shared `WHATSAPP_AGENT_LLM_*`, then to the shared default. The same
 * `CLARA_AGENT_LLM_MODEL` also governs the follow-up draft drafting route
 * (`src/lib/admin/follow-up/draft-llm.ts`).
 *
 * Environment variables are read lazily per call, never at module load.
 */

export type ModelConfig = AgentModelConfig;

export function resolveModelConfig(env: AgentEnv): ModelConfig {
  return resolveAgentModelConfig("clara", env);
}

export function createDynamicModel() {
  return createCentralDynamicModel("clara");
}
