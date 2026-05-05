import React, { useState, useEffect, useCallback } from 'react';
import type { FlightState, InstrumentFailure } from '../types';

// ============================================
// IFR Six-Pack Instrument Panel
// ============================================

interface Props {
  flightState: FlightState;
  onFlightStateChange: (updates: Partial<FlightState>) => void;
}

// --- Utility helpers ---

/** Clamp a number between min and max */
function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/** Convert degrees to radians */
function deg2rad(d: number): number {
  return (d * Math.PI) / 180;
}

/** Check whether a specific instrument is failed */
function isInstrumentFailed(
  failures: InstrumentFailure[],
  ...types: InstrumentFailure[]
): boolean {
  return types.some((t) => failures.includes(t));
}

/** Derive effective instrument failures (including system failures like VACUUM, PITOT, STATIC) */
function getEffectiveFailures(failures: InstrumentFailure[]): Set<string> {
  const set = new Set<string>(failures as string[]);
  if (set.has('VACUUM')) {
    set.add('ATTITUDE');
    set.add('HEADING');
  }
  if (set.has('PITOT')) {
    set.add('AIRSPEED');
  }
  if (set.has('STATIC')) {
    set.add('ALTIMETER');
    set.add('VSI');
  }
  return set;
}

// --- Shared SVG pieces ---

/** Render a failure X overlay inside an SVG */
const FailureOverlay: React.FC = () => (
  <g>
    <rect x="0" y="0" width="200" height="200" fill="black" fillOpacity="0.45" />
    <line x1="40" y1="40" x2="160" y2="160" stroke="#ef4444" strokeWidth="8" strokeLinecap="round" />
    <line x1="160" y1="40" x2="40" y2="160" stroke="#ef4444" strokeWidth="8" strokeLinecap="round" />
  </g>
);

/** Common instrument face background (dark) */
const InstrumentFace: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <>
    <circle cx="100" cy="100" r="98" fill="#1a1a1a" />
    <circle cx="100" cy="100" r="96" fill="#222" />
    {children}
  </>
);

// =============================================
// 1. Airspeed Indicator
// =============================================
const AirspeedIndicator: React.FC<{ airspeed: number; failed: boolean }> = ({
  airspeed,
  failed,
}) => {
  // Map knots to angle. 0 kts is at about 7-o'clock (~210°), 200 kts sweeps ~300°
  // We'll put 0 at 210° and 200 at 150° (full sweep 300°)
  const minAngle = 210;
  const maxAngle = 210 + 300; // 510 => effectively 150° wrapped
  const speedToAngle = (kts: number) => {
    const clamped = clamp(kts, 0, 200);
    return minAngle + (clamped / 200) * 300;
  };

  /** SVG arc path from startKts to endKts at given radius */
  const arc = (startKts: number, endKts: number, r: number, color: string, width: number) => {
    const a1 = deg2rad(speedToAngle(startKts) - 90);
    const a2 = deg2rad(speedToAngle(endKts) - 90);
    const x1 = 100 + r * Math.cos(a1);
    const y1 = 100 + r * Math.sin(a1);
    const x2 = 100 + r * Math.cos(a2);
    const y2 = 100 + r * Math.sin(a2);
    const largeArc = (speedToAngle(endKts) - speedToAngle(startKts)) > 180 ? 1 : 0;
    return (
      <path
        d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
      />
    );
  };

  // Tick marks & labels
  const ticks: React.ReactNode[] = [];
  for (let spd = 0; spd <= 200; spd += 10) {
    const angle = speedToAngle(spd);
    const rad = deg2rad(angle - 90);
    const isMajor = spd % 20 === 0;
    const r1 = isMajor ? 72 : 78;
    const r2 = 86;
    ticks.push(
      <line
        key={`tick-${spd}`}
        x1={100 + r1 * Math.cos(rad)}
        y1={100 + r1 * Math.sin(rad)}
        x2={100 + r2 * Math.cos(rad)}
        y2={100 + r2 * Math.sin(rad)}
        stroke="#ccc"
        strokeWidth={isMajor ? 2 : 1}
      />
    );
    if (isMajor && spd > 0) {
      const lr = 62;
      ticks.push(
        <text
          key={`lbl-${spd}`}
          x={100 + lr * Math.cos(rad)}
          y={100 + lr * Math.sin(rad)}
          fill="#ccc"
          fontSize="12"
          textAnchor="middle"
          dominantBaseline="central"
        >
          {spd}
        </text>
      );
    }
  }

  const needleAngle = speedToAngle(clamp(airspeed, 0, 200));

  return (
    <svg viewBox="0 0 200 200">
      <InstrumentFace>
        {/* Color arcs */}
        {arc(50, 100, 89, '#ccc', 5)}         {/* White arc – flap range */}
        {arc(60, 130, 89, '#22c55e', 5)}       {/* Green arc – normal */}
        {arc(130, 170, 89, '#eab308', 5)}      {/* Yellow arc – caution */}
        {/* Red line at Vne */}
        {(() => {
          const rad = deg2rad(speedToAngle(170) - 90);
          return (
            <line
              x1={100 + 82 * Math.cos(rad)}
              y1={100 + 82 * Math.sin(rad)}
              x2={100 + 96 * Math.cos(rad)}
              y2={100 + 96 * Math.sin(rad)}
              stroke="#ef4444"
              strokeWidth={3}
            />
          );
        })()}
        {/* Ticks & labels */}
        {ticks}
        {/* Label */}
        <text x="100" y="145" fill="#ccc" fontSize="10" textAnchor="middle">AIRSPEED</text>
        <text x="100" y="157" fill="#ccc" fontSize="8" textAnchor="middle">KNOTS</text>
        {/* Needle */}
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="18"
          stroke="#ccc"
          strokeWidth="3"
          strokeLinecap="round"
          className="needle-smooth"
          transform={`rotate(${needleAngle} 100 100)`}
        />
        {/* Center cap */}
        <circle cx="100" cy="100" r="6" fill="#555" />
      </InstrumentFace>
      {failed && <FailureOverlay />}
    </svg>
  );
};

// =============================================
// 2. Attitude Indicator
// =============================================
const AttitudeIndicator: React.FC<{ pitch: number; roll: number; failed: boolean }> = ({
  pitch,
  roll,
  failed,
}) => {
  const pitchPixelsPerDeg = 2.5; // pixels per degree of pitch
  const pitchOffset = pitch * pitchPixelsPerDeg;

  return (
    <svg viewBox="0 0 200 200">
      <defs>
        <clipPath id="ai-clip">
          <circle cx="100" cy="100" r="92" />
        </clipPath>
      </defs>
      <InstrumentFace>
        {/* Clipped horizon group – rotates & translates */}
        <g clipPath="url(#ai-clip)">
          <g transform={`rotate(${-roll} 100 100)`}>
            <g transform={`translate(0, ${pitchOffset})`}>
              {/* Sky */}
              <rect x="-100" y="-200" width="400" height="300" fill="#4a90d9" />
              {/* Ground */}
              <rect x="-100" y="100" width="400" height="300" fill="#8B6914" />
              {/* Horizon line */}
              <line x1="-100" y1="100" x2="300" y2="100" stroke="#ccc" strokeWidth="1.5" />
              {/* Pitch ladder */}
              {[-20, -15, -10, -5, 5, 10, 15, 20].map((deg) => {
                const y = 100 - deg * pitchPixelsPerDeg;
                const halfW = Math.abs(deg) % 10 === 0 ? 25 : 15;
                return (
                  <g key={deg}>
                    <line
                      x1={100 - halfW}
                      y1={y}
                      x2={100 + halfW}
                      y2={y}
                      stroke="#ccc"
                      strokeWidth="1.5"
                    />
                    {Math.abs(deg) % 10 === 0 && (
                      <>
                        <text
                          x={100 - halfW - 6}
                          y={y}
                          fill="#ccc"
                          fontSize="8"
                          textAnchor="end"
                          dominantBaseline="central"
                        >
                          {Math.abs(deg)}
                        </text>
                        <text
                          x={100 + halfW + 6}
                          y={y}
                          fill="#ccc"
                          fontSize="8"
                          textAnchor="start"
                          dominantBaseline="central"
                        >
                          {Math.abs(deg)}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          </g>
        </g>

        {/* Bank angle markers (fixed to case) */}
        {[10, 20, 30, 60, 90, -10, -20, -30, -60, -90].map((deg) => {
          const rad = deg2rad(deg - 90);
          const r1 = 87;
          const r2 = 93;
          return (
            <line
              key={deg}
              x1={100 + r1 * Math.cos(rad)}
              y1={100 + r1 * Math.sin(rad)}
              x2={100 + r2 * Math.cos(rad)}
              y2={100 + r2 * Math.sin(rad)}
              stroke="#ccc"
              strokeWidth={Math.abs(deg) % 30 === 0 ? 2 : 1}
            />
          );
        })}

        {/* Bank pointer (top, rotates with roll) */}
        <polygon
          points="100,12 95,22 105,22"
          fill="#eab308"
          className="needle-smooth"
          transform={`rotate(${-roll} 100 100)`}
        />

        {/* Fixed bank reference triangle at top */}
        <polygon points="100,6 96,14 104,14" fill="none" stroke="#ccc" strokeWidth="1" />

        {/* Miniature aircraft (fixed center) */}
        <circle cx="100" cy="100" r="3" fill="#eab308" />
        <line x1="60" y1="100" x2="90" y2="100" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
        <line x1="110" y1="100" x2="140" y2="100" stroke="#eab308" strokeWidth="3" strokeLinecap="round" />
        <line x1="85" y1="115" x2="95" y2="115" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
        <line x1="105" y1="115" x2="115" y2="115" stroke="#eab308" strokeWidth="2" strokeLinecap="round" />
      </InstrumentFace>
      {failed && <FailureOverlay />}
    </svg>
  );
};

// =============================================
// 3. Altimeter
// =============================================
const Altimeter: React.FC<{ altitude: number; altSetting: number; failed: boolean }> = ({
  altitude,
  altSetting,
  failed,
}) => {
  const clamped = clamp(altitude, 0, 20000);

  // 100-ft pointer: full revolution per 1000 ft
  const hundredAngle = ((clamped % 1000) / 1000) * 360;
  // 1000-ft pointer: full revolution per 10000 ft
  const thousandAngle = ((clamped % 10000) / 10000) * 360;
  // 10000-ft pointer: full revolution per 100000 ft (practically partial)
  const tenThousandAngle = ((clamped % 100000) / 100000) * 360;

  // Dial numbers 0-9 (each at 36°)
  const nums: React.ReactNode[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = i * 36;
    const rad = deg2rad(angle - 90);
    const r = 78;
    nums.push(
      <text
        key={i}
        x={100 + r * Math.cos(rad)}
        y={100 + r * Math.sin(rad)}
        fill="#ccc"
        fontSize="16"
        fontWeight="bold"
        textAnchor="middle"
        dominantBaseline="central"
      >
        {i}
      </text>
    );
  }

  // Tick marks – minor every 20ft (36° per 100ft, so 7.2° per 20ft)
  const ticks: React.ReactNode[] = [];
  for (let i = 0; i < 50; i++) {
    const angle = i * 7.2;
    const rad = deg2rad(angle - 90);
    const isMajor = i % 5 === 0;
    const r1 = isMajor ? 86 : 89;
    const r2 = 94;
    ticks.push(
      <line
        key={`at-${i}`}
        x1={100 + r1 * Math.cos(rad)}
        y1={100 + r1 * Math.sin(rad)}
        x2={100 + r2 * Math.cos(rad)}
        y2={100 + r2 * Math.sin(rad)}
        stroke="#ccc"
        strokeWidth={isMajor ? 1.5 : 0.75}
      />
    );
  }

  return (
    <svg viewBox="0 0 200 200">
      <InstrumentFace>
        {ticks}
        {nums}
        {/* Kollsman window */}
        <rect x="120" y="90" width="36" height="18" rx="2" fill="#111" stroke="#888" strokeWidth="1" />
        <text x="138" y="103" fill="#ccc" fontSize="10" textAnchor="middle" dominantBaseline="central">
          {altSetting.toFixed(2)}
        </text>
        {/* Label */}
        <text x="100" y="145" fill="#ccc" fontSize="9" textAnchor="middle">ALTITUDE</text>
        <text x="100" y="156" fill="#ccc" fontSize="7" textAnchor="middle">FT × 1000</text>

        {/* 10,000-ft needle (short, triangle) */}
        <g className="needle-smooth" transform={`rotate(${tenThousandAngle} 100 100)`}>
          <polygon points="97,50 103,50 100,30" fill="#ccc" />
          <line x1="100" y1="100" x2="100" y2="50" stroke="#ccc" strokeWidth="2" />
        </g>

        {/* 1,000-ft needle (medium) */}
        <g className="needle-smooth" transform={`rotate(${thousandAngle} 100 100)`}>
          <line x1="100" y1="100" x2="100" y2="24" stroke="#ccc" strokeWidth="3" strokeLinecap="round" />
          <polygon points="96,30 104,30 100,18" fill="#ccc" />
        </g>

        {/* 100-ft needle (long, thin) */}
        <g className="needle-smooth" transform={`rotate(${hundredAngle} 100 100)`}>
          <line x1="100" y1="100" x2="100" y2="14" stroke="#ccc" strokeWidth="1.5" />
        </g>

        {/* Center cap */}
        <circle cx="100" cy="100" r="5" fill="#555" />
      </InstrumentFace>
      {failed && <FailureOverlay />}
    </svg>
  );
};

// =============================================
// 4. Turn Coordinator
// =============================================
const TurnCoordinator: React.FC<{ turnRate: number; failed: boolean }> = ({
  turnRate,
  failed,
}) => {
  // Standard rate = 3°/s. Tilt the airplane symbol proportionally.
  // Max display ~6°/s → ±30° tilt.
  const tilt = clamp(turnRate, -6, 6) * (30 / 6); // scale 6°/s → 30° visual tilt... but turn coord tilts opposite
  // Turn coordinator: left turn → left tilt (negative roll visual)
  // positive turnRate = turning right → tilt right
  const tiltAngle = clamp(turnRate * 10, -30, 30);

  return (
    <svg viewBox="0 0 200 200">
      <InstrumentFace>
        {/* Standard rate marks — at ±24° tilt on the instrument */}
        {/* L and R labels */}
        <text x="35" y="80" fill="#ccc" fontSize="12" textAnchor="middle">L</text>
        <text x="165" y="80" fill="#ccc" fontSize="12" textAnchor="middle">R</text>

        {/* Standard rate hash marks */}
        <line x1="44" y1="88" x2="55" y2="88" stroke="#ccc" strokeWidth="2" />
        <line x1="145" y1="88" x2="156" y2="88" stroke="#ccc" strokeWidth="2" />

        {/* 2 MIN label */}
        <text x="100" y="60" fill="#ccc" fontSize="9" textAnchor="middle">2 MIN</text>

        {/* Miniature aircraft that tilts */}
        <g className="needle-smooth" transform={`rotate(${tiltAngle} 100 95)`}>
          {/* Wings */}
          <line x1="40" y1="95" x2="78" y2="95" stroke="#ccc" strokeWidth="3" strokeLinecap="round" />
          <line x1="122" y1="95" x2="160" y2="95" stroke="#ccc" strokeWidth="3" strokeLinecap="round" />
          {/* Fuselage */}
          <circle cx="100" cy="95" r="4" fill="#ccc" />
          {/* Tail */}
          <line x1="100" y1="95" x2="100" y2="110" stroke="#ccc" strokeWidth="2" />
          <line x1="90" y1="110" x2="110" y2="110" stroke="#ccc" strokeWidth="2" strokeLinecap="round" />
        </g>

        {/* Inclinometer / slip-skid ball */}
        <rect x="70" y="150" width="60" height="16" rx="8" fill="#111" stroke="#888" strokeWidth="1" />
        {/* Center marks */}
        <line x1="93" y1="150" x2="93" y2="166" stroke="#888" strokeWidth="1" />
        <line x1="107" y1="150" x2="107" y2="166" stroke="#888" strokeWidth="1" />
        {/* Ball – always centered for now */}
        <circle cx="100" cy="158" r="6" fill="#222" stroke="#aaa" strokeWidth="1" />

        {/* NO PITCH label */}
        <text x="100" y="135" fill="#ccc" fontSize="7" textAnchor="middle">NO PITCH INFORMATION</text>
        <text x="100" y="180" fill="#ccc" fontSize="8" textAnchor="middle">TURN COORDINATOR</text>
      </InstrumentFace>
      {failed && <FailureOverlay />}
    </svg>
  );
};

// =============================================
// 5. Heading Indicator (DG)
// =============================================
const HeadingIndicator: React.FC<{
  heading: number;
  headingBug: number;
  failed: boolean;
}> = ({ heading, headingBug, failed }) => {
  const labels: Record<number, string> = {
    0: 'N',
    90: 'E',
    180: 'S',
    270: 'W',
  };

  // Compass card rotates opposite to heading
  const cardRotation = -heading;

  // Heading bug position relative to card
  const bugAngle = headingBug; // on the card

  const ticks: React.ReactNode[] = [];
  for (let deg = 0; deg < 360; deg += 5) {
    const isMajor = deg % 30 === 0;
    const isMedium = deg % 10 === 0;
    const r1 = isMajor ? 68 : isMedium ? 74 : 78;
    const r2 = 85;
    const rad = deg2rad(deg - 90);
    ticks.push(
      <line
        key={`ht-${deg}`}
        x1={100 + r1 * Math.cos(rad)}
        y1={100 + r1 * Math.sin(rad)}
        x2={100 + r2 * Math.cos(rad)}
        y2={100 + r2 * Math.sin(rad)}
        stroke="#ccc"
        strokeWidth={isMajor ? 2 : 1}
      />
    );
    // Labels every 30°
    if (deg % 30 === 0) {
      const lr = 58;
      const label = labels[deg] || (deg / 10).toString();
      ticks.push(
        <text
          key={`hl-${deg}`}
          x={100 + lr * Math.cos(rad)}
          y={100 + lr * Math.sin(rad)}
          fill={labels[deg] ? '#ccc' : '#aaa'}
          fontSize={labels[deg] ? '14' : '12'}
          fontWeight={labels[deg] ? 'bold' : 'normal'}
          textAnchor="middle"
          dominantBaseline="central"
        >
          {label}
        </text>
      );
    }
  }

  return (
    <svg viewBox="0 0 200 200">
      <defs>
        <clipPath id="hi-clip">
          <circle cx="100" cy="100" r="90" />
        </clipPath>
      </defs>
      <InstrumentFace>
        {/* Rotating compass card */}
        <g clipPath="url(#hi-clip)" className="needle-smooth" transform={`rotate(${cardRotation} 100 100)`}>
          {ticks}
          {/* Heading bug */}
          <polygon
            points={`${100 + 88 * Math.cos(deg2rad(bugAngle - 90))},${100 + 88 * Math.sin(deg2rad(bugAngle - 90))} ${100 + 82 * Math.cos(deg2rad(bugAngle - 90 - 4))},${100 + 82 * Math.sin(deg2rad(bugAngle - 90 - 4))} ${100 + 82 * Math.cos(deg2rad(bugAngle - 90 + 4))},${100 + 82 * Math.sin(deg2rad(bugAngle - 90 + 4))}`}
            fill="#22d3ee"
          />
        </g>

        {/* Fixed lubber line at top */}
        <polygon points="100,8 96,18 104,18" fill="#eab308" />
        <line x1="100" y1="18" x2="100" y2="28" stroke="#eab308" strokeWidth="2" />

        {/* Fixed aircraft symbol */}
        <circle cx="100" cy="100" r="3" fill="#ccc" />
        <line x1="80" y1="100" x2="95" y2="100" stroke="#ccc" strokeWidth="2" />
        <line x1="105" y1="100" x2="120" y2="100" stroke="#ccc" strokeWidth="2" />
        <line x1="92" y1="110" x2="100" y2="106" stroke="#ccc" strokeWidth="1.5" />
        <line x1="108" y1="110" x2="100" y2="106" stroke="#ccc" strokeWidth="1.5" />

        {/* HDG label */}
        <text x="100" y="170" fill="#ccc" fontSize="9" textAnchor="middle">HEADING</text>
      </InstrumentFace>
      {failed && <FailureOverlay />}
    </svg>
  );
};

// =============================================
// 6. Vertical Speed Indicator
// =============================================
const VSI: React.FC<{ verticalSpeed: number; failed: boolean }> = ({
  verticalSpeed,
  failed,
}) => {
  // VSI: 0 is at the 9-o'clock position (180° in SVG rotation = pointing left)
  // Positive (climb) arcs upward (counterclockwise from 9-o'clock)
  // Negative (descent) arcs downward (clockwise from 9-o'clock)
  // Range: -2000 to +2000
  // Map: 0 → 270° (pointing left/9-o'clock), ±2000 → 90° (pointing right/3-o'clock)
  // Total sweep each direction: 180°

  const vsToAngle = (vs: number): number => {
    const clamped = clamp(vs, -2000, 2000);
    // Non-linear: more space near zero
    // Use sqrt-ish scaling
    const sign = clamped >= 0 ? -1 : 1; // negative = CCW for climb, CW for descent
    const absVs = Math.abs(clamped);
    // Scale: 0→0°, 500→90°, 1000→135°, 2000→180°
    let fraction: number;
    if (absVs <= 500) {
      fraction = (absVs / 500) * 0.5; // 0-500 occupies first 50% of arc (90°)
    } else if (absVs <= 1000) {
      fraction = 0.5 + ((absVs - 500) / 500) * 0.25; // 500-1000 occupies next 25%
    } else {
      fraction = 0.75 + ((absVs - 1000) / 1000) * 0.25; // 1000-2000 occupies last 25%
    }
    return 270 + sign * fraction * 180;
  };

  // Tick marks
  const vsTicks: React.ReactNode[] = [];
  const markValues = [0, 100, 200, 300, 400, 500, 1000, 1500, 2000];
  for (const mv of markValues) {
    for (const sign of [1, -1]) {
      if (mv === 0 && sign === -1) continue;
      const vs = mv * sign;
      const angle = vsToAngle(vs);
      const rad = deg2rad(angle - 90);
      const isMajor = mv % 500 === 0;
      const r1 = isMajor ? 72 : 78;
      const r2 = 88;

      vsTicks.push(
        <line
          key={`vt-${vs}`}
          x1={100 + r1 * Math.cos(rad)}
          y1={100 + r1 * Math.sin(rad)}
          x2={100 + r2 * Math.cos(rad)}
          y2={100 + r2 * Math.sin(rad)}
          stroke="#ccc"
          strokeWidth={isMajor ? 2 : 1}
        />
      );

      // Labels for major ticks
      if (isMajor && mv > 0) {
        const lr = 62;
        vsTicks.push(
          <text
            key={`vl-${vs}`}
            x={100 + lr * Math.cos(rad)}
            y={100 + lr * Math.sin(rad)}
            fill="#ccc"
            fontSize={mv >= 1000 ? '11' : '12'}
            textAnchor="middle"
            dominantBaseline="central"
          >
            {mv / 100}
          </text>
        );
      }
    }
  }

  const needleAngle = vsToAngle(verticalSpeed);

  return (
    <svg viewBox="0 0 200 200">
      <InstrumentFace>
        {vsTicks}
        {/* UP / DOWN labels */}
        <text x="130" y="50" fill="#ccc" fontSize="9" textAnchor="middle">UP</text>
        <text x="130" y="158" fill="#ccc" fontSize="9" textAnchor="middle">DN</text>
        {/* Label */}
        <text x="100" y="180" fill="#ccc" fontSize="8" textAnchor="middle">VERTICAL SPEED</text>
        <text x="40" y="100" fill="#ccc" fontSize="7" textAnchor="middle">0</text>

        {/* Needle */}
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="16"
          stroke="#ccc"
          strokeWidth="2.5"
          strokeLinecap="round"
          className="needle-smooth"
          transform={`rotate(${needleAngle} 100 100)`}
        />
        {/* Center cap */}
        <circle cx="100" cy="100" r="5" fill="#555" />
      </InstrumentFace>
      {failed && <FailureOverlay />}
    </svg>
  );
};

// =============================================
// Main Instrument Panel Component
// =============================================
export const InstrumentPanel: React.FC<Props> = ({ flightState, onFlightStateChange }) => {
  const [headingBug, setHeadingBug] = useState(flightState.heading);

  const effectiveFailures = getEffectiveFailures(flightState.failures);

  const togglePartialPanel = useCallback(() => {
    const hasVacuum = flightState.failures.includes('VACUUM');
    if (hasVacuum) {
      // Remove vacuum failure
      onFlightStateChange({
        failures: flightState.failures.filter((f) => f !== 'VACUUM'),
      });
    } else {
      // Add vacuum failure (unique)
      const newFailures = [...flightState.failures.filter((f) => f !== 'VACUUM'), 'VACUUM' as const];
      onFlightStateChange({ failures: newFailures });
    }
  }, [flightState.failures, onFlightStateChange]);

  const togglePitotFailure = useCallback(() => {
    const hasPitot = flightState.failures.includes('PITOT');
    if (hasPitot) {
      onFlightStateChange({
        failures: flightState.failures.filter((f) => f !== 'PITOT'),
      });
    } else {
      const newFailures = [...flightState.failures.filter((f) => f !== 'PITOT'), 'PITOT' as const];
      onFlightStateChange({ failures: newFailures });
    }
  }, [flightState.failures, onFlightStateChange]);

  const clearAllFailures = useCallback(() => {
    onFlightStateChange({ failures: [] });
  }, [onFlightStateChange]);

  return (
    <div>
      {/* 3×2 Instrument Grid */}
      <div className="instrument-panel">
        {/* Row 1 */}
        <div className={`instrument ${effectiveFailures.has('AIRSPEED') ? 'instrument-failed' : ''}`}>
          <div className="instrument-bezel" />
          <AirspeedIndicator
            airspeed={flightState.airspeed}
            failed={effectiveFailures.has('AIRSPEED')}
          />
        </div>

        <div className={`instrument ${effectiveFailures.has('ATTITUDE') ? 'instrument-failed' : ''}`}>
          <div className="instrument-bezel" />
          <AttitudeIndicator
            pitch={flightState.pitch}
            roll={flightState.roll}
            failed={effectiveFailures.has('ATTITUDE')}
          />
        </div>

        <div className={`instrument ${effectiveFailures.has('ALTIMETER') ? 'instrument-failed' : ''}`}>
          <div className="instrument-bezel" />
          <Altimeter
            altitude={flightState.altitude}
            altSetting={flightState.altimeterSetting}
            failed={effectiveFailures.has('ALTIMETER')}
          />
        </div>

        {/* Row 2 */}
        <div className={`instrument ${effectiveFailures.has('TURN_COORDINATOR') ? 'instrument-failed' : ''}`}>
          <div className="instrument-bezel" />
          <TurnCoordinator
            turnRate={flightState.turnRate}
            failed={effectiveFailures.has('TURN_COORDINATOR')}
          />
        </div>

        <div className={`instrument ${effectiveFailures.has('HEADING') ? 'instrument-failed' : ''}`}>
          <div className="instrument-bezel" />
          <HeadingIndicator
            heading={flightState.heading}
            headingBug={headingBug}
            failed={effectiveFailures.has('HEADING')}
          />
        </div>

        <div className={`instrument ${effectiveFailures.has('VSI') ? 'instrument-failed' : ''}`}>
          <div className="instrument-bezel" />
          <VSI
            verticalSpeed={flightState.verticalSpeed}
            failed={effectiveFailures.has('VSI')}
          />
        </div>
      </div>

      {/* Numeric readouts */}
      <div className="flex justify-center gap-4 mt-3 font-mono text-xs text-base-content/60">
        <span>ALT {Math.round(flightState.altitude).toLocaleString()} ft</span>
        <span>HDG {Math.round(flightState.heading).toString().padStart(3, '0')}°</span>
        <span>IAS {Math.round(flightState.airspeed)} kt</span>
        <span>VS {flightState.verticalSpeed >= 0 ? '+' : ''}{Math.round(flightState.verticalSpeed)} fpm</span>
      </div>

      {/* Failure toggle controls */}
      <div className="flex justify-center gap-2 mt-3 flex-wrap">
        <button
          className={`btn btn-sm ${flightState.failures.includes('VACUUM') ? 'btn-error' : 'btn-ghost'}`}
          onClick={togglePartialPanel}
        >
          Partial Panel
        </button>
        <button
          className={`btn btn-sm ${flightState.failures.includes('PITOT') ? 'btn-error' : 'btn-ghost'}`}
          onClick={togglePitotFailure}
        >
          Pitot Failure
        </button>
        <button
          className="btn btn-sm btn-ghost"
          onClick={clearAllFailures}
        >
          Full Panel
        </button>
      </div>

      {/* Heading bug control */}
      <div className="flex justify-center items-center gap-2 mt-2">
        <span className="text-xs text-base-content/60 font-mono">HDG BUG</span>
        <button
          className="btn btn-xs btn-ghost"
          onClick={() => setHeadingBug((prev) => (prev - 5 + 360) % 360)}
        >
          ◀
        </button>
        <span className="text-xs font-mono text-base-content">
          {Math.round(headingBug).toString().padStart(3, '0')}°
        </span>
        <button
          className="btn btn-xs btn-ghost"
          onClick={() => setHeadingBug((prev) => (prev + 5) % 360)}
        >
          ▶
        </button>
        <button
          className="btn btn-xs btn-ghost"
          onClick={() => setHeadingBug(flightState.heading)}
        >
          Sync
        </button>
      </div>
    </div>
  );
};

export default InstrumentPanel;
