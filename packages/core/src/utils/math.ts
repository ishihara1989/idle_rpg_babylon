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
    }
};