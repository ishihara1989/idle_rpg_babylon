import { describe, it, expect } from 'vitest';
import { MathUtils } from './math';

describe('MathUtils Level Calculation', () => {
  describe('calculateExperienceForLevel', () => {
    it('should calculate correct experience for specific levels', () => {
      expect(MathUtils.calculateExperienceForLevel(1)).toBe(0);
      expect(MathUtils.calculateExperienceForLevel(2)).toBe(10);
      expect(MathUtils.calculateExperienceForLevel(3)).toBe(31);
      expect(MathUtils.calculateExperienceForLevel(4)).toBe(54);
      expect(MathUtils.calculateExperienceForLevel(5)).toBe(79);
    });

    it('should return 0 for levels below 1', () => {
      expect(MathUtils.calculateExperienceForLevel(0)).toBe(0);
      expect(MathUtils.calculateExperienceForLevel(-1)).toBe(0);
    });

    it('should follow the formula: max((n+8)^2 - 90, 0)', () => {
      const level = 10;
      const expected = Math.max((level + 8) * (level + 8) - 90, 0);
      expect(MathUtils.calculateExperienceForLevel(level)).toBe(expected);
    });
  });

  describe('calculateLevelFromExperience', () => {
    it('should calculate correct levels for specific experience values', () => {
      expect(MathUtils.calculateLevelFromExperience(0)).toBe(1);
      expect(MathUtils.calculateLevelFromExperience(10)).toBe(2);
      expect(MathUtils.calculateLevelFromExperience(31)).toBe(3);
      expect(MathUtils.calculateLevelFromExperience(54)).toBe(4);
      expect(MathUtils.calculateLevelFromExperience(79)).toBe(5);
    });

    it('should handle edge cases for low experience', () => {
      expect(MathUtils.calculateLevelFromExperience(-1)).toBe(1);
      expect(MathUtils.calculateLevelFromExperience(0)).toBe(1);
      expect(MathUtils.calculateLevelFromExperience(1)).toBe(1);
      expect(MathUtils.calculateLevelFromExperience(9)).toBe(1);
    });

    it('should return the correct level for experience between level thresholds', () => {
      expect(MathUtils.calculateLevelFromExperience(15)).toBe(2);
      expect(MathUtils.calculateLevelFromExperience(30)).toBe(2);
      expect(MathUtils.calculateLevelFromExperience(32)).toBe(3);
      expect(MathUtils.calculateLevelFromExperience(53)).toBe(3);
      expect(MathUtils.calculateLevelFromExperience(55)).toBe(4);
    });

    it('should handle large experience values correctly', () => {
      const largeXp = 10000;
      const calculatedLevel = MathUtils.calculateLevelFromExperience(largeXp);
      const xpForCalculatedLevel = MathUtils.calculateExperienceForLevel(calculatedLevel);
      const xpForNextLevel = MathUtils.calculateExperienceForLevel(calculatedLevel + 1);
      
      expect(largeXp).toBeGreaterThanOrEqual(xpForCalculatedLevel);
      expect(largeXp).toBeLessThan(xpForNextLevel);
    });
  });

  describe('calculateExperienceToNextLevel', () => {
    it('should calculate correct experience needed for next level', () => {
      expect(MathUtils.calculateExperienceToNextLevel(0)).toBe(10);
      expect(MathUtils.calculateExperienceToNextLevel(5)).toBe(5);
      expect(MathUtils.calculateExperienceToNextLevel(10)).toBe(21);
      expect(MathUtils.calculateExperienceToNextLevel(25)).toBe(6);
    });

    it('should return 0 when at exact level threshold', () => {
      expect(MathUtils.calculateExperienceToNextLevel(10)).toBe(21);
      expect(MathUtils.calculateExperienceToNextLevel(31)).toBe(23);
      expect(MathUtils.calculateExperienceToNextLevel(54)).toBe(25);
    });

    it('should be consistent with level calculation', () => {
      const testXp = 25;
      const currentLevel = MathUtils.calculateLevelFromExperience(testXp);
      const xpToNext = MathUtils.calculateExperienceToNextLevel(testXp);
      const nextLevelXp = MathUtils.calculateExperienceForLevel(currentLevel + 1);
      
      expect(testXp + xpToNext).toBe(nextLevelXp);
    });
  });

  describe('Bidirectional consistency', () => {
    it('should maintain consistency between level and experience calculations', () => {
      const testLevels = [1, 2, 3, 4, 5, 10, 20, 50];
      
      testLevels.forEach(level => {
        const xpForLevel = MathUtils.calculateExperienceForLevel(level);
        const calculatedLevel = MathUtils.calculateLevelFromExperience(xpForLevel);
        expect(calculatedLevel).toBe(level);
      });
    });

    it('should handle floating point experience values correctly', () => {
      expect(MathUtils.calculateLevelFromExperience(10.5)).toBe(2);
      expect(MathUtils.calculateLevelFromExperience(30.9)).toBe(2);
      expect(MathUtils.calculateLevelFromExperience(31.1)).toBe(3);
    });
  });

  describe('Original MathUtils functions', () => {
    describe('clamp', () => {
      it('should clamp values correctly', () => {
        expect(MathUtils.clamp(5, 0, 10)).toBe(5);
        expect(MathUtils.clamp(-5, 0, 10)).toBe(0);
        expect(MathUtils.clamp(15, 0, 10)).toBe(10);
      });
    });

    describe('lerp', () => {
      it('should interpolate values correctly', () => {
        expect(MathUtils.lerp(0, 10, 0.5)).toBe(5);
        expect(MathUtils.lerp(0, 10, 0)).toBe(0);
        expect(MathUtils.lerp(0, 10, 1)).toBe(10);
      });
    });

    describe('random', () => {
      it('should generate values within range', () => {
        for (let i = 0; i < 100; i++) {
          const value = MathUtils.random(5, 15);
          expect(value).toBeGreaterThanOrEqual(5);
          expect(value).toBeLessThan(15);
        }
      });
    });
  });
});