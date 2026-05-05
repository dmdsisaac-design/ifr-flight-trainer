import React, { useState, useCallback } from 'react';
import { BookOpen, Clock, CheckCircle, ChevronRight, Award, RotateCcw, ChevronLeft } from 'lucide-react';
import type { Lesson, LessonCategory, Quiz, QuizQuestion } from '../types';

// ============================================
// Types
// ============================================

interface Props {
  onLessonComplete: (lessonId: string, quizScore?: number) => void;
}

interface LessonSection {
  title: string;
  paragraphs: string[];
  keyPoints?: string[];
}

interface LessonWithSections extends Lesson {
  sections: LessonSection[];
}

type ViewState =
  | { mode: 'browse' }
  | { mode: 'lesson'; lessonId: string; sectionIndex: number }
  | { mode: 'quiz'; lessonId: string; questionIndex: number; answers: (number | null)[]; showResult: boolean; selectedAnswer: number | null; revealed: boolean };

// ============================================
// Lesson Data
// ============================================

const LESSONS: LessonWithSections[] = [
  // ---- Lesson 1: The Six-Pack Instruments ----
  {
    id: 'lesson-six-pack',
    title: 'The Six-Pack Instruments',
    category: 'instruments',
    description: 'Master the primary flight instruments used in IFR flying — the classic six-pack layout every instrument pilot must know cold.',
    content: '',
    objectives: [
      'Identify all six primary flight instruments and their functions',
      'Understand pitot-static system instruments and failure modes',
      'Understand gyroscopic instruments and their power sources',
      'Describe effective instrument scanning techniques',
    ],
    difficulty: 'beginner',
    duration: 15,
    sections: [
      {
        title: 'Introduction to the Six-Pack',
        paragraphs: [
          'The "six-pack" refers to the six primary flight instruments arranged in two rows of three on the instrument panel. These instruments are the foundation of all instrument flying and have remained largely unchanged for decades.',
          'The top row contains: Airspeed Indicator (ASI), Attitude Indicator (AI), and Altimeter. The bottom row contains: Vertical Speed Indicator (VSI), Heading Indicator (HI), and Turn Coordinator (TC).',
          'These instruments are powered by two systems: the pitot-static system (ASI, Altimeter, VSI) and the gyroscopic system (AI, HI, TC). Understanding both systems and their failure modes is critical for safe IFR flight.',
        ],
        keyPoints: [
          'Top row: Airspeed, Attitude, Altimeter',
          'Bottom row: VSI, Heading, Turn Coordinator',
          'Pitot-static powers: ASI, Altimeter, VSI',
          'Gyroscopic instruments: AI, HI, TC',
        ],
      },
      {
        title: 'Pitot-Static Instruments',
        paragraphs: [
          'The pitot-static system uses two pressure sources: the pitot tube (which measures ram air pressure) and the static port (which measures ambient atmospheric pressure).',
          'The Airspeed Indicator (ASI) compares pitot pressure to static pressure. The difference between these pressures corresponds to airspeed. A blocked pitot tube with an open drain causes the ASI to drop to zero. A blocked pitot tube with a blocked drain causes the ASI to act like an altimeter — increasing with altitude gain.',
          'The Altimeter measures static pressure and converts it to altitude using the standard atmosphere model. It has a Kollsman window where you set the local altimeter setting (in inches of mercury). The rule to remember: "High to low, look out below." Flying from high pressure to low pressure without updating the altimeter causes you to fly lower than indicated.',
          'The Vertical Speed Indicator (VSI) measures the rate of change of static pressure. It has an inherent lag of 6–9 seconds. The instantaneous VSI (IVSI) uses accelerometers to reduce this lag. A zero reading indicates level flight.',
        ],
        keyPoints: [
          'ASI = pitot pressure minus static pressure',
          'Blocked pitot + open drain = ASI reads zero',
          'Blocked pitot + blocked drain = ASI acts like altimeter',
          '"High to low, look out below" for altimeter errors',
          'VSI has a 6–9 second lag',
        ],
      },
      {
        title: 'Gyroscopic Instruments',
        paragraphs: [
          'Gyroscopic instruments use spinning masses (gyros) that maintain rigidity in space — they resist changes to their orientation. This property allows them to measure aircraft attitude and direction.',
          'The Attitude Indicator (AI) uses a gyro spinning on a horizontal axis, typically powered by vacuum (suction). It shows pitch and bank angles directly. The miniature airplane symbol is adjusted to match the horizon line in straight-and-level flight. This is the most important instrument for unusual attitude recovery.',
          'The Heading Indicator (HI) uses a gyro spinning on a vertical axis, also typically vacuum-driven. It provides heading information without the magnetic errors present in a magnetic compass. However, it precesses (drifts) over time and must be realigned with the magnetic compass every 15 minutes during straight-and-level flight.',
          'The Turn Coordinator (TC) uses a gyro canted at about 30 degrees, powered by electricity. It shows both rate of turn and roll rate. When the miniature airplane wing aligns with the lower index mark, the aircraft is making a standard-rate turn (3° per second, 2 minutes for 360°). The ball (inclinometer) shows coordination — slip or skid.',
        ],
        keyPoints: [
          'AI: vacuum-powered, shows pitch and bank',
          'HI: vacuum-powered, must realign every 15 minutes',
          'TC: electrically powered, shows rate of turn',
          'Standard-rate turn = 3°/sec = 2 min for 360°',
          'Vacuum failure loses AI and HI; electrical failure loses TC',
        ],
      },
      {
        title: 'Instrument Scanning Techniques',
        paragraphs: [
          'Effective instrument scanning is the cornerstone of safe instrument flight. The key principle is that no single instrument provides all the information you need — you must continuously cross-check multiple instruments.',
          'The Radial Scan (also called the "selective radial scan") uses the Attitude Indicator as the hub. Your eyes scan out to a supporting instrument and then return to the AI before scanning to the next instrument. This ensures you always return to the primary reference.',
          'The Inverted-V Scan focuses on the AI at top center, then scans down to the left (ASI or TC) and back to AI, then down to the right (altimeter or VSI) and back to AI. This triangular pattern is useful for maintaining straight-and-level flight.',
          'Common scanning errors include fixation (staring at one instrument too long), omission (skipping an instrument), and emphasis (spending too much time on one instrument at the expense of others). The typical scan rate is 3–5 seconds per instrument, returning to the AI between each.',
        ],
        keyPoints: [
          'Always return to the AI between scans',
          'Radial scan: AI is the hub, scan outward and return',
          'Avoid fixation, omission, and over-emphasis',
          'Scan rate: about 3–5 seconds per instrument',
        ],
      },
    ],
    quiz: {
      passingScore: 70,
      questions: [
        {
          id: 'sp-q1',
          question: 'Which instruments are powered by the pitot-static system?',
          options: [
            'Attitude Indicator, Heading Indicator, Turn Coordinator',
            'Airspeed Indicator, Altimeter, Vertical Speed Indicator',
            'Airspeed Indicator, Attitude Indicator, Altimeter',
            'Altimeter, Heading Indicator, VSI',
          ],
          correctAnswer: 1,
          explanation: 'The pitot-static system powers the Airspeed Indicator (pitot + static), the Altimeter (static only), and the Vertical Speed Indicator (static only).',
        },
        {
          id: 'sp-q2',
          question: 'If the pitot tube is blocked and the drain hole is also blocked, what happens to the airspeed indicator?',
          options: [
            'It reads zero',
            'It reads the last known airspeed',
            'It acts like an altimeter — increases with altitude gain',
            'It fluctuates randomly',
          ],
          correctAnswer: 2,
          explanation: 'With both the pitot tube and drain blocked, the trapped ram air pressure stays constant. As altitude increases, static pressure decreases, making the differential increase — so the ASI reads higher, acting like an altimeter.',
        },
        {
          id: 'sp-q3',
          question: 'A vacuum system failure will most directly affect which instruments?',
          options: [
            'Airspeed Indicator and Altimeter',
            'Attitude Indicator and Heading Indicator',
            'Turn Coordinator and VSI',
            'All six instruments',
          ],
          correctAnswer: 1,
          explanation: 'The Attitude Indicator and Heading Indicator are both vacuum-powered gyroscopic instruments. The Turn Coordinator is electrically powered and would continue to function.',
        },
        {
          id: 'sp-q4',
          question: 'What is the typical inherent lag of a standard Vertical Speed Indicator?',
          options: [
            '1–2 seconds',
            '6–9 seconds',
            '15–20 seconds',
            '30 seconds',
          ],
          correctAnswer: 1,
          explanation: 'A standard VSI has a 6–9 second lag due to the time it takes for air to flow through the calibrated leak. Instantaneous VSIs (IVSI) use accelerometers to reduce this lag.',
        },
        {
          id: 'sp-q5',
          question: 'In the radial scan technique, which instrument serves as the central "hub"?',
          options: [
            'Altimeter',
            'Heading Indicator',
            'Attitude Indicator',
            'Airspeed Indicator',
          ],
          correctAnswer: 2,
          explanation: 'The Attitude Indicator is the hub of the radial scan. Your eyes return to the AI between each glance at a supporting instrument, ensuring you always maintain awareness of aircraft attitude.',
        },
      ],
    },
  },

  // ---- Lesson 2: VOR Navigation ----
  {
    id: 'lesson-vor-nav',
    title: 'VOR Navigation',
    category: 'navigation',
    description: 'Learn how VOR stations work and how to intercept, track, and interpret radials for en route and approach navigation.',
    content: '',
    objectives: [
      'Understand VOR principles of operation',
      'Interpret CDI, TO/FROM indicator, and OBS settings',
      'Intercept and track VOR radials',
      'Recognize station passage and the cone of confusion',
    ],
    difficulty: 'beginner',
    duration: 20,
    sections: [
      {
        title: 'VOR Principles of Operation',
        paragraphs: [
          'VOR stands for VHF Omnidirectional Range. It is a ground-based radio navigation system operating in the VHF band (108.0–117.95 MHz). VOR stations transmit 360 radials, each representing a magnetic bearing FROM the station.',
          'The VOR station transmits two signals simultaneously: a reference signal that is omnidirectional and a variable signal that rotates. The aircraft receiver compares the phase difference between these two signals to determine which radial the aircraft is on.',
          'VOR accuracy is generally ±1° with proper equipment and ±4.5° at the worst case. Standard service volumes vary: Terminal VOR (25 NM), Low Altitude (40 NM), and High Altitude (130 NM at FL450).',
        ],
        keyPoints: [
          'VOR operates in the VHF band: 108.0–117.95 MHz',
          'Radials are magnetic bearings FROM the station',
          '360 radials emanate outward from each VOR',
          'Accuracy: typically ±1°',
        ],
      },
      {
        title: 'OBS, CDI, and TO/FROM Indicator',
        paragraphs: [
          'The Omni Bearing Selector (OBS) is the knob you rotate to select a desired radial or course. When you set the OBS to 090, you are selecting the 090 radial (east FROM the station) or the reciprocal course of 270 TO the station.',
          'The Course Deviation Indicator (CDI) is the vertical needle. It shows your lateral displacement from the selected course. Full-scale deflection is 10° off course (about 200 feet per dot per nautical mile from the station). The CDI tells you which direction to fly to get back on course — if the needle is left, the course is to your left.',
          'The TO/FROM indicator shows whether the selected OBS course will take you toward or away from the station. "TO" means the course points toward the station. "FROM" means it points away. When you are abeam the station (90° to the selected course), the indicator shows "OFF" (or a striped flag).',
          'Remember: the CDI and TO/FROM indicator work independently of your heading. They only depend on your position relative to the station and the OBS setting.',
        ],
        keyPoints: [
          'OBS: select a course or radial',
          'CDI: needle deflects toward the desired course',
          'Full deflection = 10° off the selected course',
          'TO/FROM depends on position, NOT heading',
          '"OFF" flag appears when abeam the station',
        ],
      },
      {
        title: 'Station Passage and Cone of Confusion',
        paragraphs: [
          'As you fly closer to a VOR station, the CDI becomes increasingly sensitive because the radials converge. Very close to the station, the CDI may swing rapidly, and the TO/FROM indicator will flip from TO to FROM.',
          'The "cone of confusion" (or "zone of ambiguity") is the area directly above the VOR station where the signals are unreliable. In this zone, the CDI and TO/FROM may fluctuate erratically. This is normal and expected.',
          'Station passage is indicated by the first complete reversal of the TO/FROM indicator. If you were tracking inbound on a radial with a TO indication, station passage occurs when it flips to FROM. Do not chase the CDI needle in the cone of confusion — hold your heading and wait for stable indications.',
        ],
        keyPoints: [
          'CDI becomes more sensitive closer to the station',
          'Cone of confusion: unreliable signals directly over the VOR',
          'Station passage = first full TO/FROM reversal',
          'Hold heading through the cone — do not chase the needle',
        ],
      },
      {
        title: 'Intercepting and Tracking Radials',
        paragraphs: [
          'To intercept a radial, first determine your position relative to the station and the desired radial. Set the OBS to the desired radial. Turn to a heading that will produce an intercept angle (typically 30° or 45°). As the CDI centers, turn to track the radial.',
          'When tracking a radial outbound: set the OBS to the desired radial (FROM indication), and fly the heading matching the OBS setting. If wind pushes you off course, apply a wind correction angle (WCA) into the wind.',
          'When tracking inbound to a VOR: set the OBS to the reciprocal of the radial you want to fly (for a TO indication), or set the radial with a FROM indication and fly the reciprocal heading. Many pilots prefer setting the OBS so the course matches their heading (head of the needle matches the heading).',
          'A useful technique for wind correction: bracket the wind. Start with an estimated correction. If you drift back, double it. Once the CDI stays centered, note the heading — the difference between that heading and the selected course is your wind correction angle.',
        ],
        keyPoints: [
          'Intercept angle: 30° or 45° is standard',
          'Always fly toward the CDI needle',
          'Bracket the wind correction to stay on course',
          'Inbound: OBS should give a TO indication with course matching heading',
        ],
      },
    ],
    quiz: {
      passingScore: 70,
      questions: [
        {
          id: 'vor-q1',
          question: 'VOR radials are defined as magnetic bearings in which direction relative to the station?',
          options: [
            'TO the station',
            'FROM the station',
            'Relative to the aircraft heading',
            'Relative to true north',
          ],
          correctAnswer: 1,
          explanation: 'VOR radials are always defined as magnetic bearings FROM the station. The 090 radial extends east from the station.',
        },
        {
          id: 'vor-q2',
          question: 'You set the OBS to 180 and the CDI is centered with a FROM indication. Where are you relative to the station?',
          options: [
            'North of the station',
            'South of the station',
            'East of the station',
            'West of the station',
          ],
          correctAnswer: 1,
          explanation: 'A centered CDI on the 180 radial with a FROM flag means you are on the 180 radial — directly south of the station (bearing FROM the station is 180°).',
        },
        {
          id: 'vor-q3',
          question: 'What does full-scale CDI deflection represent when using a VOR?',
          options: [
            '5° off the selected course',
            '10° off the selected course',
            '1 nautical mile off course',
            '2 nautical miles off course',
          ],
          correctAnswer: 1,
          explanation: 'Full-scale CDI deflection on a VOR represents 10° off the selected course. Each dot represents 2° for a standard 5-dot display.',
        },
        {
          id: 'vor-q4',
          question: 'How is station passage identified when tracking inbound to a VOR?',
          options: [
            'The CDI needle swings to full deflection',
            'The DME reads zero',
            'The first full reversal of the TO/FROM indicator',
            'The VOR identifier stops transmitting',
          ],
          correctAnswer: 2,
          explanation: 'Station passage is defined as the first complete reversal of the TO/FROM indicator. As you pass through the cone of confusion, the indicator flips from TO to FROM.',
        },
        {
          id: 'vor-q5',
          question: 'When tracking outbound on the 270 radial, the CDI deflects to the right. Which way should you turn?',
          options: [
            'Turn left (north)',
            'Turn right (south)',
            'Hold heading — you are on course',
            'Turn 180° and re-intercept',
          ],
          correctAnswer: 1,
          explanation: 'When tracking outbound with FROM selected, fly toward the CDI needle. If the CDI is deflected right, the course is to your right. When heading 270 (west), a right turn would take you north, but "right" on the CDI while heading 270 means the 270 radial is to your right — turn right (south). Actually: the correct rule is "fly toward the needle." CDI right = course is right = turn right. On heading 270, right = turn to heading ~280 (slightly north of west). The correct answer is to turn right toward the deflection.',
        },
      ],
    },
  },

  // ---- Lesson 3: ILS Approach ----
  {
    id: 'lesson-ils-approach',
    title: 'ILS Approach',
    category: 'approaches',
    description: 'Understand the Instrument Landing System — the precision approach that guides you down to the runway in low visibility conditions.',
    content: '',
    objectives: [
      'Identify ILS components and their functions',
      'Read and interpret an ILS approach plate',
      'Fly an ILS approach including localizer and glideslope',
      'Understand DA, DH, and ILS category minimums',
    ],
    difficulty: 'intermediate',
    duration: 25,
    sections: [
      {
        title: 'ILS Components',
        paragraphs: [
          'The Instrument Landing System (ILS) is a precision approach that provides both lateral (left/right) and vertical (up/down) guidance to the runway. It is the most common precision approach in use today.',
          'The Localizer transmits on VHF frequencies (108.10–111.95 MHz, odd tenths only). It provides lateral course guidance aligned with the runway centerline. The localizer course width is typically 3–6° total (700 feet at the threshold). Full-scale CDI deflection is 2.5°, making it four times more sensitive than a VOR.',
          'The Glideslope transmits on UHF (paired with the localizer frequency). It provides a descent path, typically set at 3°. Full-scale glideslope deflection is 0.7°. The glideslope indicator shows dots or a diamond — fly toward the indicator to get on the glideslope.',
          'Marker Beacons are low-power transmitters that indicate position along the approach path. The Outer Marker (OM) is blue/purple, identified by dashes, typically 4–7 NM from the threshold. The Middle Marker (MM) is amber, identified by alternating dots and dashes, near the decision altitude. The Inner Marker (IM), if present, is white with dots, at the decision height for CAT II approaches.',
        ],
        keyPoints: [
          'Localizer: lateral guidance, 4× more sensitive than VOR',
          'Glideslope: vertical guidance, typically 3° descent path',
          'Localizer full-scale = 2.5° (VOR is 10°)',
          'Glideslope full-scale = 0.7°',
          'Outer Marker: blue, dashes, 4–7 NM out',
          'Middle Marker: amber, dots + dashes, near DA',
        ],
      },
      {
        title: 'Reading the ILS Approach Plate',
        paragraphs: [
          'An ILS approach plate contains all the information you need to fly the approach safely. The plate is divided into several sections: the plan view (overhead), the profile view (side), and the minimums section.',
          'The plan view shows the approach course, any feeder routes, the missed approach procedure, and relevant obstructions and terrain. The localizer front course heading is prominently displayed.',
          'The profile view shows the glideslope angle, the Final Approach Fix (FAF), the glideslope intercept altitude, crossing altitudes, and the Touchdown Zone Elevation (TDZE). The glide path altitude at various distances from the runway is shown as a table.',
          'The minimums section shows the Decision Altitude (DA) or Decision Height (DH) and the required visibility for each approach category. Category I ILS typically has a DA of 200 feet AGL and visibility of 1/2 statute mile (or RVR 2400).',
        ],
        keyPoints: [
          'Plan view: overhead layout, course, obstacles',
          'Profile view: altitudes, glideslope angle, FAF',
          'Minimums: DA/DH and visibility requirements',
          'Know the TDZE and calculate your DA from it',
        ],
      },
      {
        title: 'Flying the ILS',
        paragraphs: [
          'Before the approach, set the localizer frequency on your NAV radio and verify the identifier. Set the inbound course. Brief the approach plate: note the FAF altitude, DA, missed approach procedure, and key altitudes.',
          'Intercepting the localizer: ATC typically vectors you to intercept the localizer from below the glideslope at a 30° or less intercept angle. As the CDI begins to move off full deflection, start your turn to the inbound course. Because the localizer is very sensitive, use small corrections — half-standard-rate turns or less.',
          'Glideslope capture: maintain your altitude at or above the glideslope intercept altitude until the glideslope indicator begins to descend from full-up deflection. As it approaches center, begin your descent. A 3° glideslope at typical approach speeds requires about 500–700 fpm descent. A rule of thumb: groundspeed × 5 = approximate descent rate in fpm.',
          'Track the glideslope by making small pitch adjustments. If the glideslope indicator is above center, you are below the glideslope — reduce your descent rate. If below center, you are above the glideslope — increase descent rate. Never descend below the glideslope intentionally.',
        ],
        keyPoints: [
          'Verify localizer identifier before the approach',
          'Intercept from below the glideslope',
          'Use small corrections — localizer is very sensitive',
          'Descent rate rule: groundspeed × 5 ≈ fpm',
          'Fly toward the glideslope indicator',
        ],
      },
      {
        title: 'Decision Altitude and Missed Approach',
        paragraphs: [
          'The Decision Altitude (DA) is the altitude at which you must decide to land or execute a missed approach. At DA, if you cannot see the required visual references (approach lights, runway environment), you MUST go missed.',
          'Required visual references include: the approach light system, the threshold, threshold markings, threshold lights, runway end identifier lights, the visual approach slope indicator, the touchdown zone or its markings/lights, or the runway or its markings/lights.',
          'The missed approach procedure is published on the approach plate and must be followed precisely. Typically: apply full power, pitch up to arrest the descent, climb to the specified altitude, and follow the published routing (often a climbing turn to a fix or a hold).',
          'ILS categories: Category I has a DA of not less than 200 feet and visibility of not less than RVR 2400 (1/2 mile). Category II has a DH of not less than 100 feet and RVR 1200. Category III is subdivided: IIIA (DH 50 ft, RVR 700), IIIB (DH 50 ft or none, RVR 150), IIIC (no DH, no RVR — zero/zero). CAT II and III require special aircraft equipment, crew training, and airport facilities.',
        ],
        keyPoints: [
          'At DA: see the runway environment or go missed',
          'Never descend below DA without required visual references',
          'CAT I: 200 ft DA, RVR 2400',
          'CAT II: 100 ft DH, RVR 1200',
          'CAT III: as low as zero/zero with proper equipment',
        ],
      },
    ],
    quiz: {
      passingScore: 70,
      questions: [
        {
          id: 'ils-q1',
          question: 'How does localizer CDI sensitivity compare to a VOR?',
          options: [
            'Same sensitivity',
            'Twice as sensitive',
            'Four times as sensitive',
            'Ten times as sensitive',
          ],
          correctAnswer: 2,
          explanation: 'The localizer is approximately 4 times more sensitive than a VOR. Full-scale deflection on a localizer is 2.5° compared to 10° on a VOR.',
        },
        {
          id: 'ils-q2',
          question: 'What is the typical glideslope angle for an ILS approach?',
          options: [
            '2 degrees',
            '3 degrees',
            '4.5 degrees',
            '6 degrees',
          ],
          correctAnswer: 1,
          explanation: 'The standard ILS glideslope angle is 3 degrees. This provides a safe descent gradient that clears obstacles in the approach path.',
        },
        {
          id: 'ils-q3',
          question: 'At Decision Altitude on a Category I ILS, what must you do if you cannot see the required visual references?',
          options: [
            'Descend another 100 feet to look for the runway',
            'Circle to land on another runway',
            'Execute the published missed approach procedure',
            'Contact tower and request lower minimums',
          ],
          correctAnswer: 2,
          explanation: 'At DA, if the required visual references are not visible, you must immediately execute the published missed approach procedure. Descending below DA without visual references is prohibited.',
        },
        {
          id: 'ils-q4',
          question: 'The outer marker on an ILS is identified by what color and signal?',
          options: [
            'Amber light, alternating dots and dashes',
            'Blue/purple light, continuous dashes',
            'White light, continuous dots',
            'Blue/purple light, alternating dots and dashes',
          ],
          correctAnswer: 1,
          explanation: 'The Outer Marker is indicated by a blue (or purple) light and a continuous series of dashes in the audio signal. It is typically located 4–7 NM from the runway threshold.',
        },
        {
          id: 'ils-q5',
          question: 'What are the minimum DA and visibility for a Category I ILS approach?',
          options: [
            'DA 100 ft AGL, RVR 1200',
            'DA 200 ft AGL, RVR 2400 (1/2 SM)',
            'DA 300 ft AGL, 1 SM visibility',
            'DA 200 ft AGL, RVR 1800 (3/8 SM)',
          ],
          correctAnswer: 1,
          explanation: 'Category I ILS minimums are a Decision Altitude not lower than 200 feet AGL and visibility not less than RVR 2400 (approximately 1/2 statute mile).',
        },
      ],
    },
  },

  // ---- Lesson 4: Weather for IFR Pilots ----
  {
    id: 'lesson-ifr-weather',
    title: 'Weather for IFR Pilots',
    category: 'weather',
    description: 'Learn to interpret weather reports and forecasts critical for safe IFR flight planning and decision making.',
    content: '',
    objectives: [
      'Decode METARs and TAFs accurately',
      'Identify and avoid icing conditions',
      'Understand thunderstorm hazards for IFR pilots',
      'Use PIREPs, AIRMETs, and SIGMETs effectively',
    ],
    difficulty: 'intermediate',
    duration: 20,
    sections: [
      {
        title: 'METARs and TAFs',
        paragraphs: [
          'METAR (Meteorological Aerodrome Report) is an actual weather observation issued hourly or as a SPECI (special report) when conditions change significantly. Every IFR pilot must be able to decode METARs quickly.',
          'METAR format: Station ID, date/time (UTC), wind (direction/speed), visibility, weather phenomena, clouds, temperature/dewpoint, altimeter setting, and remarks. Example: KJFK 121856Z 31015G25KT 3SM -RA BKN015 OVC025 08/06 A2978 — Kennedy, 12th day at 1856Z, wind 310° at 15 gusting 25 knots, 3 statute miles visibility, light rain, broken ceiling at 1500 feet, overcast at 2500, temp 8°C/dewpoint 6°C, altimeter 29.78.',
          'TAF (Terminal Aerodrome Forecast) covers a 24 or 30-hour forecast period. TAFs use the same weather codes as METARs but include time groups: FM (from), TEMPO (temporary changes), BECMG (becoming — gradual change), and PROB (probability). Always check TAFs for your departure, en route alternates, and destination airports.',
          'Key IFR weather thresholds: ceilings below 1000 feet and visibility below 3 statute miles are IFR conditions. Below 500 and 1 mile is Low IFR (LIFR). These distinctions help you gauge the difficulty of an approach.',
        ],
        keyPoints: [
          'METAR: actual weather observation, hourly',
          'TAF: 24–30 hour forecast, same weather codes',
          'IFR: ceiling < 1000 ft, visibility < 3 SM',
          'LIFR: ceiling < 500 ft, visibility < 1 SM',
          'FM, TEMPO, BECMG, PROB: TAF time change groups',
        ],
      },
      {
        title: 'Icing Conditions',
        paragraphs: [
          'Structural icing is one of the most dangerous weather hazards for IFR pilots. Ice forms when the aircraft flies through visible moisture (clouds, rain) at temperatures between 0°C and -20°C. The most dangerous icing typically occurs between 0°C and -10°C.',
          'Types of icing: Rime ice forms in small supercooled water droplets — it is rough, milky, and opaque. Clear ice forms in large supercooled droplets or freezing rain — it is smooth, hard, and difficult to remove. Mixed ice is a combination of both. Clear ice is generally the most hazardous because it is heavier, harder to see, and harder to remove.',
          'Supercooled Large Droplets (SLD) are particularly dangerous and can overwhelm even certified de-icing equipment. Freezing rain or freezing drizzle is an indicator of SLD conditions. If you encounter freezing rain, you must change altitude or route immediately.',
          'To avoid icing: check freezing levels, review PIREPs for icing reports, avoid prolonged flight in clouds between 0°C and -15°C, and always have an escape plan. If your aircraft is not certified for flight in known icing (FIKI), you may not intentionally fly into known icing conditions.',
        ],
        keyPoints: [
          'Most dangerous icing: 0°C to -10°C in visible moisture',
          'Rime ice: small droplets, rough texture',
          'Clear ice: large droplets, smooth and dangerous',
          'Freezing rain = SLD = get out immediately',
          'No FIKI certification = no intentional known icing flight',
        ],
      },
      {
        title: 'Thunderstorm Hazards',
        paragraphs: [
          'Thunderstorms contain virtually every weather hazard known to aviation: severe turbulence, icing, hail, lightning, microbursts, wind shear, and tornadoes. All thunderstorms should be considered hazardous regardless of size.',
          'Microbursts are intense downdrafts that spread outward upon hitting the ground, causing dramatic wind shear. They can produce headwind-to-tailwind changes of 80 knots within seconds. A microburst encounter on approach is extremely dangerous and has caused numerous accidents.',
          'For IFR pilots, thunderstorms are especially dangerous because they are embedded in cloud layers and may not be visible. You cannot rely on visual avoidance. Use weather radar (onboard or ATC), lightning detection, and convective SIGMETs to identify and avoid thunderstorm areas.',
          'Rules of thumb: avoid thunderstorms by at least 20 NM laterally. Never fly under a thunderstorm (microbursts and turbulence). Never fly between two cells less than 40 NM apart. If you encounter an embedded thunderstorm, maintain aircraft attitude and altitude as best you can — do not try to turn around in a cell.',
        ],
        keyPoints: [
          'All thunderstorms are hazardous — no exceptions',
          'Embedded storms are invisible to IFR pilots',
          'Avoid cells by at least 20 NM laterally',
          'Never fly under a thunderstorm',
          'Microburst wind shear can exceed 80 knots',
        ],
      },
      {
        title: 'PIREPs, AIRMETs, and SIGMETs',
        paragraphs: [
          'Pilot Reports (PIREPs) are invaluable because they are real-time, firsthand observations from pilots in the air. They report icing, turbulence, cloud tops/bases, visibility, and winds aloft. Always request PIREPs for your route from Flight Service or ATC, and file your own reports to help other pilots.',
          'AIRMETs (Airmen Meteorological Information) warn of weather that may affect all aircraft, particularly smaller and less capable ones. AIRMET Sierra covers IFR conditions and mountain obscuration. AIRMET Tango covers moderate turbulence, sustained surface winds above 30 knots, and low-level wind shear. AIRMET Zulu covers moderate icing and freezing levels.',
          'SIGMETs (Significant Meteorological Information) warn of weather hazardous to all aircraft. They cover severe icing, severe or extreme turbulence, volcanic ash, and dust/sandstorms reducing visibility below 3 miles. Convective SIGMETs cover thunderstorm-related hazards: embedded thunderstorms, lines of thunderstorms, and thunderstorms with severe conditions.',
          'Check all of these products during preflight planning and update en route through Flight Watch (122.0) or ATC. Weather conditions can change rapidly, and what was forecast may not match reality.',
        ],
        keyPoints: [
          'PIREPs: real-time pilot observations — use and file them',
          'AIRMET Sierra: IFR, mountain obscuration',
          'AIRMET Tango: turbulence, winds, wind shear',
          'AIRMET Zulu: icing and freezing levels',
          'SIGMETs: severe hazards for ALL aircraft',
          'Convective SIGMETs: thunderstorm-related hazards',
        ],
      },
    ],
    quiz: {
      passingScore: 70,
      questions: [
        {
          id: 'wx-q1',
          question: 'In a METAR, "BKN015" means:',
          options: [
            'Broken clouds at 15,000 feet MSL',
            'Broken clouds at 1,500 feet AGL',
            'Broken clouds at 150 feet AGL',
            'Below 1,500 feet, broken conditions expected',
          ],
          correctAnswer: 1,
          explanation: 'Cloud heights in METARs are reported in hundreds of feet AGL. "BKN015" means broken clouds at 1,500 feet AGL. Broken means 5/8 to 7/8 sky coverage.',
        },
        {
          id: 'wx-q2',
          question: 'Which type of icing is typically the most hazardous?',
          options: [
            'Rime ice',
            'Clear ice',
            'Frost',
            'Mixed ice',
          ],
          correctAnswer: 1,
          explanation: 'Clear ice is generally the most hazardous. It forms from large supercooled droplets, is heavy, and conforms to the airfoil shape making it hard to detect. It is also difficult to remove with de-icing equipment.',
        },
        {
          id: 'wx-q3',
          question: 'What minimum lateral distance should you maintain from a thunderstorm cell?',
          options: [
            '5 NM',
            '10 NM',
            '20 NM',
            '30 NM',
          ],
          correctAnswer: 2,
          explanation: 'The recommended minimum lateral clearance from a thunderstorm is 20 NM. Severe turbulence, hail, and wind shear can extend well beyond the visible precipitation area.',
        },
        {
          id: 'wx-q4',
          question: 'AIRMET Zulu covers which weather hazard?',
          options: [
            'IFR conditions and mountain obscuration',
            'Moderate turbulence and strong surface winds',
            'Moderate icing and freezing levels',
            'Thunderstorms and convective activity',
          ],
          correctAnswer: 2,
          explanation: 'AIRMET Zulu covers moderate icing and provides freezing level information. Remember: Sierra = IFR/mountain, Tango = Turbulence/winds, Zulu = icing (freezing).',
        },
        {
          id: 'wx-q5',
          question: 'What does "TEMPO" in a TAF indicate?',
          options: [
            'A permanent change in conditions',
            'Temporary fluctuations expected during the time period',
            'The current observed temperature',
            'A probability of thunderstorms',
          ],
          correctAnswer: 1,
          explanation: 'TEMPO indicates temporary fluctuations from the prevailing conditions that are expected to last less than an hour at a time and occur during less than half the specified time period.',
        },
      ],
    },
  },

  // ---- Lesson 5: IFR Regulations ----
  {
    id: 'lesson-ifr-regs',
    title: 'IFR Regulations (FAR 91)',
    category: 'regulations',
    description: 'Know the essential Federal Aviation Regulations that govern IFR flight — currency, equipment, fuel, alternates, and minimum altitudes.',
    content: '',
    objectives: [
      'State IFR currency requirements under FAR 91.157',
      'List required equipment for IFR flight',
      'Calculate IFR fuel requirements',
      'Determine when an alternate airport is required',
    ],
    difficulty: 'beginner',
    duration: 15,
    sections: [
      {
        title: 'IFR Currency Requirements',
        paragraphs: [
          'Under 14 CFR 61.57(c), to act as pilot in command under IFR (or in weather conditions less than VFR minimums), you must have performed and logged the following within the preceding 6 calendar months:',
          'Six instrument approaches, holding procedures and tasks, and intercepting and tracking courses through the use of navigational electronic systems. These can be performed in actual instrument conditions, simulated instrument conditions (with a safety pilot), or in an approved flight simulator or training device.',
          'If you have not met the 6-month currency requirement, you have an additional 6 months (the "grace period") in which you can regain currency, but ONLY in simulated conditions with a safety pilot or in a simulator — not in actual IMC. If you go beyond the 12-month point without regaining currency, you must pass an Instrument Proficiency Check (IPC) with an authorized instructor.',
          'The 6-month currency "clock" is calendar-based, meaning it extends to the end of the 6th month. For example, if you completed your last approach on March 15, your currency lasts through the end of September.',
        ],
        keyPoints: [
          '6 approaches + holds + tracking in 6 calendar months',
          'Can use actual IMC, simulated, or simulator',
          '6-month grace period: simulated/simulator only',
          'After 12 months: must pass an IPC',
          'Calendar month counting — to the END of the month',
        ],
      },
      {
        title: 'Required Equipment for IFR',
        paragraphs: [
          'The required instruments and equipment for IFR flight are specified in 14 CFR 91.205. A common mnemonic is "GRABCARD" to remember the IFR-specific equipment beyond what VFR requires:',
          'G – Generator or alternator (adequate electrical system). R – Radios (navigation and communication appropriate for the route). A – Altimeter (sensitive, adjustable). B – Ball (slip-skid indicator / inclinometer). C – Clock (with hours, minutes, and seconds — either analog sweeping or digital). A – Attitude Indicator (artificial horizon). R – Rate of turn indicator (turn coordinator or turn-and-slip). D – Directional gyro (heading indicator).',
          'In addition to GRABCARD, you need the standard VFR day and night equipment (ATOMATOFLAMES and FLAPS). For IFR, you also need a DME or suitable RNAV system when flying above FL240 on airways with DME gaps greater than certain distances, and an operable transponder with Mode C in most controlled airspace.',
          'Before every IFR flight, ensure all required instruments are functioning. Inoperative instruments may require an MEL (Minimum Equipment List) deferral or the flight must be conducted under a specific set of conditions outlined in 91.213.',
        ],
        keyPoints: [
          'GRABCARD: Generator, Radios, Altimeter, Ball, Clock, Attitude, Rate of turn, DG',
          'All items in addition to VFR required equipment',
          'Mode C transponder required in most IFR environments',
          'Check MEL for inoperative equipment procedures',
        ],
      },
      {
        title: 'IFR Fuel Requirements',
        paragraphs: [
          'Under 14 CFR 91.167, no person may operate a civil aircraft in IFR conditions unless it has enough fuel to: fly to the first airport of intended landing, then fly from that airport to the alternate airport (if an alternate is required), and then fly for 45 minutes at normal cruising speed.',
          'If no alternate is required, you still need fuel to the destination plus 45 minutes reserve at normal cruise. The 45 minutes is a regulatory minimum — experienced IFR pilots typically carry significantly more fuel as a safety margin.',
          'When calculating fuel, use realistic fuel consumption figures for your aircraft, accounting for wind, altitude, routing (which may differ from direct), and potential holds or delays. ATC may issue holds, reroutes, or delays that consume additional fuel.',
          'If at any point during the flight you determine you cannot complete the flight as planned with the required reserves, you must take action: request a shortcut, divert to a closer airport, or declare a fuel emergency if necessary.',
        ],
        keyPoints: [
          'Fuel to destination + alternate (if required) + 45 minutes reserve',
          '45 minutes at normal cruising speed',
          'If no alternate required: destination + 45 min',
          'Always plan conservatively for holds and reroutes',
        ],
      },
      {
        title: 'Alternate Airport and Minimum Altitudes',
        paragraphs: [
          'Under 14 CFR 91.169, you must file an alternate airport unless the destination has weather at or above the "1-2-3 rule": from 1 hour before to 1 hour after your estimated time of arrival, the ceiling is forecast to be at least 2,000 feet above the airport elevation AND the visibility is at least 3 statute miles.',
          'When selecting an alternate, the weather at the alternate must meet minimum requirements at the ETA. For a precision approach (ILS): ceiling 600 feet and visibility 2 statute miles. For a non-precision approach: ceiling 800 feet and visibility 2 statute miles. If no instrument approach is available at the alternate, you must be able to descend from the MEA and land under basic VFR.',
          'Minimum altitudes for IFR flight: MEA (Minimum En Route Altitude) ensures obstacle clearance and navaid reception on airways. MOCA (Minimum Obstruction Clearance Altitude) ensures obstacle clearance but only guarantees navaid reception within 22 NM. MCA (Minimum Crossing Altitude) is the lowest altitude for crossing certain fixes. The Off-Route Obstruction Clearance Altitude (OROCA) provides 1,000 ft clearance in non-mountainous terrain and 2,000 ft in mountainous areas.',
          'When flying IFR, you must not operate below the published minimum altitude for the route segment unless on a published approach or departure procedure, or when cleared by ATC with appropriate radar coverage.',
        ],
        keyPoints: [
          '1-2-3 rule: 1 hr before/after ETA, 2000 ft ceiling, 3 SM visibility',
          'Alternate minimums: precision = 600/2, non-precision = 800/2',
          'MEA: obstacle clearance + navaid reception on the airway',
          'MOCA: obstacle clearance, navaid only within 22 NM',
          'Never fly below published minimum altitude in IFR',
        ],
      },
    ],
    quiz: {
      passingScore: 70,
      questions: [
        {
          id: 'reg-q1',
          question: 'How many instrument approaches must you log in the preceding 6 months to remain IFR current?',
          options: [
            '3 approaches',
            '6 approaches',
            '12 approaches',
            '6 approaches plus an IPC',
          ],
          correctAnswer: 1,
          explanation: 'FAR 61.57(c) requires six instrument approaches, plus holding procedures and intercepting/tracking courses, within the preceding 6 calendar months to maintain IFR currency.',
        },
        {
          id: 'reg-q2',
          question: 'What is the IFR fuel requirement beyond the fuel to reach the destination and alternate?',
          options: [
            '30 minutes reserve at normal cruise',
            '45 minutes reserve at normal cruise',
            '1 hour reserve at normal cruise',
            '45 minutes reserve at maximum endurance',
          ],
          correctAnswer: 1,
          explanation: 'FAR 91.167 requires fuel to fly to the destination, then to the alternate (if required), plus 45 minutes at normal cruising speed.',
        },
        {
          id: 'reg-q3',
          question: 'Under the 1-2-3 rule, an alternate is NOT required when the destination forecast shows:',
          options: [
            'Ceiling 1500 ft, visibility 3 SM',
            'Ceiling 2000 ft, visibility 2 SM',
            'Ceiling 2000 ft, visibility 3 SM, from 1 hour before to 1 hour after ETA',
            'Ceiling 3000 ft, visibility 2 SM',
          ],
          correctAnswer: 2,
          explanation: 'The 1-2-3 rule: from 1 hour before to 1 hour after ETA, the ceiling must be at least 2,000 feet above airport elevation AND visibility at least 3 statute miles. Only option C meets both criteria within the correct time window.',
        },
        {
          id: 'reg-q4',
          question: 'What is the mnemonic for IFR-required equipment beyond standard VFR?',
          options: [
            'ATOMATOFLAMES',
            'GRABCARD',
            'FLAPS',
            'CRAFT',
          ],
          correctAnswer: 1,
          explanation: 'GRABCARD: Generator/alternator, Radios (nav & comm), Altimeter (sensitive adjustable), Ball (inclinometer), Clock (hours/min/sec), Attitude indicator, Rate of turn indicator, Directional gyro.',
        },
        {
          id: 'reg-q5',
          question: 'If you let your IFR currency lapse beyond 12 months, what must you do to fly IFR again?',
          options: [
            'Fly 6 approaches with a safety pilot',
            'Complete an Instrument Proficiency Check (IPC)',
            'Retake the instrument written exam',
            'Complete a full instrument rating checkride',
          ],
          correctAnswer: 1,
          explanation: 'After 12 months of not meeting currency requirements, you must pass an Instrument Proficiency Check (IPC) administered by a CFII, designated examiner, or authorized check pilot before you can act as PIC under IFR.',
        },
      ],
    },
  },

  // ---- Lesson 6: Holding Patterns ----
  {
    id: 'lesson-holding',
    title: 'Holding Patterns',
    category: 'procedures',
    description: 'Master holding pattern entries, timing, wind corrections, and fuel planning — an essential IFR skill.',
    content: '',
    objectives: [
      'Distinguish standard from non-standard holding patterns',
      'Determine the correct holding entry (direct, parallel, teardrop)',
      'Apply proper timing and wind corrections in holds',
      'Manage EFC times and fuel planning while holding',
    ],
    difficulty: 'intermediate',
    duration: 20,
    sections: [
      {
        title: 'Standard vs Non-Standard Holds',
        paragraphs: [
          'A holding pattern is a racetrack-shaped maneuver used to keep an aircraft in a defined airspace while waiting for further clearance. ATC issues holds for traffic sequencing, weather delays, or when you need time to set up for an approach.',
          'A standard holding pattern uses right turns. The inbound leg is flown toward the holding fix on the published course. The outbound leg is flown on the reciprocal heading. All turns are to the right at standard rate (3° per second).',
          'A non-standard holding pattern uses left turns. It is only used when specifically charted or assigned by ATC. The controller will state "left turns" in the holding clearance. Everything else is the same — just mirror-imaged.',
          'A holding clearance includes: the holding fix, the direction to hold from the fix (e.g., "hold southwest"), the holding course (inbound leg), the turn direction if non-standard, the leg length or timing, and the Expect Further Clearance (EFC) time.',
        ],
        keyPoints: [
          'Standard hold: right turns',
          'Non-standard hold: left turns (must be stated)',
          'Racetrack pattern: inbound leg, turn, outbound leg, turn',
          'Clearance includes: fix, direction, course, EFC time',
        ],
      },
      {
        title: 'Holding Pattern Entries',
        paragraphs: [
          'There are three entry procedures based on your heading when you arrive at the holding fix: direct, parallel, and teardrop. The entry you use depends on your heading relative to the holding course.',
          'To determine entry, visualize the holding pattern and draw a line 70° from the inbound course on the holding side (the side with the outbound leg). This line and the inbound course divide the compass into three sectors.',
          'Direct Entry: If your heading puts you in the sector on the holding side of the inbound course (roughly within 180° of the outbound heading), simply fly to the fix, turn right (or left for non-standard) to the outbound heading, and fly the pattern. This is the most common and simplest entry.',
          'Parallel Entry: If your heading is roughly parallel to the inbound course but on the non-holding side, fly to the fix, turn to the outbound heading, fly outbound for the appropriate time, then turn back toward the holding side and intercept the inbound course.',
        ],
        keyPoints: [
          'Three entries: Direct, Parallel, Teardrop',
          '70° line from inbound course defines the sectors',
          'Direct: turn and fly the pattern',
          'Parallel: outbound, then turn back to intercept inbound',
        ],
      },
      {
        title: 'Teardrop Entry and Timing',
        paragraphs: [
          'Teardrop Entry: If your heading puts you in the sector on the non-holding side within about 70° of the inbound course, fly to the fix, turn to a heading 30° on the holding side of the reciprocal of the inbound course, fly for the appropriate time, then turn to intercept the inbound course and fly to the fix.',
          'Timing in holding patterns: Below 14,000 feet MSL, the standard inbound leg is 1 minute. At or above 14,000 feet, it is 1.5 minutes. The outbound leg timing is adjusted so the inbound leg equals the standard time.',
          'If ATC assigns a leg length in nautical miles instead of time (DME or RNAV holds), fly the specified distance for each leg. For example, "hold on the 270 radial, 10 DME fix, 5-mile legs."',
          'Timing begins outbound when you are abeam the fix or when you complete the turn to the outbound heading — whichever comes first. The abeam point can be identified by station passage (TO/FROM flip), wing-tip reference, or DME/GPS.',
        ],
        keyPoints: [
          'Teardrop: fly 30° offset outbound, then turn to intercept inbound',
          'Below 14,000: 1-minute inbound leg',
          'At/above 14,000: 1.5-minute inbound leg',
          'Start timing outbound when abeam the fix or wings level — whichever first',
        ],
      },
      {
        title: 'Wind Correction and Fuel Planning',
        paragraphs: [
          'Wind affects holding patterns significantly. On the inbound leg, you apply a wind correction angle (WCA) to maintain the desired track — just like tracking a VOR radial. On the outbound leg, you triple the correction: apply the WCA in the opposite direction and use three times the value.',
          'For example, if you need a 5° right correction on the inbound leg to compensate for a left crosswind, you would apply a 15° left correction on the outbound leg. The tripling accounts for both correcting your outbound track and pre-positioning for the inbound turn.',
          'You also adjust outbound leg timing for wind. If the inbound leg takes more than 1 minute due to a headwind, shorten the outbound leg time by the overage. If inbound takes less than 1 minute (tailwind), extend outbound by the same amount.',
          'EFC (Expect Further Clearance) time is critical for lost communications planning. If you lose communications while holding, you would depart the hold at your EFC time and continue on your filed route. Always note your EFC time and monitor fuel. If fuel becomes a concern while holding, advise ATC immediately — declare minimum fuel or a fuel emergency as appropriate.',
        ],
        keyPoints: [
          'Inbound: normal wind correction angle',
          'Outbound: triple the WCA in the opposite direction',
          'Adjust outbound timing for wind on inbound leg',
          'EFC time = when you leave the hold if comm lost',
          'Monitor fuel carefully — advise ATC if concerned',
        ],
      },
    ],
    quiz: {
      passingScore: 70,
      questions: [
        {
          id: 'hold-q1',
          question: 'A standard holding pattern uses which direction of turns?',
          options: [
            'Left turns',
            'Right turns',
            'Alternating left and right',
            'It depends on the holding fix type',
          ],
          correctAnswer: 1,
          explanation: 'A standard holding pattern always uses right turns. Non-standard holds use left turns and must be explicitly stated by ATC or charted.',
        },
        {
          id: 'hold-q2',
          question: 'Below 14,000 feet MSL, the standard inbound leg time in a hold is:',
          options: [
            '30 seconds',
            '1 minute',
            '1.5 minutes',
            '2 minutes',
          ],
          correctAnswer: 1,
          explanation: 'Below 14,000 feet MSL, the standard inbound leg time is 1 minute. At or above 14,000 feet, it increases to 1.5 minutes.',
        },
        {
          id: 'hold-q3',
          question: 'If you need a 5° wind correction on the inbound leg, what correction should you use on the outbound leg?',
          options: [
            '5° in the same direction',
            '5° in the opposite direction',
            '10° in the opposite direction',
            '15° in the opposite direction',
          ],
          correctAnswer: 3,
          explanation: 'The outbound wind correction is triple the inbound correction, applied in the opposite direction. So a 5° right correction inbound becomes a 15° left correction outbound.',
        },
        {
          id: 'hold-q4',
          question: 'You arrive at a holding fix and your heading is roughly reciprocal to the inbound course on the non-holding side. What entry should you use?',
          options: [
            'Direct entry',
            'Parallel entry',
            'Teardrop entry',
            'No specific entry — just start the pattern',
          ],
          correctAnswer: 1,
          explanation: 'When your heading is roughly parallel to the outbound course on the non-holding side, a parallel entry is appropriate. You fly to the fix, turn outbound, fly the outbound leg, then turn back to intercept the inbound course.',
        },
        {
          id: 'hold-q5',
          question: 'What is the significance of the EFC (Expect Further Clearance) time in a holding clearance?',
          options: [
            'The time you must land by',
            'The time you depart the hold if you lose communications',
            'The maximum time you can remain in the hold',
            'The time ATC will give you a new frequency',
          ],
          correctAnswer: 1,
          explanation: 'The EFC time is used for lost communications planning. If you lose radio contact while holding, you depart the holding pattern at the EFC time and continue on your filed or expected route.',
        },
      ],
    },
  },

  // ---- Lesson 7: ATC Communications ----
  {
    id: 'lesson-atc-comms',
    title: 'ATC Communications',
    category: 'communications',
    description: 'Speak the language of air traffic control — learn standard phraseology, IFR clearances, readback requirements, and emergency procedures.',
    content: '',
    objectives: [
      'Use proper phonetic alphabet and number pronunciation',
      'Copy and read back an IFR clearance using CRAFT',
      'Make proper position reports and approach clearance readbacks',
      'Handle emergency communications and transponder codes',
    ],
    difficulty: 'beginner',
    duration: 15,
    sections: [
      {
        title: 'Phonetic Alphabet and Numbers',
        paragraphs: [
          'Clear communication with ATC is essential for safe IFR flight. The ICAO phonetic alphabet eliminates confusion between similar-sounding letters. Every IFR pilot must know it cold: Alpha, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India, Juliet, Kilo, Lima, Mike, November, Oscar, Papa, Quebec, Romeo, Sierra, Tango, Uniform, Victor, Whiskey, X-ray, Yankee, Zulu.',
          'Numbers are pronounced individually for most purposes. Altitudes below 10,000 are stated as individual digits with the word "thousand" (e.g., "five thousand" for 5,000). Above 10,000, state the digits followed by "thousand" (e.g., "one-one thousand" for 11,000). Flight levels are stated as individual digits: "flight level two-five-zero" for FL250.',
          'Frequencies are stated with each digit and the word "point" for the decimal: "one-two-four-point-five" for 124.5. Headings use three digits: "heading two-seven-zero." Altimeter settings: "two-niner-niner-two" for 29.92. Note that the digit 9 is pronounced "niner" to avoid confusion with "no" or "nein."',
          'Always speak clearly and at a moderate pace. Rushing leads to garbled transmissions that require repeats, which congests the frequency and wastes time.',
        ],
        keyPoints: [
          'Know the full ICAO phonetic alphabet',
          '9 = "niner," 3 = "tree," 5 = "fife" (sometimes)',
          'Altitudes: individual digits + "thousand"',
          'Frequencies: digit by digit with "point"',
          'Speak clearly and at moderate pace',
        ],
      },
      {
        title: 'IFR Clearance Format — CRAFT',
        paragraphs: [
          'When you receive an IFR clearance, use the CRAFT mnemonic to organize the information: C – Clearance limit (usually the destination airport), R – Route (as filed or amended), A – Altitude (initial altitude and any step climbs), F – Frequency (departure control frequency), T – Transponder (squawk code).',
          'A typical IFR clearance sounds like: "Cessna 12345, cleared to Bravo Romeo Delta airport via the KORRY2 departure, then as filed. Climb and maintain five thousand, expect one-two thousand ten minutes after departure. Departure frequency one-two-four-point-seven, squawk four-two-one-three."',
          'Write down the clearance as it is given. Do not try to memorize it. Read it back in full to confirm accuracy. If any part is unclear, say "say again" for the entire clearance or "say again [specific item]." It is far better to ask for a repeat than to accept a clearance you do not understand.',
          'If the clearance is complex, you can request "clearance on request" to have them give it to you when you are ready, or ask for it in parts. Many busy airports now offer Pre-Departure Clearance (PDC) via text/datalink, which eliminates the voice readback bottleneck.',
        ],
        keyPoints: [
          'CRAFT: Clearance limit, Route, Altitude, Frequency, Transponder',
          'Write down every clearance — do not memorize',
          'Read back the full clearance for confirmation',
          'Ask "say again" if anything is unclear',
        ],
      },
      {
        title: 'Position Reports and Approach Readbacks',
        paragraphs: [
          'In non-radar environments, mandatory position reports are required. The format is: identification, position, time, altitude, type of flight plan, ETA and name of next reporting fix, and the following fix. A memory aid is the mnemonic "PTA-TEN" — Position, Time, Altitude, Type, ETA, Next fix.',
          'In radar environments, ATC usually does not require position reports unless specifically requested. However, if radar contact is lost, ATC will instruct you to resume position reports.',
          'Certain clearances require a mandatory readback: altimeter settings, altitude assignments, vectors (headings), approach clearances, runway assignments, hold short instructions, and any clearance to "hold" or "cleared for the approach." When in doubt, read it back.',
          'Approach clearances must be read back carefully. For example, ATC says: "Cessna 345, 3 miles from FIXXX, turn left heading 280, maintain 2,000 until established, cleared ILS Runway 25 Left approach." Your readback: "Left heading 280, maintain 2,000 until established, cleared ILS 25 Left, Cessna 345."',
        ],
        keyPoints: [
          'Non-radar: mandatory position reports at compulsory fixes',
          'Read back: altitudes, headings, hold shorts, approach clearances',
          'When in doubt, read it back',
          'Include your callsign at the end of every readback',
        ],
      },
      {
        title: 'Emergency Communications',
        paragraphs: [
          'Transponder emergency codes: 7700 = general emergency (mayday). 7600 = lost communications (radio failure). 7500 = hijacking. Remember: 77 = "going to heaven" (emergency), 76 = "technical tricks" (radio out), 75 = "man with a knife" (hijack).',
          'For a general emergency: squawk 7700, transmit on the current frequency (or 121.5, the guard frequency): "Mayday, mayday, mayday, [callsign], [nature of emergency], [intentions], [altitude], [fuel remaining], [souls on board]." Repeat as necessary.',
          'For communications failure (lost comms): squawk 7600. Follow the memory aid "A-V-E-F MEA": fly the route that was Assigned, Vectored, Expected, or Filed — whichever applies first. For altitude, fly the highest of: assigned, expected, or MEA/MOCA for each segment. Begin your approach at your ETA (or EFC time if holding), as close to your filed time as possible.',
          'The word "unable" is a powerful and important word in aviation. If ATC gives you a clearance that you cannot safely comply with — whether due to weather, performance limitations, or any other reason — say "unable" and state your reason. As PIC, you have the final authority and responsibility for the safe operation of the flight (14 CFR 91.3).',
        ],
        keyPoints: [
          '7700 = Emergency, 7600 = Lost comms, 7500 = Hijack',
          'Mayday on current frequency or 121.5',
          'Lost comms: A-V-E-F route, highest altitude, begin approach at ETA/EFC',
          '"Unable" = your right and responsibility as PIC',
          'PIC has final authority: 14 CFR 91.3',
        ],
      },
    ],
    quiz: {
      passingScore: 70,
      questions: [
        {
          id: 'com-q1',
          question: 'What does the CRAFT mnemonic stand for when copying an IFR clearance?',
          options: [
            'Clearance, Route, Altitude, Frequency, Transponder',
            'Ceiling, Route, Approach, Fuel, Time',
            'Clearance, Radials, Approach, Frequency, Time',
            'Course, Route, Altitude, Fix, Transponder',
          ],
          correctAnswer: 0,
          explanation: 'CRAFT stands for Clearance limit (destination), Route, Altitude (initial and expected), Frequency (departure control), and Transponder (squawk code).',
        },
        {
          id: 'com-q2',
          question: 'Squawk code 7600 indicates:',
          options: [
            'General emergency',
            'Hijacking',
            'Lost communications (radio failure)',
            'VFR flight',
          ],
          correctAnswer: 2,
          explanation: 'Transponder code 7600 indicates lost communications (radio failure). 7700 is general emergency, 7500 is hijacking, and 1200 is VFR.',
        },
        {
          id: 'com-q3',
          question: 'Which of the following ATC clearances requires a mandatory readback?',
          options: [
            'Traffic advisories',
            'Weather observations',
            'Altitude assignments and approach clearances',
            'ATIS information code',
          ],
          correctAnswer: 2,
          explanation: 'Altitude assignments, vectors, approach clearances, runway assignments, and hold short instructions all require mandatory readback. Traffic advisories and weather observations do not.',
        },
        {
          id: 'com-q4',
          question: 'During lost communications in IFR, what altitude should you fly?',
          options: [
            'The last assigned altitude only',
            'The minimum en route altitude only',
            'The highest of: assigned, expected, or MEA for each segment',
            'Descend to VFR conditions',
          ],
          correctAnswer: 2,
          explanation: 'During lost communications, fly the highest of the altitude that was assigned, expected, or the MEA/MOCA for each route segment. This ensures terrain and obstacle clearance while following the most conservative interpretation.',
        },
        {
          id: 'com-q5',
          question: 'What should you say to ATC when they issue a clearance you cannot safely comply with?',
          options: [
            '"Negative"',
            '"Unable" followed by the reason',
            '"Standby"',
            '"Disregard"',
          ],
          correctAnswer: 1,
          explanation: '"Unable" is the correct phraseology when you cannot comply with an ATC clearance. State "unable" and briefly explain why. As PIC, you have final authority for safe operation under 14 CFR 91.3.',
        },
      ],
    },
  },
];

// ============================================
// Category labels
// ============================================

const CATEGORY_LABELS: Record<LessonCategory | 'all', string> = {
  all: 'All',
  instruments: 'Instruments',
  navigation: 'Navigation',
  approaches: 'Approaches',
  weather: 'Weather',
  regulations: 'Regulations',
  procedures: 'Procedures',
  communications: 'Communications',
};

const CATEGORY_ORDER: (LessonCategory | 'all')[] = [
  'all',
  'instruments',
  'navigation',
  'approaches',
  'weather',
  'regulations',
  'procedures',
  'communications',
];

const DIFFICULTY_BADGE: Record<string, string> = {
  beginner: 'badge-success',
  intermediate: 'badge-warning',
  advanced: 'badge-error',
};

// ============================================
// Component
// ============================================

export const TrainingModules: React.FC<Props> = ({ onLessonComplete }) => {
  const [viewState, setViewState] = useState<ViewState>({ mode: 'browse' });
  const [categoryFilter, setCategoryFilter] = useState<LessonCategory | 'all'>('all');
  const [completedLessons, setCompletedLessons] = useState<Record<string, number | true>>({});

  // ---- Derived state ----
  const filteredLessons =
    categoryFilter === 'all'
      ? LESSONS
      : LESSONS.filter((l) => l.category === categoryFilter);

  const currentLesson =
    viewState.mode !== 'browse'
      ? LESSONS.find((l) => l.id === viewState.lessonId) ?? null
      : null;

  // ---- Handlers ----

  const openLesson = useCallback((lessonId: string) => {
    setViewState({ mode: 'lesson', lessonId, sectionIndex: 0 });
  }, []);

  const backToBrowse = useCallback(() => {
    setViewState({ mode: 'browse' });
  }, []);

  const startQuiz = useCallback((lessonId: string) => {
    const lesson = LESSONS.find((l) => l.id === lessonId);
    if (!lesson?.quiz) return;
    setViewState({
      mode: 'quiz',
      lessonId,
      questionIndex: 0,
      answers: new Array(lesson.quiz.questions.length).fill(null),
      showResult: false,
      selectedAnswer: null,
      revealed: false,
    });
  }, []);

  const selectQuizAnswer = useCallback((answerIndex: number) => {
    setViewState((prev) => {
      if (prev.mode !== 'quiz' || prev.revealed) return prev;
      return { ...prev, selectedAnswer: answerIndex, revealed: true };
    });
  }, []);

  const nextQuestion = useCallback(() => {
    setViewState((prev) => {
      if (prev.mode !== 'quiz') return prev;
      const newAnswers = [...prev.answers];
      newAnswers[prev.questionIndex] = prev.selectedAnswer;
      const lesson = LESSONS.find((l) => l.id === prev.lessonId);
      const totalQ = lesson?.quiz?.questions.length ?? 0;

      if (prev.questionIndex + 1 >= totalQ) {
        // Finished — compute score
        const quiz = lesson!.quiz!;
        let correct = 0;
        newAnswers.forEach((a, i) => {
          if (a === quiz.questions[i].correctAnswer) correct++;
        });
        const pct = Math.round((correct / totalQ) * 100);
        return {
          ...prev,
          answers: newAnswers,
          showResult: true,
        };
      }
      return {
        ...prev,
        answers: newAnswers,
        questionIndex: prev.questionIndex + 1,
        selectedAnswer: null,
        revealed: false,
      };
    });
  }, []);

  const finishQuiz = useCallback(
    (lessonId: string, answers: (number | null)[]) => {
      const lesson = LESSONS.find((l) => l.id === lessonId);
      if (!lesson?.quiz) return;
      let correct = 0;
      answers.forEach((a, i) => {
        if (a === lesson.quiz!.questions[i].correctAnswer) correct++;
      });
      const pct = Math.round((correct / lesson.quiz.questions.length) * 100);
      setCompletedLessons((prev) => ({ ...prev, [lessonId]: pct }));
      onLessonComplete(lessonId, pct);
      backToBrowse();
    },
    [onLessonComplete, backToBrowse],
  );

  const retakeQuiz = useCallback((lessonId: string) => {
    startQuiz(lessonId);
  }, [startQuiz]);

  // ---- Helpers ----

  const getScore = (lessonId: string, answers: (number | null)[]): { correct: number; total: number; pct: number } => {
    const lesson = LESSONS.find((l) => l.id === lessonId);
    if (!lesson?.quiz) return { correct: 0, total: 0, pct: 0 };
    let correct = 0;
    answers.forEach((a, i) => {
      if (a === lesson.quiz!.questions[i].correctAnswer) correct++;
    });
    const total = lesson.quiz.questions.length;
    return { correct, total, pct: Math.round((correct / total) * 100) };
  };

  // ============================================
  // Render: Lesson Browser
  // ============================================

  const renderBrowser = () => (
    <div className="flex flex-col h-full">
      {/* Category Tabs */}
      <div className="tabs tabs-boxed gap-1 p-2 flex-wrap">
        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            className={`tab tab-sm ${categoryFilter === cat ? 'tab-active' : ''}`}
            onClick={() => setCategoryFilter(cat)}
          >
            {CATEGORY_LABELS[cat]}
          </button>
        ))}
      </div>

      {/* Lesson Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLessons.map((lesson) => {
            const completed = completedLessons[lesson.id];
            const isCompleted = completed !== undefined;
            return (
              <div
                key={lesson.id}
                className="card card-compact bg-base-200 shadow-md hover:shadow-lg cursor-pointer transition-shadow"
                onClick={() => openLesson(lesson.id)}
              >
                <div className="card-body">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="card-title text-base">
                      {isCompleted && (
                        <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                      )}
                      {lesson.title}
                    </h3>
                    <span className={`badge ${DIFFICULTY_BADGE[lesson.difficulty]} badge-sm capitalize flex-shrink-0`}>
                      {lesson.difficulty}
                    </span>
                  </div>

                  <p className="text-sm opacity-70 line-clamp-2">{lesson.description}</p>

                  <div className="flex items-center justify-between mt-2">
                    <span className="flex items-center gap-1 text-xs opacity-60">
                      <Clock className="w-3.5 h-3.5" />
                      ~{lesson.duration} min
                    </span>
                    <span className="badge badge-outline badge-sm capitalize">
                      {CATEGORY_LABELS[lesson.category]}
                    </span>
                  </div>

                  {isCompleted && typeof completed === 'number' && (
                    <div className="mt-1">
                      <div className="flex items-center justify-between text-xs opacity-70">
                        <span>Quiz Score</span>
                        <span>{completed}%</span>
                      </div>
                      <progress
                        className={`progress ${completed >= 70 ? 'progress-success' : 'progress-warning'} w-full`}
                        value={completed}
                        max={100}
                      />
                    </div>
                  )}

                  <div className="card-actions justify-end mt-1">
                    <button className="btn btn-primary btn-xs gap-1">
                      <BookOpen className="w-3.5 h-3.5" />
                      Start Lesson
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {filteredLessons.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 opacity-50">
            <BookOpen className="w-12 h-12 mb-3" />
            <p>No lessons in this category yet.</p>
          </div>
        )}
      </div>
    </div>
  );

  // ============================================
  // Render: Lesson View
  // ============================================

  const renderLessonView = () => {
    if (viewState.mode !== 'lesson' || !currentLesson) return null;
    const lesson = currentLesson as LessonWithSections;
    const { sectionIndex } = viewState;
    const section = lesson.sections[sectionIndex];
    const totalSections = lesson.sections.length;
    const isLast = sectionIndex === totalSections - 1;
    const isFirst = sectionIndex === 0;

    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="px-4 py-3 border-b border-base-300 flex items-center gap-3">
          <button className="btn btn-ghost btn-sm gap-1" onClick={backToBrowse}>
            <ChevronLeft className="w-4 h-4" />
            Lessons
          </button>
          <div className="divider divider-horizontal mx-0" />
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-lg truncate">{lesson.title}</h2>
            <div className="flex items-center gap-2 text-xs opacity-60">
              <span className={`badge ${DIFFICULTY_BADGE[lesson.difficulty]} badge-xs capitalize`}>
                {lesson.difficulty}
              </span>
              <span>Section {sectionIndex + 1} of {totalSections}</span>
            </div>
          </div>
        </div>

        {/* Progress */}
        <progress
          className="progress progress-primary w-full"
          value={sectionIndex + 1}
          max={totalSections}
        />

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-3xl mx-auto">
            {/* Objectives (on first section) */}
            {isFirst && (
              <div className="alert mb-6">
                <div>
                  <h3 className="font-bold mb-2 flex items-center gap-2">
                    <Award className="w-4 h-4" />
                    Learning Objectives
                  </h3>
                  <ul className="space-y-1">
                    {lesson.objectives.map((obj, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm">
                        <input type="checkbox" className="checkbox checkbox-xs checkbox-primary mt-0.5" readOnly />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {/* Section Title */}
            <h3 className="text-xl font-bold mb-4">{section.title}</h3>

            {/* Paragraphs */}
            {section.paragraphs.map((p, i) => (
              <p key={i} className="mb-4 leading-relaxed">
                {p}
              </p>
            ))}

            {/* Key Points */}
            {section.keyPoints && section.keyPoints.length > 0 && (
              <div className="alert alert-info mt-4">
                <div>
                  <h4 className="font-bold mb-2">Key Points</h4>
                  <ul className="list-disc list-inside space-y-1">
                    {section.keyPoints.map((kp, i) => (
                      <li key={i} className="text-sm">{kp}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="px-4 py-3 border-t border-base-300 flex items-center justify-between gap-2">
          <button
            className="btn btn-outline btn-sm gap-1"
            disabled={isFirst}
            onClick={() =>
              setViewState((prev) =>
                prev.mode === 'lesson' ? { ...prev, sectionIndex: prev.sectionIndex - 1 } : prev,
              )
            }
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <div className="flex gap-2">
            {isLast && lesson.quiz && (
              <button
                className="btn btn-primary btn-sm gap-1"
                onClick={() => startQuiz(lesson.id)}
              >
                <Award className="w-4 h-4" />
                Take Quiz
              </button>
            )}
            {isLast && !lesson.quiz && (
              <button
                className="btn btn-success btn-sm gap-1"
                onClick={() => {
                  setCompletedLessons((prev) => ({ ...prev, [lesson.id]: true as true }));
                  onLessonComplete(lesson.id);
                  backToBrowse();
                }}
              >
                <CheckCircle className="w-4 h-4" />
                Complete Lesson
              </button>
            )}
            {!isLast && (
              <button
                className="btn btn-primary btn-sm gap-1"
                onClick={() =>
                  setViewState((prev) =>
                    prev.mode === 'lesson' ? { ...prev, sectionIndex: prev.sectionIndex + 1 } : prev,
                  )
                }
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  // ============================================
  // Render: Quiz Engine
  // ============================================

  const renderQuiz = () => {
    if (viewState.mode !== 'quiz' || !currentLesson) return null;
    const lesson = currentLesson as LessonWithSections;
    const quiz = lesson.quiz!;
    const { questionIndex, answers, showResult, selectedAnswer, revealed } = viewState;
    const totalQ = quiz.questions.length;

    // ---- Results Screen ----
    if (showResult) {
      const { correct, total, pct } = getScore(lesson.id, answers);
      const passed = pct >= quiz.passingScore;

      return (
        <div className="flex flex-col h-full">
          <div className="px-4 py-3 border-b border-base-300">
            <h2 className="font-bold text-lg">Quiz Results — {lesson.title}</h2>
          </div>

          <div className="flex-1 overflow-y-auto p-4 md:p-6">
            <div className="max-w-lg mx-auto flex flex-col items-center">
              {/* Score Circle */}
              <div className="radial-progress text-primary text-3xl font-bold mb-4" style={{ '--value': pct, '--size': '8rem' } as React.CSSProperties} role="progressbar">
                {pct}%
              </div>

              <p className="text-lg font-semibold mb-2">
                {correct} out of {total} correct
              </p>

              {/* Pass / Fail alert */}
              {passed ? (
                <div className="alert alert-success w-full mb-6">
                  <CheckCircle className="w-5 h-5" />
                  <span>
                    <strong>Congratulations!</strong> You passed with {pct}% (passing: {quiz.passingScore}%).
                  </span>
                </div>
              ) : (
                <div className="alert alert-warning w-full mb-6">
                  <RotateCcw className="w-5 h-5" />
                  <span>
                    <strong>Not quite.</strong> You scored {pct}% but need {quiz.passingScore}% to pass. Review the lesson and try again!
                  </span>
                </div>
              )}

              {/* Question Review */}
              <div className="w-full space-y-3 mb-6">
                <h4 className="font-bold">Review Answers</h4>
                {quiz.questions.map((q, i) => {
                  const userAns = answers[i];
                  const isCorrect = userAns === q.correctAnswer;
                  return (
                    <div
                      key={q.id}
                      className={`card card-compact ${isCorrect ? 'bg-success/10 border border-success' : 'bg-error/10 border border-error'}`}
                    >
                      <div className="card-body">
                        <p className="font-semibold text-sm">
                          {i + 1}. {q.question}
                        </p>
                        <p className="text-xs">
                          Your answer:{' '}
                          <span className={isCorrect ? 'text-success font-bold' : 'text-error font-bold'}>
                            {userAns !== null ? q.options[userAns] : 'No answer'}
                          </span>
                        </p>
                        {!isCorrect && (
                          <p className="text-xs">
                            Correct answer:{' '}
                            <span className="text-success font-bold">{q.options[q.correctAnswer]}</span>
                          </p>
                        )}
                        <p className="text-xs opacity-70 italic">{q.explanation}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 flex-wrap justify-center">
                <button className="btn btn-outline btn-sm gap-1" onClick={() => retakeQuiz(lesson.id)}>
                  <RotateCcw className="w-4 h-4" />
                  Retake Quiz
                </button>
                <button
                  className="btn btn-primary btn-sm gap-1"
                  onClick={() => finishQuiz(lesson.id, answers)}
                >
                  <CheckCircle className="w-4 h-4" />
                  {passed ? 'Save Score & Continue' : 'Back to Lessons'}
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // ---- Question Screen ----
    const question = quiz.questions[questionIndex];

    return (
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className="px-4 py-3 border-b border-base-300 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-lg">{lesson.title} — Quiz</h2>
            <p className="text-sm opacity-60">
              Question {questionIndex + 1} of {totalQ}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={backToBrowse}>
            Exit Quiz
          </button>
        </div>

        {/* Progress */}
        <progress className="progress progress-primary w-full" value={questionIndex + 1} max={totalQ} />

        {/* Question */}
        <div className="flex-1 overflow-y-auto p-4 md:p-6">
          <div className="max-w-2xl mx-auto">
            <p className="text-lg font-semibold mb-6">{question.question}</p>

            <div className="space-y-3">
              {question.options.map((opt, i) => {
                let borderClass = 'border-base-300';
                let bgClass = 'bg-base-200';

                if (revealed) {
                  if (i === question.correctAnswer) {
                    borderClass = 'border-success';
                    bgClass = 'bg-success/10';
                  } else if (i === selectedAnswer && i !== question.correctAnswer) {
                    borderClass = 'border-error';
                    bgClass = 'bg-error/10';
                  }
                } else if (i === selectedAnswer) {
                  borderClass = 'border-primary';
                  bgClass = 'bg-primary/10';
                }

                return (
                  <div
                    key={i}
                    className={`card card-compact border-2 ${borderClass} ${bgClass} cursor-pointer transition-all ${
                      !revealed ? 'hover:border-primary' : ''
                    }`}
                    onClick={() => !revealed && selectQuizAnswer(i)}
                  >
                    <div className="card-body flex-row items-center gap-3">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full border border-base-content/20 text-sm font-bold flex-shrink-0">
                        {String.fromCharCode(65 + i)}
                      </div>
                      <span className="flex-1">{opt}</span>
                      {revealed && i === question.correctAnswer && (
                        <CheckCircle className="w-5 h-5 text-success flex-shrink-0" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Explanation after reveal */}
            {revealed && (
              <div className="alert mt-6">
                <div>
                  <h4 className="font-bold text-sm">Explanation</h4>
                  <p className="text-sm">{question.explanation}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Next button */}
        {revealed && (
          <div className="px-4 py-3 border-t border-base-300 flex justify-end">
            <button className="btn btn-primary btn-sm gap-1" onClick={nextQuestion}>
              {questionIndex + 1 >= totalQ ? 'See Results' : 'Next Question'}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    );
  };

  // ============================================
  // Main Render
  // ============================================

  return (
    <div className="flex flex-col h-full">
      {viewState.mode === 'browse' && renderBrowser()}
      {viewState.mode === 'lesson' && renderLessonView()}
      {viewState.mode === 'quiz' && renderQuiz()}
    </div>
  );
};

export default TrainingModules;
