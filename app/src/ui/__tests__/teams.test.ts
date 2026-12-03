import { describe, expect, it } from '@jest/globals';

import {
  defaultTeamLooks,
  sanitizeTeamLooks,
  teamsFromLooks,
  withTeamLook,
} from '../teams';

describe('withTeamLook', () => {
  it('gives a team a free colour and symbol', () => {
    expect(
      withTeamLook(defaultTeamLooks, 1, { color: 'green', symbol: 'heart' })
    ).toEqual([
      { color: 'red', symbol: 'circle' },
      { color: 'green', symbol: 'heart' },
    ]);
  });

  it("swaps when a team picks the other team's colour or symbol", () => {
    expect(
      withTeamLook(defaultTeamLooks, 0, { color: 'blue', symbol: 'cross' })
    ).toEqual([
      { color: 'blue', symbol: 'cross' },
      { color: 'red', symbol: 'circle' },
    ]);
  });

  it('leaves the looks as they are when nothing changes', () => {
    expect(withTeamLook(defaultTeamLooks, 0, { color: 'red' })).toEqual(
      defaultTeamLooks
    );
  });
});

describe('sanitizeTeamLooks', () => {
  it('falls back to red and blue for missing or broken data', () => {
    expect(sanitizeTeamLooks(undefined)).toEqual(defaultTeamLooks);
    expect(sanitizeTeamLooks([{ color: 'red' }])).toEqual(defaultTeamLooks);
    expect(
      sanitizeTeamLooks([
        { color: 'pink', symbol: 'star' },
        { color: 'blue', symbol: 'cross' },
      ])
    ).toEqual(defaultTeamLooks);
  });

  it('never lets two teams share a colour or a symbol', () => {
    expect(
      sanitizeTeamLooks([
        { color: 'green', symbol: 'heart' },
        { color: 'green', symbol: 'circle' },
      ])
    ).toEqual(defaultTeamLooks);
    expect(
      sanitizeTeamLooks([
        { color: 'green', symbol: 'heart' },
        { color: 'orange', symbol: 'heart' },
      ])
    ).toEqual(defaultTeamLooks);
  });
});

describe('teamsFromLooks', () => {
  it('names each team after its colour', () => {
    const teams = teamsFromLooks([
      { color: 'orange', symbol: 'diamond' },
      { color: 'blue', symbol: 'cross' },
    ]);
    expect(teams.map((team) => team.name)).toEqual(['Orange', 'Blue']);
    expect(teams[0].symbol).toBe('diamond');
  });
});
