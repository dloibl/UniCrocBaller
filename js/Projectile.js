/**
 * Projectile with Physics (Gravity + Wind)
 */

import { GameConfig, calculateWindForce } from './GameConfig.js';

export class Projectile {
    constructor(options) {
        this.x = options.x;
        this.y = options.y;
        this.vx = options.vx; // pixels per second
        this.vy = options.vy; // pixels per second
        this.wind = options.wind || 0;
        this.firedBy = options.firedBy; // player index who fired (0 or 1)
        
        // Use centralized config
        const { physics, projectile } = GameConfig;
        
        this.radius = projectile.radius;
        this.gravity = physics.gravity;
        this.windForce = calculateWindForce(this.wind);
        
        // Trail for visual effect
        this.trail = [];
        this.maxTrailLength = projectile.trailLength;
        
        // Ignore own castle collision for first part of flight
        this.age = 0;
        this.safeTime = projectile.safeTime;
    }
    
    update(dt) {
        // Limit dt to prevent huge jumps (e.g., when tab is inactive)
        dt = Math.min(dt, 0.033); // max ~30fps worth of time
        
        // Track age for safe time
        this.age += dt;
        
        // Store position for trail
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > this.maxTrailLength) {
            this.trail.shift();
        }
        
        // Apply gravity (acceleration)
        this.vy += this.gravity * dt;
        
        // Apply wind (horizontal acceleration)
        this.vx += this.windForce * dt;
        
        // Update position
        this.x += this.vx * dt;
        this.y += this.vy * dt;
    }
    
    // Check if own castle collision should be ignored
    canHitOwnCastle() {
        return this.age > this.safeTime;
    }
    
    draw(ctx) {
        ctx.save();
        
        // Draw trail (smoke/fire effect)
        for (let i = 0; i < this.trail.length; i++) {
            const point = this.trail[i];
            const progress = i / this.trail.length;
            const size = this.radius * 0.8 * progress;
            
            // Gradient from orange to gray (smoke)
            const r = Math.round(255 - progress * 100);
            const g = Math.round(100 + progress * 50);
            const b = Math.round(50 * progress);
            const alpha = progress * 0.6;
            
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
            ctx.beginPath();
            ctx.arc(point.x, point.y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Outer glow (makes ball more visible)
        ctx.shadowColor = '#ff6600';
        ctx.shadowBlur = 20;
        
        // Draw cannonball
        const gradient = ctx.createRadialGradient(
            this.x - this.radius * 0.3,
            this.y - this.radius * 0.3,
            0,
            this.x,
            this.y,
            this.radius
        );
        gradient.addColorStop(0, '#888');
        gradient.addColorStop(0.3, '#555');
        gradient.addColorStop(0.7, '#333');
        gradient.addColorStop(1, '#111');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Remove shadow for highlight
        ctx.shadowBlur = 0;
        
        // Highlight (metallic shine)
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.beginPath();
        ctx.arc(this.x - this.radius * 0.3, this.y - this.radius * 0.35, this.radius * 0.35, 0, Math.PI * 2);
        ctx.fill();
        
        // Fire trail behind the ball
        this.drawFireTrail(ctx);
        
        ctx.restore();
    }
    
    drawFireTrail(ctx) {
        // Only show fire trail when moving fast
        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        if (speed < 5) return;
        
        // Direction opposite to velocity
        const angle = Math.atan2(-this.vy, -this.vx);
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(angle);
        
        // Fire particles
        for (let i = 0; i < 5; i++) {
            const offset = Math.random() * this.radius;
            const size = (3 + Math.random() * 5) * (1 - i / 5);
            const hue = 30 + Math.random() * 30; // Orange to yellow
            
            ctx.fillStyle = `hsla(${hue}, 100%, 50%, ${0.8 - i * 0.15})`;
            ctx.beginPath();
            ctx.arc(
                this.radius + offset + i * 3,
                (Math.random() - 0.5) * this.radius * 0.8,
                size,
                0, Math.PI * 2
            );
            ctx.fill();
        }
        
        ctx.restore();
    }
}

