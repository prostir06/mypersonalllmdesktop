import { getChatDesktopCards } from './cardsChatDesktop';
import { getProviderCards } from './cardsProviders';
import { getRagMemoryCards } from './cardsRagMemory';
import { getSettingsCards } from './cardsSettings';
import { getLiveSystemMetadata } from './liveMetadata';
import type { KnowledgeCard } from './types';

export function getCuratedKnowledgeCards(): KnowledgeCard[] {
  const metadata = getLiveSystemMetadata();
  const settings = getSettingsCards(metadata);
  // Keep this card last so catalog order and version hash stay unchanged.
  const toolsEnabledId = 'setting.tools_enabled';

  return [
    ...getProviderCards(metadata),
    ...settings.filter((card) => card.id !== toolsEnabledId),
    ...getRagMemoryCards(metadata),
    ...getChatDesktopCards(metadata),
    ...settings.filter((card) => card.id === toolsEnabledId),
  ];
}
