import React, { useState, useCallback } from 'react';
import {
  Play, RotateCcw, ChevronRight, MapPin, Cloud, Wind,
  AlertTriangle, Target, Clock, Star, Lock, CheckCircle,
  ChevronLeft, Plane
} from 'lucide-react';
import type {
  FlightScenario, ScenarioType, WeatherCondition,
  FlightState, Waypoint, ScenarioCheckpoint
} from '../types';

// ============================================
// Built-in Scenarios
// ============================================

const SCENARIOS: FlightScenario[] = [
  {
    id: 'sc-holding-standard',
    name: 'Standard Holding Pattern',
    description: 'Practice standard holding at Seal Beach VOR on the 090 radial. Determine the correct entry procedure based on your inbound heading, then fly the hold with standard right turns and one-minute legs. This is a foundational IFR skill every instrument pilot must master.',
    type: 'holding',
    difficulty: 'beginner',
    objectives: [
      'Determine correct hold entry (direct/parallel/teardrop)',
      'Enter the hold correctly',
      'Maintain altitude within ±100 ft (4000 ft)',
      'Maintain inbound course within ±5°',
      'Complete 3 full turns in the hold'
    ],
    initialState: {
      altitude: 4000,
      heading: 270,
      airspeed: 120,
      verticalSpeed: 0,
      nav1: {
        frequency: 115.7,
        ident: 'SLI',
        type: 'VOR',
        course: 270,
        radial: 90,
        deviation: 0,
        toFrom: 'TO',
        glideslope: 0,
        gsAlive: false,
        dme: 10,
        isReceiving: true,
        stationLat: 33.818,
        stationLon: -118.054,
      },
    },
    waypoints: [
      { id: 'SLI', name: 'Seal Beach VOR', lat: 33.818, lon: -118.054, type: 'VOR', altitude: 4000 },
    ],
    checkpoints: [
      { id: 'cp-entry', description: 'Correct hold entry initiated', condition: { type: 'position', target: 0.5, operator: 'within' }, tolerances: { distanceNm: 0.5 }, scored: true },
      { id: 'cp-alt', description: 'Maintain 4000 ft in hold', condition: { type: 'altitude', target: 4000, operator: 'within' }, tolerances: { altitudeFt: 100 }, scored: true },
      { id: 'cp-course', description: 'Track inbound course 270°', condition: { type: 'heading', target: 270, operator: 'within' }, tolerances: { headingDeg: 5 }, scored: true },
      { id: 'cp-turns', description: 'Complete 3 turns', condition: { type: 'time', target: 360, operator: 'gt' }, scored: true },
    ],
    weather: undefined,
  },
  {
    id: 'sc-vor-a',
    name: 'VOR-A Approach to Compton',
    description: 'Fly a VOR-A approach into Compton/Woodley Airport, a non-towered field. You will fly outbound on the published course, execute a procedure turn, then track inbound with step-down fixes. Descend to MDA and circle to land. Excellent practice for non-precision approach procedures.',
    type: 'vor_approach',
    difficulty: 'intermediate',
    objectives: [
      'Intercept the final approach course inbound',
      'Execute procedure turn correctly',
      'Maintain step-down fix altitudes',
      'Descend to and maintain MDA (1340 ft)',
      'Identify the runway environment for circling'
    ],
    initialState: {
      altitude: 5000,
      heading: 180,
      airspeed: 110,
      verticalSpeed: 0,
      nav1: {
        frequency: 110.4,
        ident: 'CPM',
        type: 'VOR',
        course: 175,
        radial: 355,
        deviation: 0,
        toFrom: 'TO',
        glideslope: 0,
        gsAlive: false,
        dme: 8,
        isReceiving: true,
        stationLat: 33.890,
        stationLon: -118.244,
      },
    },
    waypoints: [
      { id: 'WARMS', name: 'WARMS INT', lat: 33.96, lon: -118.25, type: 'FIX', altitude: 5000 },
      { id: 'CPM', name: 'Compton VOR', lat: 33.890, lon: -118.244, type: 'VOR', altitude: 2100 },
      { id: 'SLING', name: 'SLING INT', lat: 33.845, lon: -118.240, type: 'FIX', altitude: 1340 },
      { id: 'KCPM', name: 'Compton/Woodley', lat: 33.886, lon: -118.243, type: 'APT' },
    ],
    checkpoints: [
      { id: 'cp-intercept', description: 'Intercept final approach course', condition: { type: 'heading', target: 175, operator: 'within' }, tolerances: { headingDeg: 5 }, scored: true },
      { id: 'cp-pt', description: 'Procedure turn completed', condition: { type: 'heading', target: 175, operator: 'within' }, tolerances: { headingDeg: 10 }, scored: true },
      { id: 'cp-stepdown', description: 'Maintain step-down altitudes', condition: { type: 'altitude', target: 2100, operator: 'within' }, tolerances: { altitudeFt: 100 }, scored: true },
      { id: 'cp-mda', description: 'Reach and hold MDA 1340 ft', condition: { type: 'altitude', target: 1340, operator: 'within' }, tolerances: { altitudeFt: 50 }, scored: true },
      { id: 'cp-runway', description: 'Identify runway environment', condition: { type: 'position', target: 1.0, operator: 'within' }, tolerances: { distanceNm: 1.0 }, scored: true },
    ],
    weather: {
      ceiling: 1200,
      visibility: 3,
      windDirection: 200,
      windSpeed: 8,
      precipitation: 'none',
      turbulence: 'light',
      icing: 'none',
    },
  },
  {
    id: 'sc-ils-25l-klax',
    name: 'ILS Runway 25L at KLAX',
    description: 'Fly the ILS approach to Runway 25L at Los Angeles International. You will be vectored to intercept the localizer from the north, capture the glideslope, and fly a precision approach down to a decision altitude of 200 ft AGL. Low ceilings and reduced visibility make this a challenging but realistic scenario.',
    type: 'ils_approach',
    difficulty: 'intermediate',
    objectives: [
      'Intercept and track the localizer within 1 dot',
      'Capture and track the glideslope within 1 dot',
      'Maintain proper descent rate (~700 fpm)',
      'Reach decision altitude (DA 327 ft MSL)',
      'Transition to visual or execute missed approach'
    ],
    initialState: {
      altitude: 3000,
      heading: 310,
      airspeed: 110,
      verticalSpeed: 0,
      nav1: {
        frequency: 111.7,
        ident: 'ILAX',
        type: 'ILS',
        course: 250,
        radial: 70,
        deviation: -1.8,
        toFrom: 'TO',
        glideslope: 2.0,
        gsAlive: true,
        dme: 10,
        isReceiving: true,
        stationLat: 33.9425,
        stationLon: -118.4081,
      },
      windDirection: 250,
      windSpeed: 10,
    },
    waypoints: [
      { id: 'SILEX', name: 'SILEX INT', lat: 34.02, lon: -118.52, type: 'FIX', altitude: 3000 },
      { id: 'LIMBO', name: 'LIMBO INT (FAF)', lat: 33.98, lon: -118.47, type: 'FIX', altitude: 2100 },
      { id: 'KLAX', name: 'LAX Rwy 25L', lat: 33.9425, lon: -118.4081, type: 'APT' },
    ],
    checkpoints: [
      { id: 'cp-loc', description: 'Localizer captured within 1 dot', condition: { type: 'navaid', target: 1.0, operator: 'within' }, tolerances: { headingDeg: 3 }, scored: true },
      { id: 'cp-gs', description: 'Glideslope captured within 1 dot', condition: { type: 'navaid', target: 1.0, operator: 'within' }, scored: true },
      { id: 'cp-descent', description: 'Descent rate ~700 fpm', condition: { type: 'speed', target: 700, operator: 'within' }, tolerances: { speedKts: 200 }, scored: true },
      { id: 'cp-da', description: 'Reach DA (327 ft MSL)', condition: { type: 'altitude', target: 327, operator: 'within' }, tolerances: { altitudeFt: 20 }, scored: true },
    ],
    weather: {
      ceiling: 300,
      visibility: 1,
      windDirection: 250,
      windSpeed: 10,
      precipitation: 'rain',
      turbulence: 'light',
      icing: 'none',
    },
  },
  {
    id: 'sc-rnav-gps',
    name: 'RNAV (GPS) Rwy 20R at KSNA',
    description: 'Fly an RNAV GPS approach with LNAV minimums into John Wayne Airport. Navigate from the initial approach fix through intermediate fixes with step-down altitudes, tracking the GPS course precisely. Manage the descent to reach MDA at the final approach fix. Great practice for modern GPS-based approaches.',
    type: 'rnav_approach',
    difficulty: 'intermediate',
    objectives: [
      'Track GPS course within 0.3 nm cross-track error',
      'Maintain crossing altitudes at each fix',
      'Arrive at FAF on altitude (1800 ft)',
      'Descend to LNAV MDA (460 ft)',
      'Identify runway environment at MAP'
    ],
    initialState: {
      altitude: 4000,
      heading: 200,
      airspeed: 110,
      verticalSpeed: 0,
      gps: {
        waypoints: [
          { id: 'KAYLY', name: 'KAYLY (IAF)', lat: 33.82, lon: -117.88, type: 'FIX' },
          { id: 'JEZLE', name: 'JEZLE (IF)', lat: 33.77, lon: -117.87, type: 'FIX' },
          { id: 'ALDER', name: 'ALDER (FAF)', lat: 33.72, lon: -117.87, type: 'FIX' },
          { id: 'KSNA', name: 'John Wayne Rwy 20R', lat: 33.6757, lon: -117.8682, type: 'APT' },
        ],
        activeWaypointIndex: 0,
        dtk: 200,
        bearing: 200,
        distance: 10,
        xtk: 0,
        groundTrack: 200,
        ete: 360,
        mode: 'GPS',
      },
    },
    waypoints: [
      { id: 'KAYLY', name: 'KAYLY (IAF)', lat: 33.82, lon: -117.88, type: 'FIX', altitude: 4000 },
      { id: 'JEZLE', name: 'JEZLE (IF)', lat: 33.77, lon: -117.87, type: 'FIX', altitude: 2800 },
      { id: 'ALDER', name: 'ALDER (FAF)', lat: 33.72, lon: -117.87, type: 'FIX', altitude: 1800 },
      { id: 'KSNA', name: 'John Wayne Rwy 20R', lat: 33.6757, lon: -117.8682, type: 'APT' },
    ],
    checkpoints: [
      { id: 'cp-xtk', description: 'Track within 0.3 nm', condition: { type: 'navaid', target: 0.3, operator: 'within' }, tolerances: { distanceNm: 0.3 }, scored: true },
      { id: 'cp-jezle', description: 'Cross JEZLE at 2800 ft', condition: { type: 'altitude', target: 2800, operator: 'within' }, tolerances: { altitudeFt: 100 }, scored: true },
      { id: 'cp-alder', description: 'Cross ALDER (FAF) at 1800 ft', condition: { type: 'altitude', target: 1800, operator: 'within' }, tolerances: { altitudeFt: 100 }, scored: true },
      { id: 'cp-mda', description: 'Reach LNAV MDA (460 ft)', condition: { type: 'altitude', target: 460, operator: 'within' }, tolerances: { altitudeFt: 30 }, scored: true },
    ],
    weather: {
      ceiling: 800,
      visibility: 2,
      windDirection: 190,
      windSpeed: 12,
      precipitation: 'none',
      turbulence: 'light',
      icing: 'none',
    },
  },
  {
    id: 'sc-xc-klax-ksna',
    name: 'IFR Cross-Country: KLAX to KSNA',
    description: 'Fly a multi-leg IFR cross-country from Los Angeles International to John Wayne Airport via Seal Beach VOR. Manage altitude changes between legs, track VOR radials and GPS waypoints, and handle frequency changes. This scenario tests your ability to manage a complete IFR flight from start to finish.',
    type: 'cross_country',
    difficulty: 'advanced',
    objectives: [
      'Depart KLAX and climb to 4000 ft',
      'Track SLI VOR R-090 inbound within 1 nm',
      'Cross SLI at 4000 ft and descend to 3000 ft',
      'Navigate SLI to KSNA via GPS',
      'Manage navigation frequencies throughout'
    ],
    initialState: {
      altitude: 2500,
      heading: 90,
      airspeed: 120,
      verticalSpeed: 500,
      latitude: 33.9425,
      longitude: -118.4081,
      nav1: {
        frequency: 115.7,
        ident: 'SLI',
        type: 'VOR',
        course: 270,
        radial: 260,
        deviation: 0.5,
        toFrom: 'TO',
        glideslope: 0,
        gsAlive: false,
        dme: 25,
        isReceiving: true,
        stationLat: 33.818,
        stationLon: -118.054,
      },
    },
    waypoints: [
      { id: 'KLAX', name: 'Los Angeles Intl', lat: 33.9425, lon: -118.4081, type: 'APT', altitude: 2500 },
      { id: 'SLI', name: 'Seal Beach VOR', lat: 33.818, lon: -118.054, type: 'VOR', altitude: 4000 },
      { id: 'KSNA', name: 'John Wayne Airport', lat: 33.6757, lon: -117.8682, type: 'APT', altitude: 3000 },
    ],
    checkpoints: [
      { id: 'cp-climb', description: 'Climb to 4000 ft', condition: { type: 'altitude', target: 4000, operator: 'within' }, tolerances: { altitudeFt: 100 }, scored: true },
      { id: 'cp-track-sli', description: 'Track SLI inbound within 1 nm', condition: { type: 'navaid', target: 1.0, operator: 'within' }, tolerances: { distanceNm: 1.0 }, scored: true },
      { id: 'cp-cross-sli', description: 'Cross SLI at 4000 ft', condition: { type: 'position', target: 0.5, operator: 'within' }, tolerances: { distanceNm: 0.5, altitudeFt: 100 }, scored: true },
      { id: 'cp-descend', description: 'Descend to 3000 ft for KSNA', condition: { type: 'altitude', target: 3000, operator: 'within' }, tolerances: { altitudeFt: 100 }, scored: true },
      { id: 'cp-arrive', description: 'Arrive within 2 nm of KSNA', condition: { type: 'position', target: 2.0, operator: 'within' }, tolerances: { distanceNm: 2.0 }, scored: true },
    ],
    weather: undefined,
  },
  {
    id: 'sc-missed-approach',
    name: 'Missed Approach & Hold at KLAX',
    description: 'You are on the ILS final to Runway 25L at KLAX. Weather is well below minimums—ceiling 100 ft and visibility ¼ mile. At decision altitude you will see nothing but clouds and must execute the published missed approach: climb to 2000 ft, turn right heading 250, then hold at RAFFS intersection. Tests quick decision-making under pressure.',
    type: 'missed_approach',
    difficulty: 'advanced',
    objectives: [
      'Identify weather below minimums at DA',
      'Immediately initiate climb at DA (327 ft MSL)',
      'Fly missed approach: climb 2000, right turn heading 250',
      'Navigate to RAFFS intersection',
      'Enter and fly the published hold at RAFFS'
    ],
    initialState: {
      altitude: 600,
      heading: 250,
      airspeed: 110,
      verticalSpeed: -700,
      nav1: {
        frequency: 111.7,
        ident: 'ILAX',
        type: 'ILS',
        course: 250,
        radial: 70,
        deviation: 0.2,
        toFrom: 'TO',
        glideslope: 0.1,
        gsAlive: true,
        dme: 1.2,
        isReceiving: true,
        stationLat: 33.9425,
        stationLon: -118.4081,
      },
    },
    waypoints: [
      { id: 'RW25L', name: 'Rwy 25L Threshold', lat: 33.9425, lon: -118.4081, type: 'FIX' },
      { id: 'RAFFS', name: 'RAFFS INT (Hold)', lat: 33.96, lon: -118.50, type: 'FIX', altitude: 2000 },
    ],
    checkpoints: [
      { id: 'cp-climb', description: 'Initiate climb at DA', condition: { type: 'altitude', target: 327, operator: 'within' }, tolerances: { altitudeFt: 50 }, scored: true },
      { id: 'cp-max-power', description: 'Full power and positive climb', condition: { type: 'speed', target: 0, operator: 'gt' }, scored: true },
      { id: 'cp-heading', description: 'Turn right to heading 250', condition: { type: 'heading', target: 250, operator: 'within' }, tolerances: { headingDeg: 10 }, scored: true },
      { id: 'cp-altitude', description: 'Level at 2000 ft', condition: { type: 'altitude', target: 2000, operator: 'within' }, tolerances: { altitudeFt: 100 }, scored: true },
      { id: 'cp-hold', description: 'Enter hold at RAFFS', condition: { type: 'position', target: 1.0, operator: 'within' }, tolerances: { distanceNm: 1.0 }, scored: true },
    ],
    weather: {
      ceiling: 100,
      visibility: 0.25,
      windDirection: 260,
      windSpeed: 15,
      gusts: 22,
      precipitation: 'rain',
      turbulence: 'moderate',
      icing: 'none',
    },
  },
  {
    id: 'sc-partial-panel',
    name: 'Partial Panel Emergency',
    description: 'Your vacuum pump has failed in IMC! The attitude indicator and heading indicator are both inoperative. You must maintain controlled flight using only the turn coordinator, magnetic compass, airspeed indicator, and altimeter. Navigate to the nearest suitable airport and fly an approach using partial panel techniques. Stay calm and trust your training.',
    type: 'partial_panel',
    difficulty: 'advanced',
    objectives: [
      'Maintain controlled flight on partial panel',
      'Use turn coordinator for standard rate turns',
      'Navigate to nearest airport using compass/VOR',
      'Fly an approach on partial panel',
      'Maintain altitude within ±200 ft throughout'
    ],
    initialState: {
      altitude: 6000,
      heading: 150,
      airspeed: 120,
      verticalSpeed: 0,
      failures: ['ATTITUDE', 'HEADING', 'VACUUM'],
      nav1: {
        frequency: 115.7,
        ident: 'SLI',
        type: 'VOR',
        course: 180,
        radial: 330,
        deviation: -0.5,
        toFrom: 'TO',
        glideslope: 0,
        gsAlive: false,
        dme: 15,
        isReceiving: true,
        stationLat: 33.818,
        stationLon: -118.054,
      },
    },
    waypoints: [
      { id: 'SLI', name: 'Seal Beach VOR', lat: 33.818, lon: -118.054, type: 'VOR', altitude: 6000 },
      { id: 'KSNA', name: 'John Wayne Airport', lat: 33.6757, lon: -117.8682, type: 'APT', altitude: 2000 },
    ],
    checkpoints: [
      { id: 'cp-control', description: 'Maintain controlled flight', condition: { type: 'altitude', target: 6000, operator: 'within' }, tolerances: { altitudeFt: 200 }, scored: true },
      { id: 'cp-nav', description: 'Track toward SLI VOR', condition: { type: 'navaid', target: 2.0, operator: 'within' }, tolerances: { distanceNm: 2.0 }, scored: true },
      { id: 'cp-approach', description: 'Initiate approach to airport', condition: { type: 'altitude', target: 3000, operator: 'lt' }, scored: true },
      { id: 'cp-arrive', description: 'Arrive within 2 nm of KSNA', condition: { type: 'position', target: 2.0, operator: 'within' }, tolerances: { distanceNm: 2.0 }, scored: true },
    ],
    weather: {
      ceiling: 2000,
      visibility: 5,
      windDirection: 180,
      windSpeed: 8,
      precipitation: 'none',
      turbulence: 'light',
      icing: 'none',
    },
  },
  {
    id: 'sc-diversion',
    name: 'Weather Diversion Enroute',
    description: 'You are flying IFR at 8000 ft en route to your destination when weather reports indicate rapidly deteriorating conditions. Ceilings and visibility are dropping below approach minimums at your destination. You have 2 hours of fuel remaining. Identify a suitable alternate airport, calculate fuel requirements, and navigate there safely. Time management is critical.',
    type: 'diversion',
    difficulty: 'advanced',
    objectives: [
      'Identify weather deterioration at destination',
      'Select a suitable alternate airport',
      'Calculate fuel remaining vs. fuel required',
      'Navigate to the alternate airport',
      'Fly the approach at the alternate'
    ],
    initialState: {
      altitude: 8000,
      heading: 120,
      airspeed: 130,
      verticalSpeed: 0,
      fuelFlow: 10.5,
      latitude: 34.05,
      longitude: -118.80,
      nav1: {
        frequency: 113.6,
        ident: 'LAX',
        type: 'VOR',
        course: 120,
        radial: 300,
        deviation: 0,
        toFrom: 'FROM',
        glideslope: 0,
        gsAlive: false,
        dme: 30,
        isReceiving: true,
        stationLat: 33.9425,
        stationLon: -118.4081,
      },
      gps: {
        waypoints: [
          { id: 'KSBP', name: 'San Luis Obispo', lat: 35.2368, lon: -120.6424, type: 'APT' },
          { id: 'KSBA', name: 'Santa Barbara', lat: 34.4262, lon: -119.8404, type: 'APT' },
          { id: 'KVNY', name: 'Van Nuys Airport', lat: 34.2098, lon: -118.4898, type: 'APT' },
        ],
        activeWaypointIndex: 0,
        dtk: 120,
        bearing: 310,
        distance: 50,
        xtk: 0,
        groundTrack: 120,
        ete: 1500,
        mode: 'GPS',
      },
    },
    waypoints: [
      { id: 'KSBP', name: 'San Luis Obispo (Dest)', lat: 35.2368, lon: -120.6424, type: 'APT', altitude: 8000 },
      { id: 'KSBA', name: 'Santa Barbara (Alt 1)', lat: 34.4262, lon: -119.8404, type: 'APT', altitude: 4000 },
      { id: 'KVNY', name: 'Van Nuys (Alt 2)', lat: 34.2098, lon: -118.4898, type: 'APT', altitude: 3000 },
    ],
    checkpoints: [
      { id: 'cp-wx', description: 'Identify weather at destination is below minimums', condition: { type: 'time', target: 30, operator: 'gt' }, scored: true },
      { id: 'cp-alt-select', description: 'Select a suitable alternate', condition: { type: 'time', target: 60, operator: 'gt' }, scored: true },
      { id: 'cp-fuel', description: 'Verify fuel is sufficient for alternate', condition: { type: 'time', target: 90, operator: 'gt' }, scored: true },
      { id: 'cp-nav', description: 'Navigate toward alternate', condition: { type: 'heading', target: 0, operator: 'within' }, tolerances: { headingDeg: 30 }, scored: true },
      { id: 'cp-arrive', description: 'Arrive within 5 nm of alternate', condition: { type: 'position', target: 5.0, operator: 'within' }, tolerances: { distanceNm: 5.0 }, scored: true },
    ],
    weather: {
      ceiling: 500,
      visibility: 1.5,
      windDirection: 300,
      windSpeed: 20,
      gusts: 30,
      precipitation: 'rain',
      turbulence: 'moderate',
      icing: 'light',
    },
  },
];

// ============================================
// Label Maps
// ============================================

const SCENARIO_TYPE_LABELS: Record<ScenarioType, string> = {
  holding: 'Holding',
  vor_approach: 'VOR Approach',
  ils_approach: 'ILS Approach',
  rnav_approach: 'RNAV',
  cross_country: 'Cross-Country',
  missed_approach: 'Missed Approach',
  partial_panel: 'Partial Panel',
  diversion: 'Diversion',
  free_flight: 'Free Flight',
};

const DIFFICULTY_BADGE: Record<string, string> = {
  beginner: 'badge-success',
  intermediate: 'badge-warning',
  advanced: 'badge-error',
};

const TYPE_FILTER_OPTIONS: { value: ScenarioType | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'holding', label: 'Holding' },
  { value: 'vor_approach', label: 'VOR Approach' },
  { value: 'ils_approach', label: 'ILS Approach' },
  { value: 'rnav_approach', label: 'RNAV' },
  { value: 'cross_country', label: 'Cross-Country' },
  { value: 'missed_approach', label: 'Missed Approach' },
  { value: 'partial_panel', label: 'Partial Panel' },
  { value: 'diversion', label: 'Diversion' },
];

const DIFFICULTY_FILTER_OPTIONS = ['all', 'beginner', 'intermediate', 'advanced'] as const;

// ============================================
// Helper
// ============================================

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ============================================
// Props
// ============================================

interface Props {
  onStartScenario: (scenario: FlightScenario) => void;
  activeScenario: FlightScenario | null;
  flightState: FlightState;
}

// ============================================
// Component
// ============================================

export const FlightScenarios: React.FC<Props> = ({
  onStartScenario,
  activeScenario,
  flightState,
}) => {
  const [typeFilter, setTypeFilter] = useState<ScenarioType | 'all'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [selectedScenario, setSelectedScenario] = useState<FlightScenario | null>(null);
  const [completedCheckpoints, setCompletedCheckpoints] = useState<Set<string>>(new Set());
  const [failedObjectives, setFailedObjectives] = useState<Set<number>>(new Set());
  const [completedObjectives, setCompletedObjectives] = useState<Set<number>>(new Set());

  // Filtered list
  const filteredScenarios = SCENARIOS.filter((s) => {
    if (typeFilter !== 'all' && s.type !== typeFilter) return false;
    if (difficultyFilter !== 'all' && s.difficulty !== difficultyFilter) return false;
    return true;
  });

  const handleSelectScenario = useCallback((scenario: FlightScenario) => {
    setSelectedScenario(scenario);
  }, []);

  const handleBack = useCallback(() => {
    setSelectedScenario(null);
  }, []);

  const handleBeginFlight = useCallback(() => {
    if (selectedScenario) {
      setCompletedCheckpoints(new Set());
      setCompletedObjectives(new Set());
      setFailedObjectives(new Set());
      onStartScenario(selectedScenario);
    }
  }, [selectedScenario, onStartScenario]);

  const handleEndScenario = useCallback(() => {
    setSelectedScenario(null);
    setCompletedCheckpoints(new Set());
    setCompletedObjectives(new Set());
    setFailedObjectives(new Set());
    onStartScenario(null as unknown as FlightScenario);
  }, [onStartScenario]);

  // ============================================
  // Active Scenario HUD
  // ============================================
  if (activeScenario) {
    const totalCp = activeScenario.checkpoints.length;
    const doneCp = completedCheckpoints.size;
    const scorePercent = totalCp > 0 ? Math.round((doneCp / totalCp) * 100) : 0;

    return (
      <div className="flex flex-col h-full">
        {/* Compact Info Bar */}
        <div className="bg-base-200 rounded-box p-3 mb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Plane className="w-4 h-4 text-primary" />
              <span className="font-bold text-sm">{activeScenario.name}</span>
              <span className={`badge badge-sm ${DIFFICULTY_BADGE[activeScenario.difficulty]}`}>
                {activeScenario.difficulty}
              </span>
            </div>
            <div className="flex items-center gap-3 text-sm">
              <span className="flex items-center gap-1 opacity-70">
                <Clock className="w-3 h-3" />
                {formatTime(flightState.elapsedTime)}
              </span>
              <span className="flex items-center gap-1 opacity-70">
                <CheckCircle className="w-3 h-3" />
                {doneCp}/{totalCp}
              </span>
              <span className="flex items-center gap-1 font-semibold text-primary">
                <Star className="w-3 h-3" />
                {scorePercent}%
              </span>
            </div>
          </div>
        </div>

        {/* Objectives */}
        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
          <h3 className="font-bold text-sm flex items-center gap-1 mb-1">
            <Target className="w-4 h-4 text-primary" /> Objectives
          </h3>
          <ul className="space-y-1">
            {activeScenario.objectives.map((obj, idx) => {
              const isCompleted = completedObjectives.has(idx);
              const isFailed = failedObjectives.has(idx);
              let statusClass = 'opacity-70';
              let icon = <ChevronRight className="w-3 h-3 opacity-50" />;
              if (isCompleted) {
                statusClass = 'text-success';
                icon = <CheckCircle className="w-3 h-3" />;
              } else if (isFailed) {
                statusClass = 'text-error';
                icon = <AlertTriangle className="w-3 h-3" />;
              }
              return (
                <li key={idx} className={`flex items-start gap-2 text-sm ${statusClass}`}>
                  <span className="mt-0.5 shrink-0">{icon}</span>
                  <span>{obj}</span>
                </li>
              );
            })}
          </ul>

          {/* Checkpoints */}
          <div className="divider text-xs opacity-50">Checkpoints</div>
          <ul className="space-y-1">
            {activeScenario.checkpoints.map((cp) => {
              const done = completedCheckpoints.has(cp.id);
              return (
                <li key={cp.id} className={`flex items-start gap-2 text-xs ${done ? 'text-success' : 'opacity-60'}`}>
                  <span className="mt-0.5 shrink-0">
                    {done ? <CheckCircle className="w-3 h-3" /> : <Target className="w-3 h-3" />}
                  </span>
                  <span>{cp.description}</span>
                </li>
              );
            })}
          </ul>

          {/* Score summary */}
          <div className="bg-base-200 rounded-box p-3 mt-3">
            <div className="text-xs font-bold mb-1 opacity-70">Score</div>
            <progress className="progress progress-primary w-full" value={scorePercent} max={100} />
            <div className="text-xs text-right mt-1 opacity-70">{scorePercent}%</div>
          </div>
        </div>

        {/* End Scenario */}
        <div className="pt-3">
          <button className="btn btn-error btn-sm btn-block" onClick={handleEndScenario}>
            <RotateCcw className="w-4 h-4" /> End Scenario
          </button>
        </div>
      </div>
    );
  }

  // ============================================
  // Scenario Briefing
  // ============================================
  if (selectedScenario) {
    const sc = selectedScenario;
    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="flex items-center gap-2 mb-3">
          <button className="btn btn-ghost btn-sm btn-square" onClick={handleBack}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h2 className="font-bold text-lg flex-1 truncate">{sc.name}</h2>
          <span className={`badge ${DIFFICULTY_BADGE[sc.difficulty]}`}>{sc.difficulty}</span>
          <span className="badge badge-outline badge-sm">{SCENARIO_TYPE_LABELS[sc.type]}</span>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto space-y-4 pr-1">
          {/* Description */}
          <p className="text-sm opacity-80 leading-relaxed">{sc.description}</p>

          {/* Objectives */}
          <div>
            <h3 className="font-bold text-sm flex items-center gap-1 mb-2">
              <Target className="w-4 h-4 text-primary" /> Objectives
            </h3>
            <ul className="space-y-1">
              {sc.objectives.map((obj, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm">
                  <span className="mt-0.5 shrink-0 opacity-50">
                    <ChevronRight className="w-3 h-3" />
                  </span>
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Initial Conditions */}
          <div>
            <h3 className="font-bold text-sm flex items-center gap-1 mb-2">
              <Plane className="w-4 h-4 text-primary" /> Initial Conditions
            </h3>
            <div className="bg-base-200 rounded-box p-3 grid grid-cols-2 gap-2 text-sm">
              {sc.initialState.altitude != null && (
                <div>
                  <span className="opacity-50 text-xs">Altitude</span>
                  <div className="font-mono font-bold">{sc.initialState.altitude} ft</div>
                </div>
              )}
              {sc.initialState.heading != null && (
                <div>
                  <span className="opacity-50 text-xs">Heading</span>
                  <div className="font-mono font-bold">{sc.initialState.heading}°</div>
                </div>
              )}
              {sc.initialState.airspeed != null && (
                <div>
                  <span className="opacity-50 text-xs">Airspeed</span>
                  <div className="font-mono font-bold">{sc.initialState.airspeed} kt</div>
                </div>
              )}
              {sc.initialState.nav1 && (
                <div>
                  <span className="opacity-50 text-xs">NAV1</span>
                  <div className="font-mono font-bold">
                    {sc.initialState.nav1.frequency} ({sc.initialState.nav1.ident})
                  </div>
                </div>
              )}
              {sc.initialState.failures && sc.initialState.failures.length > 0 && (
                <div className="col-span-2">
                  <span className="opacity-50 text-xs flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-error" /> Failures Active
                  </span>
                  <div className="font-mono font-bold text-error text-xs">
                    {sc.initialState.failures.join(', ')}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Weather */}
          {sc.weather && (
            <div>
              <h3 className="font-bold text-sm flex items-center gap-1 mb-2">
                <Cloud className="w-4 h-4 text-primary" /> Weather
              </h3>
              <div className="bg-base-200 rounded-box p-3 grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="opacity-50 text-xs">Ceiling</span>
                  <div className="font-mono font-bold">{sc.weather.ceiling} ft AGL</div>
                </div>
                <div>
                  <span className="opacity-50 text-xs">Visibility</span>
                  <div className="font-mono font-bold">{sc.weather.visibility} SM</div>
                </div>
                <div>
                  <span className="opacity-50 text-xs flex items-center gap-1">
                    <Wind className="w-3 h-3" /> Wind
                  </span>
                  <div className="font-mono font-bold">
                    {sc.weather.windDirection}° @ {sc.weather.windSpeed} kt
                    {sc.weather.gusts ? ` G${sc.weather.gusts}` : ''}
                  </div>
                </div>
                {sc.weather.precipitation !== 'none' && (
                  <div>
                    <span className="opacity-50 text-xs">Precipitation</span>
                    <div className="font-mono font-bold capitalize">{sc.weather.precipitation}</div>
                  </div>
                )}
                {sc.weather.turbulence !== 'none' && (
                  <div>
                    <span className="opacity-50 text-xs">Turbulence</span>
                    <div className="font-mono font-bold capitalize">{sc.weather.turbulence}</div>
                  </div>
                )}
                {sc.weather.icing !== 'none' && (
                  <div>
                    <span className="opacity-50 text-xs">Icing</span>
                    <div className="font-mono font-bold capitalize">{sc.weather.icing}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Waypoints */}
          <div>
            <h3 className="font-bold text-sm flex items-center gap-1 mb-2">
              <MapPin className="w-4 h-4 text-primary" /> Waypoints
            </h3>
            <div className="space-y-1">
              {sc.waypoints.map((wp, idx) => (
                <div key={wp.id} className="flex items-center gap-2 bg-base-200 rounded-box px-3 py-2 text-sm">
                  <span className="badge badge-sm badge-outline font-mono">{idx + 1}</span>
                  <div className="flex-1">
                    <span className="font-bold">{wp.id}</span>
                    <span className="opacity-60 ml-1 text-xs">{wp.name}</span>
                  </div>
                  <span className="badge badge-ghost badge-sm">{wp.type}</span>
                  {wp.altitude != null && (
                    <span className="font-mono text-xs opacity-70">{wp.altitude} ft</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-3 flex gap-2">
          <button className="btn btn-ghost btn-sm flex-1" onClick={handleBack}>
            <ChevronLeft className="w-4 h-4" /> Back
          </button>
          <button className="btn btn-primary btn-sm flex-1" onClick={handleBeginFlight}>
            <Play className="w-4 h-4" /> Begin Flight
          </button>
        </div>
      </div>
    );
  }

  // ============================================
  // Scenario Browser
  // ============================================
  return (
    <div className="flex flex-col h-full">
      {/* Type Filter */}
      <div className="mb-2">
        <div className="flex flex-wrap gap-1">
          {TYPE_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className={`btn btn-xs ${typeFilter === opt.value ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setTypeFilter(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Difficulty Filter */}
      <div className="mb-3">
        <div className="flex gap-1">
          {DIFFICULTY_FILTER_OPTIONS.map((d) => (
            <button
              key={d}
              className={`btn btn-xs ${difficultyFilter === d ? 'btn-secondary' : 'btn-ghost'}`}
              onClick={() => setDifficultyFilter(d)}
            >
              {d === 'all' ? 'All Levels' : d.charAt(0).toUpperCase() + d.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Scenario Grid */}
      <div className="flex-1 overflow-y-auto pr-1">
        {filteredScenarios.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 opacity-50">
            <AlertTriangle className="w-6 h-6 mb-2" />
            <span className="text-sm">No scenarios match your filters</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {filteredScenarios.map((sc) => (
              <div key={sc.id} className="card bg-base-200 shadow-sm compact">
                <div className="card-body gap-2">
                  {/* Title row */}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="card-title text-sm leading-tight">{sc.name}</h3>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap gap-1">
                    <span className="badge badge-outline badge-xs">
                      {SCENARIO_TYPE_LABELS[sc.type]}
                    </span>
                    <span className={`badge badge-xs ${DIFFICULTY_BADGE[sc.difficulty]}`}>
                      {sc.difficulty}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-xs opacity-70 line-clamp-2">{sc.description}</p>

                  {/* Info row */}
                  <div className="flex items-center flex-wrap gap-2 text-xs opacity-60">
                    <span className="flex items-center gap-1">
                      <Target className="w-3 h-3" /> {sc.objectives.length} objectives
                    </span>
                    {sc.weather && (
                      <>
                        <span className="flex items-center gap-1">
                          <Cloud className="w-3 h-3" /> {sc.weather.ceiling} ft
                        </span>
                        <span className="flex items-center gap-1">
                          <Wind className="w-3 h-3" /> {sc.weather.visibility} SM
                        </span>
                      </>
                    )}
                  </div>

                  {/* Start button */}
                  <div className="card-actions justify-end mt-1">
                    <button
                      className="btn btn-primary btn-sm"
                      onClick={() => handleSelectScenario(sc)}
                    >
                      <Play className="w-3 h-3" /> Start
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default FlightScenarios;
