// @vitest-environment node
/**
 * eve 1.x dynamic model tests (issue #222, design D3, spec S3).
 *
 * `createAgentDynamicModel` is an opaque `defineDynamic` sentinel the vitest
 * resolver cannot execute; the per-agent logic lives behind the exported pure
 * `resolveDynamicModel(agentId, sessionId)` each sentinel delegates to. These
 * tests cover every root agent through that public surface: precedence per
 * agent, isolation between agents, lazy `process.env` reads on every call, and
 * the resolved LanguageModel handle.
 */
import { afterEach, describe, expect, it } from "vitest";

import { resolveDynamicModel } from "../../src/lib/agent/model-config";

const AGENTS = ["eva", "mora", "clara", "nora"] as const;

const ENV_KEYS = [
  "WHATSAPP_AGENT_LLM_MODEL",
  "WHATSAPP_AGENT_LLM_BASE_URL",
  "WHATSAPP_AGENT_LLM_API_KEY",
  "WHATSAPP_AGENT_LLM_CONTEXT_TOKENS",
  ...AGENTS.flatMap((agentId) => [
    `${agentId.toUpperCase()}_AGENT_LLM_MODEL`,
    `${agentId.toUpperCase()}_AGENT_LLM_BASE_URL`,
    `${agentId.toUpperCase()}_AGENT_LLM_API_KEY`,
    `${agentId.toUpperCase()}_AGENT_LLM_CONTEXT_TOKENS`,
  ]),
];

afterEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
});

describe("resolveDynamicModel (eve 1.x dynamic model)", () => {
  it.each(AGENTS)("resolves the shared default model for %s", (agentId) => {
    const resolved = resolveDynamicModel(agentId, "session-1");
    expect(resolved.modelContextWindowTokens).toBe(64000);
    expect((resolved.model as { provider?: string }).provider).toMatch(
      /^openai-compatible/, 
    );
    expect((resolved.model as { modelId?: string }).modelId).toBe(
      "deepseek-v4-flash",
    );
  });

  it.each(AGENTS)(
    "resolves %s own variable before the legacy shared one",
    (agentId) => {
      process.env[`${agentId.toUpperCase()}_AGENT_LLM_MODEL`] = `model-${agentId}`;
      process.env.WHATSAPP_AGENT_LLM_MODEL = "model-shared";
      const resolved = resolveDynamicModel(agentId, "session-1");
      expect((resolved.model as { modelId?: string }).modelId).toBe(
        `model-${agentId}`,
      );
    },
  );

  it("isolates agents: one agent override does not leak into another", () => {
    process.env.CLARA_AGENT_LLM_MODEL = "model-clara";
    for (const agentId of ["eva", "mora", "nora"] as const) {
      expect(
        (
          resolveDynamicModel(agentId, "session-1").model as {
            modelId?: string;
          }
        ).modelId,
      ).toBe("deepseek-v4-flash");
    }
  });

  it("falls back to the legacy shared model when the agent variable is absent", () => {
    process.env.WHATSAPP_AGENT_LLM_MODEL = "model-shared";
    for (const agentId of AGENTS) {
      expect(
        (
          resolveDynamicModel(agentId, "session-1").model as {
            modelId?: string;
          }
        ).modelId,
      ).toBe("model-shared");
    }
  });

  it("re-reads process.env on every call (lazy, never cached at import)", () => {
    const first = resolveDynamicModel("nora", "session-watch");
    const before = (first.model as { modelId?: string }).modelId;
    process.env.NORA_AGENT_LLM_MODEL = "model-late";
    const second = resolveDynamicModel("nora", "session-watch");
    expect(before).toBe("deepseek-v4-flash");
    expect((second.model as { modelId?: string }).modelId).toBe("model-late");
  });

  it("overrides the context window when the agent context variable is set", () => {
    process.env.EVA_AGENT_LLM_CONTEXT_TOKENS = "32000";
    expect(resolveDynamicModel("eva", "session-1").modelContextWindowTokens).toBe(
      32000,
    );
    process.env.WHATSAPP_AGENT_LLM_CONTEXT_TOKENS = "128000";
    expect(resolveDynamicModel("mora", "session-1").modelContextWindowTokens).toBe(
      128000,
    );
  });

  it("keeps the session id out of the model handle but resolves a fresh provider", () => {
    const a = resolveDynamicModel("eva", "session-a");
    const b = resolveDynamicModel("eva", "session-b");
    expect(a.model).not.toBe(b.model);
    expect((a.model as { modelId?: string }).modelId).toBe(
      (b.model as { modelId?: string }).modelId,
    );
  });
});
