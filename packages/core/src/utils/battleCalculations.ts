import type { 
    CharacterClass, 
    Enemy, 
    BattleUnit, 
    BattleConfig
} from '../types/common';
import { StatusCalculations } from './statusCalculations';

export const BattleCalculations = {
    createAllyBattleUnit: (
        characterClass: CharacterClass, 
        level: number, 
        index: number
    ): BattleUnit => {
        
        const statsAtLevel = StatusCalculations.calculateStatsWithLevel(
            characterClass.initialStats,
            characterClass.levelGrowth,
            level
        );
        const calculatedStats = StatusCalculations.calculateStats(statsAtLevel);
        
        const unit: BattleUnit = {
            id: `ally_${characterClass.id}_${index}`,
            name: characterClass.name,
            nameJp: characterClass.nameJp,
            currentHp: calculatedStats.hp,
            maxHp: calculatedStats.hp,
            attack: Math.max(calculatedStats.physicalAttack, calculatedStats.magicAttack),
            isAlive: true,
            team: 'ally' as const,
            attackInterval: 1000,
            imagePath: characterClass.imagePath
        };
        
        return unit;
    },

    createEnemyBattleUnit: (enemy: Enemy, index: number): BattleUnit => {
        
        const unit: BattleUnit = {
            id: `enemy_${enemy.id}_${index}`,
            name: enemy.name,
            nameJp: enemy.nameJp,
            currentHp: enemy.stats.hp,
            maxHp: enemy.stats.hp,
            attack: enemy.stats.attack,
            isAlive: true,
            team: 'enemy' as const,
            attackInterval: 1100,
            imagePath: enemy.imagePath
        };
        
        return unit;
    },

    initializeBattleUnits: (
        config: BattleConfig,
        characterClasses: CharacterClass[],
        enemies: Enemy[]
    ): { allies: BattleUnit[]; enemies: BattleUnit[] } => {
        const allies = config.allies.map((allyConfig, index) => {
            const characterClass = characterClasses.find(cc => cc.id === allyConfig.characterClassId);
            if (!characterClass) {
                throw new Error(`Character class not found: ${allyConfig.characterClassId}`);
            }
            return BattleCalculations.createAllyBattleUnit(characterClass, allyConfig.level, index);
        });

        const enemyUnits = config.enemies.map((enemyConfig, index) => {
            const enemy = enemies.find(e => e.id === enemyConfig.enemyId);
            if (!enemy) {
                throw new Error(`Enemy not found: ${enemyConfig.enemyId}`);
            }
            return BattleCalculations.createEnemyBattleUnit(enemy, index);
        });

        return { allies, enemies: enemyUnits };
    },

    calculateDamage: (attacker: BattleUnit, _target: BattleUnit): number => {
        const baseDamage = attacker.attack;
        const variation = Math.random() * 0.4 + 0.8;
        return Math.max(1, Math.floor(baseDamage * variation));
    },

    applyDamage: (target: BattleUnit, damage: number): void => {
        target.currentHp = Math.max(0, target.currentHp - damage);
        target.isAlive = target.currentHp > 0;
    },

    getAliveUnits: (units: BattleUnit[]): BattleUnit[] => {
        return units.filter(unit => unit.isAlive);
    },

    getRandomTarget: (targets: BattleUnit[]): BattleUnit | null => {
        const aliveTargets = BattleCalculations.getAliveUnits(targets);
        if (aliveTargets.length === 0) return null;
        
        const randomIndex = Math.floor(Math.random() * aliveTargets.length);
        return aliveTargets[randomIndex];
    },

    canAttack: (unit: BattleUnit, currentTime: number): boolean => {
        if (!unit.isAlive) return false;
        if (!unit.lastAttackTime) return true;
        return (currentTime - unit.lastAttackTime) >= unit.attackInterval;
    },

    isBattleOver: (allies: BattleUnit[], enemies: BattleUnit[]): boolean => {
        const aliveAllies = BattleCalculations.getAliveUnits(allies);
        const aliveEnemies = BattleCalculations.getAliveUnits(enemies);
        return aliveAllies.length === 0 || aliveEnemies.length === 0;
    },

    getBattleWinner: (allies: BattleUnit[], enemies: BattleUnit[]): 'ally' | 'enemy' | null => {
        const aliveAllies = BattleCalculations.getAliveUnits(allies);
        const aliveEnemies = BattleCalculations.getAliveUnits(enemies);
        
        if (aliveAllies.length > 0 && aliveEnemies.length === 0) return 'ally';
        if (aliveEnemies.length > 0 && aliveAllies.length === 0) return 'enemy';
        return null;
    }
};