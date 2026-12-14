import { useEffect, useState } from 'react';
import { DEFAULT_NUMBERS } from './src/problems';
import { load, save } from './src/storage';
import { loadSettings, saveSettings } from './src/settings';
import { loadStats, getStats, recordRound, trickyList, redeem, setDailyGoal, streakDays, todayProgress } from './src/stats';
import { Screen } from './src/ui';
import { Home, Setup, ModePick } from './src/screens/Menus';
import Game from './src/screens/Game';
import Results from './src/screens/Results';
import Stats from './src/screens/Stats';
import Rewards from './src/screens/Rewards';
import Parent from './src/screens/Parent';
import PinGate from './src/screens/PinGate';

export default function App() {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState(null);
  const [name, setName] = useState('');
  const [screen, setScreen] = useState('home');
  const [op, setOp] = useState('mul');
  const [numbers, setNumbers] = useState(DEFAULT_NUMBERS.mul);
  const [min, setMin] = useState(0);
  const [max, setMax] = useState(10);
  const [mode, setMode] = useState('standard');
  const [retry, setRetry] = useState(null);
  const [source, setSource] = useState('normal'); // normal | tricky | missed
  const [result, setResult] = useState(null);
  const [best, setBest] = useState(0);
  const [newBest, setNewBest] = useState(false);
  const [earned, setEarned] = useState(0);
  const [gameKey, setGameKey] = useState(0);
  const [pinFor, setPinFor] = useState(null); // { kind: 'parent' | 'reward' | 'change', reward }
  const [justGot, setJustGot] = useState(null);
  const [, tick] = useState(0);

  const loadAll = async () => {
    const [s, n] = await Promise.all([loadSettings(), load('kid-name', ''), loadStats()]);
    setSettings(s);
    setDailyGoal(s.dailyGoal);
    setName(n);
    setReady(true);
  };

  useEffect(() => {
    loadAll();
  }, []);

  if (!ready) return <Screen />;

  const updateSettings = (s) => {
    setSettings(s);
    setDailyGoal(s.dailyGoal);
    saveSettings(s);
  };

  const loadOp = async (key) => {
    setOp(key);
    const saved = await load(`settings-${key}`, null);
    setNumbers(saved?.numbers ?? DEFAULT_NUMBERS[key]);
    setMin(saved?.min ?? 0);
    setMax(saved?.max ?? 10);
    setBest(await load(`best-${key}`, 0));
    return saved;
  };

  const pickOp = async (key) => {
    await loadOp(key);
    setScreen('setup');
  };

  const changeSettings = (nums, lo, hi) => {
    setNumbers(nums);
    setMin(lo);
    setMax(hi);
    save(`settings-${op}`, { numbers: nums, min: lo, max: hi });
  };

  const startGame = (m, retryList = null, src = 'normal') => {
    setMode(m);
    setRetry(retryList);
    setSource(src);
    setGameKey((k) => k + 1);
    setScreen('play');
  };

  const startTricky = () => {
    const list = trickyList(10).map((f) => f.p);
    if (!list.length) return;
    setOp('mix');
    startGame('standard', list, 'tricky');
  };

  const done = (r) => {
    let isNew = false;
    if (r.mode === 'speed' && source === 'normal' && r.right > best) {
      isNew = true;
      setBest(r.right);
      save(`best-${op}`, r.right);
    }
    const bonus = recordRound({ ...r, newRecord: isNew });
    setEarned(r.right + bonus + (r.goalBonus || 0));
    setNewBest(isNew);
    setResult(r);
    setScreen('results');
  };

  const goHome = () => {
    setJustGot(null);
    setScreen('home');
  };

  switch (screen) {
    case 'home':
      return (
        <Home
          name={name}
          onName={(n) => {
            setName(n);
            save('kid-name', n);
          }}
          settings={settings}
          points={getStats().points}
          today={todayProgress()}
          streak={streakDays()}
          trickyCount={trickyList(10).length}
          onPick={pickOp}
          onTricky={startTricky}
          onStats={() => setScreen('stats')}
          onRewards={() => setScreen('rewards')}
          onParent={() => {
            setPinFor({ kind: 'parent' });
            setScreen('pin');
          }}
        />
      );
    case 'setup':
      return (
        <Setup op={op} numbers={numbers} min={min} max={max} onChange={changeSettings} onNext={() => setScreen('mode')} onBack={goHome} />
      );
    case 'mode':
      return <ModePick settings={settings} best={best} onPick={(m) => startGame(m)} onBack={() => setScreen('setup')} />;
    case 'play':
      return (
        <Game
          key={gameKey}
          op={op}
          numbers={numbers}
          min={min}
          max={max}
          mode={mode}
          retry={retry}
          settings={settings}
          onDone={done}
          onQuit={() => (source === 'normal' ? setScreen('mode') : goHome())}
        />
      );
    case 'results':
      return (
        <Results
          op={op}
          result={result}
          best={best}
          newBest={newBest}
          earned={earned}
          streak={streakDays()}
          onAgain={() => (source === 'tricky' ? startTricky() : startGame(mode, source === 'missed' ? retry : null, source))}
          onRetryMissed={() => startGame(mode === 'choice' || mode === 'listen' ? mode : 'standard', result.missed, 'missed')}
          onHome={goHome}
        />
      );
    case 'stats':
      return <Stats onBack={goHome} onTricky={startTricky} />;
    case 'rewards':
      return (
        <Rewards
          settings={settings}
          justGot={justGot}
          onBack={goHome}
          onCashIn={(reward) => {
            setPinFor({ kind: 'reward', reward });
            setScreen('pin');
          }}
        />
      );
    case 'pin': {
      const kind = pinFor?.kind;
      return (
        <PinGate
          key={kind + (pinFor?.reward?.id || '')}
          settings={kind === 'change' ? { ...settings, pin: null } : settings}
          onSaveSettings={updateSettings}
          reason={kind === 'reward' ? `${name || 'Your kid'} wants: ${pinFor.reward.name} (⭐ ${pinFor.reward.cost})` : null}
          onCancel={() => setScreen(kind === 'reward' ? 'rewards' : kind === 'change' ? 'parent' : 'home')}
          onSuccess={() => {
            if (kind === 'reward') {
              const r = { ...pinFor.reward, cost: Math.max(1, pinFor.reward.cost || 0) };
              if (redeem(r)) setJustGot(r.name);
              setScreen('rewards');
            } else {
              setScreen('parent');
            }
          }}
        />
      );
    }
    case 'parent':
      return (
        <Parent
          settings={settings}
          onSaveSettings={(s) => {
            updateSettings(s);
            tick((x) => x + 1);
          }}
          onBack={goHome}
          onRestored={async () => {
            await loadAll();
            tick((x) => x + 1);
          }}
          onChangePin={() => {
            setPinFor({ kind: 'change' });
            setScreen('pin');
          }}
          onPractice={async (o, num) => {
            await loadOp(o);
            setNumbers([num]);
            startGame('standard');
          }}
        />
      );
    default:
      return null;
  }
}
