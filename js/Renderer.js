/**
 * Game Renderer
 */

import { GameConfig, calculateVelocity, calculateWindForce } from './GameConfig.js';

export class Renderer {
    constructor(ctx, game) {
        this.ctx = ctx;
        this.game = game;
    }
    
    render() {
        const ctx = this.ctx;
        const game = this.game;
        
        // Clear canvas
        ctx.clearRect(0, 0, game.width, game.height);
        
        // Draw terrain (includes sky and mountain)
        game.terrain.draw(ctx);
        
        // Draw castles
        for (const castle of game.castles) {
            castle.draw(ctx, game);
        }
        
        // Draw trajectory preview (only in debug mode)
        if (game.debugMode && !game.isAnimating && !game.gameOver) {
            this.drawTrajectoryPreview();
        }
        
        // Draw projectile
        if (game.projectile) {
            game.projectile.draw(ctx);
        }
        
        // Draw explosion effects (if any)
        this.drawEffects();
    }
    
    drawTrajectoryPreview() {
        const game = this.game;
        const ctx = this.ctx;
        
        const castle = game.castles[game.currentPlayer];
        const cannon = castle.cannons[game.selectedCannon];
        
        if (!cannon || cannon.destroyed) return;
        
        // Calculate firing parameters (MUST match Game.fire() and Projectile constants!)
        const firingAngle = game.currentPlayer === 0 
            ? game.angle 
            : (180 - game.angle);
        
        const radians = (firingAngle * Math.PI) / 180;
        
        // Use centralized config for all physics values
        const velocity = calculateVelocity(game.power);
        
        // Calculate cannon muzzle position (same as Game.fire())
        const cannonPivotX = cannon.x + (game.currentPlayer === 0 ? 0 : cannon.width);
        const cannonPivotY = cannon.y + cannon.height / 2;
        const barrelLength = cannon.width * GameConfig.cannon.barrelLengthMultiplier;
        
        const startX = cannonPivotX + Math.cos(radians) * barrelLength;
        const startY = cannonPivotY - Math.sin(radians) * barrelLength;
        
        let vx = Math.cos(radians) * velocity;
        let vy = -Math.sin(radians) * velocity;
        
        // Simulate trajectory with SAME physics as Projectile.update()
        const points = [];
        let x = startX;
        let y = startY;
        const dt = GameConfig.debug.trajectoryTimestep;
        const gravity = GameConfig.physics.gravity;
        const windForce = calculateWindForce(game.wind);
        
        for (let i = 0; i < GameConfig.debug.trajectorySimulationSteps; i++) {
            points.push({ x, y });
            
            // Same physics as Projectile.update()
            vy += gravity * dt;
            vx += windForce * dt;
            
            x += vx * dt;
            y += vy * dt;
            
            // Stop if out of bounds or hit terrain
            if (x < 0 || x > game.width || y > game.height) break;
            if (y > game.terrain.getHeightAt(x)) break;
        }
        
        // Draw dotted trajectory line
        ctx.save();
        ctx.strokeStyle = game.currentPlayer === 0 
            ? 'rgba(255, 105, 180, 0.6)' 
            : 'rgba(50, 205, 50, 0.6)';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 12]);
        
        ctx.beginPath();
        if (points.length > 0) {
            ctx.moveTo(points[0].x, points[0].y);
            for (let i = 1; i < points.length; i++) {
                ctx.lineTo(points[i].x, points[i].y);
            }
        }
        ctx.stroke();
        
        // Draw dots at intervals to show time/distance
        ctx.setLineDash([]);
        ctx.fillStyle = game.currentPlayer === 0 
            ? 'rgba(255, 105, 180, 0.9)' 
            : 'rgba(50, 205, 50, 0.9)';
        
        for (let i = 0; i < points.length; i += 15) {
            const size = 4 - (i / points.length) * 2; // fade out
            ctx.beginPath();
            ctx.arc(points[i].x, points[i].y, Math.max(2, size), 0, Math.PI * 2);
            ctx.fill();
        }
        
        ctx.restore();
    }
    
    drawEffects() {
        // Placeholder for explosion effects
        // Could be expanded with particle systems
    }
}

