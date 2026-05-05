import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Gauge, MapPin, Radio, BookOpen, BarChart3, Cloud, Play, Pause, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Plus, Minus } from 'lucide-react';

import type { FlightState, FlightScenario, LogEntry, ProgressStats } from './types';
import { createDefaultFlightState } from './types';

import { InstrumentPanel } from './components/InstrumentPanel';
import { NavigationPanel } from './components/NavigationPanel';
import { ATCRadio } from './components/ATCRadio';
import { TrainingModules } from './components/TrainingModules';
import { FlightScenarios } from './components/FlightScenarios';
import { ProgressDashboard } from './components/ProgressDashboard';
import { WeatherModule } from './components/WeatherModule';

// ============================================
// Persistence Helpers (localStorage)
// ============================================

const STORAGE_PREFIX = 'ifr_trainer_';

async function initDB() {
  // No-op for localStorage
}

async function saveProgress(key: string, value: unknown) {
  try {
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
  } catch {
    // Silently fail if storage not available
  }
}

async function loadProgress(key: string): Promise<unknown> {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (raw) return JSON.parse(raw);
  } catch {
    // Silently fail
  }
  return null;
}

// ============================================
// Debounce utility
// ============================================

function useDebouncedEffect(fn: () => void, deps: unknown[], delay: number) {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(fn, delay);
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// ============================================
// Time formatting
// ============================================

function formatElapsed(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ============================================
// Tab definitions
// ============================================

type TabId = 'cockpit' | 'scenarios' | 'radio' | 'training' | 'weather' | 'progress';

interface TabDef {
  id: TabId;
  label: string;
  emoji: string;
  Icon: React.FC<{ className?: string }>;
}

const TABS: TabDef[] = [
  { id: 'cockpit', label: 'Cockpit', emoji: '✈️', Icon: Gauge },
  { id: 'scenarios', label: 'Scenarios', emoji: '📡', Icon: MapPin },
  { id: 'radio', label: 'Radio', emoji: '📻', Icon: Radio },
  { id: 'training', label: 'Training', emoji: '📚', Icon: BookOpen },
  { id: 'weather', label: 'Weather', emoji: '🌦️', Icon: Cloud },
  { id: 'progress', label: 'Progress', emoji: '📊', Icon: BarChart3 },
];

// ============================================
// App Component
// ============================================

const App: React.FC = () => {
  // --- Core State ---
  const [activeTab, setActiveTab] = useState<TabId>('cockpit');
  const [flightState, setFlightState] = useState<FlightState>(createDefaultFlightState);
  const [activeScenario, setActiveScenario] = useState<FlightScenario | null>(null);
  const [isFlying, setIsFlying] = useState(false);

  // --- Progress State ---
  const [completedLessons, setCompletedLessons] = useState<string[]>([]);
  const [quizScores, setQuizScores] = useState<Record<string, number>>({});
  const [flightLog, setFlightLog] = useState<LogEntry[]>([]);
  const [progressLoaded, setProgressLoaded] = useState(false);

  // --- Computed Stats ---
  const stats: ProgressStats = {
    totalFlights: flightLog.length,
    totalHours: flightLog.reduce((sum, e) => sum + e.duration, 0) / 60,
    totalApproaches: flightLog.reduce((sum, e) => sum + e.approaches, 0),
    totalHolds: flightLog.reduce((sum, e) => sum + e.holds, 0),
    averageScore: flightLog.length > 0
      ? flightLog.reduce((sum, e) => sum + e.score, 0) / flightLog.length
      : 0,
    lessonsCompleted: completedLessons.length,
    quizzesPassed: Object.keys(quizScores).length,
    scenariosCompleted: flightLog.length,
    recentScores: flightLog.slice(-10).map((e) => e.score),
  };

  // --- Load persisted progress on mount ---
  useEffect(() => {
    (async () => {
      await initDB();
      const cl = await loadProgress('completedLessons');
      if (Array.isArray(cl)) setCompletedLessons(cl as string[]);
      const qs = await loadProgress('quizScores');
      if (qs && typeof qs === 'object') setQuizScores(qs as Record<string, number>);
      const fl = await loadProgress('flightLog');
      if (Array.isArray(fl)) setFlightLog(fl as LogEntry[]);
      setProgressLoaded(true);
    })();
  }, []);

  // --- Save progress (debounced) ---
  useDebouncedEffect(() => {
    if (!progressLoaded) return;
    saveProgress('completedLessons', completedLessons);
  }, [completedLessons, progressLoaded], 1000);

  useDebouncedEffect(() => {
    if (!progressLoaded) return;
    saveProgress('quizScores', quizScores);
  }, [quizScores, progressLoaded], 1000);

  useDebouncedEffect(() => {
    if (!progressLoaded) return;
    saveProgress('flightLog', flightLog);
  }, [flightLog, progressLoaded], 1000);

  // --- Flight state handler ---
  const handleFlightStateChange = useCallback((updates: Partial<FlightState>) => {
    setFlightState((prev) => ({ ...prev, ...updates }));
  }, []);

  // --- Scenario start handler ---
  const handleStartScenario = useCallback((scenario: FlightScenario) => {
    if (!scenario) {
      // End scenario
      if (isFlying && activeScenario) {
        // Log the flight
        const entry: LogEntry = {
          id: `log-${Date.now()}`,
          date: new Date().toLocaleDateString(),
          scenarioId: activeScenario.id,
          scenarioName: activeScenario.name,
          duration: flightState.elapsedTime / 60,
          approaches: activeScenario.type.includes('approach') ? 1 : 0,
          holds: activeScenario.type === 'holding' ? 1 : 0,
          score: 75, // placeholder score
          notes: 'Completed',
        };
        setFlightLog((prev) => [...prev, entry]);
      }
      setActiveScenario(null);
      setIsFlying(false);
      setFlightState((prev) => ({ ...prev, paused: true, elapsedTime: 0 }));
      return;
    }

    // Apply scenario initial state
    const newState: FlightState = {
      ...createDefaultFlightState(),
      ...scenario.initialState,
      paused: false,
      elapsedTime: 0,
      timeScale: 1,
    };
    // Deep merge nav1 if partial
    if (scenario.initialState.nav1) {
      newState.nav1 = { ...createDefaultFlightState().nav1, ...scenario.initialState.nav1 };
    }
    if (scenario.initialState.nav2) {
      newState.nav2 = { ...createDefaultFlightState().nav2, ...scenario.initialState.nav2 };
    }
    if (scenario.initialState.gps) {
      newState.gps = { ...createDefaultFlightState().gps, ...scenario.initialState.gps };
    }
    setFlightState(newState);
    setActiveScenario(scenario);
    setIsFlying(true);
    setActiveTab('cockpit');
  }, [isFlying, activeScenario, flightState.elapsedTime]);

  // --- Lesson completion handler ---
  const handleLessonComplete = useCallback((lessonId: string, quizScore?: number) => {
    setCompletedLessons((prev) =>
      prev.includes(lessonId) ? prev : [...prev, lessonId]
    );
    if (quizScore !== undefined) {
      setQuizScores((prev) => ({ ...prev, [lessonId]: quizScore }));
    }
  }, []);

  // --- Simulation Loop ---
  useEffect(() => {
    if (flightState.paused || !isFlying) return;

    const interval = setInterval(() => {
      setFlightState((prev) => {
        const dt = 0.1 * prev.timeScale; // seconds

        // Update heading from turn rate
        let newHeading = prev.heading + prev.turnRate * dt;
        newHeading = ((newHeading % 360) + 360) % 360;

        // Update altitude from vertical speed
        let newAltitude = prev.altitude + (prev.verticalSpeed * dt) / 60;
        newAltitude = Math.max(newAltitude, prev.groundElevation);

        // Update position based on heading and ground speed
        const nmPerSec = prev.groundSpeed / 3600;
        const distNm = nmPerSec * dt;
        const headingRad = (newHeading * Math.PI) / 180;
        const dLat = (distNm * Math.cos(headingRad)) / 60;
        const dLon = (distNm * Math.sin(headingRad)) / (60 * Math.cos((prev.latitude * Math.PI) / 180));

        // Smoothly return roll/pitch toward zero when not actively banking
        // (This just dampens slightly each tick)
        const rollDampen = prev.roll * 0.995;
        const pitchDampen = prev.pitch * 0.998;

        // Ground speed roughly tracks airspeed (simplified)
        const newGroundSpeed = prev.airspeed + (prev.windSpeed * Math.cos(((prev.windDirection - newHeading) * Math.PI) / 180));

        return {
          ...prev,
          heading: newHeading,
          altitude: newAltitude,
          latitude: prev.latitude + dLat,
          longitude: prev.longitude + dLon,
          roll: rollDampen,
          pitch: pitchDampen,
          groundSpeed: Math.max(0, newGroundSpeed),
          elapsedTime: prev.elapsedTime + dt,
          gps: {
            ...prev.gps,
            groundTrack: newHeading,
          },
        };
      });
    }, 100);

    return () => clearInterval(interval);
  }, [flightState.paused, isFlying]);

  // --- Flight controls ---
  const adjustBank = useCallback((direction: number) => {
    setFlightState((prev) => ({
      ...prev,
      roll: Math.max(-45, Math.min(45, prev.roll + direction * 5)),
      turnRate: Math.max(-6, Math.min(6, prev.turnRate + direction * 0.5)),
    }));
  }, []);

  const adjustPitch = useCallback((direction: number) => {
    setFlightState((prev) => ({
      ...prev,
      pitch: Math.max(-20, Math.min(20, prev.pitch + direction * 2)),
      verticalSpeed: Math.max(-2000, Math.min(2000, prev.verticalSpeed + direction * 100)),
    }));
  }, []);

  const adjustSpeed = useCallback((direction: number) => {
    setFlightState((prev) => ({
      ...prev,
      airspeed: Math.max(60, Math.min(200, prev.airspeed + direction * 5)),
    }));
  }, []);

  const togglePause = useCallback(() => {
    setFlightState((prev) => ({ ...prev, paused: !prev.paused }));
  }, []);

  const setTimeScale = useCallback((scale: number) => {
    setFlightState((prev) => ({ ...prev, timeScale: scale }));
  }, []);

  // --- Keyboard listeners ---
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (activeTab !== 'cockpit') return;
      switch (e.key) {
        case 'ArrowLeft':
          e.preventDefault();
          adjustBank(-1);
          break;
        case 'ArrowRight':
          e.preventDefault();
          adjustBank(1);
          break;
        case 'ArrowUp':
          e.preventDefault();
          adjustPitch(1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          adjustPitch(-1);
          break;
        case '+':
        case '=':
          e.preventDefault();
          adjustSpeed(1);
          break;
        case '-':
        case '_':
          e.preventDefault();
          adjustSpeed(-1);
          break;
        case ' ':
          e.preventDefault();
          togglePause();
          break;
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [activeTab, adjustBank, adjustPitch, adjustSpeed, togglePause]);

  // --- Render Tab Content ---
  const renderContent = () => {
    switch (activeTab) {
      case 'cockpit':
        return (
          <div className="flex flex-col h-full">
            {/* Control Bar */}
            <div className="flex items-center justify-between bg-base-200 rounded-box px-3 py-2 mb-3 flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <button
                  className={`btn btn-sm ${flightState.paused ? 'btn-success' : 'btn-warning'}`}
                  onClick={togglePause}
                >
                  {flightState.paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  {flightState.paused ? 'Play' : 'Pause'}
                </button>
                <div className="flex items-center gap-1">
                  {[1, 2, 4].map((s) => (
                    <button
                      key={s}
                      className={`btn btn-xs ${flightState.timeScale === s ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => setTimeScale(s)}
                    >
                      {s}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-3 font-mono text-xs text-base-content/70">
                <span>⏱ {formatElapsed(flightState.elapsedTime)}</span>
                {isFlying && activeScenario && (
                  <span className="badge badge-primary badge-sm">{activeScenario.name}</span>
                )}
                {isFlying && (
                  <span className="badge badge-success badge-sm animate-pulse">LIVE</span>
                )}
              </div>
            </div>

            {/* Split Cockpit Layout */}
            <div className="flex flex-col lg:flex-row gap-3 flex-1 min-h-0 overflow-y-auto">
              {/* Instruments (60%) */}
              <div className="lg:w-[60%] w-full">
                <InstrumentPanel
                  flightState={flightState}
                  onFlightStateChange={handleFlightStateChange}
                />

                {/* On-screen flight controls */}
                <div className="mt-3 bg-base-200 rounded-box p-3">
                  <div className="text-xs opacity-50 mb-2 text-center">
                    Flight Controls — Keys: ← → bank, ↑ ↓ pitch, +/- speed, Space pause
                  </div>
                  <div className="flex items-center justify-center gap-4">
                    {/* Bank Controls */}
                    <div className="flex items-center gap-1">
                      <button className="btn btn-sm btn-ghost btn-square" onClick={() => adjustBank(-1)} title="Bank Left">
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="text-xs opacity-60 w-8 text-center font-mono">{Math.round(flightState.roll)}°</span>
                      <button className="btn btn-sm btn-ghost btn-square" onClick={() => adjustBank(1)} title="Bank Right">
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Pitch Controls */}
                    <div className="flex flex-col items-center gap-0.5">
                      <button className="btn btn-xs btn-ghost btn-square" onClick={() => adjustPitch(1)} title="Pitch Up">
                        <ChevronUp className="w-3 h-3" />
                      </button>
                      <span className="text-[10px] opacity-60 font-mono">{Math.round(flightState.verticalSpeed)} fpm</span>
                      <button className="btn btn-xs btn-ghost btn-square" onClick={() => adjustPitch(-1)} title="Pitch Down">
                        <ChevronDown className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Speed Controls */}
                    <div className="flex items-center gap-1">
                      <button className="btn btn-sm btn-ghost btn-square" onClick={() => adjustSpeed(-1)} title="Slower">
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="text-xs opacity-60 w-12 text-center font-mono">{Math.round(flightState.airspeed)} kt</span>
                      <button className="btn btn-sm btn-ghost btn-square" onClick={() => adjustSpeed(1)} title="Faster">
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Navigation (40%) */}
              <div className="lg:w-[40%] w-full">
                <NavigationPanel
                  flightState={flightState}
                  onFlightStateChange={handleFlightStateChange}
                />
              </div>
            </div>
          </div>
        );

      case 'scenarios':
        return (
          <FlightScenarios
            onStartScenario={handleStartScenario}
            activeScenario={activeScenario}
            flightState={flightState}
          />
        );

      case 'radio':
        return (
          <ATCRadio flightState={flightState} />
        );

      case 'training':
        return (
          <TrainingModules onLessonComplete={handleLessonComplete} />
        );

      case 'weather':
        return (
          <WeatherModule flightState={flightState} />
        );

      case 'progress':
        return (
          <ProgressDashboard
            completedLessons={completedLessons}
            quizScores={quizScores}
            flightLog={flightLog}
            stats={stats}
          />
        );
    }
  };

  return (
    <div className="flex flex-col h-screen bg-base-100 text-base-content">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-base-200 border-b border-base-300">
        <h1 className="font-bold text-base flex items-center gap-2">
          ✈️ IFR Flight Trainer
        </h1>
        <div className="flex items-center gap-2 text-xs opacity-60">
          {isFlying && (
            <span className="badge badge-success badge-xs">Flying</span>
          )}
          <span className="font-mono">{Math.round(flightState.altitude).toLocaleString()} ft</span>
          <span className="font-mono">{Math.round(flightState.heading).toString().padStart(3, '0')}°</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-3 pb-20">
        {renderContent()}
      </div>

      {/* Bottom Navigation Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-base-200 border-t border-base-300 z-50">
        <div className="flex items-stretch justify-around max-w-lg mx-auto">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                className={`flex flex-col items-center justify-center gap-0.5 py-2 px-3 flex-1 transition-colors ${
                  isActive
                    ? 'text-primary bg-primary/10'
                    : 'text-base-content/50 hover:text-base-content/80'
                }`}
                onClick={() => setActiveTab(tab.id)}
              >
                <tab.Icon className={`w-5 h-5 ${isActive ? 'text-primary' : ''}`} />
                <span className="text-[10px] font-semibold leading-none">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Global Styles for instrument panel */}
      <style>{`
        .instrument-panel {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.5rem;
          max-width: 600px;
          margin: 0 auto;
        }
        .instrument {
          position: relative;
          aspect-ratio: 1;
          border-radius: 50%;
          overflow: hidden;
          background: #1a1a1a;
          box-shadow: inset 0 2px 8px rgba(0,0,0,0.6), 0 1px 4px rgba(0,0,0,0.4);
        }
        .instrument-bezel {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 3px solid #444;
          pointer-events: none;
          z-index: 1;
        }
        .instrument-failed {
          box-shadow: inset 0 2px 8px rgba(239,68,68,0.3), 0 0 8px rgba(239,68,68,0.2);
        }
        .instrument svg {
          width: 100%;
          height: 100%;
        }
        .needle-smooth {
          transition: transform 0.15s ease-out;
        }
        @media (max-width: 480px) {
          .instrument-panel {
            gap: 0.25rem;
          }
        }
      `}</style>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(<App />);
