import { useMemo } from 'react';

import type { GameMode } from '../game/mode';

import { rulebook } from './rulebook';
import { teamNamesOf } from './teams';
import { TextPage } from './TextPage';
import { useTeams } from './useTeams';

/** The rulebook text for a match's rules. The Rules route wraps it in a screen. */
export const RulesBody = ({
  mode,
}: {
  /** Rules of the current match; the text quotes its numbers. */
  mode: Readonly<GameMode>;
}) => {
  const teams = useTeams();
  const sections = useMemo(
    () => rulebook(mode, teamNamesOf(teams)),
    [mode, teams]
  );
  return <TextPage sections={sections} />;
};
