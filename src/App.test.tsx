import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from './App';
import React from 'react';

describe('App Component', () => {
  it('renders the initial idle state', () => {
    render(<App />);
    expect(screen.getByText(/QUIZ/i)).toBeDefined();
    expect(screen.getByText(/BÍBLICO/i)).toBeDefined();
    expect(screen.getByText(/INICIAR JORNADA/i)).toBeDefined();
  });

  it('renders the admin panel when clicking QUESTÕES', () => {
    render(<App />);
    const adminButton = screen.getByText(/QUESTÕES/i);
    adminButton.click();
    expect(screen.getByText(/PAINEL DE CONTROLE/i)).toBeDefined();
  });
});
