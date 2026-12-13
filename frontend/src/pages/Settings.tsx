/**
 * Сторінка налаштувань AI — маршрут і query-параметр вкладки.
 */
import React, { useState } from 'react';
import { useInRouterContext, useLocation, useSearchParams } from 'react-router-dom';
import SettingsView, { VALID_TABS } from './settings/SettingsView';

const SettingsWithRouter: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const tabParam = searchParams.get('tab');
  const initialFromHash = location.hash === '#desktop-updates' ? 'updates' : undefined;
  const activeTab = tabParam && VALID_TABS.has(tabParam)
    ? tabParam
    : (initialFromHash || 'general');

  const handleTabChange = (nextTab: string) => {
    if (!VALID_TABS.has(nextTab)) return;
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', nextTab);
        return next;
      },
      { replace: true }
    );
  };

  return <SettingsView activeTab={activeTab} onTabChange={handleTabChange} />;
};

const SettingsWithoutRouter: React.FC = () => {
  const [activeTab, setActiveTab] = useState('general');
  return <SettingsView activeTab={activeTab} onTabChange={setActiveTab} />;
};

const Settings: React.FC = () => {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return <SettingsWithRouter />;
  }
  return <SettingsWithoutRouter />;
};

export default Settings;
