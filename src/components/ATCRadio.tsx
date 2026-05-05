import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { ATCMessage, ATCScenario, ATCMessageTemplate, FlightState } from '../types';

// ============================================
// ATC Radio Communication Simulator
// ============================================

interface Props {
  flightState: FlightState;
}

// ---------- Scenario Data ----------

const SCENARIOS: ATCScenario[] = [
  // SCENARIO 1: IFR Clearance
  {
    id: 'ifr-clearance',
    name: 'IFR Clearance Delivery',
    description: 'Request and receive your IFR clearance from Clearance Delivery. Practice the CRAFT format readback: Clearance limit, Route, Altitude, Frequency, Transponder.',
    facility: 'SoCal Clearance',
    frequency: '121.400',
    messages: [
      {
        from: 'PILOT',
        message: '',
        delay: 0,
        responseOptions: [
          'SoCal Clearance, Cessna One Two Three Four Five, at Atlantic Aviation, IFR to San Francisco, with information Bravo.',
          'Clearance, Cessna 12345, ready to copy IFR.',
          'SoCal Clearance, Cessna 12345, VFR to San Francisco.',
          'Hello Clearance, I need my IFR plan please.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, SoCal Clearance, cleared to San Francisco International airport via the Seal Beach Seven departure, then as filed. Maintain three thousand, expect one zero thousand one zero minutes after departure. Departure frequency one two four point five. Squawk four two five one.',
        delay: 2500,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Cleared to San Francisco via Seal Beach Seven departure then as filed, maintain three thousand, expect one zero thousand one zero minutes after departure, departure one two four point five, squawk four two five one, Cessna One Two Three Four Five.',
          'Cleared to San Francisco, Seal Beach Seven, three thousand then ten thousand, four two five one, Cessna 12345.',
          'Roger, cleared as filed, Cessna 12345.',
          'Cleared to San Francisco via Seal Beach Seven departure then as filed, maintain ten thousand, departure one two four point five, squawk four two five one, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, readback correct. Report ready to taxi.',
        delay: 2000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Wilco, Cessna One Two Three Four Five.',
          'Roger.',
          'Ready to taxi now, Cessna 12345.',
          'Cessna 12345, we are ready.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, contact ground on one two one point six five when ready to taxi.',
        delay: 2000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Ground on one two one point six five, Cessna One Two Three Four Five.',
          'Switching to ground, bye.',
          'One two one point six five, roger.',
          'Cessna 12345, contact ground.',
        ],
        correctResponse: 0,
      },
    ],
  },

  // SCENARIO 2: IFR Departure
  {
    id: 'ifr-departure',
    name: 'IFR Departure (Ground & Tower)',
    description: 'Taxi to the runway, receive takeoff clearance, and contact departure control. Practice taxi instructions and initial departure communications.',
    facility: 'LAX Ground',
    frequency: '121.650',
    messages: [
      {
        from: 'PILOT',
        message: '',
        delay: 0,
        responseOptions: [
          'Los Angeles Ground, Cessna One Two Three Four Five, Atlantic Aviation, ready to taxi, IFR to San Francisco.',
          'Ground, Cessna 12345, taxi please.',
          'LAX Ground, Cessna 12345, VFR departure to the north.',
          'Ground, we are at Atlantic Aviation, taxi to the runway.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, Los Angeles Ground, taxi to runway two five left via Alpha, Alpha Seven.',
        delay: 2500,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Taxi runway two five left via Alpha, Alpha Seven, Cessna One Two Three Four Five.',
          'Taxi two five left, Cessna 12345.',
          'Roger, taxiing to two five right, Cessna 12345.',
          'Alpha, Alpha Seven to two five left.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, hold short runway two five left, contact tower on one three three point niner when number one.',
        delay: 8000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Hold short two five left, tower on one three three point niner, Cessna One Two Three Four Five.',
          'Roger, switching to tower.',
          'Holding short two five left, Cessna 12345.',
          'Contact tower, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 3000,
        responseOptions: [
          'Los Angeles Tower, Cessna One Two Three Four Five, holding short runway two five left, ready for departure.',
          'Tower, Cessna 12345, ready to go.',
          'Tower, we are number one at two five left.',
          'Los Angeles Tower, Cessna 12345 ready.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, Los Angeles Tower, fly heading two five zero, runway two five left, cleared for takeoff.',
        delay: 2500,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Fly heading two five zero, runway two five left, cleared for takeoff, Cessna One Two Three Four Five.',
          'Cleared for takeoff two five left, Cessna 12345.',
          'Roger, taking off, Cessna 12345.',
          'Heading two five zero, taking the runway, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, contact SoCal Departure on one two four point five. Good day.',
        delay: 6000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Departure on one two four point five, Cessna One Two Three Four Five. Good day.',
          'Switching to departure, bye.',
          'Roger, one two four five, Cessna 12345.',
          'SoCal Departure, Cessna 12345, good day.',
        ],
        correctResponse: 0,
      },
    ],
  },

  // SCENARIO 3: Enroute with Center
  {
    id: 'enroute-center',
    name: 'Enroute with Center',
    description: 'Check in with Los Angeles Center, request an altitude change, receive a traffic advisory, and get handed off to the next sector.',
    facility: 'Los Angeles Center',
    frequency: '132.450',
    messages: [
      {
        from: 'PILOT',
        message: '',
        delay: 0,
        responseOptions: [
          'Los Angeles Center, Cessna One Two Three Four Five, level one zero thousand.',
          'Center, Cessna 12345, checking in.',
          'Los Angeles Center, Cessna 12345, with you at ten.',
          'LA Center, Cessna One Two Three Four Five, climbing through eight thousand for ten thousand.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, Los Angeles Center, radar contact. Altimeter two niner niner two.',
        delay: 2500,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Two niner niner two, Cessna One Two Three Four Five.',
          'Roger, radar contact.',
          'Altimeter set, Cessna 12345.',
          'Copy, thanks.',
        ],
        correctResponse: 0,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 5000,
        responseOptions: [
          'Los Angeles Center, Cessna One Two Three Four Five, request flight level one two thousand.',
          'Center, Cessna 12345, we would like higher.',
          'LA Center, can we get twelve thousand? Cessna 12345.',
          'Center, Cessna 12345, requesting one two thousand.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, climb and maintain one two thousand.',
        delay: 2000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Climb and maintain one two thousand, Cessna One Two Three Four Five.',
          'Up to twelve, Cessna 12345.',
          'Roger, one two thousand.',
          'Leaving ten for twelve thousand, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, traffic twelve o\'clock, one zero miles, opposite direction, Boeing seven three seven, flight level one four thousand.',
        delay: 6000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Looking for traffic, Cessna One Two Three Four Five.',
          'Traffic in sight, Cessna 12345.',
          'No contact, Cessna 12345.',
          'Roger, we see him.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, contact Oakland Center on one three four point one five. Good day.',
        delay: 8000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Oakland Center on one three four point one five, Cessna One Two Three Four Five. Good day.',
          'Switching to Oakland, Cessna 12345.',
          'One three four fifteen, Cessna 12345, good day.',
          'Contact Oakland, roger.',
        ],
        correctResponse: 0,
      },
    ],
  },

  // SCENARIO 4: Approach Clearance
  {
    id: 'approach-clearance',
    name: 'ILS Approach Clearance',
    description: 'Contact approach control, receive vectors to the ILS runway 25L approach, and get cleared for the approach with missed approach instructions.',
    facility: 'SoCal Approach',
    frequency: '124.500',
    messages: [
      {
        from: 'PILOT',
        message: '',
        delay: 0,
        responseOptions: [
          'SoCal Approach, Cessna One Two Three Four Five, level four thousand, information Bravo, request ILS runway two five left.',
          'Approach, Cessna 12345, inbound for landing.',
          'SoCal Approach, Cessna 12345, we would like the ILS.',
          'Approach, Cessna One Two Three Four Five, four thousand, ATIS Bravo.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, SoCal Approach, expect ILS runway two five left approach. Fly heading two two zero, vectors to the final approach course.',
        delay: 2500,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Expect ILS two five left, heading two two zero, Cessna One Two Three Four Five.',
          'ILS two five left, Cessna 12345.',
          'Heading two two zero, Cessna 12345.',
          'Roger, vectors for the ILS.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, descend and maintain two thousand five hundred.',
        delay: 5000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Descend and maintain two thousand five hundred, Cessna One Two Three Four Five.',
          'Down to twenty-five hundred, Cessna 12345.',
          'Leaving four thousand for two thousand five hundred.',
          'Roger, two thousand five hundred.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, turn left heading one niner zero, intercept the localizer.',
        delay: 6000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Left heading one niner zero, intercept the localizer, Cessna One Two Three Four Five.',
          'One niner zero to intercept, Cessna 12345.',
          'Turning left, Cessna 12345.',
          'Roger, heading one nine zero.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, eight miles from LIMBO, maintain two thousand five hundred until established on the localizer, cleared ILS runway two five left approach. Missed approach: climb to two thousand, then climbing right turn to three thousand direct BAYST. Contact tower on one three three point niner at LIMBO.',
        delay: 5000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1500,
        responseOptions: [
          'Maintain two thousand five hundred until established, cleared ILS runway two five left, missed approach climb two thousand then climbing right turn three thousand direct BAYST, tower at LIMBO on one three three point niner, Cessna One Two Three Four Five.',
          'Cleared ILS two five left, Cessna 12345.',
          'Cleared ILS two five left, tower on one three three point niner, Cessna 12345.',
          'Roger, cleared for the approach, Cessna One Two Three Four Five.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, readback correct. Contact tower one three three point niner at LIMBO. Good day.',
        delay: 2500,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Tower at LIMBO on one three three point niner, Cessna One Two Three Four Five. Good day.',
          'Roger, switching tower. Bye.',
          'One three three niner, good day.',
          'Contact tower, Cessna 12345.',
        ],
        correctResponse: 0,
      },
    ],
  },

  // SCENARIO 5: Missed Approach
  {
    id: 'missed-approach',
    name: 'Missed Approach',
    description: 'Execute a missed approach after reaching decision altitude with no runway in sight. Communicate with tower and approach for re-sequencing.',
    facility: 'LAX Tower',
    frequency: '133.900',
    messages: [
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, Los Angeles Tower, runway two five left, cleared to land. Wind two four zero at eight.',
        delay: 1500,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Cleared to land runway two five left, Cessna One Two Three Four Five.',
          'Roger, landing two five left.',
          'Cleared to land, Cessna 12345.',
          'Two five left, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 8000,
        responseOptions: [
          'Cessna One Two Three Four Five is going missed approach.',
          'Tower, Cessna 12345, missed approach.',
          'Going around, Cessna 12345.',
          'Unable to land, Cessna One Two Three Four Five, going missed.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, roger, fly runway heading, climb and maintain two thousand.',
        delay: 2000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Runway heading, climb and maintain two thousand, Cessna One Two Three Four Five.',
          'Climbing to two thousand, Cessna 12345.',
          'Roger, runway heading.',
          'Runway heading, two thousand, going missed.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, contact SoCal Approach on one two four point five.',
        delay: 4000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Approach on one two four point five, Cessna One Two Three Four Five.',
          'Switching approach, Cessna 12345.',
          'One two four five, Cessna 12345.',
          'Roger, approach.',
        ],
        correctResponse: 0,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 3000,
        responseOptions: [
          'SoCal Approach, Cessna One Two Three Four Five, missed approach, climbing through one thousand five hundred for two thousand.',
          'Approach, Cessna 12345, missed approach off two five left.',
          'SoCal Approach, Cessna 12345, going missed.',
          'Approach, Cessna One Two Three Four Five, we missed.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, SoCal Approach, roger. Climb and maintain three thousand. Turn right heading three six zero. Expect vectors for another ILS runway two five left approach.',
        delay: 3000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Climb and maintain three thousand, right turn heading three six zero, expect vectors ILS two five left, Cessna One Two Three Four Five.',
          'Three thousand, heading three six zero, Cessna 12345.',
          'Right to three sixty, up to three thousand, Cessna 12345.',
          'Roger, three thousand, vectors for another approach.',
        ],
        correctResponse: 0,
      },
    ],
  },

  // SCENARIO 6: Emergency
  {
    id: 'emergency',
    name: 'Emergency Declaration',
    description: 'Practice declaring an emergency due to engine problems. Communicate fuel state, souls on board, and receive priority handling vectors to the nearest airport.',
    facility: 'SoCal Approach',
    frequency: '124.500',
    messages: [
      {
        from: 'PILOT',
        message: '',
        delay: 0,
        responseOptions: [
          'Mayday, mayday, mayday, SoCal Approach, Cessna One Two Three Four Five, engine rough running, request immediate vectors to nearest airport.',
          'SoCal Approach, Cessna 12345, we have an emergency.',
          'Pan-pan, pan-pan, Cessna 12345, engine trouble.',
          'SoCal, Cessna 12345, declaring emergency, engine failure.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, SoCal Approach, roger your mayday. Say souls on board and fuel remaining.',
        delay: 2000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Two souls on board, three hours fuel remaining, Cessna One Two Three Four Five.',
          'Two people and three hours of gas.',
          'Cessna 12345, two POB, three hours fuel.',
          'Two and three hours, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, roger, two souls, three hours fuel. Squawk seven seven zero zero. Turn left heading one eight zero. Hawthorne airport, one two o\'clock, six miles. Say your intentions.',
        delay: 2500,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Squawk seven seven zero zero, left heading one eight zero, request vectors to Hawthorne, Cessna One Two Three Four Five.',
          'Seven seven zero zero, heading one eight zero, Cessna 12345.',
          'Squawking emergency, heading south, we want Hawthorne.',
          'Roger, seven seven hundred, left turn, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, Hawthorne altimeter two niner niner two, runway two five, wind two four zero at eight. Descend and maintain two thousand. Are you able to make a normal landing?',
        delay: 4000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Altimeter two niner niner two, descend and maintain two thousand, affirmative, able normal landing, Cessna One Two Three Four Five.',
          'Two niner niner two, two thousand, yes we can land normal.',
          'Descending to two thousand, we can make it, Cessna 12345.',
          'Affirmative normal landing, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, fly heading two two zero, vectors for straight-in runway two five Hawthorne. Emergency equipment standing by.',
        delay: 4000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Heading two two zero, vectors straight-in runway two five Hawthorne, Cessna One Two Three Four Five.',
          'Two two zero, runway two five, Cessna 12345.',
          'Roger, heading to Hawthorne.',
          'Copy the vectors, Cessna 12345.',
        ],
        correctResponse: 0,
      },
      {
        from: 'ATC',
        message: 'Cessna One Two Three Four Five, three miles from Hawthorne, runway two five, cleared to land. Say any assistance required on the ground.',
        delay: 6000,
      },
      {
        from: 'PILOT',
        message: '',
        delay: 1000,
        responseOptions: [
          'Cleared to land runway two five Hawthorne, no additional assistance required, Cessna One Two Three Four Five.',
          'Cleared to land, we are fine, Cessna 12345.',
          'Landing two five, Cessna 12345.',
          'Roger, cleared to land, no help needed.',
        ],
        correctResponse: 0,
      },
    ],
  },
];

// ---------- Helper Functions ----------

function formatElapsedTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function generateId(): string {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// ---------- Component ----------

export const ATCRadio: React.FC<Props> = ({ flightState }) => {
  // State
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>(SCENARIOS[0].id);
  const [isRunning, setIsRunning] = useState(false);
  const [messages, setMessages] = useState<ATCMessage[]>([]);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [waitingForResponse, setWaitingForResponse] = useState(false);
  const [currentOptions, setCurrentOptions] = useState<string[]>([]);
  const [correctOptionIndex, setCorrectOptionIndex] = useState<number>(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string } | null>(null);
  const [micKeyed, setMicKeyed] = useState(false);
  const [isTransmitting, setIsTransmitting] = useState(false);

  // Scoring
  const [correct, setCorrect] = useState(0);
  const [incorrect, setIncorrect] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [totalIncorrect, setTotalIncorrect] = useState(0);

  // Timing
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Volume (decorative)
  const [volume, setVolume] = useState(75);

  // Refs
  const messageLogRef = useRef<HTMLDivElement>(null);
  const stepTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeScenario = SCENARIOS.find((s) => s.id === selectedScenarioId) ?? SCENARIOS[0];

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (messageLogRef.current) {
      messageLogRef.current.scrollTop = messageLogRef.current.scrollHeight;
    }
  }, [messages, feedback]);

  // Elapsed time timer
  useEffect(() => {
    if (isRunning) {
      timerRef.current = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isRunning]);

  // Process the current step
  const processStep = useCallback(
    (stepIdx: number, scenario: ATCScenario) => {
      if (stepIdx >= scenario.messages.length) {
        // Scenario complete
        setIsRunning(false);
        setWaitingForResponse(false);
        return;
      }

      const step = scenario.messages[stepIdx];

      if (step.from === 'ATC') {
        // ATC message: show after delay
        stepTimerRef.current = setTimeout(() => {
          const atcMsg: ATCMessage = {
            id: generateId(),
            from: 'ATC',
            frequency: scenario.frequency,
            facility: scenario.facility,
            message: step.message,
            timestamp: elapsedSeconds,
          };
          setMessages((prev) => [...prev, atcMsg]);
          setCurrentStepIndex(stepIdx + 1);
        }, step.delay);
      } else {
        // PILOT message: wait for user
        stepTimerRef.current = setTimeout(() => {
          setWaitingForResponse(true);
          setCurrentOptions(step.responseOptions ?? []);
          setCorrectOptionIndex(step.correctResponse ?? 0);
          setSelectedOption(null);
          setFeedback(null);
          setMicKeyed(false);
        }, step.delay);
      }
    },
    [elapsedSeconds]
  );

  // Advance steps
  useEffect(() => {
    if (isRunning && !waitingForResponse) {
      processStep(currentStepIndex, activeScenario);
    }
    return () => {
      if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    };
  }, [currentStepIndex, isRunning, waitingForResponse, activeScenario, processStep]);

  // Handle user selecting a response
  const handleSelectResponse = (index: number) => {
    if (selectedOption !== null) return; // prevent double-click
    setSelectedOption(index);
    setIsTransmitting(true);

    const isCorrectResponse = index === correctOptionIndex;
    const chosenText = currentOptions[index];
    const correctText = currentOptions[correctOptionIndex];

    // Add pilot message
    const pilotMsg: ATCMessage = {
      id: generateId(),
      from: 'PILOT',
      frequency: activeScenario.frequency,
      facility: activeScenario.facility,
      message: chosenText,
      timestamp: elapsedSeconds,
      isCorrect: isCorrectResponse,
      expectedResponse: correctText,
    };
    setMessages((prev) => [...prev, pilotMsg]);

    if (isCorrectResponse) {
      setCorrect((prev) => prev + 1);
      setTotalCorrect((prev) => prev + 1);
      setFeedback({ correct: true, message: 'Good readback!' });
    } else {
      setIncorrect((prev) => prev + 1);
      setTotalIncorrect((prev) => prev + 1);
      setFeedback({
        correct: false,
        message: `Expected: "${correctText}"`,
      });
    }

    // After a brief pause, advance
    setTimeout(() => {
      setIsTransmitting(false);
      setWaitingForResponse(false);
      setCurrentStepIndex((prev) => prev + 1);
      setFeedback(null);
      setMicKeyed(false);
    }, 2500);
  };

  // Start scenario
  const handleStart = () => {
    setMessages([]);
    setCurrentStepIndex(0);
    setWaitingForResponse(false);
    setCorrect(0);
    setIncorrect(0);
    setElapsedSeconds(0);
    setSelectedOption(null);
    setFeedback(null);
    setMicKeyed(false);
    setIsTransmitting(false);
    setIsRunning(true);
  };

  // Reset
  const handleReset = () => {
    if (stepTimerRef.current) clearTimeout(stepTimerRef.current);
    setIsRunning(false);
    setMessages([]);
    setCurrentStepIndex(0);
    setWaitingForResponse(false);
    setSelectedOption(null);
    setFeedback(null);
    setMicKeyed(false);
    setIsTransmitting(false);
    setCorrect(0);
    setIncorrect(0);
    setElapsedSeconds(0);
  };

  const scenarioComplete = isRunning === false && messages.length > 0;
  const totalAttempted = correct + incorrect;
  const scorePercent = totalAttempted > 0 ? Math.round((correct / totalAttempted) * 100) : 0;
  const grandTotal = totalCorrect + totalIncorrect;
  const grandPercent = grandTotal > 0 ? Math.round((totalCorrect / grandTotal) * 100) : 0;

  return (
    <div className="flex flex-col h-full gap-3">
      {/* ---- Radio Display Header ---- */}
      <div className="card bg-base-300 shadow-md">
        <div className="card-body p-3 gap-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            {/* Frequency & Facility */}
            <div className="flex items-center gap-3">
              <div>
                <div className="text-xs opacity-60 uppercase tracking-wider">COM1</div>
                <div className="font-mono text-2xl font-bold tracking-widest">
                  {activeScenario.frequency}
                </div>
              </div>
              <div className="divider divider-horizontal mx-0" />
              <div>
                <div className="text-sm font-semibold">{activeScenario.facility}</div>
                <div className="text-xs opacity-60">{activeScenario.name}</div>
              </div>
            </div>

            {/* TX/RX Indicator & Volume */}
            <div className="flex items-center gap-4">
              {/* TX/RX dot */}
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1">
                  <span
                    className={`inline-block w-2.5 h-2.5 rounded-full ${
                      isTransmitting
                        ? 'bg-error animate-pulse'
                        : isRunning
                        ? 'bg-success'
                        : 'bg-base-content/30'
                    }`}
                  />
                  <span className="text-xs font-mono opacity-70">
                    {isTransmitting ? 'TX' : 'RX'}
                  </span>
                </div>
              </div>

              {/* Volume slider (decorative) */}
              <div className="flex items-center gap-1">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-4 h-4 opacity-50"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                  <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                </svg>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="range range-xs w-20"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ---- Scenario Selector ---- */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-3 gap-2">
          <div className="flex items-end gap-2 flex-wrap">
            <div className="form-control flex-1 min-w-[200px]">
              <label className="label py-0.5">
                <span className="label-text text-xs font-semibold uppercase tracking-wider">
                  Scenario
                </span>
              </label>
              <select
                className="select select-bordered select-sm"
                value={selectedScenarioId}
                onChange={(e) => {
                  if (!isRunning) setSelectedScenarioId(e.target.value);
                }}
                disabled={isRunning}
              >
                {SCENARIOS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-1.5">
              <button
                className="btn btn-primary btn-sm"
                onClick={handleStart}
                disabled={isRunning}
              >
                {scenarioComplete ? 'Restart' : 'Start'}
              </button>
              <button
                className="btn btn-outline btn-sm"
                onClick={handleReset}
                disabled={!isRunning && messages.length === 0}
              >
                Reset
              </button>
            </div>
          </div>
          <p className="text-xs opacity-70 leading-snug">{activeScenario.description}</p>
        </div>
      </div>

      {/* ---- Message Log ---- */}
      <div
        ref={messageLogRef}
        className="flex-1 overflow-y-auto bg-base-100 rounded-box border border-base-300 p-3 flex flex-col gap-2 min-h-[180px]"
      >
        {messages.length === 0 && !isRunning && (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm opacity-40 text-center">
              Select a scenario and press <span className="kbd kbd-sm">Start</span> to begin radio simulation.
            </p>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`radio-message flex flex-col ${
              msg.from === 'PILOT' ? 'items-end' : 'items-start'
            }`}
          >
            <div
              className={`max-w-[85%] rounded-box px-3 py-2 text-sm leading-relaxed ${
                msg.from === 'ATC' ? 'bg-base-200' : 'bg-primary/20'
              }`}
            >
              {msg.from === 'ATC' && (
                <span className="font-semibold text-xs block mb-0.5 opacity-70">
                  {msg.facility}
                </span>
              )}
              {msg.from === 'PILOT' && (
                <span className="font-semibold text-xs block mb-0.5 opacity-70">You (Pilot)</span>
              )}
              <span className="font-mono text-sm">{msg.message}</span>
              {/* Correct / Incorrect indicator for pilot messages */}
              {msg.from === 'PILOT' && msg.isCorrect !== undefined && (
                <span className={`ml-2 text-xs font-bold ${msg.isCorrect ? 'text-success' : 'text-error'}`}>
                  {msg.isCorrect ? '✓' : '✗'}
                </span>
              )}
            </div>
            <span className="text-[10px] opacity-40 font-mono mt-0.5 px-1">
              {formatElapsedTime(msg.timestamp)}
            </span>
          </div>
        ))}

        {/* Inline feedback after pilot selects an option */}
        {feedback && (
          <div className={`text-xs font-semibold px-2 py-1 rounded-box self-end ${feedback.correct ? 'text-success bg-success/10' : 'text-error bg-error/10'}`}>
            {feedback.message}
          </div>
        )}

        {/* Scenario complete banner */}
        {scenarioComplete && (
          <div className="alert shadow-sm mt-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <div>
              <div className="font-semibold text-sm">Scenario Complete</div>
              <div className="text-xs opacity-70">
                Score: {correct}/{totalAttempted} ({scorePercent}%)
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ---- Response Panel ---- */}
      <div className="card bg-base-200 shadow-sm">
        <div className="card-body p-3 gap-2">
          {!isRunning && !waitingForResponse && (
            <p className="text-xs opacity-50 text-center py-1">
              Waiting for scenario to start…
            </p>
          )}

          {isRunning && !waitingForResponse && (
            <div className="flex items-center gap-2 justify-center py-1">
              <span className="loading loading-dots loading-xs opacity-50" />
              <p className="text-xs opacity-50">Listening…</p>
            </div>
          )}

          {waitingForResponse && !micKeyed && (
            <div className="flex flex-col items-center gap-1">
              <p className="text-xs opacity-60">Your turn to transmit</p>
              <button
                className="btn btn-error btn-sm gap-1"
                onClick={() => {
                  setMicKeyed(true);
                  setIsTransmitting(true);
                }}
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                Key Mic (PTT)
              </button>
            </div>
          )}

          {waitingForResponse && micKeyed && (
            <div className="flex flex-col gap-1.5">
              <p className="text-xs font-semibold opacity-60 uppercase tracking-wider">
                Select your response:
              </p>
              <div className="flex flex-col gap-1">
                {currentOptions.map((opt, idx) => {
                  const isSelected = selectedOption === idx;
                  const wasChosen = selectedOption !== null;
                  const isCorrectOpt = idx === correctOptionIndex;

                  let btnClass = 'btn btn-sm btn-ghost justify-start text-left font-mono text-xs normal-case h-auto py-2 leading-snug';
                  if (wasChosen && isSelected && isCorrectOpt) {
                    btnClass += ' btn-success';
                  } else if (wasChosen && isSelected && !isCorrectOpt) {
                    btnClass += ' btn-error';
                  } else if (wasChosen && isCorrectOpt) {
                    btnClass += ' btn-outline btn-success';
                  }

                  return (
                    <button
                      key={idx}
                      className={btnClass}
                      onClick={() => handleSelectResponse(idx)}
                      disabled={selectedOption !== null}
                    >
                      <span className="badge badge-sm badge-outline mr-2 shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ---- Score Bar ---- */}
      <div className="flex items-center justify-between bg-base-200 rounded-box px-3 py-2 text-xs">
        <div className="flex items-center gap-3">
          <span className="font-semibold opacity-70 uppercase tracking-wider">Score</span>
          <span className="font-mono">
            {correct}/{totalAttempted}{' '}
            {totalAttempted > 0 && (
              <span className={scorePercent >= 80 ? 'text-success' : scorePercent >= 50 ? 'text-warning' : 'text-error'}>
                ({scorePercent}%)
              </span>
            )}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-semibold opacity-70 uppercase tracking-wider">Overall</span>
          <span className="font-mono">
            {totalCorrect}/{grandTotal}{' '}
            {grandTotal > 0 && (
              <span className={grandPercent >= 80 ? 'text-success' : grandPercent >= 50 ? 'text-warning' : 'text-error'}>
                ({grandPercent}%)
              </span>
            )}
          </span>
        </div>
        <div className="font-mono opacity-50">{formatElapsedTime(elapsedSeconds)}</div>
      </div>
    </div>
  );
};

export default ATCRadio;
