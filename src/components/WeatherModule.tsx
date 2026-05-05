import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Cloud, CloudRain, CloudSnow, CloudLightning, Wind, Eye, Thermometer,
  Gauge, AlertTriangle, CheckCircle, XCircle, ArrowRight, RefreshCw,
  Sun, CloudFog, Plane, BookOpen, Target, Award, ChevronDown, ChevronUp
} from 'lucide-react';
import { FlightState, WeatherCondition } from '../types';

// ============================================
// Types
// ============================================

interface Props {
  flightState: FlightState;
}

type WeatherTab = 'metar' | 'weather-sim' | 'go-nogo' | 'reference';

interface MetarQuestion {
  category: 'wind' | 'visibility' | 'ceiling' | 'weather';
  question: string;
  options: string[];
  correctAnswer: number;
}

interface MetarEntry {
  raw: string;
  airport: string;
  breakdown: MetarBreakdown[];
  questions: MetarQuestion[];
}

interface MetarBreakdown {
  token: string;
  label: string;
  description: string;
}

interface WeatherScenario {
  id: string;
  name: string;
  description: string;
  conditions: WeatherCondition & {
    tempC: number;
    dewpointC: number;
    altimeter: number;
    precipIntensity: 'none' | 'light' | 'moderate' | 'heavy';
  };
}

interface GoNoGoScenario {
  id: string;
  name: string;
  departure: { airport: string; metar: string };
  destination: { airport: string; metar: string; taf: string };
  alternate: { airport: string; metar: string };
  routeWeather: string;
  aircraft: string[];
  pilotInfo: string;
  correctDecision: 'GO' | 'NO-GO' | 'GO WITH ALTERNATE';
  cfiRecommendation: string;
  keyFactors: string[];
  regulations: string[];
}

// ============================================
// Data
// ============================================

const SAMPLE_METARS: MetarEntry[] = [
  {
    raw: 'KLAX 041953Z 25012KT 10SM FEW025 SCT250 18/12 A2992 RMK AO2',
    airport: 'KLAX',
    breakdown: [
      { token: 'KLAX', label: 'Station', description: 'Los Angeles International Airport' },
      { token: '041953Z', label: 'Time', description: '4th day of month at 1953 Zulu (UTC)' },
      { token: '25012KT', label: 'Wind', description: 'Wind from 250° at 12 knots' },
      { token: '10SM', label: 'Visibility', description: '10 statute miles visibility' },
      { token: 'FEW025', label: 'Clouds', description: 'Few clouds at 2,500 ft AGL' },
      { token: 'SCT250', label: 'Clouds', description: 'Scattered clouds at 25,000 ft AGL' },
      { token: '18/12', label: 'Temp/Dew', description: 'Temperature 18°C, Dewpoint 12°C' },
      { token: 'A2992', label: 'Altimeter', description: 'Altimeter setting 29.92 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['250° at 12 knots', '120° at 25 knots', '250° at 12 knots gusting 25', '025° at 12 knots'], correctAnswer: 0 },
      { category: 'visibility', question: 'What is the visibility?', options: ['5 statute miles', '10 statute miles', '2,500 feet', '25 statute miles'], correctAnswer: 1 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['2,500 ft AGL (FEW)', '25,000 ft AGL (SCT)', 'No ceiling reported', '1,200 ft AGL (BKN)'], correctAnswer: 2 },
      { category: 'weather', question: 'What weather phenomena are reported?', options: ['Rain and mist', 'Haze', 'No significant weather', 'Fog'], correctAnswer: 2 },
    ],
  },
  {
    raw: 'KJFK 041956Z 31015G25KT 3SM -RA BR OVC008 05/03 A2975 RMK AO2',
    airport: 'KJFK',
    breakdown: [
      { token: 'KJFK', label: 'Station', description: 'John F. Kennedy International Airport' },
      { token: '041956Z', label: 'Time', description: '4th day at 1956 Zulu' },
      { token: '31015G25KT', label: 'Wind', description: 'Wind from 310° at 15 knots gusting 25 knots' },
      { token: '3SM', label: 'Visibility', description: '3 statute miles visibility' },
      { token: '-RA', label: 'Weather', description: 'Light rain' },
      { token: 'BR', label: 'Weather', description: 'Mist (visibility 5/8 to 6 SM)' },
      { token: 'OVC008', label: 'Clouds', description: 'Overcast at 800 ft AGL' },
      { token: '05/03', label: 'Temp/Dew', description: 'Temperature 5°C, Dewpoint 3°C' },
      { token: 'A2975', label: 'Altimeter', description: 'Altimeter setting 29.75 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['310° at 15 knots', '310° at 15 knots gusting 25', '250° at 15 knots gusting 25', '310° at 25 knots'], correctAnswer: 1 },
      { category: 'visibility', question: 'What is the visibility?', options: ['8 statute miles', '5 statute miles', '3 statute miles', '1 statute mile'], correctAnswer: 2 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['No ceiling', '3,000 ft OVC', '800 ft OVC', '8,000 ft OVC'], correctAnswer: 2 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Heavy rain and fog', 'Light rain and mist', 'Snow and mist', 'Thunderstorms'], correctAnswer: 1 },
    ],
  },
  {
    raw: 'KORD 041951Z 28018G30KT 1/2SM +SN FZFG VV003 M02/M04 A2943 RMK AO2',
    airport: 'KORD',
    breakdown: [
      { token: 'KORD', label: 'Station', description: "Chicago O'Hare International Airport" },
      { token: '041951Z', label: 'Time', description: '4th day at 1951 Zulu' },
      { token: '28018G30KT', label: 'Wind', description: 'Wind from 280° at 18 knots gusting 30 knots' },
      { token: '1/2SM', label: 'Visibility', description: '1/2 statute mile visibility' },
      { token: '+SN', label: 'Weather', description: 'Heavy snow' },
      { token: 'FZFG', label: 'Weather', description: 'Freezing fog' },
      { token: 'VV003', label: 'Vertical Vis', description: 'Vertical visibility 300 ft (indefinite ceiling)' },
      { token: 'M02/M04', label: 'Temp/Dew', description: 'Temperature -2°C, Dewpoint -4°C' },
      { token: 'A2943', label: 'Altimeter', description: 'Altimeter setting 29.43 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['280° at 18 knots', '280° at 30 knots', '280° at 18 gusting 30', '180° at 28 gusting 30'], correctAnswer: 2 },
      { category: 'visibility', question: 'What is the visibility?', options: ['3 statute miles', '1/2 statute mile', '3,000 feet', '1 statute mile'], correctAnswer: 1 },
      { category: 'ceiling', question: 'What is the ceiling/vertical visibility?', options: ['300 ft (vertical visibility)', '3,000 ft OVC', 'No ceiling', '500 ft BKN'], correctAnswer: 0 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Light snow', 'Heavy snow and freezing fog', 'Freezing rain', 'Heavy rain and fog'], correctAnswer: 1 },
    ],
  },
  {
    raw: 'KSFO 041956Z VRB03KT 10SM SKC 16/08 A3012 RMK AO2',
    airport: 'KSFO',
    breakdown: [
      { token: 'KSFO', label: 'Station', description: 'San Francisco International Airport' },
      { token: '041956Z', label: 'Time', description: '4th day at 1956 Zulu' },
      { token: 'VRB03KT', label: 'Wind', description: 'Variable wind at 3 knots' },
      { token: '10SM', label: 'Visibility', description: '10 statute miles visibility' },
      { token: 'SKC', label: 'Clouds', description: 'Sky clear' },
      { token: '16/08', label: 'Temp/Dew', description: 'Temperature 16°C, Dewpoint 8°C' },
      { token: 'A3012', label: 'Altimeter', description: 'Altimeter setting 30.12 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['Calm', 'Variable at 3 knots', '030° at 3 knots', 'Variable at 30 knots'], correctAnswer: 1 },
      { category: 'visibility', question: 'What is the visibility?', options: ['10 statute miles', 'Unlimited', '5 statute miles', '3 statute miles'], correctAnswer: 0 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['Sky clear (unlimited)', '1,000 ft SCT', '2,500 ft BKN', '10,000 ft FEW'], correctAnswer: 0 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Haze', 'Fog', 'No significant weather', 'Mist'], correctAnswer: 2 },
    ],
  },
  {
    raw: 'KATL 041952Z 18008KT 6SM HZ BKN015 OVC025 22/18 A2998 RMK AO2',
    airport: 'KATL',
    breakdown: [
      { token: 'KATL', label: 'Station', description: 'Hartsfield-Jackson Atlanta International Airport' },
      { token: '041952Z', label: 'Time', description: '4th day at 1952 Zulu' },
      { token: '18008KT', label: 'Wind', description: 'Wind from 180° at 8 knots' },
      { token: '6SM', label: 'Visibility', description: '6 statute miles visibility' },
      { token: 'HZ', label: 'Weather', description: 'Haze' },
      { token: 'BKN015', label: 'Clouds', description: 'Broken clouds at 1,500 ft AGL (ceiling)' },
      { token: 'OVC025', label: 'Clouds', description: 'Overcast at 2,500 ft AGL' },
      { token: '22/18', label: 'Temp/Dew', description: 'Temperature 22°C, Dewpoint 18°C' },
      { token: 'A2998', label: 'Altimeter', description: 'Altimeter setting 29.98 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['180° at 8 knots', '080° at 18 knots', '180° at 8 gusting 15', 'Variable at 8 knots'], correctAnswer: 0 },
      { category: 'visibility', question: 'What is the visibility?', options: ['15 statute miles', '10 statute miles', '6 statute miles', '2.5 statute miles'], correctAnswer: 2 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['2,500 ft OVC', '1,500 ft BKN', '1,500 ft OVC', 'No ceiling'], correctAnswer: 1 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Fog', 'Mist', 'Haze', 'Smoke'], correctAnswer: 2 },
    ],
  },
  {
    raw: 'KDEN 041953Z 34012KT 10SM SCT080 BKN120 12/M02 A3001 RMK AO2',
    airport: 'KDEN',
    breakdown: [
      { token: 'KDEN', label: 'Station', description: 'Denver International Airport' },
      { token: '041953Z', label: 'Time', description: '4th day at 1953 Zulu' },
      { token: '34012KT', label: 'Wind', description: 'Wind from 340° at 12 knots' },
      { token: '10SM', label: 'Visibility', description: '10 statute miles visibility' },
      { token: 'SCT080', label: 'Clouds', description: 'Scattered clouds at 8,000 ft AGL' },
      { token: 'BKN120', label: 'Clouds', description: 'Broken clouds at 12,000 ft AGL (ceiling)' },
      { token: '12/M02', label: 'Temp/Dew', description: 'Temperature 12°C, Dewpoint -2°C' },
      { token: 'A3001', label: 'Altimeter', description: 'Altimeter setting 30.01 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['340° at 12 knots', '034° at 12 knots', '340° at 12 gusting 20', 'Calm'], correctAnswer: 0 },
      { category: 'visibility', question: 'What is the visibility?', options: ['8 statute miles', '12 statute miles', '10 statute miles', '1.2 statute miles'], correctAnswer: 2 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['8,000 ft SCT', '12,000 ft BKN', 'No ceiling', '1,200 ft BKN'], correctAnswer: 1 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Light rain', 'Haze', 'No significant weather', 'Mist'], correctAnswer: 2 },
    ],
  },
  {
    raw: 'KMIA 041953Z 12015KT 2SM +TSRA BKN020CB OVC040 28/25 A2985 RMK AO2',
    airport: 'KMIA',
    breakdown: [
      { token: 'KMIA', label: 'Station', description: 'Miami International Airport' },
      { token: '041953Z', label: 'Time', description: '4th day at 1953 Zulu' },
      { token: '12015KT', label: 'Wind', description: 'Wind from 120° at 15 knots' },
      { token: '2SM', label: 'Visibility', description: '2 statute miles visibility' },
      { token: '+TSRA', label: 'Weather', description: 'Heavy thunderstorms with rain' },
      { token: 'BKN020CB', label: 'Clouds', description: 'Broken cumulonimbus at 2,000 ft AGL (ceiling)' },
      { token: 'OVC040', label: 'Clouds', description: 'Overcast at 4,000 ft AGL' },
      { token: '28/25', label: 'Temp/Dew', description: 'Temperature 28°C, Dewpoint 25°C' },
      { token: 'A2985', label: 'Altimeter', description: 'Altimeter setting 29.85 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['120° at 15 knots', '015° at 12 knots', '120° at 15 gusting 25', '120° at 5 knots'], correctAnswer: 0 },
      { category: 'visibility', question: 'What is the visibility?', options: ['20 statute miles', '4 statute miles', '2 statute miles', '1/2 statute mile'], correctAnswer: 2 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['4,000 ft OVC', '2,000 ft BKN (cumulonimbus)', '2,000 ft SCT', 'No ceiling'], correctAnswer: 1 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Light rain', 'Heavy thunderstorms with rain', 'Moderate rain showers', 'Drizzle and fog'], correctAnswer: 1 },
    ],
  },
  {
    raw: 'KSEA 041956Z 20010KT 5SM -DZ OVC012 08/06 A2995 RMK AO2',
    airport: 'KSEA',
    breakdown: [
      { token: 'KSEA', label: 'Station', description: 'Seattle-Tacoma International Airport' },
      { token: '041956Z', label: 'Time', description: '4th day at 1956 Zulu' },
      { token: '20010KT', label: 'Wind', description: 'Wind from 200° at 10 knots' },
      { token: '5SM', label: 'Visibility', description: '5 statute miles visibility' },
      { token: '-DZ', label: 'Weather', description: 'Light drizzle' },
      { token: 'OVC012', label: 'Clouds', description: 'Overcast at 1,200 ft AGL (ceiling)' },
      { token: '08/06', label: 'Temp/Dew', description: 'Temperature 8°C, Dewpoint 6°C' },
      { token: 'A2995', label: 'Altimeter', description: 'Altimeter setting 29.95 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['200° at 10 knots', '200° at 10 gusting 20', '010° at 20 knots', 'Variable at 10 knots'], correctAnswer: 0 },
      { category: 'visibility', question: 'What is the visibility?', options: ['12 statute miles', '5 statute miles', '1.2 statute miles', '10 statute miles'], correctAnswer: 1 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['1,200 ft OVC', '1,200 ft BKN', 'No ceiling', '12,000 ft OVC'], correctAnswer: 0 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Light rain', 'Fog', 'Light drizzle', 'Mist'], correctAnswer: 2 },
    ],
  },
  {
    raw: 'KLAS 041953Z 24020G35KT 7SM BLDU SCT060 35/08 A2975 RMK AO2',
    airport: 'KLAS',
    breakdown: [
      { token: 'KLAS', label: 'Station', description: 'Harry Reid International Airport (Las Vegas)' },
      { token: '041953Z', label: 'Time', description: '4th day at 1953 Zulu' },
      { token: '24020G35KT', label: 'Wind', description: 'Wind from 240° at 20 knots gusting 35 knots' },
      { token: '7SM', label: 'Visibility', description: '7 statute miles visibility' },
      { token: 'BLDU', label: 'Weather', description: 'Blowing dust' },
      { token: 'SCT060', label: 'Clouds', description: 'Scattered clouds at 6,000 ft AGL' },
      { token: '35/08', label: 'Temp/Dew', description: 'Temperature 35°C, Dewpoint 8°C' },
      { token: 'A2975', label: 'Altimeter', description: 'Altimeter setting 29.75 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['240° at 20 knots', '240° at 35 knots', '240° at 20 gusting 35', '024° at 20 gusting 35'], correctAnswer: 2 },
      { category: 'visibility', question: 'What is the visibility?', options: ['7 statute miles', '6 statute miles', '35 statute miles', '10 statute miles'], correctAnswer: 0 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['6,000 ft SCT', '6,000 ft OVC', 'No ceiling reported', '600 ft BKN'], correctAnswer: 2 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Dust storm', 'Blowing sand', 'Blowing dust', 'Haze'], correctAnswer: 2 },
    ],
  },
  {
    raw: 'KBOS 041956Z 02025G40KT 1SM +SN FZRA OVC005 01/00 A2950 RMK AO2',
    airport: 'KBOS',
    breakdown: [
      { token: 'KBOS', label: 'Station', description: 'Boston Logan International Airport' },
      { token: '041956Z', label: 'Time', description: '4th day at 1956 Zulu' },
      { token: '02025G40KT', label: 'Wind', description: 'Wind from 020° at 25 knots gusting 40 knots' },
      { token: '1SM', label: 'Visibility', description: '1 statute mile visibility' },
      { token: '+SN', label: 'Weather', description: 'Heavy snow' },
      { token: 'FZRA', label: 'Weather', description: 'Freezing rain' },
      { token: 'OVC005', label: 'Clouds', description: 'Overcast at 500 ft AGL (ceiling)' },
      { token: '01/00', label: 'Temp/Dew', description: 'Temperature 1°C, Dewpoint 0°C' },
      { token: 'A2950', label: 'Altimeter', description: 'Altimeter setting 29.50 inHg' },
      { token: 'RMK AO2', label: 'Remarks', description: 'Automated station with precipitation discriminator' },
    ],
    questions: [
      { category: 'wind', question: 'What are the wind conditions?', options: ['020° at 25 knots', '020° at 25 gusting 40', '020° at 40 knots', '250° at 20 gusting 40'], correctAnswer: 1 },
      { category: 'visibility', question: 'What is the visibility?', options: ['5 statute miles', '1/2 statute mile', '1 statute mile', '10 statute miles'], correctAnswer: 2 },
      { category: 'ceiling', question: 'What is the ceiling?', options: ['500 ft OVC', '5,000 ft OVC', '1,000 ft BKN', 'No ceiling'], correctAnswer: 0 },
      { category: 'weather', question: 'What weather phenomena are present?', options: ['Light snow', 'Heavy snow and freezing rain', 'Freezing drizzle', 'Rain and fog'], correctAnswer: 1 },
    ],
  },
];

const WEATHER_SCENARIOS: WeatherScenario[] = [
  {
    id: 'cavu', name: 'CAVU', description: 'Clear and Visibility Unlimited — perfect VFR conditions',
    conditions: { ceiling: 12000, visibility: 10, windDirection: 270, windSpeed: 5, precipitation: 'none', turbulence: 'none', icing: 'none', tempC: 22, dewpointC: 8, altimeter: 30.12, precipIntensity: 'none' },
  },
  {
    id: 'mvfr', name: 'Marginal VFR', description: 'Broken clouds at 1,500 ft, 4SM visibility in haze',
    conditions: { ceiling: 1500, visibility: 4, windDirection: 180, windSpeed: 10, precipitation: 'none', turbulence: 'light', icing: 'none', tempC: 18, dewpointC: 15, altimeter: 29.95, precipIntensity: 'none' },
  },
  {
    id: 'lifr', name: 'Low IFR', description: 'Overcast at 300 ft, 1/2 SM visibility in fog',
    conditions: { ceiling: 300, visibility: 0.5, windDirection: 160, windSpeed: 5, precipitation: 'none', turbulence: 'none', icing: 'trace', tempC: 8, dewpointC: 7, altimeter: 29.82, precipIntensity: 'none' },
  },
  {
    id: 'tstorm', name: 'Thunderstorm', description: 'CB development with heavy rain and gusty winds',
    conditions: { ceiling: 2000, visibility: 2, windDirection: 210, windSpeed: 20, gusts: 45, precipitation: 'rain', turbulence: 'severe', icing: 'moderate', tempC: 28, dewpointC: 24, altimeter: 29.65, precipIntensity: 'heavy' },
  },
  {
    id: 'winter', name: 'Winter Storm', description: 'Heavy snow, freezing rain, moderate icing conditions',
    conditions: { ceiling: 500, visibility: 0.75, windDirection: 340, windSpeed: 18, gusts: 30, precipitation: 'ice', turbulence: 'moderate', icing: 'severe', tempC: -2, dewpointC: -3, altimeter: 29.35, precipIntensity: 'heavy' },
  },
  {
    id: 'coastal', name: 'Coastal Fog', description: 'Variable ceiling with patchy visibility, marine layer',
    conditions: { ceiling: 800, visibility: 1.5, windDirection: 250, windSpeed: 8, precipitation: 'none', turbulence: 'none', icing: 'trace', tempC: 12, dewpointC: 11, altimeter: 30.05, precipIntensity: 'none' },
  },
];

const GO_NOGO_SCENARIOS: GoNoGoScenario[] = [
  {
    id: 'easy-go', name: 'Easy Go — Clear Skies All Around',
    departure: { airport: 'KSFO', metar: 'KSFO 041956Z VRB03KT 10SM SKC 16/08 A3012 RMK AO2' },
    destination: { airport: 'KLAX', metar: 'KLAX 041953Z 25012KT 10SM FEW025 SCT250 18/12 A2992 RMK AO2', taf: 'TAF KLAX 0418/0524 25010KT P6SM FEW025 SCT250' },
    alternate: { airport: 'KONT', metar: 'KONT 041953Z 27008KT 10SM SKC 20/06 A2998 RMK AO2' },
    routeWeather: 'VFR conditions along entire route. No significant weather, no turbulence forecast below FL180.',
    aircraft: ['IFR certified', 'GPS equipped', 'No known inoperative equipment'],
    pilotInfo: 'IFR current, 500+ hours, instrument rated. 8 hours rest.',
    correctDecision: 'GO',
    cfiRecommendation: 'This is a clear GO. All weather is VFR along the entire route. Departure, destination, and alternate all report excellent conditions. No adverse weather is forecast.',
    keyFactors: ['VFR conditions at all points', 'No weather hazards along route', 'Pilot is current and rested', 'Aircraft fully equipped'],
    regulations: ['No alternate required (TAF shows >2000ft ceiling and >3SM vis for 1hr before/after ETA)', 'Standard IFR fuel reserves apply (45 min)'],
  },
  {
    id: 'easy-nogo', name: 'Easy No-Go — Thunderstorms at Destination',
    departure: { airport: 'KATL', metar: 'KATL 041952Z 18008KT 10SM SCT050 28/20 A3000 RMK AO2' },
    destination: { airport: 'KMIA', metar: 'KMIA 041953Z 12015KT 2SM +TSRA BKN020CB OVC040 28/25 A2985 RMK AO2', taf: 'TAF KMIA 0418/0524 12015G30KT 2SM +TSRA OVC020CB TEMPO 0418/0506 1/2SM +TSRA' },
    alternate: { airport: 'KFLL', metar: 'KFLL 041953Z 15012KT 3SM TSRA BKN025CB OVC045 27/24 A2987 RMK AO2' },
    routeWeather: 'Line of thunderstorms across southern Florida with tops to FL450. Moderate to severe turbulence in vicinity of cells. SIGMET active for convection.',
    aircraft: ['IFR certified', 'GPS equipped', 'No de-icing', 'No weather radar'],
    pilotInfo: 'IFR current, 250 hours total, instrument rated. Comfortable but limited severe weather experience.',
    correctDecision: 'NO-GO',
    cfiRecommendation: 'This is a clear NO-GO. Active thunderstorms at destination AND alternate, with a SIGMET for convection. No weather radar on the aircraft. TAF shows conditions worsening with TEMPO for 1/2SM visibility. Wait for the system to pass.',
    keyFactors: ['Active thunderstorms at destination (CB, +TSRA)', 'Alternate also has thunderstorms', 'SIGMET active for convection along route', 'No weather radar on aircraft', 'TAF shows deteriorating conditions'],
    regulations: ['Cannot legally plan approach with weather below minimums', 'Alternate weather must meet filing requirements', 'Convective SIGMET — avoid area'],
  },
  {
    id: 'marginal-improving', name: 'Marginal — Destination Improving',
    departure: { airport: 'KJFK', metar: 'KJFK 041956Z 31010KT 10SM FEW040 BKN250 08/02 A2998 RMK AO2' },
    destination: { airport: 'KBOS', metar: 'KBOS 041956Z 33015KT 3SM BR OVC015 06/04 A2990 RMK AO2', taf: 'TAF KBOS 0418/0524 33012KT 3SM BR OVC015 BECMG 0420/0422 5SM BKN025 BECMG 0500/0502 P6SM SCT040' },
    alternate: { airport: 'KPVD', metar: 'KPVD 041956Z 30008KT 6SM HZ BKN020 07/03 A2992 RMK AO2' },
    routeWeather: 'Improving conditions from south to north. Low pressure tracking NE, clearing behind cold front. Light turbulence below 6,000.',
    aircraft: ['IFR certified', 'GPS equipped', 'ILS capable', 'No de-icing'],
    pilotInfo: 'IFR current, 400 hours, comfortable with IFR approaches. Well rested.',
    correctDecision: 'GO WITH ALTERNATE',
    cfiRecommendation: 'GO WITH ALTERNATE. Destination is currently IFR but TAF shows steady improvement. By your ETA (about 1.5 hours), conditions should be BKN025 with 5SM — above ILS minimums. Providence is a solid alternate with MVFR conditions. File with alternate and monitor for improvement.',
    keyFactors: ['Destination currently IFR but improving per TAF', 'Alternate (KPVD) has adequate MVFR conditions', 'ILS approach available at destination', 'Clearing trend behind cold front supports TAF'],
    regulations: ['Alternate required (destination < 2000/3 at ETA)', 'KPVD meets alternate minimums', 'Ensure 45-min fuel reserve beyond alternate'],
  },
  {
    id: 'marginal-deteriorating', name: 'Marginal — Destination Deteriorating',
    departure: { airport: 'KDEN', metar: 'KDEN 041953Z 34012KT 10SM SCT080 BKN120 12/M02 A3001 RMK AO2' },
    destination: { airport: 'KORD', metar: 'KORD 041951Z 28018KT 5SM BR BKN020 OVC040 08/06 A2980 RMK AO2', taf: 'TAF KORD 0418/0524 28015G25KT 5SM BR OVC020 TEMPO 0500/0508 2SM -SN OVC012 BECMG 0508/0512 1SM +SN OVC005' },
    alternate: { airport: 'KMDW', metar: 'KMDW 041951Z 27015KT 5SM BR BKN018 OVC035 08/06 A2981 RMK AO2' },
    routeWeather: 'Winter storm approaching Chicago area from west. Moderate icing in clouds between FL040-FL120. AIRMET for icing and IFR conditions.',
    aircraft: ['IFR certified', 'GPS equipped', 'No de-icing equipment', 'ILS capable'],
    pilotInfo: 'IFR current, 350 hours, limited winter weather experience.',
    correctDecision: 'NO-GO',
    cfiRecommendation: 'NO-GO. While current conditions at O\'Hare are marginal IFR, the TAF shows significant deterioration with heavy snow and OVC005 expected. Your alternate (Midway) is in the same weather system and will also deteriorate. Most critically, there\'s moderate icing forecast and you have NO de-icing equipment. Delay the flight.',
    keyFactors: ['TAF shows destination rapidly deteriorating', 'Heavy snow forecast (OVC005, 1SM)', 'Alternate in same weather system', 'Moderate icing forecast', 'No de-icing equipment on aircraft', 'Pilot has limited winter weather experience'],
    regulations: ['Icing conditions require anti-ice/de-ice equipment per 91.527', 'Alternate forecast doesn\'t meet minimum requirements', 'AIRMET for icing — cannot fly into known icing without equipment'],
  },
  {
    id: 'icing-enroute', name: 'Icing Enroute — No De-Ice',
    departure: { airport: 'KPHL', metar: 'KPHL 041956Z 04010KT 10SM OVC060 04/M01 A2995 RMK AO2' },
    destination: { airport: 'KCLE', metar: 'KCLE 041956Z 06012KT 8SM BKN040 OVC080 02/M02 A2988 RMK AO2', taf: 'TAF KCLE 0418/0524 06010KT P6SM BKN040 OVC080' },
    alternate: { airport: 'KPIT', metar: 'KPIT 041956Z 05008KT 10SM BKN050 OVC090 03/M03 A2990 RMK AO2' },
    routeWeather: 'AIRMET Zulu for moderate icing in clouds and precipitation between FL030 and FL080 across route. Cloud bases along route 3,000-5,000 MSL, tops 8,000-10,000.',
    aircraft: ['IFR certified', 'GPS equipped', 'ILS capable', 'No de-icing equipment', 'Ceiling: 12,000 ft'],
    pilotInfo: 'IFR current, 600 hours, experienced but cautious. Has encountered light rime ice before.',
    correctDecision: 'NO-GO',
    cfiRecommendation: 'NO-GO. While departure and destination conditions look manageable, the AIRMET for moderate icing along your route in the flight levels you\'d need to fly (FL030-FL080) is the deal-breaker. Without de-icing equipment, you cannot legally or safely fly into known icing conditions. Consider waiting for the icing to clear or finding an altitude above the tops (above 10,000) if the aircraft can do it — but that still requires entering icing to get there.',
    keyFactors: ['AIRMET Zulu for moderate icing FL030-FL080', 'No de-icing equipment', 'Cloud bases 3,000-5,000 requiring cloud penetration', 'Cannot climb above tops (10,000) without entering icing layer', 'Known icing conditions per AIRMET'],
    regulations: ['14 CFR 91.527 — Operating in icing requires appropriate equipment', 'AIRMET constitutes "known icing conditions"', 'Pilot in command responsibility to not operate unsafely'],
  },
  {
    id: 'low-fuel-alternate', name: 'Low Fuel Alternate Scenario',
    departure: { airport: 'KSEA', metar: 'KSEA 041956Z 20010KT 5SM -DZ OVC012 08/06 A2995 RMK AO2' },
    destination: { airport: 'KPDX', metar: 'KPDX 041956Z 18012KT 4SM -RA BKN010 OVC020 09/07 A2992 RMK AO2', taf: 'TAF KPDX 0418/0524 18010KT 4SM -RA BKN010 OVC020 TEMPO 0500/0506 2SM RA OVC008' },
    alternate: { airport: 'KEUG', metar: 'KEUG 041956Z 16008KT 6SM BKN015 OVC030 10/07 A2995 RMK AO2' },
    routeWeather: 'IFR conditions along I-5 corridor. Steady rain throughout. No icing, light turbulence below 6,000.',
    aircraft: ['IFR certified', 'GPS equipped', 'ILS capable', 'No de-icing', '4.5 hours fuel, 1.0 hour to destination, KEUG is 1.2 hours from KPDX'],
    pilotInfo: 'IFR current, 300 hours. Familiar with Pacific NW weather patterns.',
    correctDecision: 'GO WITH ALTERNATE',
    cfiRecommendation: 'GO WITH ALTERNATE, but this requires careful fuel planning. Flight to PDX is 1.0 hour. If you miss and go to Eugene, that\'s an additional 1.2 hours (total 2.2). With 4.5 hours of fuel, you\'d have 2.3 hours remaining — well above the 45-minute reserve (0.75 hours). Conditions at PDX are IFR but above ILS minimums. KEUG is MVFR and a solid alternate. File with alternate, brief the ILS at PDX and the approach at KEUG before departure.',
    keyFactors: ['Destination IFR but above ILS minimums', 'Alternate (KEUG) MVFR — adequate', 'Fuel: 4.5 hrs total, 2.2 hrs to alternate via destination', 'Remaining fuel after alternate: 2.3 hrs (above 45-min reserve)', 'TEMPO shows brief deterioration but still above minimums'],
    regulations: ['Alternate required (destination <2000/3)', 'Must have 45-min fuel reserve past alternate', '4.5 - 2.2 = 2.3 hours reserve exceeds 0.75 hours requirement', 'Alternate weather meets filing requirements'],
  },
];

// ============================================
// Helper Functions
// ============================================

function getCeilingColor(ceiling: number): string {
  if (ceiling > 1000) return 'text-success';
  if (ceiling >= 500) return 'text-warning';
  return 'text-error';
}

function getCeilingBadge(ceiling: number): string {
  if (ceiling > 3000) return 'badge-success';
  if (ceiling > 1000) return 'badge-info';
  if (ceiling >= 500) return 'badge-warning';
  return 'badge-error';
}

function getVisibilityColor(vis: number): string {
  if (vis > 3) return 'text-success';
  if (vis >= 1) return 'text-warning';
  return 'text-error';
}

function getVisibilityBadge(vis: number): string {
  if (vis > 5) return 'badge-success';
  if (vis > 3) return 'badge-info';
  if (vis >= 1) return 'badge-warning';
  return 'badge-error';
}

function getFlightCategory(ceiling: number, vis: number): { label: string; color: string } {
  if (ceiling < 200 || vis < 0.5) return { label: 'LIFR', color: 'badge-error' };
  if (ceiling < 500 || vis < 1) return { label: 'LIFR', color: 'badge-error' };
  if (ceiling < 1000 || vis < 3) return { label: 'IFR', color: 'badge-error' };
  if (ceiling <= 3000 || vis <= 5) return { label: 'MVFR', color: 'badge-warning' };
  return { label: 'VFR', color: 'badge-success' };
}

function getSeverityBadge(level: string): string {
  switch (level) {
    case 'none': return 'badge-ghost';
    case 'trace': return 'badge-info';
    case 'light': return 'badge-info';
    case 'moderate': return 'badge-warning';
    case 'severe': return 'badge-error';
    case 'heavy': return 'badge-error';
    default: return 'badge-ghost';
  }
}

function applyServerity(base: WeatherScenario['conditions'], severity: number): WeatherScenario['conditions'] {
  const factor = severity / 3; // 1-5 scale, 3 is base
  return {
    ...base,
    ceiling: Math.max(50, Math.round(base.ceiling / factor)),
    visibility: Math.max(0.1, +(base.visibility / factor).toFixed(1)),
    windSpeed: Math.min(60, Math.round(base.windSpeed * factor)),
    gusts: base.gusts ? Math.min(70, Math.round(base.gusts * factor)) : (severity > 3 ? Math.round(base.windSpeed * factor * 1.3) : undefined),
    tempC: base.tempC,
    dewpointC: Math.round(base.dewpointC + (5 - severity)),
    altimeter: +(base.altimeter - (severity - 3) * 0.08).toFixed(2),
    precipitation: base.precipitation,
    precipIntensity: severity <= 2 ? 'light' : severity <= 4 ? base.precipIntensity : 'heavy',
    turbulence: severity <= 1 ? 'none' : severity <= 2 ? 'light' : severity <= 4 ? base.turbulence : 'severe',
    icing: severity <= 1 ? 'none' : severity <= 2 ? (base.icing === 'none' ? 'none' : 'trace') : severity <= 4 ? base.icing : 'severe',
  };
}

// ============================================
// Sub-Components
// ============================================

const MetarPractice: React.FC<{
  metarScore: { correct: number; total: number };
  setMetarScore: React.Dispatch<React.SetStateAction<{ correct: number; total: number }>>;
}> = ({ metarScore, setMetarScore }) => {
  const [currentMetarIdx, setCurrentMetarIdx] = useState(0);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);

  const metar = SAMPLE_METARS[currentMetarIdx];
  const question = metar.questions[currentQuestionIdx];
  const isAnswered = selectedAnswer !== null;
  const isCorrect = selectedAnswer === question.correctAnswer;

  const handleAnswer = useCallback((idx: number) => {
    if (isAnswered) return;
    setSelectedAnswer(idx);
    setMetarScore(prev => ({
      correct: prev.correct + (idx === question.correctAnswer ? 1 : 0),
      total: prev.total + 1,
    }));
  }, [isAnswered, question.correctAnswer, setMetarScore]);

  const handleNext = useCallback(() => {
    if (currentQuestionIdx < metar.questions.length - 1) {
      setCurrentQuestionIdx(prev => prev + 1);
    } else if (currentMetarIdx < SAMPLE_METARS.length - 1) {
      setCurrentMetarIdx(prev => prev + 1);
      setCurrentQuestionIdx(0);
    } else {
      setCurrentMetarIdx(0);
      setCurrentQuestionIdx(0);
    }
    setSelectedAnswer(null);
  }, [currentQuestionIdx, metar.questions.length, currentMetarIdx]);

  const categoryIcon = useMemo(() => {
    switch (question.category) {
      case 'wind': return <Wind className="w-4 h-4" />;
      case 'visibility': return <Eye className="w-4 h-4" />;
      case 'ceiling': return <Cloud className="w-4 h-4" />;
      case 'weather': return <CloudRain className="w-4 h-4" />;
    }
  }, [question.category]);

  return (
    <div className="space-y-4">
      {/* Progress */}
      <div className="flex items-center justify-between">
        <div className="text-sm opacity-70">
          METAR {currentMetarIdx + 1} of {SAMPLE_METARS.length} — Question {currentQuestionIdx + 1} of {metar.questions.length}
        </div>
        <div className="flex items-center gap-2">
          <span className="badge badge-sm badge-primary">{metar.airport}</span>
          <progress className="progress progress-primary w-24" value={(currentMetarIdx * 4 + currentQuestionIdx)} max={SAMPLE_METARS.length * 4}></progress>
        </div>
      </div>

      {/* METAR Display */}
      <div className="card bg-base-300 shadow-sm">
        <div className="card-body p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="card-title text-sm">Raw METAR</h3>
            <button className="btn btn-xs btn-ghost gap-1" onClick={() => setShowBreakdown(!showBreakdown)}>
              {showBreakdown ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              {showBreakdown ? 'Hide' : 'Show'} Breakdown
            </button>
          </div>
          <code className="font-mono text-sm bg-base-200 p-3 rounded-lg block break-all leading-relaxed">
            {metar.raw}
          </code>

          {/* Breakdown */}
          {showBreakdown && (
            <div className="mt-3 space-y-1">
              <div className="divider text-xs my-1">Element Breakdown</div>
              <div className="flex flex-wrap gap-2">
                {metar.breakdown.map((b, i) => (
                  <div key={i} className="tooltip tooltip-bottom" data-tip={b.description}>
                    <div className="flex flex-col items-center">
                      <span className="badge badge-outline badge-sm font-mono">{b.token}</span>
                      <span className="text-[10px] opacity-60 mt-0.5">{b.label}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 text-xs opacity-70 bg-base-200 p-2 rounded">
                {metar.breakdown.map((b, i) => (
                  <div key={i} className="mb-1">
                    <span className="font-mono font-bold">{b.token}</span> — {b.description}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Question */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-4">
          <div className="flex items-center gap-2 mb-3">
            {categoryIcon}
            <h3 className="font-semibold text-sm">{question.question}</h3>
            <span className="badge badge-xs badge-outline capitalize">{question.category}</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {question.options.map((opt, i) => {
              let btnClass = 'btn btn-sm btn-outline justify-start text-left h-auto py-2';
              if (isAnswered) {
                if (i === question.correctAnswer) btnClass = 'btn btn-sm btn-success justify-start text-left h-auto py-2';
                else if (i === selectedAnswer && !isCorrect) btnClass = 'btn btn-sm btn-error justify-start text-left h-auto py-2';
                else btnClass = 'btn btn-sm btn-ghost justify-start text-left h-auto py-2 opacity-50';
              }
              return (
                <button key={i} className={btnClass} onClick={() => handleAnswer(i)} disabled={isAnswered}>
                  <span className="badge badge-xs badge-ghost mr-2">{String.fromCharCode(65 + i)}</span>
                  {opt}
                  {isAnswered && i === question.correctAnswer && <CheckCircle className="w-4 h-4 ml-auto flex-shrink-0" />}
                  {isAnswered && i === selectedAnswer && !isCorrect && i !== question.correctAnswer && <XCircle className="w-4 h-4 ml-auto flex-shrink-0" />}
                </button>
              );
            })}
          </div>
          {isAnswered && (
            <div className={`alert mt-3 ${isCorrect ? 'alert-success' : 'alert-error'} py-2`}>
              <div className="flex items-center gap-2 text-sm">
                {isCorrect ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                <span>{isCorrect ? 'Correct!' : `Incorrect. The answer is: ${question.options[question.correctAnswer]}`}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      {isAnswered && (
        <div className="flex justify-end">
          <button className="btn btn-primary btn-sm gap-1" onClick={handleNext}>
            Next <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* METAR Selector */}
      <div className="flex flex-wrap gap-1">
        {SAMPLE_METARS.map((m, i) => (
          <button
            key={i}
            className={`btn btn-xs ${i === currentMetarIdx ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => { setCurrentMetarIdx(i); setCurrentQuestionIdx(0); setSelectedAnswer(null); setShowBreakdown(false); }}
          >
            {m.airport}
          </button>
        ))}
      </div>
    </div>
  );
};

const WeatherSim: React.FC = () => {
  const [selectedScenario, setSelectedScenario] = useState(0);
  const [severity, setSeverity] = useState(3);

  const baseScenario = WEATHER_SCENARIOS[selectedScenario];
  const conditions = useMemo(() => applyServerity(baseScenario.conditions, severity), [baseScenario, severity]);
  const flightCat = getFlightCategory(conditions.ceiling, conditions.visibility);
  const tempSpread = conditions.tempC - conditions.dewpointC;

  const handleRandomize = useCallback(() => {
    setSelectedScenario(Math.floor(Math.random() * WEATHER_SCENARIOS.length));
    setSeverity(Math.floor(Math.random() * 5) + 1);
  }, []);

  const precipIcon = useMemo(() => {
    switch (conditions.precipitation) {
      case 'rain': return <CloudRain className="w-5 h-5" />;
      case 'snow': return <CloudSnow className="w-5 h-5" />;
      case 'ice': return <CloudLightning className="w-5 h-5" />;
      default: return <Sun className="w-5 h-5" />;
    }
  }, [conditions.precipitation]);

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap gap-3 items-end">
        <div className="form-control flex-1 min-w-[180px]">
          <label className="label py-1"><span className="label-text text-xs">Weather Scenario</span></label>
          <select
            className="select select-sm select-bordered w-full"
            value={selectedScenario}
            onChange={e => setSelectedScenario(Number(e.target.value))}
          >
            {WEATHER_SCENARIOS.map((s, i) => (
              <option key={s.id} value={i}>{s.name}</option>
            ))}
          </select>
        </div>
        <div className="form-control min-w-[160px]">
          <label className="label py-1">
            <span className="label-text text-xs">Severity: {severity}/5</span>
          </label>
          <input
            type="range"
            min="1" max="5"
            value={severity}
            onChange={e => setSeverity(Number(e.target.value))}
            className="range range-sm range-primary"
            step="1"
          />
          <div className="flex justify-between text-[10px] px-1 opacity-50">
            <span>Mild</span><span>Mod</span><span>Severe</span>
          </div>
        </div>
        <button className="btn btn-sm btn-outline gap-1" onClick={handleRandomize}>
          <RefreshCw className="w-3 h-3" /> Randomize
        </button>
      </div>

      {/* Scenario description */}
      <div className="alert py-2">
        <div className="text-sm">
          <span className="font-bold">{baseScenario.name}:</span> {baseScenario.description}
        </div>
      </div>

      {/* Flight Category Badge */}
      <div className="flex justify-center">
        <span className={`badge badge-lg ${flightCat.color} gap-1 font-bold`}>
          <Plane className="w-4 h-4" /> {flightCat.label} Conditions
        </span>
      </div>

      {/* Weather Conditions Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Ceiling */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <div className="flex items-center gap-2 mb-1">
              <Cloud className="w-4 h-4 opacity-60" />
              <span className="text-xs font-semibold uppercase opacity-70">Ceiling</span>
            </div>
            <div className={`text-2xl font-bold ${getCeilingColor(conditions.ceiling)}`}>
              {conditions.ceiling.toLocaleString()} ft
            </div>
            <span className="text-xs opacity-60">AGL</span>
            <span className={`badge badge-xs ${getCeilingBadge(conditions.ceiling)} mt-1`}>
              {conditions.ceiling > 1000 ? '> 1000 ✓' : conditions.ceiling >= 500 ? '500-1000' : '< 500 ⚠'}
            </span>
          </div>
        </div>

        {/* Visibility */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <div className="flex items-center gap-2 mb-1">
              <Eye className="w-4 h-4 opacity-60" />
              <span className="text-xs font-semibold uppercase opacity-70">Visibility</span>
            </div>
            <div className={`text-2xl font-bold ${getVisibilityColor(conditions.visibility)}`}>
              {conditions.visibility} SM
            </div>
            <span className="text-xs opacity-60">Statute Miles</span>
            <span className={`badge badge-xs ${getVisibilityBadge(conditions.visibility)} mt-1`}>
              {conditions.visibility > 3 ? '> 3SM ✓' : conditions.visibility >= 1 ? '1-3SM' : '< 1SM ⚠'}
            </span>
          </div>
        </div>

        {/* Wind */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <div className="flex items-center gap-2 mb-1">
              <Wind className="w-4 h-4 opacity-60" />
              <span className="text-xs font-semibold uppercase opacity-70">Wind</span>
            </div>
            <div className="text-lg font-bold">
              {conditions.windDirection.toString().padStart(3, '0')}° / {conditions.windSpeed} kt
            </div>
            {conditions.gusts && (
              <span className="text-sm text-warning font-semibold">Gusting {conditions.gusts} kt</span>
            )}
          </div>
        </div>

        {/* Temperature */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <div className="flex items-center gap-2 mb-1">
              <Thermometer className="w-4 h-4 opacity-60" />
              <span className="text-xs font-semibold uppercase opacity-70">Temp / Dewpoint</span>
            </div>
            <div className="text-lg font-bold">
              {conditions.tempC}°C / {conditions.dewpointC}°C
            </div>
            <span className={`text-xs ${tempSpread <= 3 ? 'text-warning' : 'opacity-60'}`}>
              Spread: {tempSpread}°C {tempSpread <= 3 ? '(fog risk!)' : ''}
            </span>
          </div>
        </div>

        {/* Precipitation */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <div className="flex items-center gap-2 mb-1">
              {precipIcon}
              <span className="text-xs font-semibold uppercase opacity-70">Precipitation</span>
            </div>
            <div className="text-lg font-bold capitalize">{conditions.precipitation}</div>
            <span className={`badge badge-xs ${getSeverityBadge(conditions.precipIntensity)} capitalize`}>
              {conditions.precipIntensity}
            </span>
          </div>
        </div>

        {/* Altimeter */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <div className="flex items-center gap-2 mb-1">
              <Gauge className="w-4 h-4 opacity-60" />
              <span className="text-xs font-semibold uppercase opacity-70">Altimeter</span>
            </div>
            <div className="text-lg font-bold">{conditions.altimeter.toFixed(2)} inHg</div>
            <span className={`text-xs ${conditions.altimeter < 29.80 ? 'text-warning' : 'opacity-60'}`}>
              {conditions.altimeter < 29.80 ? 'Low pressure ⚠' : 'Standard range'}
            </span>
          </div>
        </div>

        {/* Turbulence */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="w-4 h-4 opacity-60" />
              <span className="text-xs font-semibold uppercase opacity-70">Turbulence</span>
            </div>
            <div className="text-lg font-bold capitalize">{conditions.turbulence}</div>
            <span className={`badge badge-xs ${getSeverityBadge(conditions.turbulence)} capitalize`}>
              {conditions.turbulence}
            </span>
          </div>
        </div>

        {/* Icing */}
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <div className="flex items-center gap-2 mb-1">
              <CloudSnow className="w-4 h-4 opacity-60" />
              <span className="text-xs font-semibold uppercase opacity-70">Icing Risk</span>
            </div>
            <div className="text-lg font-bold capitalize">{conditions.icing}</div>
            <span className={`badge badge-xs ${getSeverityBadge(conditions.icing)} capitalize`}>
              {conditions.icing}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

const GoNoGo: React.FC<{
  goNoGoScore: { correct: number; total: number };
  setGoNoGoScore: React.Dispatch<React.SetStateAction<{ correct: number; total: number }>>;
}> = ({ goNoGoScore, setGoNoGoScore }) => {
  const [currentScenarioIdx, setCurrentScenarioIdx] = useState(0);
  const [userDecision, setUserDecision] = useState<string | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);

  const scenario = GO_NOGO_SCENARIOS[currentScenarioIdx];
  const isDecided = userDecision !== null;
  const isCorrect = userDecision === scenario.correctDecision;

  const handleDecision = useCallback((decision: string) => {
    if (isDecided) return;
    setUserDecision(decision);
    setShowAnalysis(true);
    setGoNoGoScore(prev => ({
      correct: prev.correct + (decision === scenario.correctDecision ? 1 : 0),
      total: prev.total + 1,
    }));
  }, [isDecided, scenario.correctDecision, setGoNoGoScore]);

  const handleNextScenario = useCallback(() => {
    setCurrentScenarioIdx(prev => (prev + 1) % GO_NOGO_SCENARIOS.length);
    setUserDecision(null);
    setShowAnalysis(false);
  }, []);

  return (
    <div className="space-y-4">
      {/* Scenario selector */}
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">Scenario {currentScenarioIdx + 1} of {GO_NOGO_SCENARIOS.length}</h3>
        <div className="flex gap-1">
          {GO_NOGO_SCENARIOS.map((_, i) => (
            <button
              key={i}
              className={`btn btn-xs ${i === currentScenarioIdx ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => { setCurrentScenarioIdx(i); setUserDecision(null); setShowAnalysis(false); }}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="text-base font-bold">{scenario.name}</div>

      {/* Departure */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-3">
          <h4 className="text-xs font-bold uppercase opacity-70 flex items-center gap-1">
            <Plane className="w-3 h-3" /> Departure — {scenario.departure.airport}
          </h4>
          <code className="font-mono text-xs bg-base-300 p-2 rounded block">{scenario.departure.metar}</code>
        </div>
      </div>

      {/* Destination */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-3">
          <h4 className="text-xs font-bold uppercase opacity-70 flex items-center gap-1">
            <Target className="w-3 h-3" /> Destination — {scenario.destination.airport}
          </h4>
          <code className="font-mono text-xs bg-base-300 p-2 rounded block mb-1">{scenario.destination.metar}</code>
          <code className="font-mono text-xs bg-base-300 p-2 rounded block">{scenario.destination.taf}</code>
        </div>
      </div>

      {/* Alternate */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-3">
          <h4 className="text-xs font-bold uppercase opacity-70 flex items-center gap-1">
            <Plane className="w-3 h-3 rotate-45" /> Alternate — {scenario.alternate.airport}
          </h4>
          <code className="font-mono text-xs bg-base-300 p-2 rounded block">{scenario.alternate.metar}</code>
        </div>
      </div>

      {/* Route weather + Aircraft + Pilot */}
      <div className="grid grid-cols-1 gap-3">
        <div className="card bg-base-200 shadow-sm">
          <div className="card-body p-3">
            <h4 className="text-xs font-bold uppercase opacity-70 flex items-center gap-1">
              <CloudRain className="w-3 h-3" /> Route Weather
            </h4>
            <p className="text-sm">{scenario.routeWeather}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-3">
              <h4 className="text-xs font-bold uppercase opacity-70">Aircraft Equipment</h4>
              <ul className="text-xs space-y-0.5">
                {scenario.aircraft.map((item, i) => (
                  <li key={i} className="flex items-center gap-1">
                    <span className="text-primary">•</span> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-3">
              <h4 className="text-xs font-bold uppercase opacity-70">Pilot Info</h4>
              <p className="text-xs">{scenario.pilotInfo}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Decision Buttons */}
      {!isDecided && (
        <div className="card bg-base-300 shadow-sm">
          <div className="card-body p-4">
            <h4 className="font-bold text-sm text-center mb-3">What is your decision?</h4>
            <div className="flex gap-2 justify-center flex-wrap">
              <button className="btn btn-success btn-sm gap-1 flex-1 min-w-[100px]" onClick={() => handleDecision('GO')}>
                <CheckCircle className="w-4 h-4" /> GO
              </button>
              <button className="btn btn-error btn-sm gap-1 flex-1 min-w-[100px]" onClick={() => handleDecision('NO-GO')}>
                <XCircle className="w-4 h-4" /> NO-GO
              </button>
              <button className="btn btn-warning btn-sm gap-1 flex-1 min-w-[130px]" onClick={() => handleDecision('GO WITH ALTERNATE')}>
                <AlertTriangle className="w-4 h-4" /> GO W/ ALT
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Analysis */}
      {showAnalysis && (
        <div className="space-y-3">
          {/* Result */}
          <div className={`alert ${isCorrect ? 'alert-success' : 'alert-error'}`}>
            <div>
              {isCorrect ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
              <div>
                <div className="font-bold text-sm">
                  {isCorrect ? 'Correct!' : 'Not quite.'}
                </div>
                <div className="text-xs">
                  Your decision: <span className="font-bold">{userDecision}</span> | 
                  Recommended: <span className="font-bold">{scenario.correctDecision}</span>
                </div>
              </div>
            </div>
          </div>

          {/* CFI Recommendation */}
          <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-3">
              <h4 className="text-xs font-bold uppercase opacity-70 flex items-center gap-1">
                <BookOpen className="w-3 h-3" /> CFI Recommendation
              </h4>
              <p className="text-sm">{scenario.cfiRecommendation}</p>
            </div>
          </div>

          {/* Key Factors */}
          <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-3">
              <h4 className="text-xs font-bold uppercase opacity-70">Key Weather Factors</h4>
              <ul className="text-xs space-y-1 mt-1">
                {scenario.keyFactors.map((f, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <AlertTriangle className="w-3 h-3 mt-0.5 text-warning flex-shrink-0" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Regulations */}
          <div className="card bg-base-200 shadow-sm">
            <div className="card-body p-3">
              <h4 className="text-xs font-bold uppercase opacity-70">Regulatory Considerations</h4>
              <ul className="text-xs space-y-1 mt-1">
                {scenario.regulations.map((r, i) => (
                  <li key={i} className="flex items-start gap-1">
                    <BookOpen className="w-3 h-3 mt-0.5 text-info flex-shrink-0" /> {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="flex justify-end">
            <button className="btn btn-primary btn-sm gap-1" onClick={handleNextScenario}>
              Next Scenario <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const ReferenceCards: React.FC = () => {
  return (
    <div className="space-y-2">
      {/* Cloud Types */}
      <div className="collapse collapse-arrow bg-base-200">
        <input type="checkbox" />
        <div className="collapse-title text-sm font-bold flex items-center gap-2">
          <Cloud className="w-4 h-4" /> Cloud Type Recognition
        </div>
        <div className="collapse-content">
          <div className="overflow-x-auto">
            <table className="table table-xs">
              <thead>
                <tr><th>Cloud</th><th>Altitude</th><th>Description</th><th>Significance</th></tr>
              </thead>
              <tbody>
                <tr><td className="font-bold">Cirrus (CI)</td><td>20,000+ ft</td><td>Thin, wispy, ice crystals</td><td>Fair weather, may precede front</td></tr>
                <tr><td className="font-bold">Cirrostratus (CS)</td><td>20,000+ ft</td><td>Thin sheet, halo around sun</td><td>Warm front approaching</td></tr>
                <tr><td className="font-bold">Cirrocumulus (CC)</td><td>20,000+ ft</td><td>Small white puffs, "mackerel sky"</td><td>Instability at high altitude</td></tr>
                <tr><td className="font-bold">Altostratus (AS)</td><td>6,500-20,000 ft</td><td>Gray/blue sheet, sun dimly visible</td><td>Continuous rain/snow likely</td></tr>
                <tr><td className="font-bold">Altocumulus (AC)</td><td>6,500-20,000 ft</td><td>White/gray patches, waves</td><td>Possible thunderstorms later</td></tr>
                <tr><td className="font-bold">Stratus (ST)</td><td>Surface-6,500 ft</td><td>Uniform gray layer, drizzle</td><td>Low ceilings, reduced vis</td></tr>
                <tr><td className="font-bold">Stratocumulus (SC)</td><td>Surface-6,500 ft</td><td>Gray/white, lumpy layer</td><td>Light precipitation possible</td></tr>
                <tr><td className="font-bold">Nimbostratus (NS)</td><td>Surface-10,000 ft</td><td>Dark, thick, rain-producing</td><td>Steady precipitation, low IFR</td></tr>
                <tr><td className="font-bold">Cumulus (CU)</td><td>Variable</td><td>Puffy, flat base, white</td><td>Fair weather (small), growing = storms</td></tr>
                <tr><td className="font-bold">Cumulonimbus (CB)</td><td>Surface-60,000+ ft</td><td>Towering, anvil top</td><td>Thunderstorms, severe turbulence, hail, icing</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* METAR Abbreviations */}
      <div className="collapse collapse-arrow bg-base-200">
        <input type="checkbox" />
        <div className="collapse-title text-sm font-bold flex items-center gap-2">
          <BookOpen className="w-4 h-4" /> METAR Abbreviation Reference
        </div>
        <div className="collapse-content">
          <div className="overflow-x-auto">
            <table className="table table-xs">
              <thead>
                <tr><th>Abbreviation</th><th>Meaning</th><th>Category</th></tr>
              </thead>
              <tbody>
                <tr><td className="font-mono font-bold">SKC</td><td>Sky Clear</td><td>Sky</td></tr>
                <tr><td className="font-mono font-bold">FEW</td><td>Few (1-2 oktas)</td><td>Sky</td></tr>
                <tr><td className="font-mono font-bold">SCT</td><td>Scattered (3-4 oktas)</td><td>Sky</td></tr>
                <tr><td className="font-mono font-bold">BKN</td><td>Broken (5-7 oktas) — CEILING</td><td>Sky</td></tr>
                <tr><td className="font-mono font-bold">OVC</td><td>Overcast (8 oktas) — CEILING</td><td>Sky</td></tr>
                <tr><td className="font-mono font-bold">VV</td><td>Vertical Visibility (indefinite ceiling)</td><td>Sky</td></tr>
                <tr><td className="font-mono font-bold">CB</td><td>Cumulonimbus</td><td>Sky</td></tr>
                <tr><td className="font-mono font-bold">TCU</td><td>Towering Cumulus</td><td>Sky</td></tr>
                <tr><td className="font-mono font-bold">RA</td><td>Rain</td><td>Precip</td></tr>
                <tr><td className="font-mono font-bold">SN</td><td>Snow</td><td>Precip</td></tr>
                <tr><td className="font-mono font-bold">DZ</td><td>Drizzle</td><td>Precip</td></tr>
                <tr><td className="font-mono font-bold">FZRA</td><td>Freezing Rain</td><td>Precip</td></tr>
                <tr><td className="font-mono font-bold">FZDZ</td><td>Freezing Drizzle</td><td>Precip</td></tr>
                <tr><td className="font-mono font-bold">TS</td><td>Thunderstorm</td><td>Weather</td></tr>
                <tr><td className="font-mono font-bold">FG</td><td>Fog (vis &lt; 5/8 SM)</td><td>Obscuration</td></tr>
                <tr><td className="font-mono font-bold">BR</td><td>Mist (vis 5/8 - 6 SM)</td><td>Obscuration</td></tr>
                <tr><td className="font-mono font-bold">HZ</td><td>Haze</td><td>Obscuration</td></tr>
                <tr><td className="font-mono font-bold">FZFG</td><td>Freezing Fog</td><td>Obscuration</td></tr>
                <tr><td className="font-mono font-bold">BLDU</td><td>Blowing Dust</td><td>Obscuration</td></tr>
                <tr><td className="font-mono font-bold">BLSN</td><td>Blowing Snow</td><td>Obscuration</td></tr>
                <tr><td className="font-mono font-bold">+</td><td>Heavy intensity</td><td>Modifier</td></tr>
                <tr><td className="font-mono font-bold">-</td><td>Light intensity</td><td>Modifier</td></tr>
                <tr><td className="font-mono font-bold">VRB</td><td>Variable wind direction</td><td>Wind</td></tr>
                <tr><td className="font-mono font-bold">G</td><td>Gusting</td><td>Wind</td></tr>
                <tr><td className="font-mono font-bold">A</td><td>Altimeter (inHg)</td><td>Pressure</td></tr>
                <tr><td className="font-mono font-bold">M</td><td>Minus (negative temp)</td><td>Temp</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* TAF Format Guide */}
      <div className="collapse collapse-arrow bg-base-200">
        <input type="checkbox" />
        <div className="collapse-title text-sm font-bold flex items-center gap-2">
          <BookOpen className="w-4 h-4" /> TAF Format Guide
        </div>
        <div className="collapse-content">
          <div className="space-y-2 text-sm">
            <p className="text-xs opacity-70">Terminal Aerodrome Forecast — Valid for 24 or 30 hours</p>
            <div className="bg-base-300 p-2 rounded font-mono text-xs">
              TAF KJFK 0418/0524 31010KT P6SM SCT040<br />
              &nbsp;&nbsp;FM042200 28015G25KT 3SM -RA OVC015<br />
              &nbsp;&nbsp;TEMPO 0500/0504 1SM +RA OVC008<br />
              &nbsp;&nbsp;BECMG 0506/0508 VRB05KT P6SM SCT030
            </div>
            <div className="overflow-x-auto">
              <table className="table table-xs">
                <thead>
                  <tr><th>Element</th><th>Meaning</th><th>Example</th></tr>
                </thead>
                <tbody>
                  <tr><td className="font-bold">TAF</td><td>Report type</td><td>TAF or TAF AMD (amended)</td></tr>
                  <tr><td className="font-bold">Station</td><td>ICAO identifier</td><td>KJFK</td></tr>
                  <tr><td className="font-bold">Valid Period</td><td>DDHH/DDHH (UTC)</td><td>0418/0524 = 4th 18Z to 5th 24Z</td></tr>
                  <tr><td className="font-bold">FM</td><td>From — new prevailing conditions</td><td>FM042200 = from 4th at 2200Z</td></tr>
                  <tr><td className="font-bold">TEMPO</td><td>Temporary — fluctuations &lt;1hr</td><td>TEMPO 0500/0504 (5th 00Z to 04Z)</td></tr>
                  <tr><td className="font-bold">BECMG</td><td>Becoming — gradual change</td><td>BECMG 0506/0508 (over 2hr period)</td></tr>
                  <tr><td className="font-bold">PROB</td><td>Probability (30 or 40%)</td><td>PROB40 0502/0506</td></tr>
                  <tr><td className="font-bold">P6SM</td><td>Plus 6 SM (greater than)</td><td>Visibility &gt; 6 statute miles</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* IFR Minimums Table */}
      <div className="collapse collapse-arrow bg-base-200">
        <input type="checkbox" />
        <div className="collapse-title text-sm font-bold flex items-center gap-2">
          <Target className="w-4 h-4" /> IFR Approach Minimums
        </div>
        <div className="collapse-content">
          <div className="overflow-x-auto">
            <table className="table table-xs">
              <thead>
                <tr><th>Category</th><th>DH/MDA</th><th>Visibility</th><th>Equipment Required</th></tr>
              </thead>
              <tbody>
                <tr><td className="font-bold">CAT I (ILS)</td><td>200 ft AGL</td><td>1/2 SM or 1800 RVR</td><td>ILS receiver, marker beacons or DME</td></tr>
                <tr><td className="font-bold">CAT II</td><td>100 ft AGL</td><td>1200 RVR</td><td>CAT II certified aircraft + crew</td></tr>
                <tr><td className="font-bold">CAT IIIa</td><td>50 ft AGL</td><td>700 RVR</td><td>CAT III certified, HUD or autoland</td></tr>
                <tr><td className="font-bold">CAT IIIb</td><td>50 ft or none</td><td>150 RVR</td><td>Autoland, fail-operational</td></tr>
                <tr><td className="font-bold">CAT IIIc</td><td>0 ft</td><td>0 RVR</td><td>Full autoland, surface guidance</td></tr>
                <tr className="border-t-2"><td className="font-bold">LNAV (GPS)</td><td>Varies (300-600 ft)</td><td>1 SM typical</td><td>TSO-C129/C196 GPS</td></tr>
                <tr><td className="font-bold">LNAV/VNAV</td><td>Varies (250-350 ft)</td><td>3/4 SM typical</td><td>WAAS or baro-VNAV</td></tr>
                <tr><td className="font-bold">LPV</td><td>200-250 ft</td><td>1/2 SM typical</td><td>WAAS GPS (TSO-C146)</td></tr>
                <tr><td className="font-bold">LOC only</td><td>Varies (400-600 ft)</td><td>1 SM typical</td><td>LOC receiver</td></tr>
                <tr><td className="font-bold">VOR</td><td>Varies (500-700 ft)</td><td>1 SM typical</td><td>VOR receiver</td></tr>
                <tr><td className="font-bold">NDB</td><td>Varies (500-800 ft)</td><td>1 SM typical</td><td>ADF receiver</td></tr>
                <tr><td className="font-bold">Circling</td><td>Varies (400-1000 ft)</td><td>1-3 SM by cat</td><td>Per approach type</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Icing Severity */}
      <div className="collapse collapse-arrow bg-base-200">
        <input type="checkbox" />
        <div className="collapse-title text-sm font-bold flex items-center gap-2">
          <CloudSnow className="w-4 h-4" /> Icing Severity Scale
        </div>
        <div className="collapse-content">
          <div className="overflow-x-auto">
            <table className="table table-xs">
              <thead>
                <tr><th>Severity</th><th>Accumulation Rate</th><th>Effect on Aircraft</th><th>Action</th></tr>
              </thead>
              <tbody>
                <tr className="bg-success/10"><td className="font-bold">Trace</td><td>Barely perceptible</td><td>Not hazardous unless &gt;1 hour</td><td>Monitor, consider exit</td></tr>
                <tr className="bg-info/10"><td className="font-bold">Light</td><td>1-3 inches/hr equivalent</td><td>De-ice/anti-ice handles it. Slight performance loss.</td><td>Activate de-ice, plan exit</td></tr>
                <tr className="bg-warning/10"><td className="font-bold">Moderate</td><td>Rapid accumulation</td><td>Short exposure dangerous. De-ice may not keep up. Significant performance loss.</td><td>Immediately change altitude/route</td></tr>
                <tr className="bg-error/10"><td className="font-bold">Severe</td><td>Very rapid</td><td>De-ice/anti-ice cannot control. Immediate hazard.</td><td>EXIT IMMEDIATELY. Declare emergency if needed.</td></tr>
              </tbody>
            </table>
          </div>
          <div className="mt-2 text-xs opacity-70">
            <p><strong>Types:</strong> Rime (opaque, rough, cold temps), Clear/Glaze (smooth, heavy, near freezing), Mixed (combination)</p>
          </div>
        </div>
      </div>

      {/* Turbulence Severity */}
      <div className="collapse collapse-arrow bg-base-200">
        <input type="checkbox" />
        <div className="collapse-title text-sm font-bold flex items-center gap-2">
          <Wind className="w-4 h-4" /> Turbulence Severity Scale
        </div>
        <div className="collapse-content">
          <div className="overflow-x-auto">
            <table className="table table-xs">
              <thead>
                <tr><th>Severity</th><th>G-Force</th><th>Description</th><th>Aircraft Control</th></tr>
              </thead>
              <tbody>
                <tr className="bg-success/10"><td className="font-bold">Light</td><td>0.2-0.5g</td><td>Slight erratic changes in altitude/attitude. Slight strain against belts.</td><td>No difficulty maintaining control</td></tr>
                <tr className="bg-warning/10"><td className="font-bold">Moderate</td><td>0.5-1.0g</td><td>Changes in altitude/attitude but aircraft remains in positive control. Occupants feel strain against belts.</td><td>Variations in airspeed. Harder to maintain altitude/heading</td></tr>
                <tr className="bg-error/10"><td className="font-bold">Severe</td><td>1.0-2.0g</td><td>Large abrupt changes. Aircraft may momentarily be out of control. Unsecured objects tossed about.</td><td>Momentary loss of control possible. Large airspeed fluctuations.</td></tr>
                <tr className="bg-error/20"><td className="font-bold">Extreme</td><td>&gt;2.0g</td><td>Aircraft violently tossed, practically impossible to control. May cause structural damage.</td><td>Aircraft may be impossible to control</td></tr>
              </tbody>
            </table>
          </div>
          <div className="mt-2 text-xs opacity-70">
            <p><strong>Recommended speeds:</strong> At or below maneuvering speed (V<sub>A</sub>) in turbulence. Do not chase altitude/airspeed — maintain attitude.</p>
          </div>
        </div>
      </div>

      {/* Crosswind Component */}
      <div className="collapse collapse-arrow bg-base-200">
        <input type="checkbox" />
        <div className="collapse-title text-sm font-bold flex items-center gap-2">
          <Wind className="w-4 h-4" /> Crosswind Component Quick Reference
        </div>
        <div className="collapse-content">
          <div className="space-y-2 text-sm">
            <p className="text-xs opacity-70">Crosswind = Wind Speed × sin(angle between wind and runway)</p>
            <p className="text-xs opacity-70">Headwind = Wind Speed × cos(angle between wind and runway)</p>
            <div className="overflow-x-auto">
              <table className="table table-xs">
                <thead>
                  <tr>
                    <th>Wind Angle</th>
                    <th>Crosswind Factor</th>
                    <th>Headwind Factor</th>
                    <th>10kt Wind</th>
                    <th>20kt Wind</th>
                    <th>30kt Wind</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td>10°</td><td>0.17</td><td>0.98</td><td>2kt XW</td><td>3kt XW</td><td>5kt XW</td></tr>
                  <tr><td>20°</td><td>0.34</td><td>0.94</td><td>3kt XW</td><td>7kt XW</td><td>10kt XW</td></tr>
                  <tr><td>30°</td><td>0.50</td><td>0.87</td><td>5kt XW</td><td>10kt XW</td><td>15kt XW</td></tr>
                  <tr><td>45°</td><td>0.71</td><td>0.71</td><td>7kt XW</td><td>14kt XW</td><td>21kt XW</td></tr>
                  <tr><td>60°</td><td>0.87</td><td>0.50</td><td>9kt XW</td><td>17kt XW</td><td>26kt XW</td></tr>
                  <tr><td>90°</td><td>1.00</td><td>0.00</td><td>10kt XW</td><td>20kt XW</td><td>30kt XW</td></tr>
                </tbody>
              </table>
            </div>
            <div className="alert alert-info py-2 text-xs">
              <AlertTriangle className="w-3 h-3" />
              <span><strong>Tip:</strong> For quick estimation — 30° angle ≈ half the wind speed as crosswind. 45° ≈ 70%. 60° ≈ full crosswind for practical purposes.</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================
// Main Component
// ============================================

export const WeatherModule: React.FC<Props> = ({ flightState }) => {
  const [activeTab, setActiveTab] = useState<WeatherTab>('metar');
  const [metarScore, setMetarScore] = useState({ correct: 0, total: 0 });
  const [goNoGoScore, setGoNoGoScore] = useState({ correct: 0, total: 0 });

  const metarPct = metarScore.total > 0 ? Math.round((metarScore.correct / metarScore.total) * 100) : 0;
  const goNogoPct = goNoGoScore.total > 0 ? Math.round((goNoGoScore.correct / goNoGoScore.total) * 100) : 0;

  const tabs: { id: WeatherTab; label: string; icon: React.ReactNode }[] = [
    { id: 'metar', label: 'METAR Practice', icon: <Cloud className="w-4 h-4" /> },
    { id: 'weather-sim', label: 'Weather Sim', icon: <CloudRain className="w-4 h-4" /> },
    { id: 'go-nogo', label: 'Go/No-Go', icon: <Target className="w-4 h-4" /> },
    { id: 'reference', label: 'Reference', icon: <BookOpen className="w-4 h-4" /> },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Tab Navigation */}
      <div className="tabs tabs-bordered px-2 pt-1 flex-shrink-0">
        {tabs.map(tab => (
          <button
            key={tab.id}
            className={`tab tab-sm gap-1 ${activeTab === tab.id ? 'tab-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === 'metar' && (
          <MetarPractice metarScore={metarScore} setMetarScore={setMetarScore} />
        )}
        {activeTab === 'weather-sim' && <WeatherSim />}
        {activeTab === 'go-nogo' && (
          <GoNoGo goNoGoScore={goNoGoScore} setGoNoGoScore={setGoNoGoScore} />
        )}
        {activeTab === 'reference' && <ReferenceCards />}
      </div>

      {/* Score Bar */}
      <div className="flex-shrink-0 border-t border-base-300 px-3 py-2 bg-base-200 flex items-center justify-between text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
            <Award className="w-3 h-3 text-primary" />
            <span className="font-semibold">METAR:</span>
            <span className={metarPct >= 80 ? 'text-success' : metarPct >= 50 ? 'text-warning' : 'text-error'}>
              {metarScore.correct}/{metarScore.total} ({metarPct}%)
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Target className="w-3 h-3 text-secondary" />
            <span className="font-semibold">Go/No-Go:</span>
            <span className={goNogoPct >= 80 ? 'text-success' : goNogoPct >= 50 ? 'text-warning' : 'text-error'}>
              {goNoGoScore.correct}/{goNoGoScore.total} ({goNogoPct}%)
            </span>
          </div>
        </div>
        <div className="opacity-50 flex items-center gap-1">
          <Cloud className="w-3 h-3" />
          Wind: {flightState.windDirection}°/{flightState.windSpeed}kt
        </div>
      </div>
    </div>
  );
};
