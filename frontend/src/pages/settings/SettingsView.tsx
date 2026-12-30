/**
 * Сторінка налаштувань AI — провайдер, модель, температура, system prompt, каталог моделей.
 */
import React, { useEffect, useState, useMemo, type FormEvent, type ChangeEvent } from 'react';
import { Container, Tabs, Tab, Alert, Spinner } from 'react-bootstrap';
import { toast } from 'react-toastify';
import type { AxiosError } from 'axios';
import { useSettings, useUpdateSettings } from '../../hooks/useSettings';
import { useModels } from '../../hooks/useModels';
import { modelsAPI } from '../../services/api';
import { catalogModelsToOptions, type ModelOption } from '../../utils/catalogModelOptions';
import GeneralSettingsTab from '../../components/settings/GeneralSettingsTab';
import ApiKeysTab from '../../components/settings/ApiKeysTab';
import ModelCatalog from '../../components/settings/ModelCatalog';
import UserMemoryCard from '../../components/settings/UserMemoryCard';
import DesktopUpdatesCard from '../../components/settings/DesktopUpdatesCard';
import AdminTeamTab from '../../components/settings/AdminTeamTab';
import McpServersTab from '../../components/settings/McpServersTab';
import { usersAPI } from '../../services/api/users';
import type { SettingsUpdatePayload } from '../../types/api';
import type { EmbeddingProviderPref } from '../../components/settings/RagStatusCard';
import { parseFiniteInt, parseFiniteNumber } from '../../utils/parseFiniteNumber';
import { isElectronApp } from '../../types/electron';
import { useI18n } from '../../i18n/I18nContext';

export const ALLOWED_PROVIDERS = new Set(['openai', 'ollama', 'gemini', 'anthropic']);
export const VALID_TABS = new Set(['general', 'api-keys', 'models', 'memory', 'mcp', 'updates', 'team']);

export function normalizeProvider(raw: string | undefined): string {
  const prov = raw || 'openai';
  return ALLOWED_PROVIDERS.has(prov) ? prov : 'openai';
}

interface SettingsViewProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const SettingsView: React.FC<SettingsViewProps> = ({ activeTab, onTabChange }) => {
  const { t } = useI18n();
  const { data: settingsData, isLoading: isLoadingSettings } = useSettings();
  const updateSettingsMutation = useUpdateSettings();
  const { data: catalogModels = [] } = useModels();

  const [provider, setProvider] = useState('openai');
  const [embeddingProvider, setEmbeddingProvider] = useState<EmbeddingProviderPref>('auto');
  const [model, setModel] = useState('');
  const [remoteModels, setRemoteModels] = useState<ModelOption[]>([]);
  const [ollamaHost, setOllamaHost] = useState('http://127.0.0.1:11434/v1/chat/completions');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(4096);
  const [systemPrompt, setSystemPrompt] = useState('');
  const [toolsEnabled, setToolsEnabled] = useState(true);
  const [hasOpenaiKey, setHasOpenaiKey] = useState(false);
  const [error, setError] = useState('');
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<'ok' | 'error' | null>(null);
  const [hydratedKey, setHydratedKey] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [savingProvider, setSavingProvider] = useState<'gemini' | 'claude' | null>(null);

  useEffect(() => {
    let cancelled = false;
    usersAPI
      .getMe()
      .then((response) => {
        if (!cancelled) setIsAdmin(response.data.role === 'admin');
      })
      .catch((err: unknown) => {
        if (!cancelled) setIsAdmin(false);
        console.warn('Settings: failed to load profile role:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const settingsFingerprint = settingsData
    ? [
        settingsData.default_provider,
        settingsData.embedding_provider,
        settingsData.default_model,
        settingsData.temperature,
        settingsData.max_tokens,
        settingsData.default_ollama_host,
        settingsData.system_prompt,
        settingsData.has_openai_api_key,
        settingsData.has_gemini_api_key,
        settingsData.has_anthropic_api_key,
        settingsData.tools_enabled ?? settingsData.toolsEnabled,
      ].join('|')
    : '';

  // Adjust form when server settings change (React “adjust state during render”).
  if (settingsData && settingsFingerprint !== hydratedKey) {
    setHydratedKey(settingsFingerprint);
    setProvider(normalizeProvider(settingsData.default_provider));
    const ep = settingsData.embedding_provider;
    setEmbeddingProvider(
      ep === 'openai' || ep === 'ollama' || ep === 'fallback' ? ep : 'auto'
    );
    setModel(settingsData.default_model || '');
    setTemperature(parseFiniteNumber(settingsData.temperature, 0.7));
    setMaxTokens(parseFiniteInt(settingsData.max_tokens, 4096, 1));
    setOllamaHost(
      settingsData.default_ollama_host ||
        'http://127.0.0.1:11434/v1/chat/completions'
    );
    setSystemPrompt(String(settingsData.system_prompt || ''));
    const serverTools = settingsData.tools_enabled ?? settingsData.toolsEnabled;
    setToolsEnabled(serverTools !== undefined ? Boolean(serverTools) : true);
    setHasOpenaiKey(Boolean(settingsData.has_openai_api_key));
  }

  const catalogOptions = useMemo(
    () => catalogModelsToOptions(catalogModels, provider),
    [catalogModels, provider]
  );

  const currentModels =
    provider === 'ollama' && remoteModels.length > 0
      ? remoteModels
      : catalogOptions;

  const activeModel = currentModels.some((opt) => opt.value === model)
    ? model
    : currentModels[0]?.value || '';

  const handleProviderChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setProvider(val);
    setRemoteModels([]);
    const options = catalogModelsToOptions(catalogModels, val);
    setModel(options[0]?.value || '');
  };

  const handleFetchRemoteModels = async () => {
    setLoadingRemote(true);
    setError('');
    setOllamaStatus(null);
    try {
      const response = await modelsAPI.getRemote('ollama', ollamaHost);
      const raw = Array.isArray(response.data)
        ? response.data
        : response.data?.models || [];
      const fetched: ModelOption[] = raw.map((m) => ({
        value: String(m.id || m.name || m.value || ''),
        label: String(m.name || m.id || m.label || ''),
      }));
      setRemoteModels(fetched);
      if (fetched.length > 0) {
        setModel(fetched[0].value);
        setOllamaStatus('ok');
        toast.success(t('settingsUi.view.ollamaFound', { count: fetched.length }));
      } else {
        setOllamaStatus('error');
        setError(t('settingsUi.view.ollamaEmpty'));
      }
    } catch (err: unknown) {
      setOllamaStatus('error');
      const ax = err as AxiosError<{ error?: string }>;
      setError(
        ax.response?.data?.error ||
          t('settingsUi.view.ollamaConnectError')
      );
    } finally {
      setLoadingRemote(false);
    }
  };

  const handleSaveGeneral = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const payload: SettingsUpdatePayload = {
        default_provider: provider,
        embedding_provider: embeddingProvider,
        default_model: activeModel,
        temperature: Number(temperature),
        max_tokens: Number(maxTokens),
        default_ollama_host: ollamaHost,
        system_prompt: systemPrompt,
        tools_enabled: toolsEnabled,
      };
      await updateSettingsMutation.mutateAsync(payload);
      toast.success(t('settingsUi.view.savedSuccess'));
    } catch (err: unknown) {
      console.error('Failed to save settings:', err);
      const ax = err as AxiosError<{ error?: string }> & { message?: string };
      const msg = ax.response?.data?.error || ax.message || t('settingsUi.view.saveError');
      setError(msg);
      toast.error(msg);
    }
  };

  const handleSaveOpenaiKey = async (key: string, clear: boolean) => {
    try {
      await updateSettingsMutation.mutateAsync({
        openai_api_key: key,
        clear_openai_key: clear,
        clear_openai_api_key: clear,
      });
      setHasOpenaiKey(!clear && Boolean(key.trim()));
      toast.success(clear ? t('settingsUi.view.openaiCleared') : t('settingsUi.view.openaiSaved'));
    } catch (err: unknown) {
      console.error('Failed to save OpenAI API key:', err);
      const ax = err as AxiosError<{ error?: string }> & { message?: string };
      const msg = ax.response?.data?.error || ax.message || t('settingsUi.view.openaiError');
      setError(msg);
      toast.error(msg);
      throw err;
    }
  };

  const handleSaveGeminiKey = async (key: string) => {
    setSavingProvider('gemini');
    try {
      await updateSettingsMutation.mutateAsync({ gemini_api_key: key });
      toast.success(t('settingsUi.view.geminiSaved'));
    } catch (err: unknown) {
      console.error('Failed to save Gemini API key:', err);
      const ax = err as AxiosError<{ error?: string }> & { message?: string };
      const msg = ax.response?.data?.error || ax.message || t('settingsUi.view.geminiSaveError');
      setError(msg);
      toast.error(msg);
      throw err;
    } finally {
      setSavingProvider(null);
    }
  };

  const handleClearGeminiKey = async () => {
    setSavingProvider('gemini');
    try {
      await updateSettingsMutation.mutateAsync({ clear_gemini_api_key: true });
      toast.success(t('settingsUi.view.geminiCleared'));
    } catch (err: unknown) {
      console.error('Failed to clear Gemini API key:', err);
      const ax = err as AxiosError<{ error?: string }> & { message?: string };
      const msg = ax.response?.data?.error || ax.message || t('settingsUi.view.geminiClearError');
      setError(msg);
      toast.error(msg);
      throw err;
    } finally {
      setSavingProvider(null);
    }
  };

  const handleSaveClaudeKey = async (key: string) => {
    setSavingProvider('claude');
    try {
      await updateSettingsMutation.mutateAsync({ anthropic_api_key: key });
      toast.success(t('settingsUi.view.claudeSaved'));
    } catch (err: unknown) {
      console.error('Failed to save Claude API key:', err);
      const ax = err as AxiosError<{ error?: string }> & { message?: string };
      const msg = ax.response?.data?.error || ax.message || t('settingsUi.view.claudeSaveError');
      setError(msg);
      toast.error(msg);
      throw err;
    } finally {
      setSavingProvider(null);
    }
  };

  const handleClearClaudeKey = async () => {
    setSavingProvider('claude');
    try {
      await updateSettingsMutation.mutateAsync({ clear_anthropic_api_key: true });
      toast.success(t('settingsUi.view.claudeCleared'));
    } catch (err: unknown) {
      console.error('Failed to clear Claude API key:', err);
      const ax = err as AxiosError<{ error?: string }> & { message?: string };
      const msg = ax.response?.data?.error || ax.message || t('settingsUi.view.claudeClearError');
      setError(msg);
      toast.error(msg);
      throw err;
    } finally {
      setSavingProvider(null);
    }
  };

  if (isLoadingSettings) {
    return (
      <Container className="py-5 text-center">
        <Spinner animation="border" variant="primary" />
        <p className="text-muted mt-2">{t('settingsUi.view.loading')}</p>
      </Container>
    );
  }

  return (
    <Container className="py-4" style={{ maxWidth: 740 }}>
      <h4 className="fw-bold mb-4">{t('settings.title')}</h4>

      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')} className="mb-3">
          {error}
        </Alert>
      )}

      <Tabs
        activeKey={activeTab === 'team' && !isAdmin ? 'general' : activeTab}
        onSelect={(k) => k && onTabChange(k)}
        id="settings-tabs"
        className="mb-4"
        mountOnEnter
        unmountOnExit={false}
      >
        <Tab eventKey="general" title={t('settings.tabGeneral')}>
          <GeneralSettingsTab
            provider={provider}
            activeModel={activeModel}
            currentModels={currentModels}
            ollamaHost={ollamaHost}
            loadingRemote={loadingRemote}
            ollamaStatus={ollamaStatus}
            temperature={temperature}
            maxTokens={maxTokens}
            systemPrompt={systemPrompt}
            isSaving={updateSettingsMutation.isPending}
            error={error}
            ragEmbeddingMode={settingsData?.rag_embedding_mode}
            hasOpenaiKey={hasOpenaiKey}
            embeddingProvider={embeddingProvider}
            onEmbeddingProviderChange={setEmbeddingProvider}
            tools_enabled={toolsEnabled}
            onToolsEnabledChange={setToolsEnabled}
            onProviderChange={handleProviderChange}
            onModelChange={setModel}
            onOllamaHostChange={(value) => {
              setOllamaHost(value);
              setOllamaStatus(null);
            }}
            onFetchRemoteModels={handleFetchRemoteModels}
            onTemperatureChange={setTemperature}
            onMaxTokensChange={setMaxTokens}
            onSystemPromptChange={setSystemPrompt}
            onSubmit={handleSaveGeneral}
          />
        </Tab>

        <Tab eventKey="api-keys" title={t('settings.tabApiKeys')}>
          <ApiKeysTab
            hasOpenaiKey={hasOpenaiKey}
            onSaveOpenaiKey={handleSaveOpenaiKey}
            hasGeminiKey={Boolean(settingsData?.has_gemini_api_key)}
            isSavingGemini={savingProvider === 'gemini'}
            onSaveGeminiKey={handleSaveGeminiKey}
            onClearGeminiKey={handleClearGeminiKey}
            hasClaudeKey={Boolean(settingsData?.has_anthropic_api_key)}
            isSavingClaude={savingProvider === 'claude'}
            onSaveClaudeKey={handleSaveClaudeKey}
            onClearClaudeKey={handleClearClaudeKey}
          />
        </Tab>

        <Tab eventKey="models" title={t('settings.tabModels')}>
          <div className="glass-panel p-4 mb-3">
            <h6
              className="fw-semibold mb-3 text-muted text-uppercase"
              style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}
            >
              {t('settingsUi.view.modelsHeading')}
            </h6>
            <ModelCatalog />
          </div>
        </Tab>

        <Tab eventKey="memory" title={t('settings.tabMemory')}>
          <UserMemoryCard />
        </Tab>

        <Tab eventKey="mcp" title={t('settings.tabMcp')}>
          <McpServersTab />
        </Tab>

        <Tab eventKey="updates" title={t('settings.tabUpdates')}>
          <div id="desktop-updates">
            {isElectronApp() ? (
              <DesktopUpdatesCard />
            ) : (
              <div className="glass-panel p-4 text-muted small">
                {t('settingsUi.view.updatesDesktopOnly')}
              </div>
            )}
          </div>
        </Tab>
        {isAdmin && (
          <Tab eventKey="team" title={t('settings.tabTeam')}>
            <AdminTeamTab />
          </Tab>
        )}
      </Tabs>
    </Container>
  );
};

export default SettingsView;
