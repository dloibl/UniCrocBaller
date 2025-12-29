/**
 * Main Game Controller
 */

import { Terrain } from './Terrain.js';
import { Castle } from './Castle.js';
import { Projectile } from './Projectile.js';
import { Renderer } from './Renderer.js';
import { InputHandler } from './Input.js';
import { GameConfig, calculateVelocity } from './GameConfig.js';
import { Sound } from './Sound.js';

export class Game {
    constructor() {
        this.canvas = null;
        this.ctx = null;
        
        // Game dimensions
        this.width = 0;
        this.height = 0;
        
        // Game objects
        this.terrain = null;
        this.castles = [];
        this.projectile = null;
        
        // Game state
        this.currentPlayer = 0; // 0 = Unicorn (left), 1 = Crocodile (right)
        this.selectedCannon = 0;
        this.angle = GameConfig.controls.defaultAngle;
        this.power = GameConfig.controls.defaultPower;
        this.wind = 0;
        
        this.isAnimating = false;
        this.gameOver = false;
        this.winner = null;
        this.flightSound = null;
        
        // Debug mode (show trajectory preview with ?debug=true)
        this.debugMode = new URLSearchParams(window.location.search).has('debug');
        
        // Systems
        this.renderer = null;
        this.input = null;
        
        // Animation
        this.lastTime = 0;
        this.animationId = null;
    }
    
    init() {
        // Get canvas and context
        this.canvas = document.getElementById('game-canvas');
        this.ctx = this.canvas.getContext('2d');
        
        // Set up responsive canvas
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());
        
        // Initialize systems
        this.renderer = new Renderer(this.ctx, this);
        this.input = new InputHandler(this);
        
        // Start new game
        this.newGame();
        
        // Start game loop
        this.gameLoop(0);
    }
    
    resizeCanvas() {
        const container = this.canvas.parentElement;
        const rect = container.getBoundingClientRect();
        
        // Use device pixel ratio for sharp rendering
        const dpr = window.devicePixelRatio || 1;
        
        this.width = rect.width;
        this.height = rect.height;
        
        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;
        
        this.canvas.style.width = `${this.width}px`;
        this.canvas.style.height = `${this.height}px`;
        
        this.ctx.scale(dpr, dpr);
        
        // Regenerate terrain and castles on resize
        if (this.terrain) {
            this.regenerateWorld();
        }
    }
    
    newGame() {
        this.currentPlayer = 0;
        this.selectedCannon = 0;
        this.angle = GameConfig.controls.defaultAngle;
        this.power = GameConfig.controls.defaultPower;
        this.isAnimating = false;
        this.gameOver = false;
        this.winner = null;
        this.projectile = null;
        
        // Generate new wind
        this.generateWind();
        
        // Generate terrain and castles
        this.regenerateWorld();
        
        // Update UI
        this.updateUI();
        this.hideGameOver();
    }
    
    regenerateWorld() {
        // Generate terrain (mountain in the middle)
        this.terrain = new Terrain(this.width, this.height);
        this.terrain.generate();
        
        // Calculate castle positions using config
        const groundLevel = this.terrain.getGroundLevel();
        const { castle } = GameConfig;
        const castleWidth = Math.min(castle.maxWidth, this.width * castle.widthPercent);
        const castleHeight = Math.min(castle.maxHeight, this.height * castle.heightPercent);
        
        // Create castles
        this.castles = [
            // Unicorn castle (left)
            new Castle({
                x: castle.margin,
                y: groundLevel,
                width: castleWidth,
                height: castleHeight,
                team: 'unicorn',
                facingRight: true
            }),
            // Crocodile castle (right)
            new Castle({
                x: this.width - castleWidth - castle.margin,
                y: groundLevel,
                width: castleWidth,
                height: castleHeight,
                team: 'crocodile',
                facingRight: false
            })
        ];
    }
    
    generateWind() {
        // Wind from config range
        const { minWind, maxWind } = GameConfig.wind;
        const range = maxWind - minWind;
        this.wind = Math.round((Math.random() * range + minWind) * 10) / 10;
        this.updateWindDisplay();
    }
    
    updateWindDisplay() {
        const windArrow = document.getElementById('wind-arrow');
        const windValue = document.getElementById('wind-value');
        
        const absWind = Math.abs(this.wind);
        windValue.textContent = `Wind: ${absWind.toFixed(1)}`;
        
        if (this.wind < -0.5) {
            windArrow.textContent = '←';
            windArrow.style.transform = 'scaleX(1)';
        } else if (this.wind > 0.5) {
            windArrow.textContent = '→';
            windArrow.style.transform = 'scaleX(1)';
        } else {
            windArrow.textContent = '○';
        }
        
        // Scale arrow size based on wind strength
        const scale = 1 + (absWind / 15);
        windArrow.style.fontSize = `${1.5 * scale}rem`;
    }
    
    fire() {
        if (this.isAnimating || this.gameOver) return;
        
        const castle = this.castles[this.currentPlayer];
        const cannon = castle.cannons[this.selectedCannon];
        
        if (!cannon || cannon.destroyed) {
            // Try other cannon
            const otherCannon = castle.cannons[1 - this.selectedCannon];
            if (otherCannon && !otherCannon.destroyed) {
                this.selectedCannon = 1 - this.selectedCannon;
                this.updateUI();
            } else {
                // No cannons available - skip turn
                this.nextTurn();
                return;
            }
        }
        
        const activeCannon = castle.cannons[this.selectedCannon];
        
        // Calculate firing position and velocity
        const firingAngle = this.currentPlayer === 0 
            ? this.angle 
            : (180 - this.angle);
        
        const radians = (firingAngle * Math.PI) / 180;
        
        // Velocity calculated from power using centralized config
        const velocity = calculateVelocity(this.power);
        
        // Calculate cannon muzzle position (end of barrel)
        // The cannon pivot is at the base, barrel extends outward
        const cannonPivotX = activeCannon.x + (this.currentPlayer === 0 ? 0 : activeCannon.width);
        const cannonPivotY = activeCannon.y + activeCannon.height / 2;
        
        // Barrel length (how far the muzzle is from the pivot)
        const barrelLength = activeCannon.width * GameConfig.cannon.barrelLengthMultiplier;
        
        // Calculate muzzle position based on angle
        const muzzleX = cannonPivotX + Math.cos(radians) * barrelLength;
        const muzzleY = cannonPivotY - Math.sin(radians) * barrelLength;
        
        this.projectile = new Projectile({
            x: muzzleX,
            y: muzzleY,
            vx: Math.cos(radians) * velocity,
            vy: -Math.sin(radians) * velocity,
            wind: this.wind,
            firedBy: this.currentPlayer
        });
        
        this.isAnimating = true;
        document.getElementById('fire-button').disabled = true;
        
        // Play cannon fire sound
        Sound.init(); // Initialize on first interaction
        Sound.playCannonFire();
        
        // Start flight sound (will be stopped on impact)
        this.flightSound = Sound.startFlightSound();
    }
    
    nextTurn() {
        // Switch player
        this.currentPlayer = 1 - this.currentPlayer;
        this.selectedCannon = 0;
        
        // Check if current player has any working cannons
        const castle = this.castles[this.currentPlayer];
        if (castle.cannons.every(c => c.destroyed)) {
            // Check if other player also has no cannons
            const otherCastle = this.castles[1 - this.currentPlayer];
            if (otherCastle.cannons.every(c => c.destroyed)) {
                // Draw - no winner
                this.endGame(null);
                return;
            }
            // This player has no cannons - skip turn
            this.currentPlayer = 1 - this.currentPlayer;
        }
        
        // Generate new wind
        this.generateWind();
        
        this.isAnimating = false;
        document.getElementById('fire-button').disabled = false;
        
        this.updateUI();
    }
    
    updateUI() {
        // Update turn indicator
        const turnIndicator = document.getElementById('current-player');
        if (this.currentPlayer === 0) {
            turnIndicator.textContent = '🦄 Einhorn ist am Zug';
            turnIndicator.parentElement.style.borderColor = '#ff69b4';
        } else {
            turnIndicator.textContent = '🐊 Krokodil ist am Zug';
            turnIndicator.parentElement.style.borderColor = '#228b22';
        }
        
        // Update cannon select
        const cannonSelect = document.getElementById('cannon-select');
        const castle = this.castles[this.currentPlayer];
        
        cannonSelect.innerHTML = '';
        castle.cannons.forEach((cannon, i) => {
            const option = document.createElement('option');
            option.value = i;
            option.textContent = cannon.destroyed 
                ? `Kanone ${i + 1} (zerstört)` 
                : `Kanone ${i + 1}`;
            option.disabled = cannon.destroyed;
            cannonSelect.appendChild(option);
        });
        
        // Select first available cannon
        const availableCannon = castle.cannons.findIndex(c => !c.destroyed);
        if (availableCannon >= 0) {
            this.selectedCannon = availableCannon;
            cannonSelect.value = availableCannon;
        }
        
        // Update sliders
        document.getElementById('angle-slider').value = this.angle;
        document.getElementById('angle-value').textContent = this.angle;
        document.getElementById('power-slider').value = this.power;
        document.getElementById('power-value').textContent = this.power;
    }
    
    setAngle(angle) {
        const { minAngle, maxAngle } = GameConfig.controls;
        this.angle = Math.max(minAngle, Math.min(maxAngle, angle));
        document.getElementById('angle-slider').value = this.angle;
        document.getElementById('angle-value').textContent = this.angle;
    }
    
    setPower(power) {
        const { minPower, maxPower } = GameConfig.controls;
        this.power = Math.max(minPower, Math.min(maxPower, power));
        document.getElementById('power-slider').value = this.power;
        document.getElementById('power-value').textContent = this.power;
    }
    
    selectCannon(index) {
        const castle = this.castles[this.currentPlayer];
        if (castle.cannons[index] && !castle.cannons[index].destroyed) {
            this.selectedCannon = index;
            document.getElementById('cannon-select').value = index;
        }
    }
    
    stopFlightSound() {
        if (this.flightSound) {
            this.flightSound.stop();
            this.flightSound = null;
        }
    }
    
    checkCollisions() {
        if (!this.projectile) return;
        
        const px = this.projectile.x;
        const py = this.projectile.y;
        const radius = this.projectile.radius;
        
        // Check if out of bounds
        if (px < -50 || px > this.width + 50 || py > this.height + 50) {
            this.stopFlightSound();
            this.projectile = null;
            this.nextTurn();
            return;
        }
        
        // Check terrain collision
        if (this.terrain.checkCollision(px, py, radius)) {
            // Create crater
            this.terrain.createCrater(px, py, radius * 4);
            this.stopFlightSound();
            Sound.playImpact();
            this.projectile = null;
            this.nextTurn();
            return;
        }
        
        // Check castle collisions
        for (let i = 0; i < this.castles.length; i++) {
            // Skip own castle collision during safe time (prevents immediate self-hit)
            if (i === this.projectile.firedBy && !this.projectile.canHitOwnCastle()) {
                continue;
            }
            
            const castle = this.castles[i];
            const hit = castle.checkCollision(px, py, radius);
            
            if (hit) {
                this.stopFlightSound();
                Sound.playImpact();
                
                if (hit.type === 'king') {
                    // Game over!
                    this.endGame(1 - i); // Other player wins
                } else if (hit.type === 'cannon') {
                    // Destroy cannon
                    hit.target.destroyed = true;
                } else if (hit.type === 'wall') {
                    // Damage wall
                    castle.damageWall(hit.x, hit.y, radius * 3);
                }
                
                this.projectile = null;
                if (!this.gameOver) {
                    this.nextTurn();
                }
                return;
            }
        }
    }
    
    endGame(winner) {
        this.gameOver = true;
        this.winner = winner;
        this.projectile = null;
        this.isAnimating = false;
        
        // Play victory sound
        Sound.playVictory();
        
        // Show game over screen
        const screen = document.getElementById('game-over-screen');
        const text = document.getElementById('winner-text');
        
        if (winner === 0) {
            text.textContent = '🦄 Einhörner gewinnen!';
            text.style.color = '#ff69b4';
        } else if (winner === 1) {
            text.textContent = '🐊 Krokodile gewinnen!';
            text.style.color = '#228b22';
        } else {
            text.textContent = '🤝 Unentschieden!';
            text.style.color = '#ffd700';
        }
        
        screen.classList.remove('hidden');
    }
    
    hideGameOver() {
        document.getElementById('game-over-screen').classList.add('hidden');
    }
    
    gameLoop(timestamp) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        
        // Update projectile
        if (this.projectile && this.isAnimating) {
            this.projectile.update(deltaTime / 1000);
            this.checkCollisions();
        }
        
        // Render
        this.renderer.render();
        
        // Continue loop
        this.animationId = requestAnimationFrame((t) => this.gameLoop(t));
    }
}

