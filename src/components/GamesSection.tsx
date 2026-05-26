import React, { useState, useEffect } from 'react';
import { Sparkles, Trophy, RotateCcw, Play, Clock, HelpCircle } from 'lucide-react';

interface GamesSectionProps {
  userVip: number;
  onRewardEarned: (amount: number, gameName: string) => void;
  onBack: () => void;
}

export default function GamesSection({ userVip, onRewardEarned, onBack }: GamesSectionProps) {
  const [activeGame, setActiveGame] = useState<number | null>(null); // null, 1: Scratch, 2: Puzzle, 3: Tap
  const [cooldowns, setCooldowns] = useState<{ [key: number]: number }>({ 1: 0, 2: 0, 3: 0 });
  const [dailyPlays, setDailyPlays] = useState<{ [key: number]: number }>({ 1: 0, 2: 0, 3: 0 });

  // 1. Gosok state
  const [scratchedCard, setScratchedCard] = useState<number | null>(null);
  const [scratchResult, setScratchResult] = useState<number | null>(null);
  const [scratchRevealed, setScratchRevealed] = useState(false);

  // 2. Puzzle state
  const [puzzleGrid, setPuzzleGrid] = useState<number[]>([1, 2, 3, 4, 5, 6, 7, 0, 8]); // matching sequence
  const [puzzleStarted, setPuzzleStarted] = useState(false);
  const [puzzleTimeLeft, setPuzzleTimeLeft] = useState(25);
  const [puzzleCompleted, setPuzzleCompleted] = useState(false);

  // 3. Tap state
  const [tapScore, setTapScore] = useState(0);
  const [tapTimeLeft, setTapTimeLeft] = useState(15);
  const [tapRunning, setTapRunning] = useState(false);
  const [fallingCoins, setFallingCoins] = useState<{ id: number; left: number; top: number; delay: number; speed: number; clicked: boolean }[]>([]);

  // Daily play parameters
  const playLimits = { 1: 3, 2: 2, 3: 2 };
  const vipRequirements = { 1: 1, 2: 2, 3: 3 };

  // Sync plays & cooldown parameters from localStorage load
  useEffect(() => {
    const savedPlays = localStorage.getItem('noxara_game_plays');
    const savedCooldowns = localStorage.getItem('noxara_game_cooldowns');
    if (savedPlays) setDailyPlays(JSON.parse(savedPlays));
    if (savedCooldowns) setCooldowns(JSON.parse(savedCooldowns));
  }, []);

  const saveGameMetrics = (newPlays: typeof dailyPlays, newCDs: typeof cooldowns) => {
    setDailyPlays(newPlays);
    setCooldowns(newCDs);
    localStorage.setItem('noxara_game_plays', JSON.stringify(newPlays));
    localStorage.setItem('noxara_game_cooldowns', JSON.stringify(newCDs));
  };

  // Cooldown timer ticker
  useEffect(() => {
    const interval = setInterval(() => {
      let changed = false;
      const updatedCDs = { ...cooldowns };
      Object.keys(updatedCDs).forEach((key) => {
        const num = parseInt(key);
        if (updatedCDs[num] > 0) {
          updatedCDs[num]--;
          changed = true;
        }
      });
      if (changed) {
        setCooldowns(updatedCDs);
        localStorage.setItem('noxara_game_cooldowns', JSON.stringify(updatedCDs));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldowns]);

  // General Play Check
  const checkCanPlay = (gameId: number) => {
    if (userVip < vipRequirements[gameId as 1|2|3]) {
      alert(`Game ini membutuhkan tingkat VIP ${vipRequirements[gameId as 1|2|3]} ke atas. Tingkat kamu saat ini: VIP ${userVip}.`);
      return false;
    }
    if (dailyPlays[gameId] >= playLimits[gameId as 1|2|3]) {
      alert(`Kamu sudah mencapai batas bermain harian ({${playLimits[gameId as 1|2|3]} kali) untuk game ini.`);
      return false;
    }
    if (cooldowns[gameId] > 0) {
      alert(`Game sedang cooldown. Silakan tunggu ${Math.ceil(cooldowns[gameId]/60)} menit lagi.`);
      return false;
    }
    return true;
  };

  // 1. Gosok Berhadiah logic
  const handleStartScratch = () => {
    if (!checkCanPlay(1)) return;
    setScratchedCard(null);
    setScratchResult(null);
    setScratchRevealed(false);
    setActiveGame(1);
  };

  const handleScratchCard = (index: number) => {
    if (scratchRevealed) return;
    setScratchedCard(index);

    // Roll random rewards
    // 25% chance Rp1.500, 30% chance Rp1.000, 30% chance Rp500, 15% Zonk
    const roll = Math.random();
    let reward = 0;
    if (roll < 0.15) reward = 1500;
    else if (roll < 0.45) reward = 1000;
    else if (roll < 0.85) reward = 500;
    else reward = 0;

    setScratchResult(reward);
    setScratchRevealed(true);

    const nextPlays = { ...dailyPlays, 1: dailyPlays[1] + 1 };
    const nextCDs = { ...cooldowns, 1: 180 }; // 3 mins cooldown
    saveGameMetrics(nextPlays, nextCDs);

    if (reward > 0) {
      onRewardEarned(reward, 'Gosok Berhadiah');
    }
  };

  // 2. Puzzle logic
  const handleStartPuzzle = () => {
    if (!checkCanPlay(2)) return;
    // Mix grid
    const randomized = [1, 3, 2, 4, 6, 5, 7, 0, 8].sort(() => Math.random() - 0.5);
    setPuzzleGrid(randomized);
    setPuzzleTimeLeft(25);
    setPuzzleCompleted(false);
    setPuzzleStarted(true);
    setActiveGame(2);
  };

  useEffect(() => {
    if (activeGame !== 2 || !puzzleStarted || puzzleCompleted) return;
    if (puzzleTimeLeft <= 0) {
      setPuzzleStarted(false);
      alert('Waktu habis! Kamu tidak berhasil menyelesaikan puzzle.');
      setActiveGame(null);
      return;
    }
    const timer = setTimeout(() => setPuzzleTimeLeft(puzzleTimeLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [puzzleTimeLeft, puzzleStarted, activeGame, puzzleCompleted]);

  const handleSwapBlock = (index: number) => {
    if (!puzzleStarted || puzzleCompleted) return;
    const emptyIndex = puzzleGrid.indexOf(0);
    // Allow swapping only if block is adjacent to empty spot (0)
    const validMoves = [
      emptyIndex - 1, emptyIndex + 1, emptyIndex - 3, emptyIndex + 3
    ].filter(i => i >= 0 && i < 9);

    if (validMoves.includes(index)) {
      const nextGrid = [...puzzleGrid];
      nextGrid[emptyIndex] = puzzleGrid[index];
      nextGrid[index] = 0;
      setPuzzleGrid(nextGrid);

      // Check win parameters
      const isWinner = nextGrid.slice(0, 8).every((val, i) => val === i + 1) && nextGrid[8] === 0;
      if (isWinner) {
        setPuzzleCompleted(true);
        setPuzzleStarted(false);
        const reward = 2500; // Fixed Puzzle Reward

        const nextPlays = { ...dailyPlays, 2: dailyPlays[2] + 1 };
        const nextCDs = { ...cooldowns, 2: 300 }; // 5 mins cooldown
        saveGameMetrics(nextPlays, nextCDs);

        onRewardEarned(reward, 'Puzzle VIP 2');
      }
    }
  };

  // 3. Tap Koin Jatuh logic
  const handleStartTap = () => {
    if (!checkCanPlay(3)) return;
    setTapScore(0);
    setTapTimeLeft(15);
    setTapRunning(true);
    setActiveGame(3);

    // Spawn falling coins
    const spawned = Array.from({ length: 25 }).map((_, i) => ({
      id: i,
      left: Math.random() * 85 + 5, // Left position in %
      top: -100 - (i * 80), // Offset top
      delay: i * 0.3,
      speed: Math.random() * 2 + 3.5, // pixels per tick
      clicked: false
    }));
    setFallingCoins(spawned);
  };

  // Tapping ticker
  useEffect(() => {
    if (!tapRunning || activeGame !== 3) return;

    if (tapTimeLeft <= 0) {
      setTapRunning(false);
      const earned = tapScore * 150; // Each coin triggers Rp150
      const capEarned = Math.min(earned, 4500); // Max cap Rp4.500

      const nextPlays = { ...dailyPlays, 3: dailyPlays[3] + 1 };
      const nextCDs = { ...cooldowns, 3: 600 }; // 10 mins cooldown
      saveGameMetrics(nextPlays, nextCDs);

      onRewardEarned(capEarned, 'Tap Koin Jatuh');
      setActiveGame(null);
      return;
    }

    const timer = setTimeout(() => setTapTimeLeft(tapTimeLeft - 1), 1000);
    return () => clearTimeout(timer);
  }, [tapTimeLeft, tapRunning, activeGame]);

  // Animate coins
  useEffect(() => {
    if (!tapRunning || activeGame !== 3) return;

    const animInterval = setInterval(() => {
      setFallingCoins(prev => prev.map(coin => {
        if (coin.clicked) return coin;
        let nextTop = coin.top + coin.speed;
        if (nextTop > 520) {
          nextTop = -80; // Reset to top
        }
        return { ...coin, top: nextTop };
      }));
    }, 45);

    return () => clearInterval(animInterval);
  }, [tapRunning, activeGame]);

  const handleCoinTap = (id: number) => {
    setFallingCoins(prev => prev.map(coin => {
      if (coin.id === id && !coin.clicked) {
        setTapScore(s => s + 1);
        return { ...coin, clicked: true };
      }
      return coin;
    }));
  };

  return (
    <div className="flex flex-col h-full bg-teal-bg text-teal-text">
      {/* Header */}
      <div className="flex items-center justify-between bg-teal-primary text-white px-4 py-3.5 shadow-md shrink-0">
        <button 
          onClick={activeGame ? () => setActiveGame(null) : onBack}
          className="p-1 hover:bg-teal-primary/80 rounded"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="font-display font-semibold tracking-tight text-white text-base">
          {activeGame === 1 ? 'GoSoK Berhadiah' : activeGame === 2 ? 'VIP Puzzle Challenge' : activeGame === 3 ? 'Koin Hujan VIP 3' : 'Mini Game Arena VIP'}
        </h1>
        <div className="w-8"></div>
      </div>

      {/* Main Container */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col items-center">
        {/* VIEW: MAIN GAMES CHOICE */}
        {!activeGame && (
          <div className="w-full space-y-4 max-w-sm">
            <div className="bg-teal-surface border border-teal-border rounded-2xl p-4 text-center">
              <Trophy className="w-12 h-12 text-teal-primary-light mx-auto mb-2 animate-bounce" />
              <h2 className="font-display font-bold text-teal-primary text-[17px]">Mini Games Berhadiah NOXARA</h2>
              <p className="text-xs text-teal-text-muted mt-1 leading-relaxed">
                Mainkan setiap game harian untuk meningkatkan saldo gajian/utama Anda. Tanpa modal, murni privilege keanggotaan VIP Anda!
              </p>
            </div>

            {/* List Game Cards */}
            {/* Game 1: Gosok */}
            <div className="bg-teal-surface border border-teal-border rounded-2xl p-4 flex flex-col relative overflow-hidden transition-all hover:border-teal-primary/40">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] bg-teal-primary-light/10 text-teal-primary-light px-2.5 py-0.5 rounded-full font-semibold">VIP 1+</span>
                  <h3 className="font-display font-bold text-base mt-1 text-teal-text">Gosok Berhadiah</h3>
                  <p className="text-xs text-teal-text-muted leading-relaxed mt-1">Uji peruntunganmu gundukan kupon berhadiah instan!</p>
                </div>
                <Sparkles className="w-7 h-7 text-amber-500 shrink-0" />
              </div>
              <div className="flex items-center justify-between mt-4 text-[11px] text-teal-text-muted font-mono bg-teal-bg p-2 rounded-xl">
                <span>Kuota: {3 - dailyPlays[1]}/3 hari ini</span>
                <span>{cooldowns[1] > 0 ? `CD: ${cooldowns[1]}s` : 'Ready'}</span>
              </div>
              <button 
                onClick={handleStartScratch}
                className="w-full mt-3 bg-teal-primary text-white py-2.5 rounded-xl font-medium text-xs hover:bg-teal-primary/95 shadow-sm"
              >
                Mulai Main
              </button>
            </div>

            {/* Game 2: Puzzle */}
            <div className="bg-teal-surface border border-teal-border rounded-2xl p-4 flex flex-col relative overflow-hidden transition-all hover:border-teal-primary/40">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] bg-sky-500/10 text-sky-500 px-2.5 py-0.5 rounded-full font-semibold">VIP 2+</span>
                  <h3 className="font-display font-bold text-base mt-1 text-teal-text">Puzzle Simple</h3>
                  <p className="text-xs text-teal-text-muted leading-relaxed mt-1">Geser balok angka meluruskan susunan sebelum timer habis.</p>
                </div>
                <Trophy className="w-7 h-7 text-sky-500 shrink-0" />
              </div>
              <div className="flex items-center justify-between mt-4 text-[11px] text-teal-text-muted font-mono bg-teal-bg p-2 rounded-xl">
                <span>Kuota: {2 - dailyPlays[2]}/2 hari ini</span>
                <span>{cooldowns[2] > 0 ? `CD: ${cooldowns[2]}s` : 'Ready'}</span>
              </div>
              <button 
                onClick={handleStartPuzzle}
                className="w-full mt-3 bg-sky-600 text-white py-2.5 rounded-xl font-medium text-xs hover:bg-sky-600/95 shadow-sm"
              >
                Mulai Main
              </button>
            </div>

            {/* Game 3: Tap Coin */}
            <div className="bg-teal-surface border border-teal-border rounded-2xl p-4 flex flex-col relative overflow-hidden transition-all hover:border-teal-primary/40">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-[10px] bg-red-500/10 text-red-500 px-2.5 py-0.5 rounded-full font-semibold">VIP 3+</span>
                  <h3 className="font-display font-bold text-base mt-1 text-teal-text">Tap Koin Jatuh</h3>
                  <p className="text-xs text-teal-text-muted leading-relaxed mt-1">Tangkap sebanyak mungkin koin emas jatuh dalam 15 Detik!</p>
                </div>
                <Sparkles className="w-7 h-7 text-rose-500 shrink-0 animate-spin" />
              </div>
              <div className="flex items-center justify-between mt-4 text-[11px] text-teal-text-muted font-mono bg-teal-bg p-2 rounded-xl">
                <span>Kuota: {2 - dailyPlays[3]}/2 hari ini</span>
                <span>{cooldowns[3] > 0 ? `CD: ${cooldowns[3]}s` : 'Ready'}</span>
              </div>
              <button 
                onClick={handleStartTap}
                className="w-full mt-3 bg-red-500 text-white py-2.5 rounded-xl font-medium text-xs hover:bg-red-500/95 shadow-sm"
              >
                Mulai Main
              </button>
            </div>
          </div>
        )}

        {/* VIEW GAME 1: GOSOK BERHADIAH */}
        {activeGame === 1 && (
          <div className="w-full max-w-sm text-center py-4 space-y-4">
            <h3 className="font-display font-bold text-lg">Pilih salah satu kupon di bawah ini!</h3>
            <p className="text-xs text-teal-text-muted mt-1 leading-snug">
              Gosok atau klik salah satu kartu dengan tap layar untuk melihat cashback virtual yang didapatkan.
            </p>

            {/* Scratch cards container */}
            <div className="grid grid-cols-3 gap-3.5 my-6">
              {[0, 1, 2].map((i) => {
                const isThis = scratchedCard === i;
                return (
                  <button 
                    key={i}
                    onClick={() => handleScratchCard(i)}
                    disabled={scratchRevealed}
                    className={`h-36 rounded-2xl relative border-2 flex flex-col items-center justify-center transition-all shadow-sm ${
                      isThis 
                        ? 'bg-teal-surface-soft border-teal-primary-light scale-105' 
                        : scratchRevealed 
                          ? 'bg-teal-border/40 border-teal-border/60 opacity-60' 
                          : 'bg-teal-primary hover:bg-teal-primary/90 border-teal-border/30 hover:scale-[1.02]'
                    }`}
                  >
                    {!scratchRevealed ? (
                      <div className="text-center text-white px-1">
                        <HelpCircle className="w-6 h-6 mx-auto mb-1 text-teal-accent" />
                        <span className="text-[10px] tracking-wider font-semibold font-display uppercase">Scratch</span>
                      </div>
                    ) : isThis ? (
                      <div className="text-center p-1.5 animate-pulse text-teal-text">
                        <Trophy className="w-6 h-6 text-amber-500 mx-auto mb-1" />
                        <span className="text-[10px] font-mono text-teal-text-muted font-semibold">Hasil</span>
                        <p className="text-sm font-bold mt-1 text-teal-primary font-display">
                          {scratchResult && scratchResult > 0 ? `+Rp${scratchResult}` : 'ZONK'}
                        </p>
                      </div>
                    ) : (
                      <span className="text-[9px] text-teal-text-muted font-mono">Tertutup</span>
                    )}
                  </button>
                );
              })}
            </div>

            {scratchRevealed && (
              <div className="bg-teal-surface border border-teal-border p-4 rounded-2xl text-center shadow-inner animate-fade-in">
                <p className="text-xs font-semibold text-teal-text-muted">Klaim Selesai</p>
                <h4 className="font-display font-bold text-teal-primary text-[15px] mt-1 space-x-1">
                  <span>Kamu mendapatkan</span>
                  <span className="text-amber-600 font-extrabold font-sans">
                    {scratchResult && scratchResult > 0 ? `Rp${scratchResult}` : 'Rp0'}
                  </span>
                </h4>
                <p className="text-[10px] text-teal-text-muted mt-1 font-mono">Sesi game telah ditutup. (CD Cooldown 3 Menit)</p>
                
                <button 
                  onClick={() => setActiveGame(null)}
                  className="mt-3.5 bg-teal-primary text-white text-xs px-5 py-2.5 rounded-xl font-semibold hover:bg-teal-primary/90 shadow-sm"
                >
                  Kembali ke Menu
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW GAME 2: PUZZLE SIMPLE */}
        {activeGame === 2 && (
          <div className="w-full max-w-sm text-center py-4 space-y-4">
            <div className="flex items-center justify-between border-b border-teal-border pb-3 bg-teal-surface-soft p-3 rounded-2xl">
              <div className="flex items-center space-x-1.5">
                <Clock className="w-4 h-4 text-rose-500 animate-spin" />
                <span className="font-mono text-xs font-bold text-rose-600">Sisa Waktu: {puzzleTimeLeft}s</span>
              </div>
              <span className="text-xs font-semibold text-teal-text font-display">Selesaikan Sisi Grid!</span>
            </div>

            <p className="text-xs text-teal-text-muted font-sans text-left px-1 mt-1 leading-snug">
              Urutkan balok angka agar sejajar <span className="font-mono font-bold text-teal-primary">1 s/d 8</span> mendatar dari kiri ke kanan. Klik balok di dekat ruang kosong abu-abu untuk memindahkan.
            </p>

            {/* Puzzle 3x3 layout Grid */}
            <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto my-5 bg-teal-border/40 p-3.5 rounded-2xl border border-teal-border shadow-md">
              {puzzleGrid.map((val, idx) => {
                const isEmpty = val === 0;
                return (
                  <button 
                    key={idx}
                    type="button"
                    onClick={() => handleSwapBlock(idx)}
                    className={`h-[70px] rounded-xl font-display font-extrabold text-lg flex items-center justify-center transition-all ${
                      isEmpty 
                        ? 'bg-teal-border border-2 border-teal-border/40 shadow-inner' 
                        : 'bg-teal-primary text-white hover:bg-teal-primary/95 border border-teal-border/40 shadow-sm active:scale-95'
                    }`}
                  >
                    {!isEmpty ? val : ''}
                  </button>
                );
              })}
            </div>

            {puzzleCompleted && (
              <div className="bg-teal-surface border border-teal-border p-4 rounded-2xl shadow-inner animate-fade-in mt-4">
                <Trophy className="w-10 h-10 text-amber-500 mx-auto mb-2" />
                <h4 className="font-display font-bold text-teal-primary text-base">Sukses Memecahkan Puzzle!</h4>
                <p className="text-xs font-semibold text-teal-text-muted mt-0.5">Reward bonus Rp2.500 telah masuk ke saldo utama!</p>
                
                <button 
                  onClick={() => setActiveGame(null)}
                  className="mt-3.5 bg-teal-primary text-white text-xs px-5 py-2.5 rounded-xl font-semibold hover:bg-teal-primary/90"
                >
                  Kembali ke Menu
                </button>
              </div>
            )}
          </div>
        )}

        {/* VIEW GAME 3: TAP GOLD COINS */}
        {activeGame === 3 && (
          <div className="w-full max-w-sm text-center py-2 h-[500px] flex flex-col justify-between overflow-hidden relative select-none">
            {/* HUD Status */}
            <div className="flex items-center justify-between border-b border-teal-border/50 pb-2.5 bg-teal-surface p-2.5 rounded-2xl shrink-0 z-10">
              <span className="text-xs font-bold text-teal-primary font-display">Tapped: {tapScore} Koin</span>
              <div className="flex items-center space-x-1.5 font-mono text-xs font-extrabold text-red-500">
                <Clock className="w-4 h-4 shrink-0 animate-pulse" />
                <span>Timer: {tapTimeLeft}s</span>
              </div>
              <span className="text-[10px] text-teal-text-muted font-mono font-semibold">Max: Rp4.500</span>
            </div>

            {/* Falling arena board canvas */}
            <div className="flex-1 bg-gradient-to-b from-teal-bg to-zinc-800/10 rounded-2xl relative overflow-hidden border border-teal-border/30 my-3">
              {fallingCoins.map((coin) => {
                if (coin.clicked) return null;
                return (
                  <button 
                    key={coin.id}
                    onClick={() => handleCoinTap(coin.id)}
                    style={{
                      left: `${coin.left}%`,
                      top: `${coin.top}px`,
                      transition: 'top 45ms linear'
                    }}
                    className="absolute w-12 h-12 bg-amber-500 text-white font-bold rounded-full border-2 border-amber-300 shadow-lg active:scale-95 flex items-center justify-center animate-pulse z-10"
                  >
                    <span className="text-xs font-sans">🪙</span>
                  </button>
                );
              })}
              
              {fallingCoins.filter(c => !c.clicked).length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-xs text-teal-text-muted font-semibold bg-white/80 px-4 py-2 rounded-full border border-teal-border">
                    Semua koin jatuh terklik!
                  </span>
                </div>
              )}
            </div>

            <p className="text-[10px] text-teal-text-muted/80 leading-snug shrink-0">
              Ketuk cepat setiap koin emas bundar di atas layar HP untuk menambah pundi reward instan kamu!
            </p>
          </div>
        )}

      </div>
    </div>
  );
}
