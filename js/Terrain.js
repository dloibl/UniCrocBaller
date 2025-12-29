/**
 * Procedural Terrain with Destruction
 */

export class Terrain {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        
        // Terrain heights array
        this.heights = [];
        
        // Ground level (where castles sit)
        this.groundLevel = height * 0.75;
        
        // Destruction map (for craters)
        this.destructionCanvas = null;
        this.destructionCtx = null;
    }
    
    generate() {
        // Initialize heights array
        this.heights = new Array(Math.ceil(this.width)).fill(this.groundLevel);
        
        // Generate mountain in the center using multiple sine waves
        const centerX = this.width / 2;
        const mountainWidth = this.width * 0.4;
        const mountainHeight = this.height * 0.35;
        
        // Add some randomness to the mountain
        const randomOffset = (Math.random() - 0.5) * this.width * 0.1;
        const actualCenter = centerX + randomOffset;
        
        // Add random peaks
        const numPeaks = 2 + Math.floor(Math.random() * 3);
        const peaks = [];
        
        for (let i = 0; i < numPeaks; i++) {
            peaks.push({
                x: actualCenter + (Math.random() - 0.5) * mountainWidth * 0.6,
                height: mountainHeight * (0.5 + Math.random() * 0.5),
                width: mountainWidth * (0.3 + Math.random() * 0.4)
            });
        }
        
        // Generate terrain heights
        for (let x = 0; x < this.width; x++) {
            let terrainHeight = this.groundLevel;
            
            // Add each peak's contribution
            for (const peak of peaks) {
                const distFromPeak = Math.abs(x - peak.x);
                if (distFromPeak < peak.width) {
                    // Smooth bell curve for each peak
                    const normalizedDist = distFromPeak / peak.width;
                    const heightContribution = peak.height * Math.cos(normalizedDist * Math.PI / 2) ** 2;
                    terrainHeight = Math.min(terrainHeight, this.groundLevel - heightContribution);
                }
            }
            
            // Add some noise
            const noise = Math.sin(x * 0.05) * 5 + Math.sin(x * 0.02) * 10;
            
            // Only add noise to the mountain area
            if (terrainHeight < this.groundLevel - 10) {
                this.heights[x] = terrainHeight + noise;
            } else {
                this.heights[x] = this.groundLevel;
            }
        }
        
        // Smooth the terrain
        this.smoothTerrain(3);
        
        // Initialize destruction canvas
        this.initDestructionCanvas();
    }
    
    smoothTerrain(iterations) {
        for (let i = 0; i < iterations; i++) {
            const smoothed = [...this.heights];
            for (let x = 1; x < this.width - 1; x++) {
                smoothed[x] = (this.heights[x - 1] + this.heights[x] + this.heights[x + 1]) / 3;
            }
            this.heights = smoothed;
        }
    }
    
    initDestructionCanvas() {
        // Create off-screen canvas for destruction
        this.destructionCanvas = document.createElement('canvas');
        this.destructionCanvas.width = this.width;
        this.destructionCanvas.height = this.height;
        this.destructionCtx = this.destructionCanvas.getContext('2d', { willReadFrequently: true });
        
        // Fill with transparent
        this.destructionCtx.clearRect(0, 0, this.width, this.height);
    }
    
    getGroundLevel() {
        return this.groundLevel;
    }
    
    getHeightAt(x) {
        const index = Math.floor(x);
        if (index < 0 || index >= this.heights.length) {
            return this.groundLevel;
        }
        return this.heights[index];
    }
    
    checkCollision(x, y, radius) {
        const terrainY = this.getHeightAt(x);
        
        // Check if projectile is below terrain
        if (y + radius > terrainY) {
            return true;
        }
        
        // Check destruction canvas for holes
        if (y > 0 && y < this.height) {
            const imageData = this.destructionCtx.getImageData(
                Math.max(0, x - radius),
                Math.max(0, y - radius),
                radius * 2,
                radius * 2
            );
            
            // If there's destruction data, check if projectile is in a hole
            // (We draw black circles for craters, so we check if we're NOT in a crater)
            // Actually, for simplicity, we'll just use the heights array
        }
        
        return false;
    }
    
    createCrater(x, y, radius) {
        // Update heights array
        for (let i = Math.max(0, Math.floor(x - radius)); i < Math.min(this.width, x + radius); i++) {
            const distFromCenter = Math.abs(i - x);
            if (distFromCenter < radius) {
                const craterDepth = Math.sqrt(radius * radius - distFromCenter * distFromCenter);
                // Only create crater if it would lower the terrain
                const currentHeight = this.heights[i];
                const craterBottom = y + craterDepth;
                
                if (craterBottom > currentHeight && y - craterDepth < currentHeight) {
                    // Crater affects this column
                    this.heights[i] = Math.max(this.heights[i], Math.min(y + craterDepth * 0.5, this.groundLevel));
                }
            }
        }
        
        // Draw crater on destruction canvas for visual
        this.destructionCtx.fillStyle = 'rgba(0, 0, 0, 0.8)';
        this.destructionCtx.beginPath();
        this.destructionCtx.arc(x, y, radius, 0, Math.PI * 2);
        this.destructionCtx.fill();
    }
    
    draw(ctx) {
        // Draw sky gradient
        const skyGradient = ctx.createLinearGradient(0, 0, 0, this.height);
        skyGradient.addColorStop(0, '#1a1a2e');
        skyGradient.addColorStop(0.5, '#2d1b4e');
        skyGradient.addColorStop(1, '#4a0080');
        ctx.fillStyle = skyGradient;
        ctx.fillRect(0, 0, this.width, this.height);
        
        // Draw stars
        this.drawStars(ctx);
        
        // Draw mountain with gradient
        const mountainGradient = ctx.createLinearGradient(0, this.height * 0.3, 0, this.groundLevel);
        mountainGradient.addColorStop(0, '#6b4423');
        mountainGradient.addColorStop(0.3, '#5d4037');
        mountainGradient.addColorStop(0.7, '#4a3728');
        mountainGradient.addColorStop(1, '#3e2723');
        
        ctx.fillStyle = mountainGradient;
        ctx.beginPath();
        ctx.moveTo(0, this.groundLevel);
        
        for (let x = 0; x < this.width; x++) {
            ctx.lineTo(x, this.heights[x]);
        }
        
        ctx.lineTo(this.width, this.groundLevel);
        ctx.lineTo(this.width, this.height);
        ctx.lineTo(0, this.height);
        ctx.closePath();
        ctx.fill();
        
        // Draw terrain outline
        ctx.strokeStyle = '#2d1f15';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, this.heights[0]);
        for (let x = 1; x < this.width; x++) {
            ctx.lineTo(x, this.heights[x]);
        }
        ctx.stroke();
        
        // Draw grass on flat areas
        this.drawGrass(ctx);
        
        // Draw destruction overlay
        ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(this.destructionCanvas, 0, 0);
        ctx.globalCompositeOperation = 'source-over';
        
        // Draw ground
        const groundGradient = ctx.createLinearGradient(0, this.groundLevel, 0, this.height);
        groundGradient.addColorStop(0, '#2d5016');
        groundGradient.addColorStop(0.3, '#1e3d0f');
        groundGradient.addColorStop(1, '#0f1f08');
        
        ctx.fillStyle = groundGradient;
        ctx.fillRect(0, this.groundLevel, this.width, this.height - this.groundLevel);
    }
    
    drawStars(ctx) {
        // Use a seeded random for consistent stars
        const seed = 12345;
        const random = (i) => {
            const x = Math.sin(seed + i * 9999) * 10000;
            return x - Math.floor(x);
        };
        
        ctx.fillStyle = 'white';
        for (let i = 0; i < 50; i++) {
            const x = random(i) * this.width;
            const y = random(i + 100) * this.height * 0.5;
            const size = random(i + 200) * 2 + 0.5;
            const alpha = random(i + 300) * 0.5 + 0.3;
            
            ctx.globalAlpha = alpha;
            ctx.beginPath();
            ctx.arc(x, y, size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    
    drawGrass(ctx) {
        ctx.strokeStyle = '#3d6b1c';
        ctx.lineWidth = 1;
        
        for (let x = 0; x < this.width; x += 8) {
            const y = this.heights[x];
            // Only draw grass near ground level
            if (y >= this.groundLevel - 20) {
                for (let i = 0; i < 3; i++) {
                    const grassX = x + (Math.random() - 0.5) * 6;
                    const grassHeight = 3 + Math.random() * 5;
                    
                    ctx.beginPath();
                    ctx.moveTo(grassX, y);
                    ctx.lineTo(grassX + (Math.random() - 0.5) * 4, y - grassHeight);
                    ctx.stroke();
                }
            }
        }
    }
}

