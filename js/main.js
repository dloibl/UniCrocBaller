/**
 * Ballerburg - Einhörner vs Krokodile
 * Main Entry Point
 */

import { Game } from './Game.js';

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    game.init();
    
    // Expose game to window for debugging
    window.game = game;
});

