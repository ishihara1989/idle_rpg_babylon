// Math utility functions
export const MathUtils = {
    clamp: (value: number, min: number, max: number): number => {
        return Math.min(Math.max(value, min), max);
    },
    
    lerp: (a: number, b: number, t: number): number => {
        return a + (b - a) * t;
    },
    
    random: (min: number, max: number): number => {
        return Math.random() * (max - min) + min;
    },

    calculateExperienceForLevel: (level: number): number => {
        if (level < 1) return 0;
        return Math.max((level + 8) * (level + 8) - 90, 0);
    },

    calculateLevelFromExperience: (xp: number): number => {
        if (xp < 0) return 1;
        if (xp === 0) return 1;
        
        const level = Math.floor(Math.sqrt(xp + 90) - 8);
        return Math.max(level, 1);
    },

    calculateExperienceToNextLevel: (currentXp: number): number => {
        const currentLevel = MathUtils.calculateLevelFromExperience(currentXp);
        const nextLevel = currentLevel + 1;
        const xpForNextLevel = MathUtils.calculateExperienceForLevel(nextLevel);
        return xpForNextLevel - currentXp;
    }
};