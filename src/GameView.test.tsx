import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { GameView } from './components/GameView';
import { INITIAL_QUESTIONS } from './constants';
import React from 'react';

const mockConfig = {
  totalGameTime: 300,
  timePerQuestion: 20,
  minScoreToWin: 5
};

describe('GameView Presenter Reactions', () => {
  it('renders the floating holographic presenter', () => {
    render(<GameView questions={INITIAL_QUESTIONS} config={mockConfig} onFinish={() => {}} />);
    expect(screen.getByAltText(/Apresentador/i)).toBeDefined();
    expect(screen.getByText(/APRESENTADOR HOLOGRÁFICO/i)).toBeDefined();
  });

  it('renders the initial presenter message', () => {
    render(<GameView questions={INITIAL_QUESTIONS} config={mockConfig} onFinish={() => {}} />);
    expect(screen.getByText(/Bem-vindo ao Quiz Bíblico/i)).toBeDefined();
  });
});
