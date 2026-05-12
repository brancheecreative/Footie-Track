import React from 'react';
import { getPlayerStats } from '../services/playerStats';
import { PlayerModal } from './PlayerModal';

function PlayerProfileModal({ player, weeks, allPlayers, ...rest }) {
  const stats = getPlayerStats(player.id, weeks, allPlayers);

  return (
    <PlayerModal
      player={player}
      stats={stats}
      weeks={weeks}
      allPlayers={allPlayers}
      {...rest}
    />
  );
}

export { PlayerProfileModal };
