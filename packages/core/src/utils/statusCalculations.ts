import { MathUtils } from './math';
import type { CharacterSaveData, CharacterRuntimeStatus } from '../types/common';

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
    }
};