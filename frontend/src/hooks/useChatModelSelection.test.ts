import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import type { ChangeEvent } from 'react';
import { modelsAPI } from '../services/api';
import { useModels } from './useModels';
import { useChatModelSelection } from './useChatModelSelection';

vi.mock('../services/api', () => ({
  modelsAPI: {
    getRemote: vi.fn(),
  },
}));

vi.mock('./useModels', () => ({
  useModels: vi.fn(),
}));

describe('useChatModelSelection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useModels).mockReturnValue({
      data: [
        {
          id: 1,
          name: 'gemma4:latest (DB)',
          model_id: 'gemma4:latest',
          provider: 'ollama',
          supports_tools: false,
          supports_vision: true,
        },
        {
          id: 2,
          name: 'GPT-4o',
          model_id: 'gpt-4o',
          provider: 'openai',
          supports_tools: true,
          supports_vision: true,
        },
      ],
    } as ReturnType<typeof useModels>);
  });

  it('fetches remote Ollama models once on provider switch and preserves/deduplicates capabilities', async () => {
    vi.mocked(modelsAPI.getRemote).mockResolvedValue({
      data: [
        {
          id: 'gemma4:latest',
          name: 'gemma4:latest',
          supports_tools: true,
          supports_vision: true,
        },
        {
          id: 'custom-vl:7b',
          name: 'custom-vl:7b',
          supports_tools: true,
          supports_vision: false,
        },
      ],
    } as Awaited<ReturnType<typeof modelsAPI.getRemote>>);

    const { result } = renderHook(() => useChatModelSelection({}));

    act(() => {
      result.current.handleProviderChange({
        target: { value: 'ollama' },
      } as ChangeEvent<HTMLSelectElement>);
    });

    await waitFor(() => {
      expect(result.current.availableModels.length).toBe(2);
    });

    expect(modelsAPI.getRemote).toHaveBeenCalledTimes(1);

    const gemmaEntries = result.current.catalogModels.filter(
      (m) => m.model_id === 'gemma4:latest'
    );
    expect(gemmaEntries).toHaveLength(1);
    expect(gemmaEntries[0].supports_tools).toBe(true);

    const customEntry = result.current.catalogModels.find(
      (m) => m.model_id === 'custom-vl:7b'
    );
    expect(customEntry).toMatchObject({
      model_id: 'custom-vl:7b',
      supports_tools: true,
      supports_vision: false,
    });
  });
});
