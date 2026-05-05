import React from 'react';
import { Trophy, Plane, Clock, Target, BarChart3, Lock, CheckCircle, Star, Radio, BookOpen, Shield } from 'lucide-react';
import type { LogEntry, ProgressStats } from '../types';

// ============================================
// Progress Dashboard & Logbook
// ============================================

interface ProgressDashboardProps {
  completedLessons: string[];
  quizScores: Record<string, number>;
  flightLog: LogEntry[];
  stats: ProgressStats;
}

// --- Achievements ---

interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  condition: (stats: ProgressStats, completedLessons: string[], quizScores: Record<string, number>) => boolean;
}

const TOTAL_LESSONS = 14; // matches TrainingModules data

const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-solo',
    name: 'First Solo',
    description: 'Complete your first flight scenario',
    icon: <Plane className="w-5 h-5" />,
    condition: (stats) => stats.scenariosCompleted >= 1,
  },
  {
    id: 'approach-master',
    name: 'Approach Master',
    description: 'Fly 10 approaches',
    icon: <Target className="w-5 h-5" />,
    condition: (stats) => stats.totalApproaches >= 10,
  },
  {
    id: 'radio-pro',
    name: 'Radio Pro',
    description: 'Score 100% on an ATC scenario',
    icon: <Radio className="w-5 h-5" />,
    condition: (_stats, _lessons, quizScores) =>
      Object.values(quizScores).some((s) => s >= 100),
  },
  {
    id: 'bookworm',
    name: 'Bookworm',
    description: 'Complete all training lessons',
    icon: <BookOpen className="w-5 h-5" />,
    condition: (_stats, completedLessons) => completedLessons.length >= TOTAL_LESSONS,
  },
  {
    id: 'iron-pilot',
    name: 'Iron Pilot',
    description: 'Complete a partial panel scenario',
    icon: <Shield className="w-5 h-5" />,
    condition: (stats) => stats.scenariosCompleted >= 3,
  },
  {
    id: 'ten-flights',
    name: 'Frequent Flyer',
    description: 'Complete 10 flights',
    icon: <Star className="w-5 h-5" />,
    condition: (stats) => stats.totalFlights >= 10,
  },
];

// --- Helper ---

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${Math.round(minutes)}m`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return `${h}h ${m}m`;
}

// --- Lesson categories for progress ---

const LESSON_CATEGORIES: { id: string; label: string; lessonIds: string[] }[] = [
  { id: 'instruments', label: 'Instruments', lessonIds: ['six-pack', 'ai-deep-dive'] },
  { id: 'navigation', label: 'Navigation', lessonIds: ['vor-nav', 'gps-rnav'] },
  { id: 'approaches', label: 'Approaches', lessonIds: ['ils-approach', 'vor-approach', 'rnav-gps'] },
  { id: 'weather', label: 'Weather', lessonIds: ['wx-minimums', 'icing'] },
  { id: 'regulations', label: 'Regulations', lessonIds: ['ifr-regs', 'currency'] },
  { id: 'procedures', label: 'Procedures', lessonIds: ['holding', 'missed-approach'] },
  { id: 'communications', label: 'Communications', lessonIds: ['atc-comm'] },
];

// ============================================
// Component
// ============================================

export const ProgressDashboard: React.FC<ProgressDashboardProps> = ({
  completedLessons,
  quizScores,
  flightLog,
  stats,
}) => {
  const recentFlights = flightLog.slice(-5).reverse();

  return (
    <div className="flex flex-col gap-4 pb-4">
      {/* ---- Overview Card ---- */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-4">
          <h2 className="card-title text-base flex items-center gap-2">
            <Trophy className="w-5 h-5 text-warning" />
            Your IFR Training Progress
          </h2>
          <p className="text-sm opacity-70">
            Track your flight hours, approaches, lesson progress, and achievements.
          </p>

          {/* Quick summary */}
          <div className="flex items-center gap-4 mt-2 flex-wrap">
            <div className="flex items-center gap-2">
              <div className="radial-progress text-primary text-xs" style={{ '--value': Math.min(stats.averageScore, 100), '--size': '3rem', '--thickness': '4px' } as React.CSSProperties}>
                {Math.round(stats.averageScore)}%
              </div>
              <div className="text-xs">
                <div className="font-bold">Avg Score</div>
                <div className="opacity-60">{stats.lessonsCompleted}/{TOTAL_LESSONS} lessons</div>
              </div>
            </div>
            <div className="text-xs">
              <div className="font-bold font-mono text-lg">{stats.totalHours.toFixed(1)}</div>
              <div className="opacity-60">Flight hours</div>
            </div>
            <div className="text-xs">
              <div className="font-bold font-mono text-lg">{stats.totalApproaches}</div>
              <div className="opacity-60">Approaches</div>
            </div>
          </div>
        </div>
      </div>

      {/* ---- Stats Grid 2×2 ---- */}
      <div className="grid grid-cols-2 gap-3">
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3 gap-1">
            <div className="flex items-center gap-2 text-xs opacity-60">
              <Plane className="w-3.5 h-3.5" />
              Total Flights
            </div>
            <div className="font-bold text-2xl font-mono">{stats.totalFlights}</div>
          </div>
        </div>

        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3 gap-1">
            <div className="flex items-center gap-2 text-xs opacity-60">
              <Clock className="w-3.5 h-3.5" />
              Instrument Hours
            </div>
            <div className="font-bold text-2xl font-mono">{stats.totalHours.toFixed(1)} <span className="text-sm font-normal opacity-60">hrs</span></div>
          </div>
        </div>

        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3 gap-1">
            <div className="flex items-center gap-2 text-xs opacity-60">
              <Target className="w-3.5 h-3.5" />
              Approaches
            </div>
            <div className="font-bold text-2xl font-mono">{stats.totalApproaches}</div>
          </div>
        </div>

        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3 gap-1">
            <div className="flex items-center gap-2 text-xs opacity-60">
              <BarChart3 className="w-3.5 h-3.5" />
              Avg Score
            </div>
            <div className="font-bold text-2xl font-mono">{Math.round(stats.averageScore)}%</div>
            <progress
              className="progress progress-primary w-full"
              value={stats.averageScore}
              max={100}
            />
          </div>
        </div>
      </div>

      {/* ---- Recent Activity ---- */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-4 gap-2">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Clock className="w-4 h-4 text-primary" />
            Recent Activity
          </h3>

          {recentFlights.length === 0 ? (
            <p className="text-sm opacity-50 text-center py-4">
              No flights recorded yet. Complete a scenario to start tracking!
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-xs">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Scenario</th>
                    <th>Duration</th>
                    <th>Score</th>
                    <th>APR/HLD</th>
                  </tr>
                </thead>
                <tbody>
                  {recentFlights.map((entry) => (
                    <tr key={entry.id}>
                      <td className="font-mono text-xs opacity-70">{entry.date}</td>
                      <td className="text-xs max-w-[120px] truncate">{entry.scenarioName}</td>
                      <td className="font-mono text-xs">{formatDuration(entry.duration)}</td>
                      <td>
                        <span className={`font-mono text-xs font-bold ${
                          entry.score >= 80 ? 'text-success' : entry.score >= 50 ? 'text-warning' : 'text-error'
                        }`}>
                          {entry.score}%
                        </span>
                      </td>
                      <td className="font-mono text-xs opacity-70">
                        {entry.approaches}/{entry.holds}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ---- Lessons Progress ---- */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-4 gap-2">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-primary" />
            Lessons Progress
          </h3>

          <div className="space-y-3">
            {LESSON_CATEGORIES.map((cat) => {
              const completed = cat.lessonIds.filter((id) => completedLessons.includes(id)).length;
              const total = cat.lessonIds.length;
              const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

              return (
                <div key={cat.id}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold capitalize">{cat.label}</span>
                    <span className="text-xs opacity-60 font-mono">{completed}/{total}</span>
                  </div>
                  <progress
                    className={`progress w-full ${pct === 100 ? 'progress-success' : 'progress-primary'}`}
                    value={pct}
                    max={100}
                  />
                  {/* Quiz scores for this category */}
                  {cat.lessonIds.map((lid) => {
                    const score = quizScores[lid];
                    if (score == null) return null;
                    return (
                      <div key={lid} className="flex items-center gap-2 mt-1 ml-2 text-xs">
                        <CheckCircle className="w-3 h-3 text-success" />
                        <span className="opacity-60">{lid}</span>
                        <span className="font-mono font-bold">{score}%</span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ---- Achievements ---- */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-4 gap-2">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Trophy className="w-4 h-4 text-warning" />
            Achievements
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = ach.condition(stats, completedLessons, quizScores);
              return (
                <div
                  key={ach.id}
                  className={`flex flex-col items-center gap-1 rounded-box p-3 text-center ${
                    unlocked
                      ? 'bg-primary/10 border border-primary/30'
                      : 'bg-base-300 opacity-50'
                  }`}
                >
                  <div className={unlocked ? 'text-primary' : 'text-base-content/30'}>
                    {unlocked ? ach.icon : <Lock className="w-5 h-5" />}
                  </div>
                  <div className="text-xs font-bold leading-tight">{ach.name}</div>
                  <div className="text-[10px] opacity-60 leading-tight">{ach.description}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProgressDashboard;
