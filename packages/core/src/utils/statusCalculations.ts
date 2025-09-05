import { MathUtils } from './math';
import type { CharacterSaveData, CharacterRuntimeStatus, CharacterStats, LevelGrowthStats, CalculatedStats } from '../types/common';

export const StatusCalculations = {
    calculateCharacterRuntimeStatus: (saveData: CharacterSaveData): CharacterRuntimeStatus => {
        const level = MathUtils.calculateLevelFromExperience(saveData.experience);
        const experienceToNextLevel = MathUtils.calculateExperienceToNextLevel(saveData.experience);

        return {
            id: saveData.id,
            level,
            experience: saveData.experience,
            experienceToNextLevel,
            isUnlocked: saveData.isUnlocked
        };
    },

    calculateMultipleCharacterRuntimeStatus: (saveDataArray: CharacterSaveData[]): CharacterRuntimeStatus[] => {
        return saveDataArray.map(saveData => StatusCalculations.calculateCharacterRuntimeStatus(saveData));
    },

    getNextLevelRequirement: (currentLevel: number): number => {
        return MathUtils.calculateExperienceForLevel(currentLevel + 1);
    },

    getLevelProgress: (experience: number): { level: number; progress: number; progressPercent: number } => {
        const level = MathUtils.calculateLevelFromExperience(experience);
        const currentLevelXp = MathUtils.calculateExperienceForLevel(level);
        const nextLevelXp = MathUtils.calculateExperienceForLevel(level + 1);
        const progress = experience - currentLevelXp;
        const totalNeeded = nextLevelXp - currentLevelXp;
        const progressPercent = totalNeeded > 0 ? (progress / totalNeeded) * 100 : 0;

        return {
            level,
            progress,
            progressPercent
        };
    },

    calculateStatsWithLevel: (initialStats: CharacterStats, levelGrowth: LevelGrowthStats, level: number): CharacterStats => {
        const levelBonus = level - 1; // No bonus at level 1
        
        return {
            strength: Math.floor(initialStats.strength + (levelGrowth.strength * levelBonus)),
            intelligence: Math.floor(initialStats.intelligence + (levelGrowth.intelligence * levelBonus)),
            stamina: Math.floor(initialStats.stamina + (levelGrowth.stamina * levelBonus)),
            spirit: Math.floor(initialStats.spirit + (levelGrowth.spirit * levelBonus))
        };
    },

    calculateStats: (baseStats: CharacterStats): CalculatedStats => {
        return {
            hp: baseStats.stamina * 10,
            mp: baseStats.spirit * 10,
            physicalAttack: baseStats.strength * 3,
            magicAttack: baseStats.intelligence * 3
        };
    }
};