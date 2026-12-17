import { useEffect, useMemo, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { DocsView } from './components/DocsView';
import { GameArenaView } from './components/GameArenaView';
import { LandingPage } from './components/LandingPage';
import { LevelBuilderView } from './components/LevelBuilderView';
import { Navbar } from './components/Navbar';
import { WorldsMapView } from './components/WorldsMapView';
import {
  ACCESSORIES,
  RANKS,
  calculatePlayerLevel,
  isRankAchieved,
} from './data/customization';
import { LEVELS, WORLDS } from './data/levels';
import {
  loadProgressFromApiOrLocal,
  readCustomLevels,
  readLocalProgress,
  resetAllLocalProgress,
  saveCustomLevelToApi,
  syncLevelCompletionToApi,
  syncProfileToApi,
  writeCustomLevels,
  writeLocalProgress,
} from './services/api';
import type {
  AccessorySlot,
  AppView,
  LevelDefinition,
  RobotModel,
  UserProgress,
  WorldTier,
} from './types/game';

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [progress, setProgress] = useState<UserProgress>(() => readLocalProgress());
  const [customLevels, setCustomLevels] = useState<LevelDefinition[]>(() =>
    readCustomLevels()
  );
  const [activeLevelId, setActiveLevelId] = useState<string>(LEVELS[0].id);
  const [unlockAllForDemo, setUnlockAllForDemo] = useState<boolean>(false);
  const [demoTriggerKey, setDemoTriggerKey] = useState<number>(0);

  useEffect(() => {
    void loadProgressFromApiOrLocal().then((loaded) => {
      setProgress(loaded);
    });
  }, []);

  const nextAvailableLevelId = useMemo(() => {
    const firstIncomplete = LEVELS.find(
      (lvl) => !progress.completedLevels.includes(lvl.id)
    );
    return firstIncomplete ? firstIncomplete.id : LEVELS[0].id;
  }, [progress.completedLevels]);

  const handleNavigate = (view: AppView) => {
    if (view === 'arena' && !activeLevelId) {
      setActiveLevelId(nextAvailableLevelId);
    }
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayLevel = (levelId: string) => {
    setActiveLevelId(levelId);
    setActiveView('arena');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayCurrent = () => {
    handlePlayLevel(nextAvailableLevelId);
  };

  const handleStartHeroDemo = () => {
    const target = document.getElementById('sandbox-demo');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setDemoTriggerKey((prev) => prev + 1);
  };

  const handleSaveCode = (levelId: string, code: string) => {
    setProgress((prev) => {
      const updated: UserProgress = {
        ...prev,
        savedCodeByLevel: {
          ...prev.savedCodeByLevel,
          [levelId]: code,
        },
      };
      writeLocalProgress(updated);
      return updated;
    });
  };

  const handleLevelComplete = (payload: {
    levelId: string;
    xpEarned: number;
    coinsEarned: number;
    optimal: boolean;
    crystalsCount: number;
    code: string;
    isCustom?: boolean;
  }) => {
    setProgress((prev) => {
      const alreadyDone = prev.completedLevels.includes(payload.levelId);
      const completedLevels = alreadyDone
        ? prev.completedLevels
        : [...prev.completedLevels, payload.levelId];

      const optimalLevels =
        payload.optimal && !payload.isCustom && !prev.optimalLevels.includes(payload.levelId)
          ? [...prev.optimalLevels, payload.levelId]
          : prev.optimalLevels;

      const campaignCompletedCount = completedLevels.filter(
        (id) => !id.startsWith('custom-')
      ).length;

      const nextXp = prev.xp + payload.xpEarned;
      const nextLevelNum = calculatePlayerLevel(nextXp);
      const highestRewardedLevel = Math.max(prev.highestRewardedLevel, nextLevelNum);

      const newlyClaimedRanks = RANKS.filter(
        (r) =>
          !prev.claimedRankIds.includes(r.id) &&
          isRankAchieved(r, nextLevelNum, campaignCompletedCount)
      ).map((r) => r.id);

      const claimedRankIds = Array.from(
        new Set([...prev.claimedRankIds, ...newlyClaimedRanks])
      );

      const allTiers: WorldTier[] = ['Базовый', 'Контур', 'Периметр', 'Ядро'];
      const newlyCompletedTiers = payload.isCustom
        ? []
        : allTiers.filter((tier) => {
            if (prev.claimedTierBonuses.includes(tier)) return false;
            const tierWorlds = WORLDS.filter((w) => w.tier === tier).map((w) => w.id);
            const tierLevels = LEVELS.filter((l) => tierWorlds.includes(l.worldId));
            return tierLevels.every((l) => completedLevels.includes(l.id));
          });

      const claimedTierBonuses = Array.from(
        new Set([...prev.claimedTierBonuses, ...newlyCompletedTiers])
      );

      const updated: UserProgress = {
        ...prev,
        xp: nextXp,
        coins: prev.coins + payload.coinsEarned,
        highestRewardedLevel,
        claimedRankIds,
        claimedTierBonuses,
        completedLevels,
        optimalLevels,
        crystalsTotal: alreadyDone
          ? prev.crystalsTotal
          : prev.crystalsTotal + payload.crystalsCount,
        savedCodeByLevel: {
          ...prev.savedCodeByLevel,
          [payload.levelId]: payload.code,
        },
      };

      writeLocalProgress(updated);
      void syncLevelCompletionToApi({
        playerName: updated.playerName,
        levelId: payload.levelId,
        xpEarned: payload.xpEarned,
        coinsEarned: payload.coinsEarned,
        optimal: payload.optimal,
        code: payload.code,
      });
      void syncProfileToApi(updated);

      return updated;
    });
  };

  const handleUpdateProfile = (playerName: string, avatarId: string) => {
    setProgress((prev) => {
      const updated = { ...prev, playerName, avatarId };
      writeLocalProgress(updated);
      void syncProfileToApi(updated);
      return updated;
    });
  };

  const handleSelectRobot = (robotId: RobotModel['id']) => {
    setProgress((prev) => {
      const updated = { ...prev, selectedRobotId: robotId };
      writeLocalProgress(updated);
      void syncProfileToApi(updated);
      return updated;
    });
  };

  const equipInSlot = (
    currentEquipped: string[],
    accessoryId: string,
    slot: AccessorySlot
  ): string[] => {
    const sameSlotIds = ACCESSORIES.filter((a) => a.slot === slot).map((a) => a.id);
    const filtered = currentEquipped.filter((id) => !sameSlotIds.includes(id));
    return [...filtered, accessoryId];
  };

  const handleBuyAccessory = (
    accessoryId: string,
    price: number,
    slot: AccessorySlot
  ) => {
    setProgress((prev) => {
      if (prev.ownedAccessories.includes(accessoryId) || prev.coins < price) {
        return prev;
      }
      const updated: UserProgress = {
        ...prev,
        coins: prev.coins - price,
        ownedAccessories: [...prev.ownedAccessories, accessoryId],
        equippedAccessories: equipInSlot(prev.equippedAccessories, accessoryId, slot),
      };
      writeLocalProgress(updated);
      void syncProfileToApi(updated);
      return updated;
    });
  };

  const handleToggleAccessory = (accessoryId: string, slot: AccessorySlot) => {
    setProgress((prev) => {
      const isEquipped = prev.equippedAccessories.includes(accessoryId);
      const equippedAccessories = isEquipped
        ? prev.equippedAccessories.filter((id) => id !== accessoryId)
        : equipInSlot(prev.equippedAccessories, accessoryId, slot);

      const updated: UserProgress = { ...prev, equippedAccessories };
      writeLocalProgress(updated);
      void syncProfileToApi(updated);
      return updated;
    });
  };

  const handleSaveCustomLevel = (level: LevelDefinition, openArena: boolean) => {
    setCustomLevels((prev) => {
      const next = [level, ...prev];
      writeCustomLevels(next);
      return next;
    });
    void saveCustomLevelToApi(level);
    if (openArena) {
      handlePlayLevel(level.id);
    }
  };

  const handleDeleteCustomLevel = (levelId: string) => {
    setCustomLevels((prev) => {
      const next = prev.filter((l) => l.id !== levelId);
      writeCustomLevels(next);
      return next;
    });
    if (activeLevelId === levelId) {
      setActiveLevelId(LEVELS[0].id);
    }
  };

  const handleResetProgress = () => {
    const fresh = resetAllLocalProgress();
    setProgress(fresh);
    setActiveLevelId(LEVELS[0].id);
  };

  return (
    <div className="min-h-screen bg-[#070A10] text-slate-100">
      <Navbar
        activeView={activeView}
        coins={progress.coins}
        onNavigate={handleNavigate}
        onPlayCurrent={handlePlayCurrent}
      />

      {activeView === 'landing' && (
        <LandingPage
          demoTriggerKey={demoTriggerKey}
          selectedRobotId={progress.selectedRobotId}
          equippedAccessories={progress.equippedAccessories}
          onTriggerDemo={handleStartHeroDemo}
          onEnterArena={handlePlayCurrent}
          onOpenWorlds={() => handleNavigate('worlds')}
          onOpenBuilder={() => handleNavigate('builder')}
          onOpenDocs={() => handleNavigate('docs')}
          onOpenHangar={() => handleNavigate('dashboard')}
        />
      )}

      {activeView === 'dashboard' && (
        <DashboardView
          progress={progress}
          nextLevelId={nextAvailableLevelId}
          unlockAllForDemo={unlockAllForDemo}
          onPlayLevel={handlePlayLevel}
          onOpenWorlds={() => handleNavigate('worlds')}
          onUpdateProfile={handleUpdateProfile}
          onSelectRobot={handleSelectRobot}
          onBuyAccessory={handleBuyAccessory}
          onToggleAccessory={handleToggleAccessory}
          onResetProgress={handleResetProgress}
        />
      )}

      {activeView === 'worlds' && (
        <WorldsMapView
          progress={progress}
          unlockAllForDemo={unlockAllForDemo}
          onToggleUnlockAll={() => setUnlockAllForDemo((prev) => !prev)}
          onSelectLevel={handlePlayLevel}
        />
      )}

      {activeView === 'builder' && (
        <LevelBuilderView
          customLevels={customLevels}
          onSaveAndPlay={handleSaveCustomLevel}
          onPlayCustomLevel={handlePlayLevel}
          onDeleteCustomLevel={handleDeleteCustomLevel}
        />
      )}

      {activeView === 'docs' && <DocsView onOpenArena={handlePlayCurrent} />}

      {activeView === 'arena' && (
        <GameArenaView
          levelId={activeLevelId}
          customLevels={customLevels}
          savedCode={progress.savedCodeByLevel[activeLevelId]}
          playerXp={progress.xp}
          highestRewardedLevel={progress.highestRewardedLevel}
          claimedRankIds={progress.claimedRankIds}
          completedLevels={progress.completedLevels}
          optimalLevels={progress.optimalLevels}
          selectedRobotId={progress.selectedRobotId}
          equippedAccessories={progress.equippedAccessories}
          unlockAllForDemo={unlockAllForDemo}
          onSelectLevel={handlePlayLevel}
          onBackToWorlds={() => handleNavigate('worlds')}
          onOpenHangar={() => handleNavigate('dashboard')}
          onSaveCode={handleSaveCode}
          onLevelComplete={handleLevelComplete}
        />
      )}
    </div>
  );
}
