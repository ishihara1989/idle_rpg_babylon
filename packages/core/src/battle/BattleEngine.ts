import type { 
    BattleState, 
    BattleConfig, 
    BattleUnit, 
    BattleLog,
    CharacterClass,
    Enemy 
} from '../types/common';
import { BattleCalculations } from '../utils/battleCalculations';

export class BattleEngine {
    private state: BattleState;
    private characterClasses: CharacterClass[];
    private enemies: Enemy[];
    private onStateChange?: (state: BattleState) => void;

    constructor(
        characterClasses: CharacterClass[], 
        enemies: Enemy[],
        onStateChange?: (state: BattleState) => void
    ) {
        this.characterClasses = characterClasses;
        this.enemies = enemies;
        this.onStateChange = onStateChange;
        this.state = {
            allies: [],
            enemies: [],
            isActive: false,
            startTime: 0,
            currentTime: 0,
            logs: []
        };
    }

    startBattle(config: BattleConfig): void {
        if (this.state.isActive) {
            throw new Error('Battle is already active');
        }

        const { allies, enemies } = BattleCalculations.initializeBattleUnits(
            config, 
            this.characterClasses, 
            this.enemies
        );

        const currentTime = Date.now();
        this.state = {
            allies,
            enemies,
            isActive: true,
            startTime: currentTime,
            currentTime,
            logs: [{
                timestamp: currentTime,
                type: 'start',
                message: `戦闘開始！ 味方${allies.length}体 vs 敵${enemies.length}体`
            }]
        };

        this.notifyStateChange();
    }

    update(_deltaTime: number): void {
        if (!this.state.isActive) return;

        this.state.currentTime = Date.now();
        
        this.processAttacks(this.state.allies, this.state.enemies);
        this.processAttacks(this.state.enemies, this.state.allies);

        if (BattleCalculations.isBattleOver(this.state.allies, this.state.enemies)) {
            this.endBattle();
        }

        this.notifyStateChange();
    }

    private processAttacks(attackers: BattleUnit[], targets: BattleUnit[]): void {
        const currentTime = this.state.currentTime;

        for (const attacker of attackers) {
            if (!BattleCalculations.canAttack(attacker, currentTime)) continue;

            const target = BattleCalculations.getRandomTarget(targets);
            if (!target) continue;

            const damage = BattleCalculations.calculateDamage(attacker, target);
            BattleCalculations.applyDamage(target, damage);

            attacker.lastAttackTime = currentTime;

            const log: BattleLog = {
                timestamp: currentTime,
                type: 'attack',
                attackerId: attacker.id,
                targetId: target.id,
                damage,
                message: `${attacker.nameJp}が${target.nameJp}に${damage}のダメージを与えた！`
            };

            this.state.logs.push(log);

            if (!target.isAlive) {
                const defeatLog: BattleLog = {
                    timestamp: currentTime,
                    type: 'defeat',
                    targetId: target.id,
                    message: `${target.nameJp}が倒れた！`
                };
                this.state.logs.push(defeatLog);
            }
        }
    }

    private endBattle(): void {
        const winner = BattleCalculations.getBattleWinner(this.state.allies, this.state.enemies);
        this.state.isActive = false;

        const message = winner === 'ally' ? '勝利！' : winner === 'enemy' ? '敗北！' : '引き分け';
        const victoryLog: BattleLog = {
            timestamp: this.state.currentTime,
            type: 'victory',
            message
        };

        this.state.logs.push(victoryLog);
    }

    private notifyStateChange(): void {
        if (this.onStateChange) {
            this.onStateChange({ ...this.state });
        }
    }

    getState(): BattleState {
        return { ...this.state };
    }

    isActive(): boolean {
        return this.state.isActive;
    }

    stopBattle(): void {
        if (this.state.isActive) {
            this.state.isActive = false;
            this.state.logs.push({
                timestamp: this.state.currentTime,
                type: 'victory',
                message: '戦闘を中止しました'
            });
            this.notifyStateChange();
        }
    }

    getRecentLogs(count: number = 10): BattleLog[] {
        return this.state.logs.slice(-count);
    }

    dispose(): void {
        this.stopBattle();
        this.onStateChange = undefined;
    }
}