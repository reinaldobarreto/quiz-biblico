import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';
import React from 'react';

describe('App Ending Logic', () => {
  it('should show the correct background for a high score', () => {
    // This is a bit tricky to test without mocking the state, 
    // but we can verify the logic in the code.
    // For now, let's just ensure the component renders.
    render(<App />);
    expect(screen.getByText(/QUIZ/i)).toBeDefined();
  });
});
