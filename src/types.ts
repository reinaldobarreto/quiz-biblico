/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: number; // Index of options
}

export interface GameConfig {
  totalGameTime: number; // in seconds
  timePerQuestion: number; // in seconds
}

export type GameStatus = 'idle' | 'playing' | 'finished' | 'admin' | 'settings';

export interface Lifelines {
  skips: number;
  cards: boolean;
  students: boolean;
  audience: boolean;
}

export interface AnswerHistory {
  questionId: string;
  questionText: string;
  selectedOption: number | null;
  correctOption: number;
  isCorrect: boolean;
  wasSkipped: boolean;
}

export type ParticipantType = 'individual' | 'group';

export interface Participant {
  id: string;
  name: string;
  type: ParticipantType;
  members?: string[]; // Only for group
  createdAt: number;
}

export interface GameViewProps {
  questions: Question[];
  config: GameConfig;
  participant: Participant | null;
  onFinish: (score: number, prize: number, history: AnswerHistory[]) => void;
}
