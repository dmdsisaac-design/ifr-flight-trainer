import React, { useState, useEffect, useMemo } from 'react';
import type { FlightState, NavRadio, GPSState, Waypoint } from '../types';

// ============================================
// Utility / Helper Functions
// ============================================

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

function normalizeDeg(d: number): number {
  return ((d % 360) + 360) % 360;
}

function calculateBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δλ = toRad(lon2 - lon1);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return normalizeDeg(toDeg(Math.atan2(y, x)));
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065; // Earth radius in nm
  const φ1 = toRad(lat1);
  const φ2 = toRad(lat2);
  const Δφ = toRad(lat2 - lat1);
  const Δλ = toRad(lon2 - lon1);
  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatFrequency(freq: number): string {
  return freq.toFixed(2).padStart(6, ' ');
}

function formatTime(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) return '--:--';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getCDIDeviation(course: number, radial: number): number {
  // radial is FROM, course is the OBS setting
  let diff = normalizeDeg(radial - course);
  if (diff > 180) diff -= 360;
  // Clamp to ±10° (full scale deflection = 10° for VOR)
  const dots = Math.max(-2.5, Math.min(2.5, diff / 4));
  return dots;
}

// ============================================
// Props
// ============================================

interface Props {
  flightState: FlightState;
  onFlightStateChange: (updates: Partial<FlightState>) => void;
}

// ============================================
// Sub-components
// ============================================

// --- CDI / HSI Display ---

interface HSIProps {
  nav: NavRadio;
  heading: number;
  navLabel: string;
  activeTab: 'NAV1' | 'NAV2';
  onTabChange: (tab: 'NAV1' | 'NAV2') => void;
  gpsMode: 'GPS' | 'VLOC';
}

const HSIDisplay: React.FC<HSIProps> = ({ nav, heading, navLabel, activeTab, onTabChange, gpsMode }) => {
  const cx = 125;
  const cy = 125;
  const radius = 105;

  // CDI needle offset: each dot = ~18px, max ±2.5 dots
  const needleOffset = nav.deviation * 18;
  const courseAngle = nav.course;
  const relCourse = courseAngle - heading;

  const isGPS = gpsMode === 'GPS';
  const needleColor = isGPS ? '#d946ef' : '#22c55e';
  const courseColor = isGPS ? '#d946ef' : '#22c55e';

  // Compass tick marks
  const ticks = useMemo(() => {
    const items: { angle: number; major: boolean; label?: string }[] = [];
    for (let i = 0; i < 360; i += 5) {
      const major = i % 30 === 0;
      let label: string | undefined;
      if (i % 30 === 0) {
        const labels: Record<number, string> = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
        label = labels[i] ?? String(i / 10);
      }
      items.push({ angle: i, major, label });
    }
    return items;
  }, []);

  return (
    <div className="flex flex-col items-center gap-1">
      {/* NAV tab toggles */}
      <div className="tabs tabs-boxed tabs-xs self-stretch">
        <button
          className={`tab tab-xs ${activeTab === 'NAV1' ? 'tab-active' : ''}`}
          onClick={() => onTabChange('NAV1')}
        >
          NAV1
        </button>
        <button
          className={`tab tab-xs ${activeTab === 'NAV2' ? 'tab-active' : ''}`}
          onClick={() => onTabChange('NAV2')}
        >
          NAV2
        </button>
        <span className="tab tab-xs font-mono text-xs opacity-60">
          {nav.ident || '---'} {formatFrequency(nav.frequency)}
        </span>
      </div>

      <svg viewBox="0 0 250 250" width="100%" className="max-w-[280px]">
        {/* Background */}
        <circle cx={cx} cy={cy} r={120} fill="#1a1a2e" />
        <circle cx={cx} cy={cy} r={radius} fill="#0f0f1e" stroke="#555" strokeWidth={1.5} />

        {/* Rotating compass rose */}
        <g transform={`rotate(${-heading} ${cx} ${cy})`}>
          {ticks.map((t) => {
            const rad = toRad(t.angle);
            const outerR = radius;
            const innerR = t.major ? radius - 14 : radius - 8;
            return (
              <g key={t.angle}>
                <line
                  x1={cx + innerR * Math.sin(rad)}
                  y1={cy - innerR * Math.cos(rad)}
                  x2={cx + outerR * Math.sin(rad)}
                  y2={cy - outerR * Math.cos(rad)}
                  stroke="#ccc"
                  strokeWidth={t.major ? 2 : 1}
                />
                {t.label && (
                  <text
                    x={cx + (radius - 24) * Math.sin(rad)}
                    y={cy - (radius - 24) * Math.cos(rad)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill="#eee"
                    fontSize={t.label.length === 1 ? 13 : 11}
                    fontWeight={t.label.length === 1 ? 'bold' : 'normal'}
                  >
                    {t.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Course pointer (arrow) */}
          <g transform={`rotate(${courseAngle} ${cx} ${cy})`}>
            {/* Course line top arrow */}
            <line x1={cx} y1={cy - radius + 16} x2={cx} y2={cy - 50} stroke={courseColor} strokeWidth={2.5} />
            <polygon
              points={`${cx},${cy - radius + 10} ${cx - 6},${cy - radius + 22} ${cx + 6},${cy - radius + 22}`}
              fill={courseColor}
            />
            {/* Course line bottom tail */}
            <line x1={cx} y1={cy + 50} x2={cx} y2={cy + radius - 16} stroke={courseColor} strokeWidth={2.5} />
            <line x1={cx - 5} y1={cy + radius - 16} x2={cx + 5} y2={cy + radius - 16} stroke={courseColor} strokeWidth={2.5} />

            {/* CDI needle (offset perpendicular to course) */}
            <line
              x1={cx + needleOffset}
              y1={cy - 45}
              x2={cx + needleOffset}
              y2={cy + 45}
              stroke={needleColor}
              strokeWidth={3}
              strokeLinecap="round"
            />

            {/* CDI dots (5 dots: -2, -1, 0, +1, +2) */}
            {[-2, -1, 1, 2].map((d) => (
              <circle key={d} cx={cx + d * 18} cy={cy} r={3} fill="none" stroke="#888" strokeWidth={1.5} />
            ))}
          </g>
        </g>

        {/* Lubber line (top triangle) */}
        <polygon points={`${cx},${cy - radius - 8} ${cx - 6},${cy - radius + 2} ${cx + 6},${cy - radius + 2}`} fill="#f97316" />

        {/* TO/FROM indicator */}
        <g>
          <rect x={cx + 40} y={cy - 15} width={32} height={30} rx={3} fill="#111" stroke="#555" strokeWidth={0.8} />
          <text x={cx + 56} y={cy + 4} textAnchor="middle" fill={nav.toFrom === 'OFF' ? '#666' : '#0f0'} fontSize={10} fontWeight="bold">
            {nav.toFrom}
          </text>
        </g>

        {/* Glideslope dots (right side) – only for ILS */}
        {nav.type === 'ILS' && nav.gsAlive && (
          <g>
            {[-2, -1, 0, 1, 2].map((d) => (
              <circle key={d} cx={cx + radius + 12} cy={cy + d * 16} r={3} fill="none" stroke="#888" strokeWidth={1.5} />
            ))}
            {/* GS needle (horizontal diamond) */}
            <polygon
              points={`${cx + radius + 6},${cy + nav.glideslope * 16} ${cx + radius + 12},${cy + nav.glideslope * 16 - 5} ${cx + radius + 18},${cy + nav.glideslope * 16} ${cx + radius + 12},${cy + nav.glideslope * 16 + 5}`}
              fill="#d946ef"
            />
            <text x={cx + radius + 12} y={cy - 46} textAnchor="middle" fill="#aaa" fontSize={8}>GS</text>
          </g>
        )}

        {/* DME readout */}
        <g>
          <rect x={4} y={4} width={62} height={22} rx={3} fill="#111" stroke="#555" strokeWidth={0.8} />
          <text x={8} y={18} fill="#0f0" fontSize={11} fontFamily="monospace">
            DME {nav.dme.toFixed(1)}
          </text>
        </g>

        {/* Aircraft center symbol */}
        <circle cx={cx} cy={cy} r={4} fill="none" stroke="#fff" strokeWidth={1.5} />
        <line x1={cx} y1={cy - 4} x2={cx} y2={cy - 8} stroke="#fff" strokeWidth={1.5} />
        <line x1={cx - 4} y1={cy} x2={cx - 8} y2={cy} stroke="#fff" strokeWidth={1.5} />
        <line x1={cx + 4} y1={cy} x2={cx + 8} y2={cy} stroke="#fff" strokeWidth={1.5} />
      </svg>
    </div>
  );
};

// --- GPS / FMS Display ---

interface GPSDisplayProps {
  gps: GPSState;
  groundSpeed: number;
  heading: number;
  onPrevWaypoint: () => void;
  onNextWaypoint: () => void;
  onToggleMode: () => void;
}

const GPSDisplay: React.FC<GPSDisplayProps> = ({
  gps,
  groundSpeed,
  heading,
  onPrevWaypoint,
  onNextWaypoint,
  onToggleMode,
}) => {
  const activeWpt = gps.waypoints[gps.activeWaypointIndex];
  const xtkDir = gps.xtk >= 0 ? 'R' : 'L';

  return (
    <div className="bg-base-200 rounded-lg p-3 font-mono text-xs">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-base-content font-bold text-sm tracking-wide">GPS / FMS</span>
        <button
          className={`btn btn-xs ${gps.mode === 'GPS' ? 'btn-primary' : 'btn-ghost border border-base-content/30'}`}
          onClick={onToggleMode}
        >
          {gps.mode}
        </button>
      </div>

      {/* Active waypoint */}
      <div className="bg-base-300 rounded px-2 py-1 mb-2">
        <div className="text-base-content/60 text-[10px]">ACTIVE WPT</div>
        <div className="text-success text-lg font-bold leading-tight">
          {activeWpt ? activeWpt.id : '-----'}
        </div>
        <div className="text-base-content/50 text-[10px] truncate">
          {activeWpt ? activeWpt.name : ''}
        </div>
      </div>

      {/* Data grid */}
      <div className="grid grid-cols-3 gap-x-3 gap-y-1 mb-2">
        <DataCell label="BRG" value={`${Math.round(gps.bearing).toString().padStart(3, '0')}°`} />
        <DataCell label="DIS" value={`${gps.distance.toFixed(1)}nm`} />
        <DataCell label="ETE" value={formatTime(gps.ete)} />
        <DataCell label="DTK" value={`${Math.round(gps.dtk).toString().padStart(3, '0')}°`} />
        <DataCell label="TRK" value={`${Math.round(gps.groundTrack).toString().padStart(3, '0')}°`} />
        <DataCell label="XTK" value={`${Math.abs(gps.xtk).toFixed(2)}${xtkDir}`} />
      </div>

      {/* Waypoint sequence */}
      <div className="bg-base-300 rounded px-2 py-1 mb-2 max-h-24 overflow-y-auto">
        <div className="text-base-content/60 text-[10px] mb-1">FLIGHT PLAN</div>
        {gps.waypoints.map((wpt, idx) => (
          <div
            key={wpt.id}
            className={`flex items-center gap-2 py-0.5 ${
              idx === gps.activeWaypointIndex ? 'text-success font-bold' : 'text-base-content/50'
            }`}
          >
            <span className="w-3 text-center">
              {idx === gps.activeWaypointIndex ? '▸' : ' '}
            </span>
            <WaypointIcon type={wpt.type} size={10} active={idx === gps.activeWaypointIndex} />
            <span className="flex-1">{wpt.id}</span>
            {wpt.altitude && <span className="text-[10px]">{wpt.altitude}ft</span>}
          </div>
        ))}
      </div>

      {/* Prev / Next controls */}
      <div className="flex gap-2">
        <button
          className="btn btn-xs btn-ghost flex-1 border border-base-content/20"
          onClick={onPrevWaypoint}
          disabled={gps.activeWaypointIndex <= 0}
        >
          ◀ PREV
        </button>
        <button
          className="btn btn-xs btn-ghost flex-1 border border-base-content/20"
          onClick={onNextWaypoint}
          disabled={gps.activeWaypointIndex >= gps.waypoints.length - 1}
        >
          NEXT ▶
        </button>
      </div>
    </div>
  );
};

const DataCell: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <div className="text-base-content/50 text-[10px] leading-none">{label}</div>
    <div className="text-success text-sm leading-tight">{value}</div>
  </div>
);

// --- Waypoint Icon (shared small SVG) ---
const WaypointIcon: React.FC<{ type: Waypoint['type']; size?: number; active?: boolean }> = ({
  type,
  size = 10,
  active = false,
}) => {
  const color = active ? '#22c55e' : '#888';
  const half = size / 2;
  switch (type) {
    case 'VOR':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={half} cy={half} r={half - 1} fill="none" stroke={color} strokeWidth={1.2} />
        </svg>
      );
    case 'APT':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <polygon points={`${half},1 ${size - 1},${size - 1} 1,${size - 1}`} fill="none" stroke={color} strokeWidth={1.2} />
        </svg>
      );
    case 'NDB':
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <circle cx={half} cy={half} r={2} fill={color} />
          <circle cx={half} cy={half} r={half - 1} fill="none" stroke={color} strokeWidth={0.8} strokeDasharray="2,1" />
        </svg>
      );
    default: // FIX / INT
      return (
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          <polygon points={`${half},1 ${size - 1},${half} ${half},${size - 1} 1,${half}`} fill="none" stroke={color} strokeWidth={1.2} />
        </svg>
      );
  }
};

// --- Moving Map ---

interface MovingMapProps {
  latitude: number;
  longitude: number;
  heading: number;
  groundTrack: number;
  waypoints: Waypoint[];
  activeWaypointIndex: number;
  gpsMode: 'GPS' | 'VLOC';
}

const MovingMap: React.FC<MovingMapProps> = ({
  latitude,
  longitude,
  heading,
  groundTrack,
  waypoints,
  activeWaypointIndex,
  gpsMode,
}) => {
  const mapW = 400;
  const mapH = 300;
  const cx = mapW / 2;
  const cy = mapH / 2;
  // Scale: ~1px = 0.1 nm → but we use lon/lat to pixel conversion
  // At our latitudes, 1° lat ≈ 60nm, 1° lon ≈ 60nm * cos(lat)
  const nmPerDegLat = 60;
  const nmPerDegLon = 60 * Math.cos(toRad(latitude));
  const pxPerNm = 10; // 1nm = 10px → view ≈ ±20nm

  const toMapXY = (lat: number, lon: number): { x: number; y: number } => {
    const dLat = lat - latitude;
    const dLon = lon - longitude;
    // North = -Y (before rotation)
    const xNm = dLon * nmPerDegLon;
    const yNm = -dLat * nmPerDegLat;
    return { x: cx + xNm * pxPerNm, y: cy + yNm * pxPerNm };
  };

  const activeWpt = waypoints[activeWaypointIndex];
  const activePos = activeWpt ? toMapXY(activeWpt.lat, activeWpt.lon) : null;

  // Track line: extend in direction of groundTrack
  const trackRad = toRad(groundTrack);
  const trackLen = 180;
  const trackEnd = {
    x: cx + trackLen * Math.sin(trackRad),
    y: cy - trackLen * Math.cos(trackRad),
  };

  const wptSymbol = (wpt: Waypoint, pos: { x: number; y: number }, isActive: boolean) => {
    const color = isActive ? '#22c55e' : '#aaa';
    const sz = 5;
    switch (wpt.type) {
      case 'VOR':
        return <circle cx={pos.x} cy={pos.y} r={sz} fill="none" stroke={color} strokeWidth={1.5} />;
      case 'APT':
        return (
          <polygon
            points={`${pos.x},${pos.y - sz} ${pos.x + sz},${pos.y + sz} ${pos.x - sz},${pos.y + sz}`}
            fill="none"
            stroke={color}
            strokeWidth={1.5}
          />
        );
      case 'NDB':
        return (
          <>
            <circle cx={pos.x} cy={pos.y} r={2} fill={color} />
            <circle cx={pos.x} cy={pos.y} r={sz} fill="none" stroke={color} strokeWidth={0.8} strokeDasharray="2,1" />
          </>
        );
      default:
        return (
          <polygon
            points={`${pos.x},${pos.y - sz} ${pos.x + sz},${pos.y} ${pos.x},${pos.y + sz} ${pos.x - sz},${pos.y}`}
            fill="none"
            stroke={color}
            strokeWidth={1.5}
          />
        );
    }
  };

  return (
    <div className="bg-base-200 rounded-lg p-2">
      <svg viewBox={`0 0 ${mapW} ${mapH}`} width="100%" className="rounded">
        {/* Dark background */}
        <rect width={mapW} height={mapH} fill="#0a0a18" rx={4} />

        {/* Rotated group: heading-up */}
        <g transform={`rotate(${-heading} ${cx} ${cy})`}>
          {/* Grid lines */}
          {Array.from({ length: 9 }, (_, i) => {
            const off = (i - 4) * 50;
            return (
              <g key={i} opacity={0.12}>
                <line x1={0} y1={cy + off} x2={mapW} y2={cy + off} stroke="#4af" strokeWidth={0.5} />
                <line x1={cx + off} y1={0} x2={cx + off} y2={mapH} stroke="#4af" strokeWidth={0.5} />
              </g>
            );
          })}

          {/* Distance rings */}
          <circle cx={cx} cy={cy} r={5 * pxPerNm} fill="none" stroke="#4af" strokeWidth={0.5} opacity={0.3} />
          <circle cx={cx} cy={cy} r={10 * pxPerNm} fill="none" stroke="#4af" strokeWidth={0.5} opacity={0.3} />
          {/* Ring labels (rotate back so text is readable) */}
          <g transform={`rotate(${heading} ${cx + 5 * pxPerNm + 2} ${cy - 4})`}>
            <text x={cx + 5 * pxPerNm + 2} y={cy - 4} fill="#4af" fontSize={8} opacity={0.5}>5nm</text>
          </g>
          <g transform={`rotate(${heading} ${cx + 10 * pxPerNm + 2} ${cy - 4})`}>
            <text x={cx + 10 * pxPerNm + 2} y={cy - 4} fill="#4af" fontSize={8} opacity={0.5}>10nm</text>
          </g>

          {/* Course line to active waypoint */}
          {activePos && (
            <line
              x1={cx}
              y1={cy}
              x2={activePos.x}
              y2={activePos.y}
              stroke={gpsMode === 'GPS' ? '#d946ef' : '#22c55e'}
              strokeWidth={1.5}
              strokeDasharray="6,4"
              opacity={0.8}
            />
          )}

          {/* Track line (where aircraft is actually heading) */}
          <line
            x1={cx}
            y1={cy}
            x2={trackEnd.x}
            y2={trackEnd.y}
            stroke="#f97316"
            strokeWidth={1}
            strokeDasharray="3,3"
            opacity={0.5}
          />

          {/* Waypoints */}
          {waypoints.map((wpt, idx) => {
            const pos = toMapXY(wpt.lat, wpt.lon);
            const isActive = idx === activeWaypointIndex;
            // Skip if way off map
            if (Math.abs(pos.x - cx) > mapW && Math.abs(pos.y - cy) > mapH) return null;
            return (
              <g key={wpt.id}>
                {wptSymbol(wpt, pos, isActive)}
                {/* Label – rotate back so text stays upright */}
                <g transform={`rotate(${heading} ${pos.x + 8} ${pos.y - 6})`}>
                  <text
                    x={pos.x + 8}
                    y={pos.y - 6}
                    fill={isActive ? '#22c55e' : '#aaa'}
                    fontSize={9}
                    fontFamily="monospace"
                  >
                    {wpt.id}
                  </text>
                </g>
              </g>
            );
          })}
        </g>

        {/* Aircraft symbol (always at center, heading-up since map rotates) */}
        <g>
          <polygon
            points={`${cx},${cy - 10} ${cx + 6},${cy + 7} ${cx},${cy + 3} ${cx - 6},${cy + 7}`}
            fill="#f97316"
            stroke="#fff"
            strokeWidth={0.8}
          />
        </g>

        {/* North arrow (top-left, rotated by -heading so it points to true north relative to display) */}
        <g transform={`rotate(${-heading} 24 24)`}>
          <polygon points="24,8 28,20 24,17 20,20" fill="#e33" stroke="#fff" strokeWidth={0.5} />
          <line x1={24} y1={20} x2={24} y2={32} stroke="#aaa" strokeWidth={1} />
        </g>
        <g transform={`rotate(${-heading} 24 24)`}>
          <text x={24} y={6} textAnchor="middle" fill="#e33" fontSize={8} fontWeight="bold">N</text>
        </g>
        {/* HDG readout top-right */}
        <rect x={mapW - 64} y={4} width={58} height={18} rx={3} fill="#111" opacity={0.8} />
        <text x={mapW - 60} y={16} fill="#0f0" fontSize={10} fontFamily="monospace">
          HDG {Math.round(heading).toString().padStart(3, '0')}°
        </text>
      </svg>
    </div>
  );
};

// --- Radio Stack ---

interface RadioStackProps {
  flightState: FlightState;
  onFlightStateChange: (updates: Partial<FlightState>) => void;
}

const RadioStack: React.FC<RadioStackProps> = ({ flightState, onFlightStateChange }) => {
  const [standby, setStandby] = useState({
    com1: 121.9,
    com2: 118.0,
    nav1: 110.1,
    nav2: 116.0,
  });

  const swap = (radio: 'com1' | 'com2' | 'nav1' | 'nav2') => {
    if (radio === 'com1') {
      const old = flightState.com1Frequency;
      onFlightStateChange({ com1Frequency: standby.com1 });
      setStandby((s) => ({ ...s, com1: old }));
    } else if (radio === 'com2') {
      const old = flightState.com2Frequency;
      onFlightStateChange({ com2Frequency: standby.com2 });
      setStandby((s) => ({ ...s, com2: old }));
    } else if (radio === 'nav1') {
      const oldNav = { ...flightState.nav1, frequency: standby.nav1 };
      const oldFreq = flightState.nav1.frequency;
      onFlightStateChange({ nav1: oldNav });
      setStandby((s) => ({ ...s, nav1: oldFreq }));
    } else if (radio === 'nav2') {
      const oldNav = { ...flightState.nav2, frequency: standby.nav2 };
      const oldFreq = flightState.nav2.frequency;
      onFlightStateChange({ nav2: oldNav });
      setStandby((s) => ({ ...s, nav2: oldFreq }));
    }
  };

  const RadioRow: React.FC<{
    label: string;
    ident?: string;
    activeFreq: number;
    standbyFreq: number;
    radioKey: 'com1' | 'com2' | 'nav1' | 'nav2';
  }> = ({ label, ident, activeFreq, standbyFreq, radioKey }) => (
    <div className="flex items-center gap-2 py-1">
      <div className="w-12 text-base-content/60 text-xs font-bold">{label}</div>
      {ident && (
        <span className="text-base-content/40 text-[10px] w-6 text-center">{ident}</span>
      )}
      <div className="flex-1 flex items-center gap-1 font-mono">
        <span className="text-success text-sm">{formatFrequency(activeFreq)}</span>
        <button
          className="btn btn-xs btn-ghost px-1 text-base-content/60"
          onClick={() => swap(radioKey)}
          title="Swap active/standby"
        >
          ↔
        </button>
        <span className="text-base-content/40 text-sm">{formatFrequency(standbyFreq)}</span>
      </div>
    </div>
  );

  return (
    <div className="bg-base-200 rounded-lg px-3 py-2">
      <RadioRow label="COM1" activeFreq={flightState.com1Frequency} standbyFreq={standby.com1} radioKey="com1" />
      <RadioRow label="COM2" activeFreq={flightState.com2Frequency} standbyFreq={standby.com2} radioKey="com2" />
      <div className="divider my-0.5" />
      <RadioRow label="NAV1" ident={flightState.nav1.ident} activeFreq={flightState.nav1.frequency} standbyFreq={standby.nav1} radioKey="nav1" />
      <RadioRow label="NAV2" ident={flightState.nav2.ident} activeFreq={flightState.nav2.frequency} standbyFreq={standby.nav2} radioKey="nav2" />
    </div>
  );
};

// ============================================
// Main NavigationPanel Component
// ============================================

export const NavigationPanel: React.FC<Props> = ({ flightState, onFlightStateChange }) => {
  const [activeNavTab, setActiveNavTab] = useState<'NAV1' | 'NAV2'>('NAV1');
  const [radioStackOpen, setRadioStackOpen] = useState(false);

  const activeNav = activeNavTab === 'NAV1' ? flightState.nav1 : flightState.nav2;
  const gps = flightState.gps;

  // GPS waypoint navigation
  const handlePrevWaypoint = () => {
    if (gps.activeWaypointIndex > 0) {
      const newIdx = gps.activeWaypointIndex - 1;
      const wpt = gps.waypoints[newIdx];
      const brg = calculateBearing(flightState.latitude, flightState.longitude, wpt.lat, wpt.lon);
      const dist = calculateDistance(flightState.latitude, flightState.longitude, wpt.lat, wpt.lon);
      const ete = flightState.groundSpeed > 0 ? (dist / flightState.groundSpeed) * 3600 : 0;
      onFlightStateChange({
        gps: {
          ...gps,
          activeWaypointIndex: newIdx,
          bearing: brg,
          distance: dist,
          dtk: brg,
          ete,
        },
      });
    }
  };

  const handleNextWaypoint = () => {
    if (gps.activeWaypointIndex < gps.waypoints.length - 1) {
      const newIdx = gps.activeWaypointIndex + 1;
      const wpt = gps.waypoints[newIdx];
      const brg = calculateBearing(flightState.latitude, flightState.longitude, wpt.lat, wpt.lon);
      const dist = calculateDistance(flightState.latitude, flightState.longitude, wpt.lat, wpt.lon);
      const ete = flightState.groundSpeed > 0 ? (dist / flightState.groundSpeed) * 3600 : 0;
      onFlightStateChange({
        gps: {
          ...gps,
          activeWaypointIndex: newIdx,
          bearing: brg,
          distance: dist,
          dtk: brg,
          ete,
        },
      });
    }
  };

  const handleToggleGPSMode = () => {
    onFlightStateChange({
      gps: {
        ...gps,
        mode: gps.mode === 'GPS' ? 'VLOC' : 'GPS',
      },
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 1. CDI / HSI Display */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-3">
          <HSIDisplay
            nav={activeNav}
            heading={flightState.heading}
            navLabel={activeNavTab}
            activeTab={activeNavTab}
            onTabChange={setActiveNavTab}
            gpsMode={gps.mode}
          />
        </div>
      </div>

      {/* 2. GPS / FMS Display */}
      <GPSDisplay
        gps={gps}
        groundSpeed={flightState.groundSpeed}
        heading={flightState.heading}
        onPrevWaypoint={handlePrevWaypoint}
        onNextWaypoint={handleNextWaypoint}
        onToggleMode={handleToggleGPSMode}
      />

      {/* 3. Moving Map */}
      <MovingMap
        latitude={flightState.latitude}
        longitude={flightState.longitude}
        heading={flightState.heading}
        groundTrack={gps.groundTrack}
        waypoints={gps.waypoints}
        activeWaypointIndex={gps.activeWaypointIndex}
        gpsMode={gps.mode}
      />

      {/* 4. Radio Stack – collapsible */}
      <div className="collapse collapse-arrow bg-base-100 shadow-sm rounded-lg">
        <input
          type="checkbox"
          checked={radioStackOpen}
          onChange={() => setRadioStackOpen(!radioStackOpen)}
        />
        <div className="collapse-title text-sm font-bold text-base-content py-2 min-h-0">
          📻 Radio Stack
        </div>
        <div className="collapse-content px-0">
          <RadioStack flightState={flightState} onFlightStateChange={onFlightStateChange} />
        </div>
      </div>
    </div>
  );
};

export default NavigationPanel;
