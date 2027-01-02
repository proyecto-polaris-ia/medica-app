import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";
import { defineDynamic, type DynamicModelContext } from "eve";

/**
 * Central, per-agent resolution of the root agents' LLM model (issue #219).
 *
 * Pure TypeScript: no Next.js imports, no I/O, no side effects at module load.
 * Environment variables are read lazily — `resolveAgentModelConfig` receives
 * the env snapshot from the caller, and `createAgentDynamicModel` re-runs it at
 * every model call, never at import time.
 *
 * Resolution precedence (highest first), where `AGENTE` is the agent id in
 * upper case (EVA, MORA, CLARA, NORA):
 *
 *   <AGENTE>_AGENT_LLM_*  →  WHATSAPP_AGENT_LLM_* (legacy fallback)  →  default
 *
 * Defaults: model `DEFAULT_AGENT_MODEL`, context window
 * `DEFAULT_CONTEXT_WINDOW_TOKENS`. Credentials are shared by default; the
 * per-agent overrides exist for the day an agent migrates to another
 * endpoint.
 *
 * The provider/model prefix (e.g. "opencode-go/deepseek-v4-flash") is
 * stripped once here: the endpoint already comes from `baseURL`.
 */

export type AgentId = "eva" | "mora" | "clara" | "nora";

export const DEFAULT_AGENT_MODEL = "deepseek-v4-flash";

/** DeepSeek V4 Flash has a 64K token context window */
export const DEFAULT_CONTEXT_WINDOW_TOKENS = 64000;

export type AgentModelConfig = {
  apiKey: string;
  baseURL: string;
  modelName: string;
  contextWindowTokens: number;
};

type AgentEnv = Record<string, string | undefined>;

export type { AgentEnv };

const AGENT_IDS = ["eva", "mora", "clara", "nora"] as const;

/** Strips a "provider/model" prefix, keeping the model component only. */
export function stripProviderPrefix(modelId: string): string {
  return modelId.includes("/") ? (modelId.split("/")[1] ?? modelId) : modelId;
}

/** Parses a positive integer context token size; invalid values fall back. */
export function parseContextTokens(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  if (!/^\d+$/.test(value.trim())) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function perAgentEnvName(agentId: AgentId, suffix: string): string {
  return `${agentId.toUpperCase()}_AGENT_LLM_${suffix}`;
}

/**
 * Derives a single agent's provider configuration from the given environment.
 * Pure: the env snapshot travels as a parameter so tests and runtime can vary
 * it per call; this function never reads `process.env` itself.
 */
export function resolveAgentModelConfig(
  agentId: AgentId,
  env: AgentEnv,
): AgentModelConfig {
  const modelId =
    env[perAgentEnvName(agentId, "MODEL")] ??
    env.WHATSAPP_AGENT_LLM_MODEL ??
    DEFAULT_AGENT_MODEL;
  const contextWindowTokens =
    parseContextTokens(
      env[perAgentEnvName(agentId, "CONTEXT_TOKENS")] ??
        env.WHATSAPP_AGENT_LLM_CONTEXT_TOKENS,
    ) ?? DEFAULT_CONTEXT_WINDOW_TOKENS;

  return {
    apiKey: env[perAgentEnvName(agentId, "API_KEY")] ?? env.WHATSAPP_AGENT_LLM_API_KEY ?? "",
    baseURL: env[perAgentEnvName(agentId, "BASE_URL")] ?? env.WHATSAPP_AGENT_LLM_BASE_URL ?? "",
    modelName: stripProviderPrefix(modelId),
    contextWindowTokens,
  };
}

/**
 * OpenAI-compatible provider shared by the root agents. The session id
 * travels as `x-opencode-session` so each agent session keeps its own
 * traceable provider session.
 */
const createOpenCodeProvider = (config: AgentModelConfig, sessionId: string) =>
  createOpenAICompatible({
    apiKey: config.apiKey,
    baseURL: config.baseURL,
    name: "openai-compatible",
    headers: {
      "User-Agent": "medica-app-eve/0.1",
      "x-opencode-session": sessionId,
    },
  });

/**
 * Resolves one step's model for an agent from the current `process.env`.
 * Pure except for the env read; each call re-reads the environment so the
 * per-agent resolution stays lazy, and the session id keys the provider:
 * each agent session keeps its own traceable provider session.
 */
export function resolveDynamicModel(
  agentId: AgentId,
  sessionId: string,
): { model: LanguageModel; modelContextWindowTokens: number } {
  const config = resolveAgentModelConfig(agentId, process.env);
  return {
    model: createOpenCodeProvider(config, sessionId)(config.modelName),
    modelContextWindowTokens: config.contextWindowTokens,
  };
}

/**
 * Dynamic step-level model resolver reused by every `agent.ts` in this repo
 * (eve 1.x form: a function of the session, not an event map). eve runs it
 * before every model call; the resolution itself lives in
 * `resolveDynamicModel`, which is unit-testable without piercing the
 * dynamic-sentinel opacity.
 */
export function createAgentDynamicModel(agentId: AgentId) {
  return defineDynamic((ctx: DynamicModelContext) =>
    resolveDynamicModel(agentId, ctx.session.id),
  );
}

/** All root agent ids, for tooling that enumerates the workspace agents. */
export const ROOT_AGENT_IDS = AGENT_IDS;
