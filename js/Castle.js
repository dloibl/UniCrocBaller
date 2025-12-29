/**
 * Castle with Walls, Cannons, and King
 */

export class Castle {
    constructor(options) {
        this.x = options.x;
        this.y = options.y; // Ground level (bottom of castle)
        this.width = options.width;
        this.height = options.height;
        this.team = options.team; // 'unicorn' or 'crocodile'
        this.facingRight = options.facingRight;
        
        // Colors based on team
        if (this.team === 'unicorn') {
            this.colors = {
                primary: '#ffeef8',
                secondary: '#ffb6c1',
                accent: '#ff69b4',
                dark: '#d63384',
                flag: '#ff1493'
            };
        } else {
            this.colors = {
                primary: '#98fb98',
                secondary: '#3cb371',
                accent: '#228b22',
                dark: '#006400',
                flag: '#32cd32'
            };
        }
        
        // Wall damage (array of holes)
        this.wallDamage = [];
        
        // Initialize cannons
        this.cannons = this.createCannons();
        
        // King position
        this.king = this.createKing();
    }
    
    createCannons() {
        const cannonWidth = this.width * 0.25;
        const cannonHeight = this.width * 0.12;
        
        // Position cannons on the castle
        const cannon1Y = this.y - this.height * 0.7;
        const cannon2Y = this.y - this.height * 0.4;
        
        let cannonX;
        if (this.facingRight) {
            cannonX = this.x + this.width - cannonWidth * 0.3;
        } else {
            cannonX = this.x - cannonWidth * 0.7;
        }
        
        return [
            {
                x: cannonX,
                y: cannon1Y,
                width: cannonWidth,
                height: cannonHeight,
                destroyed: false
            },
            {
                x: cannonX,
                y: cannon2Y,
                width: cannonWidth,
                height: cannonHeight,
                destroyed: false
            }
        ];
    }
    
    createKing() {
        const kingSize = this.width * 0.2;
        return {
            x: this.x + this.width / 2,
            y: this.y - this.height * 0.25,
            size: kingSize
        };
    }
    
    checkCollision(px, py, radius) {
        // Check king first (most important)
        const kingDist = Math.sqrt(
            (px - this.king.x) ** 2 + (py - this.king.y) ** 2
        );
        if (kingDist < radius + this.king.size / 2) {
            return { type: 'king', target: this.king };
        }
        
        // Check cannons
        for (const cannon of this.cannons) {
            if (cannon.destroyed) continue;
            
            if (px > cannon.x - radius && 
                px < cannon.x + cannon.width + radius &&
                py > cannon.y - radius && 
                py < cannon.y + cannon.height + radius) {
                return { type: 'cannon', target: cannon };
            }
        }
        
        // Check walls (main castle body)
        const wallTop = this.y - this.height;
        const wallBottom = this.y;
        const wallLeft = this.x;
        const wallRight = this.x + this.width;
        
        if (px + radius > wallLeft && 
            px - radius < wallRight &&
            py + radius > wallTop && 
            py - radius < wallBottom) {
            
            // Check if hitting a damaged area (hole)
            for (const hole of this.wallDamage) {
                const holeDist = Math.sqrt((px - hole.x) ** 2 + (py - hole.y) ** 2);
                if (holeDist < hole.radius) {
                    // Projectile goes through the hole
                    return null;
                }
            }
            
            return { type: 'wall', x: px, y: py };
        }
        
        return null;
    }
    
    damageWall(x, y, radius) {
        this.wallDamage.push({ x, y, radius });
    }
    
    draw(ctx, game) {
        ctx.save();
        
        // Draw main castle structure
        this.drawWalls(ctx);
        
        // Draw towers
        this.drawTowers(ctx);
        
        // Draw cannons
        this.drawCannons(ctx, game);
        
        // Draw king
        this.drawKing(ctx);
        
        // Draw team mascot on flag
        this.drawFlag(ctx);
        
        ctx.restore();
    }
    
    drawWalls(ctx) {
        const wallTop = this.y - this.height;
        const wallBottom = this.y;
        
        // Main wall gradient
        const gradient = ctx.createLinearGradient(this.x, 0, this.x + this.width, 0);
        gradient.addColorStop(0, this.colors.secondary);
        gradient.addColorStop(0.5, this.colors.primary);
        gradient.addColorStop(1, this.colors.secondary);
        
        ctx.fillStyle = gradient;
        
        // Draw main wall
        ctx.beginPath();
        ctx.rect(this.x, wallTop, this.width, this.height);
        ctx.fill();
        
        // Draw wall damage (holes)
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        for (const hole of this.wallDamage) {
            ctx.beginPath();
            ctx.arc(hole.x, hole.y, hole.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
        
        // Redraw destroyed areas with dark color
        ctx.fillStyle = '#1a1a2e';
        for (const hole of this.wallDamage) {
            ctx.beginPath();
            ctx.arc(hole.x, hole.y, hole.radius, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Draw brick pattern
        ctx.strokeStyle = this.colors.dark;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.3;
        
        const brickHeight = 12;
        const brickWidth = 25;
        let row = 0;
        
        for (let y = wallTop; y < wallBottom; y += brickHeight) {
            const offset = (row % 2) * (brickWidth / 2);
            for (let x = this.x + offset; x < this.x + this.width; x += brickWidth) {
                ctx.strokeRect(x, y, brickWidth, brickHeight);
            }
            row++;
        }
        
        ctx.globalAlpha = 1;
        
        // Draw wall outline
        ctx.strokeStyle = this.colors.dark;
        ctx.lineWidth = 3;
        ctx.strokeRect(this.x, wallTop, this.width, this.height);
    }
    
    drawTowers(ctx) {
        const towerWidth = this.width * 0.25;
        const towerHeight = this.height * 0.3;
        const wallTop = this.y - this.height;
        
        // Left tower
        this.drawTower(ctx, this.x - towerWidth * 0.3, wallTop - towerHeight, towerWidth, towerHeight);
        
        // Right tower
        this.drawTower(ctx, this.x + this.width - towerWidth * 0.7, wallTop - towerHeight, towerWidth, towerHeight);
    }
    
    drawTower(ctx, x, y, width, height) {
        // Tower body
        const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
        gradient.addColorStop(0, this.colors.secondary);
        gradient.addColorStop(0.5, this.colors.primary);
        gradient.addColorStop(1, this.colors.secondary);
        
        ctx.fillStyle = gradient;
        ctx.fillRect(x, y, width, height);
        
        // Crenellations (battlements)
        const crenelWidth = width / 5;
        const crenelHeight = height * 0.2;
        
        for (let i = 0; i < 5; i += 2) {
            ctx.fillRect(x + i * crenelWidth, y - crenelHeight, crenelWidth, crenelHeight);
        }
        
        // Tower outline
        ctx.strokeStyle = this.colors.dark;
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, width, height);
    }
    
    drawCannons(ctx, game) {
        const isCurrentPlayer = game.castles[game.currentPlayer] === this;
        
        for (let i = 0; i < this.cannons.length; i++) {
            const cannon = this.cannons[i];
            
            if (cannon.destroyed) {
                // Draw destroyed cannon
                this.drawDestroyedCannon(ctx, cannon);
            } else {
                // Draw working cannon
                const isSelected = isCurrentPlayer && game.selectedCannon === i;
                this.drawCannon(ctx, cannon, isSelected, game);
            }
        }
    }
    
    drawCannon(ctx, cannon, isSelected, game) {
        ctx.save();
        
        // Cannon base (circle)
        const baseRadius = cannon.height * 1.2;
        ctx.fillStyle = '#444';
        ctx.beginPath();
        ctx.arc(
            cannon.x + (this.facingRight ? 0 : cannon.width),
            cannon.y + cannon.height / 2,
            baseRadius,
            0, Math.PI * 2
        );
        ctx.fill();
        
        // Cannon barrel
        ctx.save();
        ctx.translate(
            cannon.x + (this.facingRight ? 0 : cannon.width),
            cannon.y + cannon.height / 2
        );
        
        // Rotate based on angle (if selected)
        let angle = 45; // default
        if (isSelected) {
            angle = game.angle;
        }
        
        if (!this.facingRight) {
            ctx.scale(-1, 1);
        }
        
        ctx.rotate(-angle * Math.PI / 180);
        
        // Draw barrel
        const barrelGradient = ctx.createLinearGradient(0, -cannon.height/2, 0, cannon.height/2);
        barrelGradient.addColorStop(0, '#666');
        barrelGradient.addColorStop(0.5, '#888');
        barrelGradient.addColorStop(1, '#555');
        
        ctx.fillStyle = barrelGradient;
        ctx.beginPath();
        ctx.moveTo(0, -cannon.height / 2);
        ctx.lineTo(cannon.width * 1.5, -cannon.height / 3);
        ctx.lineTo(cannon.width * 1.5, cannon.height / 3);
        ctx.lineTo(0, cannon.height / 2);
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = '#333';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Cannon mouth
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.ellipse(cannon.width * 1.5, 0, cannon.height / 3, cannon.height / 3, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
        
        // Selection highlight
        if (isSelected) {
            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(
                cannon.x + (this.facingRight ? 0 : cannon.width),
                cannon.y + cannon.height / 2,
                baseRadius + 5,
                0, Math.PI * 2
            );
            ctx.stroke();
            ctx.setLineDash([]);
        }
        
        ctx.restore();
    }
    
    drawDestroyedCannon(ctx, cannon) {
        ctx.save();
        ctx.globalAlpha = 0.5;
        
        // Broken cannon base
        ctx.fillStyle = '#333';
        ctx.beginPath();
        ctx.arc(
            cannon.x + (this.facingRight ? 0 : cannon.width),
            cannon.y + cannon.height / 2,
            cannon.height,
            0, Math.PI * 2
        );
        ctx.fill();
        
        // Smoke/damage marks
        ctx.fillStyle = '#222';
        for (let i = 0; i < 3; i++) {
            const offsetX = (Math.random() - 0.5) * cannon.width;
            const offsetY = (Math.random() - 0.5) * cannon.height;
            ctx.beginPath();
            ctx.arc(
                cannon.x + cannon.width / 2 + offsetX,
                cannon.y + cannon.height / 2 + offsetY,
                cannon.height * 0.3,
                0, Math.PI * 2
            );
            ctx.fill();
        }
        
        ctx.restore();
    }
    
    drawKing(ctx) {
        const { x, y, size } = this.king;
        
        ctx.save();
        ctx.translate(x, y);
        
        // Draw based on team
        if (this.team === 'unicorn') {
            this.drawUnicorn(ctx, size);
        } else {
            this.drawCrocodile(ctx, size);
        }
        
        // Crown
        this.drawCrown(ctx, size);
        
        ctx.restore();
    }
    
    drawUnicorn(ctx, size) {
        // Body (circle)
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.4, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#ffb6c1';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Head
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(this.facingRight ? size * 0.3 : -size * 0.3, -size * 0.2, size * 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Horn
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        const hornX = this.facingRight ? size * 0.4 : -size * 0.4;
        ctx.moveTo(hornX, -size * 0.4);
        ctx.lineTo(hornX + (this.facingRight ? size * 0.15 : -size * 0.15), -size * 0.7);
        ctx.lineTo(hornX + (this.facingRight ? -size * 0.05 : size * 0.05), -size * 0.35);
        ctx.closePath();
        ctx.fill();
        
        // Eye
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(this.facingRight ? size * 0.35 : -size * 0.35, -size * 0.2, size * 0.05, 0, Math.PI * 2);
        ctx.fill();
        
        // Mane (pink)
        ctx.strokeStyle = '#ff69b4';
        ctx.lineWidth = 3;
        for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            const startX = this.facingRight ? size * 0.1 - i * size * 0.08 : -size * 0.1 + i * size * 0.08;
            ctx.moveTo(startX, -size * 0.35);
            ctx.quadraticCurveTo(
                startX + (this.facingRight ? -size * 0.1 : size * 0.1),
                -size * 0.5 + i * size * 0.05,
                startX + (this.facingRight ? -size * 0.2 : size * 0.2),
                -size * 0.3 + i * size * 0.08
            );
            ctx.stroke();
        }
    }
    
    drawCrocodile(ctx, size) {
        // Body (oval)
        ctx.fillStyle = '#228b22';
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.5, size * 0.3, 0, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = '#006400';
        ctx.lineWidth = 2;
        ctx.stroke();
        
        // Scales pattern
        ctx.fillStyle = '#1a6b1a';
        for (let i = -2; i <= 2; i++) {
            ctx.beginPath();
            ctx.arc(i * size * 0.15, 0, size * 0.08, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Head (snout)
        const headX = this.facingRight ? size * 0.5 : -size * 0.5;
        ctx.fillStyle = '#228b22';
        ctx.beginPath();
        ctx.ellipse(headX, -size * 0.1, size * 0.35, size * 0.15, this.facingRight ? -0.2 : 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Jaw
        ctx.beginPath();
        ctx.ellipse(headX, size * 0.05, size * 0.3, size * 0.1, this.facingRight ? 0.2 : -0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        
        // Teeth
        ctx.fillStyle = '#fff';
        const teethCount = 4;
        for (let i = 0; i < teethCount; i++) {
            const toothX = headX + (this.facingRight ? 1 : -1) * (size * 0.1 + i * size * 0.08);
            ctx.beginPath();
            ctx.moveTo(toothX - size * 0.02, 0);
            ctx.lineTo(toothX, size * 0.08);
            ctx.lineTo(toothX + size * 0.02, 0);
            ctx.closePath();
            ctx.fill();
        }
        
        // Eye
        ctx.fillStyle = '#ffff00';
        ctx.beginPath();
        ctx.arc(headX + (this.facingRight ? -size * 0.1 : size * 0.1), -size * 0.15, size * 0.08, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(headX + (this.facingRight ? -size * 0.1 : size * 0.1), -size * 0.15, size * 0.02, size * 0.06, 0, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawCrown(ctx, size) {
        ctx.fillStyle = '#ffd700';
        ctx.strokeStyle = '#daa520';
        ctx.lineWidth = 1;
        
        const crownWidth = size * 0.4;
        const crownHeight = size * 0.25;
        const crownY = -size * 0.55;
        
        ctx.beginPath();
        ctx.moveTo(-crownWidth / 2, crownY);
        ctx.lineTo(-crownWidth / 2, crownY - crownHeight * 0.5);
        ctx.lineTo(-crownWidth / 4, crownY - crownHeight * 0.3);
        ctx.lineTo(0, crownY - crownHeight);
        ctx.lineTo(crownWidth / 4, crownY - crownHeight * 0.3);
        ctx.lineTo(crownWidth / 2, crownY - crownHeight * 0.5);
        ctx.lineTo(crownWidth / 2, crownY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Crown jewels
        ctx.fillStyle = '#ff0000';
        ctx.beginPath();
        ctx.arc(0, crownY - crownHeight * 0.7, size * 0.04, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.fillStyle = '#0000ff';
        ctx.beginPath();
        ctx.arc(-crownWidth / 4, crownY - crownHeight * 0.15, size * 0.03, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(crownWidth / 4, crownY - crownHeight * 0.15, size * 0.03, 0, Math.PI * 2);
        ctx.fill();
    }
    
    drawFlag(ctx) {
        const flagX = this.x + this.width / 2;
        const flagY = this.y - this.height - this.height * 0.3;
        const poleHeight = this.height * 0.4;
        const flagWidth = this.width * 0.3;
        const flagHeight = this.height * 0.15;
        
        // Pole
        ctx.fillStyle = '#8b4513';
        ctx.fillRect(flagX - 2, flagY - poleHeight, 4, poleHeight);
        
        // Flag
        ctx.fillStyle = this.colors.flag;
        ctx.beginPath();
        ctx.moveTo(flagX + 2, flagY - poleHeight);
        ctx.lineTo(flagX + 2 + flagWidth, flagY - poleHeight + flagHeight / 2);
        ctx.lineTo(flagX + 2, flagY - poleHeight + flagHeight);
        ctx.closePath();
        ctx.fill();
        
        // Team emoji on flag
        ctx.font = `${flagHeight * 0.6}px Arial`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(
            this.team === 'unicorn' ? '🦄' : '🐊',
            flagX + 2 + flagWidth * 0.4,
            flagY - poleHeight + flagHeight / 2
        );
    }
}

