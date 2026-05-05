// ============================================
// IFR Flight Trainer - Shared Types
// ============================================

// --- Flight State ---
export interface FlightState {
  // Position
  latitude: number;
  longitude: number;
  altitude: number; // feet MSL
  groundElevation: number; // feet MSL

  // Attitude
  pitch: number; // degrees, positive = nose up
  roll: number; // degrees, positive = right bank
  heading: number; // degrees magnetic
  yaw: number; // degrees

  // Performance
  airspeed: number; // knots indicated
  verticalSpeed: number; // feet per minute
  groundSpeed: number; // knots
  turnRate: number; // degrees per second

  // Engine
  rpm: number;
  manifoldPressure: number;
  fuelFlow: number; // gallons per hour

  // Navigation
  nav1: NavRadio;
  nav2: NavRadio;
  gps: GPSState;
  adf: ADFState;

  // Comm
  com1Frequency: number;
  com2Frequency: number;

  // Environment
  windDirection: number;
  windSpeed: number;
  altimeterSetting: number; // inHg
  oat: number; // outside air temp, celsius

  // Failures
  failures: InstrumentFailure[];

  // Simulation
  paused: boolean;
  timeScale: number;
  elapsedTime: number; // seconds
}

export interface NavRadio {
  frequency: number;
  ident: string;
  type: 'VOR' | 'ILS' | 'LOC' | 'NONE';
  course: number; // OBS setting
  radial: number; // current radial FROM station
  deviation: number; // CDI dots, -2.5 to 2.5
  toFrom: 'TO' | 'FROM' | 'OFF';
  glideslope: number; // dots, -2.5 to 2.5 (ILS only)
  gsAlive: boolean;
  dme: number; // nautical miles
  isReceiving: boolean;
  stationLat: number;
  stationLon: number;
}

export interface GPSState {
  waypoints: Waypoint[];
  activeWaypointIndex: number;
  dtk: number; // desired track
  bearing: number; // bearing to active waypoint
  distance: number; // nm to active waypoint
  xtk: number; // cross-track error nm, positive = right
  groundTrack: number;
  ete: number; // estimated time enroute seconds
  mode: 'GPS' | 'VLOC';
}

export interface ADFState {
  frequency: number;
  relativeBearing: number;
  ident: string;
  isReceiving: boolean;
}

export interface Waypoint {
  id: string;
  name: string;
  lat: number;
  lon: number;
  type: 'APT' | 'VOR' | 'NDB' | 'INT' | 'FIX';
  altitude?: number; // crossing altitude restriction
}

export type InstrumentFailure =
  | 'ATTITUDE'
  | 'HEADING'
  | 'ALTIMETER'
  | 'AIRSPEED'
  | 'VSI'
  | 'TURN_COORDINATOR'
  | 'NAV1'
  | 'NAV2'
  | 'GPS'
  | 'COM1'
  | 'COM2'
  | 'VACUUM'
  | 'PITOT'
  | 'STATIC';

// --- ATC ---
export interface ATCMessage {
  id: string;
  from: 'ATC' | 'PILOT';
  frequency: string;
  facility: string;
  message: string;
  timestamp: number;
  isCorrect?: boolean;
  expectedResponse?: string;
}

export interface ATCScenario {
  id: string;
  name: string;
  description: string;
  facility: string;
  frequency: string;
  messages: ATCMessageTemplate[];
}

export interface ATCMessageTemplate {
  from: 'ATC' | 'PILOT';
  message: string;
  delay: number; // ms after previous message
  responseOptions?: string[]; // for PILOT messages, selectable responses
  correctResponse?: number; // index of correct response
}

// --- Training ---
export interface Lesson {
  id: string;
  title: string;
  category: LessonCategory;
  description: string;
  content: string; // markdown-style content
  objectives: string[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  duration: number; // estimated minutes
  quiz?: Quiz;
}

export type LessonCategory =
  | 'instruments'
  | 'navigation'
  | 'approaches'
  | 'weather'
  | 'regulations'
  | 'procedures'
  | 'communications';

export interface Quiz {
  questions: QuizQuestion[];
  passingScore: number; // percentage
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number; // index
  explanation: string;
}

// --- Scenarios ---
export interface FlightScenario {
  id: string;
  name: string;
  description: string;
  type: ScenarioType;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  objectives: string[];
  initialState: Partial<FlightState>;
  waypoints: Waypoint[];
  checkpoints: ScenarioCheckpoint[];
  weather?: WeatherCondition;
}

export type ScenarioType =
  | 'holding'
  | 'vor_approach'
  | 'ils_approach'
  | 'rnav_approach'
  | 'cross_country'
  | 'missed_approach'
  | 'partial_panel'
  | 'diversion'
  | 'free_flight';

export interface ScenarioCheckpoint {
  id: string;
  description: string;
  condition: CheckpointCondition;
  tolerances?: {
    altitudeFt?: number;
    headingDeg?: number;
    speedKts?: number;
    distanceNm?: number;
  };
  scored: boolean;
}

export interface CheckpointCondition {
  type: 'altitude' | 'heading' | 'position' | 'speed' | 'navaid' | 'time';
  target: number;
  operator: 'eq' | 'lt' | 'gt' | 'within';
}

export interface WeatherCondition {
  ceiling: number; // feet AGL
  visibility: number; // statute miles
  windDirection: number;
  windSpeed: number;
  gusts?: number;
  precipitation: 'none' | 'rain' | 'snow' | 'ice';
  turbulence: 'none' | 'light' | 'moderate' | 'severe';
  icing: 'none' | 'trace' | 'light' | 'moderate' | 'severe';
}

// --- Progress ---
export interface LogEntry {
  id: string;
  date: string;
  scenarioId: string;
  scenarioName: string;
  duration: number; // minutes
  approaches: number;
  holds: number;
  score: number; // 0-100
  notes: string;
}

export interface ProgressStats {
  totalFlights: number;
  totalHours: number;
  totalApproaches: number;
  totalHolds: number;
  averageScore: number;
  lessonsCompleted: number;
  quizzesPassed: number;
  scenariosCompleted: number;
  recentScores: number[];
}

// --- App State ---
export type AppView =
  | 'cockpit'
  | 'scenarios'
  | 'training'
  | 'logbook'
  | 'settings';

export interface AppState {
  currentView: AppView;
  flightState: FlightState;
  activeScenario: FlightScenario | null;
  isFlying: boolean;
}

// --- Default Flight State ---
export function createDefaultFlightState(): FlightState {
  return {
    latitude: 33.9425,
    longitude: -118.4081,
    altitude: 2500,
    groundElevation: 126,
    pitch: 0,
    roll: 0,
    heading: 270,
    yaw: 0,
    airspeed: 120,
    verticalSpeed: 0,
    groundSpeed: 115,
    turnRate: 0,
    rpm: 2300,
    manifoldPressure: 24,
    fuelFlow: 10.5,
    nav1: {
      frequency: 113.6,
      ident: 'LAX',
      type: 'ILS',
      course: 250,
      radial: 70,
      deviation: 0.3,
      toFrom: 'TO',
      glideslope: -0.2,
      gsAlive: true,
      dme: 8.5,
      isReceiving: true,
      stationLat: 33.9425,
      stationLon: -118.4081,
    },
    nav2: {
      frequency: 110.8,
      ident: 'SLI',
      type: 'VOR',
      course: 180,
      radial: 0,
      deviation: 0,
      toFrom: 'FROM',
      glideslope: 0,
      gsAlive: false,
      dme: 12.3,
      isReceiving: true,
      stationLat: 33.818,
      stationLon: -118.054,
    },
    gps: {
      waypoints: [
        { id: 'KLAX', name: 'Los Angeles Intl', lat: 33.9425, lon: -118.4081, type: 'APT' },
        { id: 'SLI', name: 'Seal Beach VOR', lat: 33.818, lon: -118.054, type: 'VOR' },
        { id: 'KSNA', name: 'John Wayne', lat: 33.6757, lon: -117.8682, type: 'APT' },
      ],
      activeWaypointIndex: 0,
      dtk: 250,
      bearing: 250,
      distance: 8.5,
      xtk: 0.1,
      groundTrack: 268,
      ete: 265,
      mode: 'GPS',
    },
    adf: {
      frequency: 332,
      relativeBearing: 45,
      ident: 'HI',
      isReceiving: true,
    },
    com1Frequency: 124.5,
    com2Frequency: 121.5,
    windDirection: 250,
    windSpeed: 10,
    altimeterSetting: 29.92,
    oat: 15,
    failures: [],
    paused: true,
    timeScale: 1,
    elapsedTime: 0,
  };
}
