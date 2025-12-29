/**
 * Input Handler for Keyboard, Mouse, and Touch
 */

export class InputHandler {
    constructor(game) {
        this.game = game;
        
        this.setupKeyboard();
        this.setupMouse();
        this.setupTouch();
        this.setupUI();
    }
    
    setupKeyboard() {
        document.addEventListener('keydown', (e) => {
            if (this.game.isAnimating || this.game.gameOver) {
                if (e.key === 'Enter' && this.game.gameOver) {
                    this.game.newGame();
                }
                return;
            }
            
            switch (e.key) {
                case 'ArrowUp':
                    e.preventDefault();
                    this.game.setAngle(this.game.angle + 1);
                    break;
                    
                case 'ArrowDown':
                    e.preventDefault();
                    this.game.setAngle(this.game.angle - 1);
                    break;
                    
                case 'ArrowRight':
                    e.preventDefault();
                    this.game.setPower(this.game.power + 2);
                    break;
                    
                case 'ArrowLeft':
                    e.preventDefault();
                    this.game.setPower(this.game.power - 2);
                    break;
                    
                case ' ':
                case 'Enter':
                    e.preventDefault();
                    this.game.fire();
                    break;
                    
                case 'Tab':
                    e.preventDefault();
                    // Switch cannon
                    const nextCannon = 1 - this.game.selectedCannon;
                    this.game.selectCannon(nextCannon);
                    break;
                    
                case '1':
                    this.game.selectCannon(0);
                    break;
                    
                case '2':
                    this.game.selectCannon(1);
                    break;
                    
                case 'r':
                case 'R':
                    if (this.game.gameOver) {
                        this.game.newGame();
                    }
                    break;
            }
        });
        
        // Continuous key holding for smoother control
        this.heldKeys = new Set();
        
        document.addEventListener('keydown', (e) => {
            this.heldKeys.add(e.key);
        });
        
        document.addEventListener('keyup', (e) => {
            this.heldKeys.delete(e.key);
        });
        
        // Update loop for held keys
        setInterval(() => {
            if (this.game.isAnimating || this.game.gameOver) return;
            
            if (this.heldKeys.has('ArrowUp')) {
                this.game.setAngle(this.game.angle + 0.5);
            }
            if (this.heldKeys.has('ArrowDown')) {
                this.game.setAngle(this.game.angle - 0.5);
            }
            if (this.heldKeys.has('ArrowRight')) {
                this.game.setPower(this.game.power + 1);
            }
            if (this.heldKeys.has('ArrowLeft')) {
                this.game.setPower(this.game.power - 1);
            }
        }, 50);
    }
    
    setupMouse() {
        const canvas = this.game.canvas;
        
        canvas.addEventListener('click', (e) => {
            if (this.game.isAnimating) return;
            
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Check if clicking on a cannon to select it
            const castle = this.game.castles[this.game.currentPlayer];
            for (let i = 0; i < castle.cannons.length; i++) {
                const cannon = castle.cannons[i];
                if (!cannon.destroyed) {
                    const dist = Math.sqrt(
                        (x - (cannon.x + cannon.width / 2)) ** 2 +
                        (y - cannon.y) ** 2
                    );
                    if (dist < 40) {
                        this.game.selectCannon(i);
                        return;
                    }
                }
            }
        });
        
        // Drag to aim
        let isDragging = false;
        let startX, startY;
        
        canvas.addEventListener('mousedown', (e) => {
            if (this.game.isAnimating || this.game.gameOver) return;
            
            isDragging = true;
            const rect = canvas.getBoundingClientRect();
            startX = e.clientX - rect.left;
            startY = e.clientY - rect.top;
        });
        
        canvas.addEventListener('mousemove', (e) => {
            if (!isDragging) return;
            
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            // Calculate angle and power from drag
            this.calculateAimFromDrag(startX, startY, x, y);
        });
        
        canvas.addEventListener('mouseup', () => {
            isDragging = false;
        });
        
        canvas.addEventListener('mouseleave', () => {
            isDragging = false;
        });
    }
    
    setupTouch() {
        const canvas = this.game.canvas;
        
        let touchStartX, touchStartY;
        
        canvas.addEventListener('touchstart', (e) => {
            if (this.game.isAnimating || this.game.gameOver) return;
            
            e.preventDefault();
            const touch = e.touches[0];
            const rect = canvas.getBoundingClientRect();
            touchStartX = touch.clientX - rect.left;
            touchStartY = touch.clientY - rect.top;
        }, { passive: false });
        
        canvas.addEventListener('touchmove', (e) => {
            if (this.game.isAnimating) return;
            
            e.preventDefault();
            const touch = e.touches[0];
            const rect = canvas.getBoundingClientRect();
            const x = touch.clientX - rect.left;
            const y = touch.clientY - rect.top;
            
            this.calculateAimFromDrag(touchStartX, touchStartY, x, y);
        }, { passive: false });
        
        canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
        }, { passive: false });
    }
    
    calculateAimFromDrag(startX, startY, endX, endY) {
        const castle = this.game.castles[this.game.currentPlayer];
        const cannon = castle.cannons[this.game.selectedCannon];
        if (!cannon) return;
        
        // Calculate direction from cannon to end point
        const cannonX = cannon.x + cannon.width / 2;
        const cannonY = cannon.y;
        
        const dx = endX - cannonX;
        const dy = cannonY - endY; // Inverted because y increases downward
        
        // Calculate angle (considering which side the player is on)
        let angle = Math.atan2(dy, Math.abs(dx)) * 180 / Math.PI;
        angle = Math.max(0, Math.min(90, angle));
        
        // Calculate power from distance
        const distance = Math.sqrt(dx * dx + dy * dy);
        const power = Math.min(100, Math.max(10, distance / 3));
        
        this.game.setAngle(Math.round(angle));
        this.game.setPower(Math.round(power));
    }
    
    setupUI() {
        // Angle slider
        const angleSlider = document.getElementById('angle-slider');
        angleSlider.addEventListener('input', (e) => {
            this.game.setAngle(parseInt(e.target.value));
        });
        
        // Power slider
        const powerSlider = document.getElementById('power-slider');
        powerSlider.addEventListener('input', (e) => {
            this.game.setPower(parseInt(e.target.value));
        });
        
        // Cannon select
        const cannonSelect = document.getElementById('cannon-select');
        cannonSelect.addEventListener('change', (e) => {
            this.game.selectCannon(parseInt(e.target.value));
        });
        
        // Fire button
        const fireButton = document.getElementById('fire-button');
        fireButton.addEventListener('click', () => {
            this.game.fire();
        });
        
        // Restart button
        const restartButton = document.getElementById('restart-button');
        restartButton.addEventListener('click', () => {
            this.game.newGame();
        });
    }
}

