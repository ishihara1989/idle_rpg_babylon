import { describe, it, expect } from 'vitest';
import { StatusCalculations } from './statusCalculations';
import type { CharacterSaveData } from '../types/common';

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
});