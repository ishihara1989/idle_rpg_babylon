import { describe, it, expect } from 'vitest';
import { StatusCalculations } from './statusCalculations';
import type { CharacterSaveData, CharacterStats, LevelGrowthStats } from '../types/common';

describe('StatusCalculations', () => {
  const mockSaveData: CharacterSaveData = {
    id: 'warrior',
    isUnlocked: true,
    experience: 25
  };

  describe('calculateCharacterRuntimeStatus', () => {
    it('should convert save data to runtime status correctly', () => {
      const result = StatusCalculations.calculateCharacterRuntimeStatus(mockSaveData);
      
      expect(result.id).toBe('warrior');
      expect(result.isUnlocked).toBe(true);
      expect(result.experience).toBe(25);
      expect(result.level).toBe(2);
      expect(result.experienceToNextLevel).toBe(6);
    });

    it('should handle level 1 characters', () => {
      const level1SaveData: CharacterSaveData = {
        id: 'mage',
        isUnlocked: false,
        experience: 0
      };

      const result = StatusCalculations.calculateCharacterRuntimeStatus(level1SaveData);
      
      expect(result.level).toBe(1);
      expect(result.experienceToNextLevel).toBe(10);
    });

    it('should handle high level characters', () => {
      const highLevelSaveData: CharacterSaveData = {
        id: 'archer',
        isUnlocked: true,
        experience: 1000
      };

      const result = StatusCalculations.calculateCharacterRuntimeStatus(highLevelSaveData);
      
      expect(result.level).toBeGreaterThan(10);
      expect(result.experienceToNextLevel).toBeGreaterThan(0);
    });
  });

  describe('calculateMultipleCharacterRuntimeStatus', () => {
    it('should convert multiple save data entries', () => {
      const saveDataArray: CharacterSaveData[] = [
        { id: 'warrior', isUnlocked: true, experience: 10 },
        { id: 'mage', isUnlocked: false, experience: 0 },
        { id: 'archer', isUnlocked: true, experience: 54 }
      ];

      const results = StatusCalculations.calculateMultipleCharacterRuntimeStatus(saveDataArray);
      
      expect(results).toHaveLength(3);
      expect(results[0].level).toBe(2);
      expect(results[1].level).toBe(1);
      expect(results[2].level).toBe(4);
    });

    it('should handle empty array', () => {
      const results = StatusCalculations.calculateMultipleCharacterRuntimeStatus([]);
      expect(results).toEqual([]);
    });
  });

  describe('getNextLevelRequirement', () => {
    it('should return correct XP requirement for next level', () => {
      expect(StatusCalculations.getNextLevelRequirement(1)).toBe(10);
      expect(StatusCalculations.getNextLevelRequirement(2)).toBe(31);
      expect(StatusCalculations.getNextLevelRequirement(3)).toBe(54);
    });
  });

  describe('getLevelProgress', () => {
    it('should calculate level progress correctly', () => {
      const result = StatusCalculations.getLevelProgress(15);
      
      expect(result.level).toBe(2);
      expect(result.progress).toBe(5);
      expect(result.progressPercent).toBeCloseTo(23.81, 1);
    });

    it('should handle exact level boundaries', () => {
      const result = StatusCalculations.getLevelProgress(10);
      
      expect(result.level).toBe(2);
      expect(result.progress).toBe(0);
      expect(result.progressPercent).toBe(0);
    });

    it('should handle level 1 characters', () => {
      const result = StatusCalculations.getLevelProgress(5);
      
      expect(result.level).toBe(1);
      expect(result.progress).toBe(5);
      expect(result.progressPercent).toBe(50);
    });

    it('should calculate progress near level up', () => {
      const result = StatusCalculations.getLevelProgress(30);
      
      expect(result.level).toBe(2);
      expect(result.progress).toBe(20);
      expect(result.progressPercent).toBeCloseTo(95.24, 1);
    });
  });

  describe('calculateStats', () => {
    const mockStats: CharacterStats = {
      strength: 10,
      intelligence: 8,
      stamina: 12,
      spirit: 6
    };

    it('should calculate HP correctly (体力 x 10)', () => {
      const result = StatusCalculations.calculateStats(mockStats);
      expect(result.hp).toBe(120); // 12 * 10
    });

    it('should calculate MP correctly (精神力 x 10)', () => {
      const result = StatusCalculations.calculateStats(mockStats);
      expect(result.mp).toBe(60); // 6 * 10
    });

    it('should calculate physical attack correctly (力 x 3)', () => {
      const result = StatusCalculations.calculateStats(mockStats);
      expect(result.physicalAttack).toBe(30); // 10 * 3
    });

    it('should calculate magic attack correctly (知能 x 3)', () => {
      const result = StatusCalculations.calculateStats(mockStats);
      expect(result.magicAttack).toBe(24); // 8 * 3
    });

    it('should handle zero stats', () => {
      const zeroStats: CharacterStats = {
        strength: 0,
        intelligence: 0,
        stamina: 0,
        spirit: 0
      };

      const result = StatusCalculations.calculateStats(zeroStats);
      expect(result.hp).toBe(0);
      expect(result.mp).toBe(0);
      expect(result.physicalAttack).toBe(0);
      expect(result.magicAttack).toBe(0);
    });

    it('should handle high stats', () => {
      const highStats: CharacterStats = {
        strength: 100,
        intelligence: 99,
        stamina: 80,
        spirit: 90
      };

      const result = StatusCalculations.calculateStats(highStats);
      expect(result.hp).toBe(800); // 80 * 10
      expect(result.mp).toBe(900); // 90 * 10
      expect(result.physicalAttack).toBe(300); // 100 * 3
      expect(result.magicAttack).toBe(297); // 99 * 3
    });
  });

  describe('calculateStatsWithLevel', () => {
    const warriorStats: CharacterStats = {
      strength: 15,
      intelligence: 8,
      stamina: 14,
      spirit: 6
    };

    const warriorGrowth: LevelGrowthStats = {
      strength: 3.2,
      intelligence: 1.1,
      stamina: 2.8,
      spirit: 0.9
    };

    it('should return initial stats for level 1', () => {
      const result = StatusCalculations.calculateStatsWithLevel(warriorStats, warriorGrowth, 1);

      expect(result.strength).toBe(15);
      expect(result.intelligence).toBe(8);
      expect(result.stamina).toBe(14);
      expect(result.spirit).toBe(6);
    });

    it('should calculate stats correctly for level 2', () => {
      const result = StatusCalculations.calculateStatsWithLevel(warriorStats, warriorGrowth, 2);

      expect(result.strength).toBe(18); // 15 + floor(3.2 * 1)
      expect(result.intelligence).toBe(9); // 8 + floor(1.1 * 1)
      expect(result.stamina).toBe(16); // 14 + floor(2.8 * 1)
      expect(result.spirit).toBe(6); // 6 + floor(0.9 * 1)
    });

    it('should calculate stats correctly for level 5', () => {
      const result = StatusCalculations.calculateStatsWithLevel(warriorStats, warriorGrowth, 5);

      expect(result.strength).toBe(27); // 15 + floor(3.2 * 4)
      expect(result.intelligence).toBe(12); // 8 + floor(1.1 * 4)
      expect(result.stamina).toBe(25); // 14 + floor(2.8 * 4)
      expect(result.spirit).toBe(9); // 6 + floor(0.9 * 4)
    });

    it('should calculate stats correctly for level 10', () => {
      const result = StatusCalculations.calculateStatsWithLevel(warriorStats, warriorGrowth, 10);

      expect(result.strength).toBe(43); // 15 + floor(3.2 * 9)
      expect(result.intelligence).toBe(17); // 8 + floor(1.1 * 9)
      expect(result.stamina).toBe(39); // 14 + floor(2.8 * 9)
      expect(result.spirit).toBe(14); // 6 + floor(0.9 * 9)
    });

    it('should handle mage growth pattern correctly', () => {
      const mageStats: CharacterStats = {
        strength: 6,
        intelligence: 15,
        stamina: 8,
        spirit: 14
      };

      const mageGrowth: LevelGrowthStats = {
        strength: 0.8,
        intelligence: 3.4,
        stamina: 1.2,
        spirit: 3.0
      };

      const result = StatusCalculations.calculateStatsWithLevel(mageStats, mageGrowth, 5);

      expect(result.strength).toBe(9); // 6 + floor(0.8 * 4)
      expect(result.intelligence).toBe(28); // 15 + floor(3.4 * 4)
      expect(result.stamina).toBe(12); // 8 + floor(1.2 * 4)
      expect(result.spirit).toBe(26); // 14 + floor(3.0 * 4)
    });

    it('should handle enchantress growth pattern correctly', () => {
      const enchantressStats: CharacterStats = {
        strength: 5,
        intelligence: 16,
        stamina: 7,
        spirit: 15
      };

      const enchantressGrowth: LevelGrowthStats = {
        strength: 0.6,
        intelligence: 3.6,
        stamina: 1.0,
        spirit: 3.2
      };

      const result = StatusCalculations.calculateStatsWithLevel(enchantressStats, enchantressGrowth, 10);

      expect(result.strength).toBe(10); // 5 + floor(0.6 * 9)
      expect(result.intelligence).toBe(48); // 16 + floor(3.6 * 9)
      expect(result.stamina).toBe(16); // 7 + floor(1.0 * 9)
      expect(result.spirit).toBe(43); // 15 + floor(3.2 * 9)
    });

    it('should handle fractional growth values correctly', () => {
      const testStats: CharacterStats = {
        strength: 10,
        intelligence: 10,
        stamina: 10,
        spirit: 10
      };

      const testGrowth: LevelGrowthStats = {
        strength: 1.7,
        intelligence: 2.3,
        stamina: 0.5,
        spirit: 3.9
      };

      const result = StatusCalculations.calculateStatsWithLevel(testStats, testGrowth, 3);

      expect(result.strength).toBe(13); // 10 + floor(1.7 * 2)
      expect(result.intelligence).toBe(14); // 10 + floor(2.3 * 2)
      expect(result.stamina).toBe(11); // 10 + floor(0.5 * 2)
      expect(result.spirit).toBe(17); // 10 + floor(3.9 * 2)
    });

    it('should work with calculateStats for full stat calculations', () => {
      const level5Stats = StatusCalculations.calculateStatsWithLevel(warriorStats, warriorGrowth, 5);
      const derivedStats = StatusCalculations.calculateStats(level5Stats);

      expect(derivedStats.hp).toBe(250); // 25 * 10
      expect(derivedStats.mp).toBe(90); // 9 * 10
      expect(derivedStats.physicalAttack).toBe(81); // 27 * 3
      expect(derivedStats.magicAttack).toBe(36); // 12 * 3
    });
  });
});