interface ModelPricing {
  promptPerMillion: number;
  completionPerMillion: number;
}

const PRICING_MAP: Record<string, ModelPricing> = {
  // OpenAI
  'gpt-4o-mini': { promptPerMillion: 0.15, completionPerMillion: 0.60 },
  'gpt-4o': { promptPerMillion: 2.50, completionPerMillion: 10.00 },
  'gpt-4.1': { promptPerMillion: 2.00, completionPerMillion: 8.00 },
  'gpt-4.1-mini': { promptPerMillion: 0.40, completionPerMillion: 1.60 },
  'gpt-4.1-nano': { promptPerMillion: 0.10, completionPerMillion: 0.40 },
  'gpt-5': { promptPerMillion: 1.25, completionPerMillion: 10.00 },
  'gpt-5-mini': { promptPerMillion: 0.25, completionPerMillion: 2.00 },
  'o1': { promptPerMillion: 15.00, completionPerMillion: 60.00 },
  'o3': { promptPerMillion: 2.00, completionPerMillion: 8.00 },
  'o3-mini': { promptPerMillion: 1.10, completionPerMillion: 4.40 },
  'o4-mini': { promptPerMillion: 1.10, completionPerMillion: 4.40 },
  'gpt-3.5-turbo': { promptPerMillion: 0.50, completionPerMillion: 1.50 },

  // Google Gemini
  'gemini-2.5-flash': { promptPerMillion: 0.30, completionPerMillion: 2.50 },
  'gemini-2.5-pro': { promptPerMillion: 1.25, completionPerMillion: 10.00 },
  'gemini-2.0-flash': { promptPerMillion: 0.10, completionPerMillion: 0.40 },
  'gemini-2.0-flash-exp': { promptPerMillion: 0.10, completionPerMillion: 0.40 },
  'gemini-1.5-flash': { promptPerMillion: 0.075, completionPerMillion: 0.30 },
  'gemini-1.5-pro': { promptPerMillion: 1.25, completionPerMillion: 5.00 },

  // Anthropic Claude
  'claude-sonnet-4-5': { promptPerMillion: 3.00, completionPerMillion: 15.00 },
  'claude-haiku-4-5': { promptPerMillion: 0.80, completionPerMillion: 4.00 },
  'claude-sonnet-4': { promptPerMillion: 3.00, completionPerMillion: 15.00 },
  'claude-opus-4': { promptPerMillion: 15.00, completionPerMillion: 75.00 },
  'claude-3-5-sonnet-20241022': { promptPerMillion: 3.00, completionPerMillion: 15.00 },
  'claude-3-5-sonnet': { promptPerMillion: 3.00, completionPerMillion: 15.00 },
  'claude-3.5-sonnet': { promptPerMillion: 3.00, completionPerMillion: 15.00 },
  'claude-3-5-haiku-20241022': { promptPerMillion: 0.80, completionPerMillion: 4.00 },
  'claude-3-5-haiku': { promptPerMillion: 0.80, completionPerMillion: 4.00 },
  'claude-3.5-haiku': { promptPerMillion: 0.80, completionPerMillion: 4.00 },
};

const SHARED_KEY_FALLBACK_PRICING: ModelPricing = {
  promptPerMillion: 5.00,
  completionPerMillion: 15.00,
};

export function estimateSharedKeyFallbackCost(
  promptTokens: number,
  completionTokens: number
): number {
  const promptCost = (promptTokens / 1_000_000) * SHARED_KEY_FALLBACK_PRICING.promptPerMillion;
  const completionCost =
    (completionTokens / 1_000_000) * SHARED_KEY_FALLBACK_PRICING.completionPerMillion;
  return Math.round((promptCost + completionCost) * 1000000) / 1000000;
}

export function getSupportedPricingModels(): string[] {
  return Object.keys(PRICING_MAP);
}

export function calculateTokenCost(
  model: string,
  promptTokens: number,
  completionTokens: number
): number | undefined {
  if (!model || typeof model !== 'string') return undefined;

  const normalized = model.toLowerCase().trim();

  if (
    normalized.startsWith('ollama') ||
    normalized.includes(':') ||
    normalized.startsWith('llama') ||
    normalized.startsWith('mistral') ||
    normalized.startsWith('qwen') ||
    normalized.startsWith('phi')
  ) {
    return 0;
  }

  let pricing: ModelPricing | undefined = PRICING_MAP[normalized];

  if (!pricing) {
    const stripped = normalized.replace(/-\d{8}$/, '').replace(/-\d{4}-\d{2}-\d{2}$/, '');
    if (stripped !== normalized) pricing = PRICING_MAP[stripped];
  }

  if (!pricing) {
    let bestKey = '';
    for (const key of Object.keys(PRICING_MAP)) {
      if (key.length <= bestKey.length) continue;
      if (normalized.startsWith(`${key}-`) || normalized.startsWith(`${key}.`)) {
        bestKey = key;
        pricing = PRICING_MAP[key];
      }
    }
  }

  if (!pricing) return undefined;

  const promptCost = (promptTokens / 1_000_000) * pricing.promptPerMillion;
  const completionCost = (completionTokens / 1_000_000) * pricing.completionPerMillion;
  const total = promptCost + completionCost;
  return Math.round(total * 1000000) / 1000000;
}
