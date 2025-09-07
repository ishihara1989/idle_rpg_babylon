import { Scene } from '@babylonjs/core/scene';
import { BaseEditorMode } from './EditorMode';
import { 
    BattleEngine, 
    BattleState, 
    BattleConfig,
    getMasterData,
    CharacterClass,
    Enemy
} from '@idle-rpg/core';

export class BattleSimulatorMode extends BaseEditorMode {
    // @ts-ignore - Reserved for future 3D battle visualization
    private _scene: Scene;
    private battleEngine: BattleEngine | null = null;
    private battleState: BattleState | null = null;
    private allyConfigs: Array<{ characterClassId: string; level: number }> = [];
    private enemyConfigs: Array<{ enemyId: string }> = [];
    private characterClasses: CharacterClass[] = [];
    private enemies: Enemy[] = [];

    constructor(scene: Scene) {
        super(
            'battle-simulator',
            'Battle Simulator',
            'Simulate battles with configurable parties'
        );
        this._scene = scene;
        this.loadMasterData();
    }

    private loadMasterData(): void {
        console.log('BattleSimulatorMode: Loading master data...');
        const masterData = getMasterData();
        if (masterData) {
            this.characterClasses = masterData.characterClasses;
            this.enemies = masterData.enemies;
            console.log(`BattleSimulatorMode: Loaded ${this.characterClasses.length} character classes, ${this.enemies.length} enemies`);
        } else {
            console.warn('BattleSimulatorMode: Master data not available - using empty arrays');
            this.characterClasses = [];
            this.enemies = [];
        }
    }

    onActivate(): void {
        console.log('Battle Simulator Mode activated');
        // Re-check master data in case it was loaded after construction
        this.loadMasterData();
        this.setupDefaultConfigs();
    }

    onDeactivate(): void {
        if (this.battleEngine) {
            this.battleEngine.dispose();
            this.battleEngine = null;
        }
        this.battleState = null;
    }

    onUpdate(deltaTime: number): void {
        if (this.battleEngine?.isActive()) {
            this.battleEngine.update(deltaTime);
        }
    }

    private setupDefaultConfigs(): void {
        console.log(`BattleSimulatorMode: Setting up default configs with ${this.characterClasses.length} character classes, ${this.enemies.length} enemies`);
        
        if (this.characterClasses.length > 0 && this.allyConfigs.length === 0) {
            this.allyConfigs = [
                { characterClassId: this.characterClasses[0].id, level: 1 }
            ];
            console.log(`BattleSimulatorMode: Added default ally config: ${this.characterClasses[0].nameJp} (Level 1)`);
        }
        
        if (this.enemies.length > 0 && this.enemyConfigs.length === 0) {
            this.enemyConfigs = [
                { enemyId: this.enemies[0].id }
            ];
            console.log(`BattleSimulatorMode: Added default enemy config: ${this.enemies[0].nameJp}`);
        }
        
        if (this.characterClasses.length === 0) {
            console.warn('BattleSimulatorMode: No character classes available - battle simulator will not work properly');
        }
        
        if (this.enemies.length === 0) {
            console.warn('BattleSimulatorMode: No enemies available - battle simulator will not work properly');
        }
    }

    private startBattle(): void {
        if (this.allyConfigs.length === 0 || this.enemyConfigs.length === 0) {
            alert('味方と敵の両方を設定してください');
            return;
        }

        const config: BattleConfig = {
            allies: this.allyConfigs,
            enemies: this.enemyConfigs
        };

        if (this.battleEngine) {
            this.battleEngine.dispose();
        }

        this.battleEngine = new BattleEngine(
            this.characterClasses,
            this.enemies,
            (state: BattleState) => {
                this.battleState = state;
                this.updateBattleDisplay();
            }
        );

        try {
            this.battleEngine.startBattle(config);
        } catch (error) {
            console.error('Battle start error:', error);
            alert('戦闘開始時にエラーが発生しました: ' + (error as Error).message);
        }
    }

    private stopBattle(): void {
        if (this.battleEngine) {
            this.battleEngine.stopBattle();
        }
    }

    private updateBattleDisplay(): void {
        const battleStatus = document.getElementById('battle-status');
        const battleLogs = document.getElementById('battle-logs');
        
        if (battleStatus && this.battleState) {
            this.renderBattleStatus(battleStatus);
        }
        
        if (battleLogs && this.battleState) {
            this.renderBattleLogs(battleLogs);
        }
    }

    private renderBattleStatus(container: HTMLElement): void {
        if (!this.battleState) return;

        container.innerHTML = `
            <div class="battle-teams">
                <div class="team allies">
                    <h4>味方</h4>
                    ${this.battleState.allies.map(unit => `
                        <div class="unit ${!unit.isAlive ? 'defeated' : ''}">
                            <div class="unit-name">${unit.nameJp}</div>
                            <div>HP: ${unit.currentHp}/${unit.maxHp}</div>
                            <div>攻撃力: ${unit.attack}</div>
                        </div>
                    `).join('')}
                </div>
                <div class="team enemies">
                    <h4>敵</h4>
                    ${this.battleState.enemies.map(unit => `
                        <div class="unit ${!unit.isAlive ? 'defeated' : ''}">
                            <div class="unit-name">${unit.nameJp}</div>
                            <div>HP: ${unit.currentHp}/${unit.maxHp}</div>
                            <div>攻撃力: ${unit.attack}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    private renderBattleLogs(container: HTMLElement): void {
        if (!this.battleState) return;

        const recentLogs = this.battleState.logs.slice(-20);
        container.innerHTML = `
            <div class="battle-log-container">
                ${recentLogs.map(log => `
                    <div class="log-message">
                        ${log.message}
                    </div>
                `).join('')}
            </div>
        `;
        const logContainer = container.querySelector('.battle-log-container');
        if (logContainer) {
            logContainer.scrollTop = logContainer.scrollHeight;
        }
    }

    renderSidebar(sidebarElement: HTMLElement): void {
        sidebarElement.innerHTML = `
            <style>
                .battle-simulator-controls {
                    padding: 12px;
                    height: 100%;
                    display: flex;
                    flex-direction: column;
                    box-sizing: border-box;
                }
                .battle-simulator-controls h3, .battle-simulator-controls h4 {
                    margin: 0 0 12px 0;
                    color: white;
                }
                .battle-simulator-controls .section {
                    margin-bottom: 16px;
                }
                .battle-simulator-controls .config-list {
                    max-height: 180px;
                    overflow-y: auto;
                    margin-bottom: 8px;
                    padding-right: 4px; /* For scrollbar */
                }
                .battle-simulator-controls .config-item {
                    margin-bottom: 8px;
                    padding: 8px;
                    background: #2d2d2d;
                    border: 1px solid #3c3c3c;
                    border-radius: 4px;
                }
                .battle-simulator-controls .config-item-row {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                }
                .battle-simulator-controls select,
                .battle-simulator-controls input[type="number"] {
                    width: 100%;
                    box-sizing: border-box;
                    background: #1e1e1e;
                    color: white;
                    border: 1px solid #3c3c3c;
                    padding: 6px 8px;
                    border-radius: 4px;
                }
                .battle-simulator-controls .config-item-row select,
                .battle-simulator-controls .config-item-row input {
                    flex: 1;
                    min-width: 50px; /* Prevent shrinking too much */
                }
                .battle-simulator-controls .config-item-row label {
                    width: 40px;
                    font-size: 12px;
                    flex-shrink: 0;
                }
                .battle-simulator-controls .config-item-row button,
                .battle-simulator-controls .action-buttons button {
                    flex-shrink: 0;
                    padding: 6px 10px;
                    background: #0e639c;
                    border: none;
                    color: white;
                    border-radius: 4px;
                    cursor: pointer;
                    font-size: 12px;
                }
                 .battle-simulator-controls .add-button {
                    width: 100%;
                    padding: 8px;
                    background: #3a3a3a;
                 }
                .battle-simulator-controls .config-item-row button:hover,
                .battle-simulator-controls .action-buttons button:hover,
                .battle-simulator-controls .add-button:hover {
                    background: #1177bb;
                }
                .battle-simulator-controls .add-button:hover {
                    background: #4a4a4a;
                }
                .battle-simulator-controls .ally-level-input {
                    margin-top: 8px;
                }
                .battle-simulator-controls .action-buttons {
                    display: flex;
                    gap: 8px;
                }
                .battle-simulator-controls .action-buttons button {
                    flex: 1;
                }
                .battle-teams {
                    display: flex;
                    gap: 12px;
                }
                .team { flex: 1; }
                .unit {
                    margin-bottom: 8px; padding: 8px;
                    background: #2d2d2d; border: 1px solid #3c3c3c; border-radius: 4px;
                    font-size: 12px;
                }
                .unit.defeated { opacity: 0.5; background-color: #222; }
                .unit-name { font-weight: bold; color: #eee; }
                .battle-log-container {
                    height: 150px; overflow-y: auto;
                    background: #1e1e1e; border: 1px solid #3c3c3c; border-radius: 4px;
                    padding: 8px; font-size: 12px;
                }
                .log-message { margin-bottom: 4px; }
            </style>
            <div class="battle-simulator-controls">
                <h3>戦闘シミュレーター</h3>
                
                <div class="section">
                    <h4>味方設定 (1-6体)</h4>
                    ${this.characterClasses.length > 0 ? `
                        <div id="ally-config" class="config-list">
                            ${this.renderAllyConfig()}
                        </div>
                        <button id="add-ally" class="add-button" ${this.allyConfigs.length >= 6 ? 'disabled' : ''}>味方を追加</button>
                    ` : `
                        <div style="color: #f48771; padding: 8px; font-size: 12px;">
                            キャラクタークラスのデータが読み込まれていません
                        </div>
                    `}
                </div>

                <div class="section">
                    <h4>敵設定 (1-16体)</h4>
                    ${this.enemies.length > 0 ? `
                        <div id="enemy-config" class="config-list">
                            ${this.renderEnemyConfig()}
                        </div>
                        <button id="add-enemy" class="add-button" ${this.enemyConfigs.length >= 16 ? 'disabled' : ''}>敵を追加</button>
                    ` : `
                        <div style="color: #f48771; padding: 8px; font-size: 12px;">
                            敵のデータが読み込まれていません
                        </div>
                    `}
                </div>

                <div class="section action-buttons">
                    <button id="start-battle" ${this.battleEngine?.isActive() || this.characterClasses.length === 0 || this.enemies.length === 0 ? 'disabled' : ''}>戦闘開始</button>
                    <button id="stop-battle" ${!this.battleEngine?.isActive() ? 'disabled' : ''}>戦闘停止</button>
                </div>

                <div class="section" style="flex: 1; display: flex; flex-direction: column; min-height: 100px;">
                    <h4>戦闘状況</h4>
                    <div id="battle-status" style="flex: 1; overflow-y: auto; padding-right: 4px;"></div>
                </div>

                <div class="section">
                    <h4>戦闘ログ</h4>
                    <div id="battle-logs"></div>
                </div>
            </div>
        `;

        this.attachEventListeners();
    }

    private renderAllyConfig(): string {
        return this.allyConfigs.map((config, index) => `
            <div class="config-item ally-config-item">
                <select data-ally-index="${index}" data-field="characterClassId">
                    ${this.characterClasses.map(cc => `
                        <option value="${cc.id}" ${cc.id === config.characterClassId ? 'selected' : ''}>${cc.nameJp}</option>
                    `).join('')}
                </select>
                <div class="config-item-row ally-level-input">
                    <label>レベル:</label>
                    <input type="number" min="1" max="100" value="${config.level}" data-ally-index="${index}" data-field="level">
                    <button data-ally-index="${index}" class="remove-ally">削除</button>
                </div>
            </div>
        `).join('');
    }

    private renderEnemyConfig(): string {
        return this.enemyConfigs.map((config, index) => `
            <div class="config-item enemy-config-item">
                <div class="config-item-row">
                    <select data-enemy-index="${index}" data-field="enemyId">
                        ${this.enemies.map(enemy => `
                            <option value="${enemy.id}" ${enemy.id === config.enemyId ? 'selected' : ''}>${enemy.nameJp}</option>
                        `).join('')}
                    </select>
                    <button data-enemy-index="${index}" class="remove-enemy">削除</button>
                </div>
            </div>
        `).join('');
    }

    private attachEventListeners(): void {
        const sidebar = document.querySelector('.sidebar') as HTMLElement;
        if (!sidebar) return;

        sidebar.querySelector('#add-ally')?.addEventListener('click', () => {
            if (this.allyConfigs.length < 6 && this.characterClasses.length > 0) {
                this.allyConfigs.push({
                    characterClassId: this.characterClasses[0].id,
                    level: 1
                });
                this.renderSidebar(sidebar);
            }
        });

        sidebar.querySelector('#add-enemy')?.addEventListener('click', () => {
            if (this.enemyConfigs.length < 16 && this.enemies.length > 0) {
                this.enemyConfigs.push({
                    enemyId: this.enemies[0].id
                });
                this.renderSidebar(sidebar);
            }
        });

        sidebar.querySelector('#start-battle')?.addEventListener('click', () => {
            this.startBattle();
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#stop-battle')?.addEventListener('click', () => {
            this.stopBattle();
            this.renderSidebar(sidebar);
        });

        sidebar.addEventListener('change', (e) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'SELECT' || target.tagName === 'INPUT') {
                this.handleConfigChange(target as HTMLInputElement | HTMLSelectElement);
            }
        });

        sidebar.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            if (target.classList.contains('remove-ally')) {
                const index = parseInt(target.dataset.allyIndex || '0');
                this.allyConfigs.splice(index, 1);
                this.renderSidebar(sidebar);
            } else if (target.classList.contains('remove-enemy')) {
                const index = parseInt(target.dataset.enemyIndex || '0');
                this.enemyConfigs.splice(index, 1);
                this.renderSidebar(sidebar);
            }
        });
    }

    private handleConfigChange(element: HTMLInputElement | HTMLSelectElement): void {
        const allyIndex = element.dataset.allyIndex;
        const enemyIndex = element.dataset.enemyIndex;
        const field = element.dataset.field;

        if (allyIndex !== undefined && field) {
            const index = parseInt(allyIndex);
            if (field === 'characterClassId') {
                this.allyConfigs[index].characterClassId = element.value;
            } else if (field === 'level') {
                this.allyConfigs[index].level = parseInt(element.value) || 1;
            }
        } else if (enemyIndex !== undefined && field === 'enemyId') {
            const index = parseInt(enemyIndex);
            this.enemyConfigs[index].enemyId = element.value;
        }
    }

    dispose(): void {
        super.dispose();
        if (this.battleEngine) {
            this.battleEngine.dispose();
            this.battleEngine = null;
        }
    }
}