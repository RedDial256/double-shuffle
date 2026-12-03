import { useMemo } from 'react';

import { useSettingsStore } from './settingsStore';
import { type Team, teamsFromLooks } from './teams';

/** Both teams' names, colours and symbols, as picked in Settings. */
export const useTeams = (): readonly [Team, Team] => {
  const teamLooks = useSettingsStore((state) => state.teamLooks);
  return useMemo(() => teamsFromLooks(teamLooks), [teamLooks]);
};
