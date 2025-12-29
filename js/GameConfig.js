/**
 * Central Game Configuration
 * All physics and game parameters in one place
 */

export const GameConfig = {
    // ===================
    // PHYSICS
    // ===================
    physics: {
        gravity: 120,              // pixels per second squared
        windMultiplier: 1.5,       // wind effect strength
        
        // Velocity = baseVelocity + (power * velocityMultiplier)
        baseVelocity: 150,         // minimum velocity at 0% power
        velocityMultiplier: 4,     // how much power affects velocity
    },
    
    // ===================
    // PROJECTILE
    // ===================
    projectile: {
        radius: 14,                // cannonball size
        trailLength: 50,           // number of trail points
        safeTime: 0.3,             // seconds before own castle collision counts
    },
    
    // ===================
    // CONTROLS
    // ===================
    controls: {
        minPower: 10,
        maxPower: 100,
        defaultPower: 50,
        
        minAngle: 0,
        maxAngle: 90,
        defaultAngle: 45,
    },
    
    // ===================
    // WIND
    // ===================
    wind: {
        minWind: -5,
        maxWind: 5,
    },
    
    // ===================
    // CASTLE
    // ===================
    castle: {
        widthPercent: 0.50,        // castle width as % of screen
        maxWidth: 150,
        heightPercent: 0.35,       // castle height as % of screen  
        maxHeight: 200,
        margin: 30,                // distance from screen edge
    },
    
    // ===================
    // CANNON
    // ===================
    cannon: {
        barrelLengthMultiplier: 2, // barrel length relative to cannon width
    },
    
    // ===================
    // DEBUG
    // ===================
    debug: {
        trajectorySimulationSteps: 400,
        trajectoryTimestep: 0.02,
    },
};

// Helper function to calculate velocity from power
export function calculateVelocity(power) {
    const { baseVelocity, velocityMultiplier } = GameConfig.physics;
    return baseVelocity + power * velocityMultiplier;
}

// Helper function to calculate wind force from wind value
export function calculateWindForce(wind) {
    return wind * GameConfig.physics.windMultiplier;
}

