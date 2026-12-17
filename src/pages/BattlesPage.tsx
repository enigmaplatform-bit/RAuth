import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { LiveBattle, ThemeConfig } from '../types';
import { getLiveBattleById, getLiveBattles } from '../data/api';
import { fetchServerBattleState } from '../lib/streamClient';
import { isDemoModeEnabled, isSupabaseConfigured } from '../lib/supabase';
import { TikTokLiveBattleSection } from '../components/TikTokLiveBattleSection';
import { LiveBattleView } from '../components/LiveBattleView';

interface BattlesPageProps {
  config: ThemeConfig;
}

export const BattlesPage: React.FC<BattlesPageProps> = ({ config }) => {
  const { id } = useParams<{ id: string }>();
  const [activeBattle, setActiveBattle] = useState<LiveBattle | null>(null);
  const isDemo = isDemoModeEnabled && !isSupabaseConfigured;

  useEffect(() => {
    if (!id) return;
    let active = true;

    async function resolveBattle() {
      if (!isDemo) {
        try {
          const srv = await fetchServerBattleState(id!);
          if (active && srv) {
            setActiveBattle({
              id: srv.id,
              title: srv.title,
              category: srv.category,
              viewerCount: srv.viewerCount || '0',
              round: srv.round || 1,
              maxRounds: srv.maxRounds || 3,
              roundTimeLeft: srv.roundTimeLeft || 0,
              roundStartedAt: srv.roundStartedAt,
              roundEndsAt: srv.roundEndsAt,
              roundDurationSeconds: srv.roundDurationSeconds,
              status: srv.status,
              winnerSide: srv.winnerSide,
              streamCallId: srv.streamCallId,
              streamCallType: srv.streamCallType,
              hypeBalance: srv.hypeBalance ?? 50,
              creatorLeft: {
                id: srv.creatorLeft?.id || '',
                name: srv.creatorLeft?.name || 'Left Creator',
                handle: srv.creatorLeft?.handle || '@left',
                avatar: srv.creatorLeft?.avatar || '',
                verified: Boolean(srv.creatorLeft?.verified),
                score: srv.scoreLeft || 0,
                streak: 0,
                currentCombo: 0,
                activeCards: [],
                poster: srv.creatorLeft?.poster || ''
              },
              creatorRight: {
                id: srv.creatorRight?.id || '',
                name: srv.creatorRight?.name || 'Right Creator',
                handle: srv.creatorRight?.handle || '@right',
                avatar: srv.creatorRight?.avatar || '',
                verified: Boolean(srv.creatorRight?.verified),
                score: srv.scoreRight || 0,
                streak: 0,
                currentCombo: 0,
                activeCards: [],
                poster: srv.creatorRight?.poster || ''
              },
              mvpViewer: srv.mvpViewer
            });
            return;
          }
        } catch {
          // fall back to Supabase/demo list lookup
        }
      }

      const direct = await getLiveBattleById(id!);
      if (active && direct) {
        setActiveBattle(direct);
        return;
      }

      const list = await getLiveBattles({ page: 1, pageSize: 20 });
      const found = list.find((b) => b.id === id);
      if (active && found) setActiveBattle(found);
    }

    void resolveBattle();
    return () => {
      active = false;
    };
  }, [id, isDemo]);

  return (
    <div className="p-3 md:p-6 pb-20 min-w-0 max-w-7xl mx-auto space-y-6">
      <div id="tiktok-live-battle-arena" className="space-y-4">
        <TikTokLiveBattleSection config={config} initialBattleId={id} />
      </div>

      {activeBattle && (
        <LiveBattleView
          battle={activeBattle}
          config={config}
          onClose={() => setActiveBattle(null)}
        />
      )}
    </div>
  );
};
