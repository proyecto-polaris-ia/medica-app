// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { resolveAgentModelConfig } from '../../src/lib/agent/model-config';

const AGENT_ENV = {
  eva: 'EVA_AGENT_LLM_MODEL',
  mora: 'MORA_AGENT_LLM_MODEL',
  clara: 'CLARA_AGENT_LLM_MODEL',
  nora: 'NORA_AGENT_LLM_MODEL',
} as const;

describe('resolveAgentModelConfig', () => {
  it('resolves the shared default (model and 64000 tokens) with no env at all', () => {
    expect(resolveAgentModelConfig('eva', {})).toEqual({
      apiKey: '',
      baseURL: '',
      modelName: 'deepseek-v4-flash',
      contextWindowTokens: 64000,
    });
  });

  it('prefers the agent-specific model over the legacy shared one', () => {
    const config = resolveAgentModelConfig('eva', {
      EVA_AGENT_LLM_MODEL: 'model-eva',
      WHATSAPP_AGENT_LLM_MODEL: 'model-shared',
    });
    expect(config.modelName).toBe('model-eva');
    expect(config.modelName).not.toBe('model-shared');
  });

  it.each(['eva', 'mora', 'nora'] as const)(
    'is isolated: setting CLARA_AGENT_LLM_MODEL does not change %s',
    (agentId) => {
      const config = resolveAgentModelConfig(agentId, {
        CLARA_AGENT_LLM_MODEL: 'model-clara',
      });
      expect(config.modelName).toBe('deepseek-v4-flash');
    },
  );

  it('falls back to the legacy shared model when the agent variable is absent', () => {
    for (const agentId of ['eva', 'mora', 'clara', 'nora'] as const) {
      expect(
        resolveAgentModelConfig(agentId, {
          WHATSAPP_AGENT_LLM_MODEL: 'model-shared',
        }).modelName,
      ).toBe('model-shared');
    }
  });

  it('resolves each agent own variable independently', () => {
    for (const [agentId, envName] of Object.entries(AGENT_ENV)) {
      expect(
        resolveAgentModelConfig(
          agentId as keyof typeof AGENT_ENV,
          { [envName]: `model-${agentId}` },
        ).modelName,
      ).toBe(`model-${agentId}`);
    }
  });

  it('strips a provider prefix from the configured model id', () => {
    expect(
      resolveAgentModelConfig('eva', {
        EVA_AGENT_LLM_MODEL: 'opencode-go/deepseek-v4-flash',
      }).modelName,
    ).toBe('deepseek-v4-flash');
  });

  it('defaults contextWindowTokens to 64000 per agent', () => {
    for (const agentId of ['eva', 'mora', 'clara', 'nora'] as const) {
      expect(resolveAgentModelConfig(agentId, {}).contextWindowTokens).toBe(
        64000,
      );
    }
  });

  it('honors the per-agent context token override', () => {
    expect(
      resolveAgentModelConfig('clara', {
        CLARA_AGENT_LLM_CONTEXT_TOKENS: '131072',
      }).contextWindowTokens,
    ).toBe(131072);
    expect(
      resolveAgentModelConfig('clara', {
        CLARA_AGENT_LLM_CONTEXT_TOKENS: '131072',
        WHATSAPP_AGENT_LLM_MODEL: 'model-shared',
      }).contextWindowTokens,
    ).toBe(131072);
  });

  it('keeps other agents on their own context tokens when one agent overrides', () => {
    const eva = resolveAgentModelConfig('eva', {
      CLARA_AGENT_LLM_CONTEXT_TOKENS: '131072',
    });
    expect(eva.contextWindowTokens).toBe(64000);
  });

  it('falls back to the default when the context token value is invalid', () => {
    for (const value of ['', 'abc', '0', '-100', '1.5']) {
      expect(
        resolveAgentModelConfig('nora', {
          NORA_AGENT_LLM_CONTEXT_TOKENS: value,
        }).contextWindowTokens,
      ).toBe(64000);
    }
  });

  it('overrides apiKey per agent with fallback to the shared credential', () => {
    const each = resolveAgentModelConfig('nora', {
      NORA_AGENT_LLM_API_KEY: 'key-nora',
      WHATSAPP_AGENT_LLM_API_KEY: 'key-shared',
    });
    expect(each.apiKey).toBe('key-nora');

    const fallback = resolveAgentModelConfig('nora', {
      WHATSAPP_AGENT_LLM_API_KEY: 'key-shared',
    });
    expect(fallback.apiKey).toBe('key-shared');

    const none = resolveAgentModelConfig('nora', {});
    expect(none.apiKey).toBe('');
  });

  it('overrides baseURL per agent with fallback to the shared endpoint', () => {
    const each = resolveAgentModelConfig('mora', {
      MORA_AGENT_LLM_API_KEY: 'key-mora',
      WHATSAPP_AGENT_LLM_BASE_URL: 'https://llm.example.test/v1',
    });
    expect(each.baseURL).toBe('https://llm.example.test/v1');
    expect(each.apiKey).toBe('key-mora');

    const eachOwn = resolveAgentModelConfig('mora', {
      MORA_AGENT_LLM_BASE_URL: 'https://mora.example.test/v1',
    });
    expect(eachOwn.baseURL).toBe('https://mora.example.test/v1');
  });

  it('reads env at call time, not at module load', () => {
    expect(resolveAgentModelConfig('eva', { EVA_AGENT_LLM_MODEL: 'model-a' }).modelName).toBe(
      'model-a',
    );
    expect(resolveAgentModelConfig('eva', { EVA_AGENT_LLM_MODEL: 'model-b' }).modelName).toBe(
      'model-b',
    );
  });
});
