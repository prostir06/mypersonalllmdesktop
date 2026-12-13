import type { TourStep } from '../types/tour';
import { messages } from '../i18n/messages';
import type { Locale } from '../i18n/locales';
import type { MessageKey } from '../i18n/messages';

export { CURRENT_TOUR_VERSION, TOUR_STORAGE_KEY } from './tourVersion';

type TourCopy = {
  id: string;
  target: string;
  titleKey: MessageKey;
  contentKey: MessageKey;
  placement: TourStep['placement'];
  isNew?: boolean;
};

const TOUR_STEP_DEFS: TourCopy[] = [
  {
    id: 'sidebar-search',
    target: '[data-tour="sidebar-search"]',
    titleKey: 'tour.sidebarSearchTitle',
    contentKey: 'tour.sidebarSearchContent',
    placement: 'right',
  },
  {
    id: 'model-selector',
    target: '[data-tour="model-selector"]',
    titleKey: 'tour.modelSelectorTitle',
    contentKey: 'tour.modelSelectorContent',
    placement: 'bottom',
  },
  {
    id: 'tools-toggle',
    target: '[data-tour="tools-toggle"]',
    titleKey: 'tour.toolsToggleTitle',
    contentKey: 'tour.toolsToggleContent',
    placement: 'bottom',
    isNew: true,
  },
  {
    id: 'web-search-toggle',
    target: '[data-tour="web-search-toggle"]',
    titleKey: 'tour.webSearchToggleTitle',
    contentKey: 'tour.webSearchToggleContent',
    placement: 'bottom',
    isNew: true,
  },
  {
    id: 'message-input',
    target: '[data-tour="message-input"]',
    titleKey: 'tour.messageInputTitle',
    contentKey: 'tour.messageInputContent',
    placement: 'top',
  },
  {
    id: 'header-actions',
    target: '[data-tour="header-actions"]',
    titleKey: 'tour.headerActionsTitle',
    contentKey: 'tour.headerActionsContent',
    placement: 'bottom',
  },
];

function resolveTourCopy(locale: Locale, key: MessageKey): string {
  const value = key.split('.').reduce<unknown>((node, part) => {
    if (node && typeof node === 'object' && part in node) {
      return (node as Record<string, unknown>)[part];
    }
    return undefined;
  }, messages[locale]);
  return typeof value === 'string' ? value : key;
}

export function buildProductTourSteps(locale: Locale = 'uk'): TourStep[] {
  return TOUR_STEP_DEFS.map((def) => ({
    id: def.id,
    target: def.target,
    title: resolveTourCopy(locale, def.titleKey),
    content: resolveTourCopy(locale, def.contentKey),
    placement: def.placement,
    ...(def.isNew ? { isNew: true } : {}),
  }));
}

/** Default Ukrainian steps for tests and non-i18n callers. */
export const productTourSteps: TourStep[] = buildProductTourSteps('uk');
