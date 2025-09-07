import { Scene } from '@babylonjs/core/scene';
import { BaseEditorMode } from './EditorMode';
import { 
    BattleEngine, 
    BattleState, 
    BattleConfig,
    getMasterData,
    CharacterClass,
    Enemy,
    StageData,
    SubStage,
    Wave
} from '@idle-rpg/core';

export class BattleSimulatorMode extends BaseEditorMode {
    // @ts-ignore - Reserved for future 3D battle visualization
    private _scene: Scene;
    private battleEngine: BattleEngine | null = null;
    private battleState: BattleState | null = null;
    private allyConfigs: Array<{ characterClassId: string; level: number }> = [];
    private characterClasses: CharacterClass[] = [];
    private enemies: Enemy[] = [];
    private stageData: StageData = { regions: [] };
    
    // Stage progression state
    private selectedRegionId: string = '';
    private selectedSubStageId: string = '';
    private currentWaveIndex: number = 0;
    private stageProgressionState: 'selecting' | 'battling' | 'wave-cleared' | 'stage-complete' = 'selecting';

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
            this.stageData = masterData.stages;
            console.log(`BattleSimulatorMode: Loaded ${this.characterClasses.length} character classes, ${this.enemies.length} enemies, ${this.stageData.regions.length} regions`);
        } else {
            console.warn('BattleSimulatorMode: Master data not available - using empty arrays');
            this.characterClasses = [];
            this.enemies = [];
            this.stageData = { regions: [] };
        }
    }

    onActivate(): void {
        console.log('Battle Simulator Mode activated');
        // Re-check master data in case it was loaded after construction
        this.loadMasterData();
        this.setupDefaultConfigs();
        
        // Show the battle display
        const battleDisplay = document.getElementById('battle-display');
        if (battleDisplay) {
            battleDisplay.style.display = 'flex';
        }
    }

    onDeactivate(): void {
        if (this.battleEngine) {
            this.battleEngine.dispose();
            this.battleEngine = null;
        }
        this.battleState = null;
        
        // Hide the battle display
        const battleDisplay = document.getElementById('battle-display');
        if (battleDisplay) {
            battleDisplay.style.display = 'none';
        }
    }

    onUpdate(deltaTime: number): void {
        if (this.battleEngine?.isActive()) {
            this.battleEngine.update(deltaTime);
        }
    }

    private setupDefaultConfigs(): void {
        console.log(`BattleSimulatorMode: Setting up default configs with ${this.characterClasses.length} character classes, ${this.enemies.length} enemies, ${this.stageData.regions.length} regions`);
        
        if (this.characterClasses.length > 0 && this.allyConfigs.length === 0) {
            this.allyConfigs = [
                { characterClassId: this.characterClasses[0].id, level: 1 }
            ];
            console.log(`BattleSimulatorMode: Added default ally config: ${this.characterClasses[0].nameJp} (Level 1)`);
        }
        
        // Set default stage selection
        if (this.stageData.regions.length > 0 && !this.selectedRegionId) {
            this.selectedRegionId = this.stageData.regions[0].id;
            if (this.stageData.regions[0].subStages.length > 0) {
                this.selectedSubStageId = this.stageData.regions[0].subStages[0].id;
            }
            this.currentWaveIndex = 0;
            console.log(`BattleSimulatorMode: Set default stage selection: ${this.selectedRegionId}/${this.selectedSubStageId}`);
        }
        
        if (this.characterClasses.length === 0) {
            console.warn('BattleSimulatorMode: No character classes available - battle simulator will not work properly');
        }
        
        if (this.stageData.regions.length === 0) {
            console.warn('BattleSimulatorMode: No stage data available - battle simulator will not work properly');
        }
    }

    private getCurrentStage(): SubStage | null {
        const region = this.stageData.regions.find(r => r.id === this.selectedRegionId);
        if (!region) return null;
        return region.subStages.find(s => s.id === this.selectedSubStageId) || null;
    }

    private getCurrentWave(): Wave | null {
        const stage = this.getCurrentStage();
        if (!stage || this.currentWaveIndex >= stage.waves.length) return null;
        return stage.waves[this.currentWaveIndex];
    }

    private getEnemyConfigsFromWave(wave: Wave): Array<{ enemyId: string }> {
        const enemyConfigs: Array<{ enemyId: string }> = [];
        for (const enemyComp of wave.enemies) {
            for (let i = 0; i < enemyComp.count; i++) {
                enemyConfigs.push({ enemyId: enemyComp.enemyId });
            }
        }
        return enemyConfigs;
    }

    private canProgressToNextWave(): boolean {
        const stage = this.getCurrentStage();
        return stage ? this.currentWaveIndex < stage.waves.length - 1 : false;
    }

    private progressToNextWave(): void {
        if (this.canProgressToNextWave()) {
            this.currentWaveIndex++;
            this.stageProgressionState = 'selecting';
            console.log(`Progressed to wave ${this.currentWaveIndex + 1}`);
        } else {
            this.stageProgressionState = 'stage-complete';
            console.log('Stage completed!');
        }
    }

    private resetStageProgression(): void {
        this.currentWaveIndex = 0;
        this.stageProgressionState = 'selecting';
    }

    private startBattle(): void {
        if (this.allyConfigs.length === 0) {
            alert('味方を設定してください');
            return;
        }

        const currentWave = this.getCurrentWave();
        if (!currentWave) {
            alert('有効なステージとウェーブを選択してください');
            return;
        }

        const enemyConfigs = this.getEnemyConfigsFromWave(currentWave);
        if (enemyConfigs.length === 0) {
            alert('選択されたウェーブに敵が設定されていません');
            return;
        }

        const config: BattleConfig = {
            allies: this.allyConfigs,
            enemies: enemyConfigs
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
                
                // Handle battle end and wave progression
                if (!state.isActive) {
                    this.handleBattleEnd(state);
                }
            }
        );

        try {
            this.battleEngine.startBattle(config);
            this.stageProgressionState = 'battling';
        } catch (error) {
            console.error('Battle start error:', error);
            alert('戦闘開始時にエラーが発生しました: ' + (error as Error).message);
        }
    }

    private handleBattleEnd(state: BattleState): void {
        const alliesAlive = state.allies.some(unit => unit.isAlive);
        const enemiesAlive = state.enemies.some(unit => unit.isAlive);
        
        if (alliesAlive && !enemiesAlive) {
            // Victory - check if we can progress to next wave
            if (this.canProgressToNextWave()) {
                this.stageProgressionState = 'wave-cleared';
            } else {
                this.stageProgressionState = 'stage-complete';
            }
        } else {
            // Defeat - reset to selection state
            this.stageProgressionState = 'selecting';
        }
        
        // Update UI to reflect new state
        setTimeout(() => {
            this.renderSidebar(document.querySelector('.sidebar') as HTMLElement);
        }, 100);
    }

    private stopBattle(): void {
        if (this.battleEngine) {
            this.battleEngine.stopBattle();
        }
    }

    private updateBattleDisplay(): void {
        const battleUnits = document.getElementById('battle-units');
        const battleLogs = document.getElementById('battle-logs-display');
        
        if (battleUnits && this.battleState) {
            this.renderBattleUnits(battleUnits);
        }
        
        if (battleLogs && this.battleState) {
            this.renderBattleLogs(battleLogs);
        }
    }

    private renderBattleUnits(container: HTMLElement): void {
        if (!this.battleState) return;

        const getImageUrl = (unit: any) => {
            if (!unit.imagePath) return null;
            if (unit.team === 'ally') {
                return `/shared-data/images/character/${unit.imagePath}`;
            } else {
                return `/shared-data/images/mob/${unit.imagePath}`;
            }
        };

        const getHpPercentage = (unit: any) => {
            return (unit.currentHp / unit.maxHp) * 100;
        };

        const getHpClass = (percentage: number) => {
            if (percentage <= 25) return 'low';
            if (percentage <= 60) return 'medium';
            return '';
        };

        container.innerHTML = `
            <div class="unit-section allies">
                <h5>味方</h5>
                <div class="unit-list">
                    ${this.battleState.allies.map(unit => {
                        const imageUrl = getImageUrl(unit);
                        const hpPercentage = getHpPercentage(unit);
                        const hpClass = getHpClass(hpPercentage);
                        
                        return `
                            <div class="unit-item ${!unit.isAlive ? 'defeated' : ''}">
                                <div class="unit-image">
                                    ${imageUrl ? `<img src="${imageUrl}" alt="${unit.nameJp}" onerror="this.style.display='none'">` : '👤'}
                                </div>
                                <div class="unit-info">
                                    <div class="unit-name">${unit.nameJp}</div>
                                    <div class="unit-stats">ATK: ${unit.attack}</div>
                                    <div class="hp-bar">
                                        <div class="hp-fill ${hpClass}" style="width: ${hpPercentage}%"></div>
                                    </div>
                                    <div class="unit-stats">${unit.currentHp}/${unit.maxHp} HP</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
            <div class="unit-section enemies">
                <h5>敵</h5>
                <div class="unit-list">
                    ${this.battleState.enemies.map(unit => {
                        const imageUrl = getImageUrl(unit);
                        const hpPercentage = getHpPercentage(unit);
                        const hpClass = getHpClass(hpPercentage);
                        
                        return `
                            <div class="unit-item ${!unit.isAlive ? 'defeated' : ''}">
                                <div class="unit-image">
                                    ${imageUrl ? `<img src="${imageUrl}" alt="${unit.nameJp}" onerror="this.style.display='none'">` : '👹'}
                                </div>
                                <div class="unit-info">
                                    <div class="unit-name">${unit.nameJp}</div>
                                    <div class="unit-stats">ATK: ${unit.attack}</div>
                                    <div class="hp-bar">
                                        <div class="hp-fill ${hpClass}" style="width: ${hpPercentage}%"></div>
                                    </div>
                                    <div class="unit-stats">${unit.currentHp}/${unit.maxHp} HP</div>
                                </div>
                            </div>
                        `;
                    }).join('')}
                </div>
            </div>
        `;
    }

    private renderBattleLogs(container: HTMLElement): void {
        if (!this.battleState) return;

        const recentLogs = this.battleState.logs.slice(-30);
        container.innerHTML = recentLogs.map(log => `
            <div class="log-entry ${log.type}">
                ${log.message}
            </div>
        `).join('');
        
        container.scrollTop = container.scrollHeight;
    }

    renderSidebar(sidebarElement: HTMLElement): void {
        const currentStage = this.getCurrentStage();
        const currentWave = this.getCurrentWave();
        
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
                    flex-wrap: wrap;
                }
                .battle-simulator-controls .action-buttons button {
                    flex: 1;
                    min-width: 80px;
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
                .stage-info {
                    background: #2d2d2d;
                    border: 1px solid #3c3c3c;
                    border-radius: 4px;
                    padding: 8px;
                    margin-bottom: 8px;
                    font-size: 12px;
                }
                .stage-info .current-wave {
                    color: #4CAF50;
                    font-weight: bold;
                }
                .completion-message {
                    background: #4CAF50;
                    color: white;
                    padding: 8px;
                    border-radius: 4px;
                    text-align: center;
                    font-weight: bold;
                }
                .victory-message {
                    background: #2196F3;
                    color: white;
                    padding: 8px;
                    border-radius: 4px;
                    text-align: center;
                    font-weight: bold;
                }
                .stage-selection {
                    margin-bottom: 8px;
                }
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
                    <h4>ステージ選択</h4>
                    ${this.stageData.regions.length > 0 ? `
                        <div class="stage-selection">
                            <label style="display: block; margin-bottom: 4px; font-size: 12px; color: white;">地域:</label>
                            <select id="region-select">
                                ${this.stageData.regions.map(region => `
                                    <option value="${region.id}" ${region.id === this.selectedRegionId ? 'selected' : ''}>
                                        ${region.nameJp}
                                    </option>
                                `).join('')}
                            </select>
                        </div>
                        <div class="stage-selection">
                            <label style="display: block; margin-bottom: 4px; font-size: 12px; color: white;">サブステージ:</label>
                            <select id="substage-select">
                                ${this.renderSubStageOptions()}
                            </select>
                        </div>
                        <div class="stage-info">
                            ${currentStage && currentWave ? `
                                <div class="current-wave">
                                    現在: ${currentWave.nameJp} (${this.currentWaveIndex + 1}/${currentStage.waves.length})
                                </div>
                                <div>敵構成: ${currentWave.enemies.map(e => {
                                    const enemy = this.enemies.find(en => en.id === e.enemyId);
                                    return enemy ? `${enemy.nameJp} x${e.count}` : `${e.enemyId} x${e.count}`;
                                }).join(', ')}</div>
                            ` : `
                                <div>ステージを選択してください</div>
                            `}
                        </div>
                    ` : `
                        <div style="color: #f48771; padding: 8px; font-size: 12px;">
                            ステージデータが読み込まれていません
                        </div>
                    `}
                </div>

                ${this.renderProgressionStatus()}

                <div class="section action-buttons">
                    ${this.renderActionButtons()}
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

    private renderSubStageOptions(): string {
        const region = this.stageData.regions.find(r => r.id === this.selectedRegionId);
        if (!region) return '<option>地域を選択してください</option>';
        
        return region.subStages.map(subStage => `
            <option value="${subStage.id}" ${subStage.id === this.selectedSubStageId ? 'selected' : ''}>
                ${subStage.nameJp}
            </option>
        `).join('');
    }

    private renderProgressionStatus(): string {
        switch (this.stageProgressionState) {
            case 'wave-cleared':
                return `
                    <div class="section">
                        <div class="victory-message">
                            ウェーブクリア！
                        </div>
                    </div>
                `;
            case 'stage-complete':
                return `
                    <div class="section">
                        <div class="completion-message">
                            ステージクリア！
                        </div>
                    </div>
                `;
            default:
                return '';
        }
    }

    private renderActionButtons(): string {
        const canStartBattle = this.characterClasses.length > 0 && 
                               this.stageData.regions.length > 0 && 
                               this.allyConfigs.length > 0 && 
                               !this.battleEngine?.isActive() &&
                               this.stageProgressionState !== 'battling';

        switch (this.stageProgressionState) {
            case 'selecting':
                return `
                    <button id="start-battle" ${!canStartBattle ? 'disabled' : ''}>戦闘開始</button>
                    <button id="stop-battle" ${!this.battleEngine?.isActive() ? 'disabled' : ''}>戦闘停止</button>
                `;
            case 'battling':
                return `
                    <button id="start-battle" disabled>戦闘開始</button>
                    <button id="stop-battle">戦闘停止</button>
                `;
            case 'wave-cleared':
                return `
                    <button id="next-wave">次のウェーブ</button>
                    <button id="restart-stage">最初からやり直し</button>
                    <button id="stop-battle" disabled>戦闘停止</button>
                `;
            case 'stage-complete':
                return `
                    <button id="restart-stage">最初からやり直し</button>
                    <button id="stop-battle" disabled>戦闘停止</button>
                `;
            default:
                return `
                    <button id="start-battle" disabled>戦闘開始</button>
                    <button id="stop-battle" disabled>戦闘停止</button>
                `;
        }
    }


    private attachEventListeners(): void {
        const sidebar = document.querySelector('.sidebar') as HTMLElement;
        if (!sidebar) return;

        // Ally management
        sidebar.querySelector('#add-ally')?.addEventListener('click', () => {
            if (this.allyConfigs.length < 6 && this.characterClasses.length > 0) {
                this.allyConfigs.push({
                    characterClassId: this.characterClasses[0].id,
                    level: 1
                });
                this.renderSidebar(sidebar);
            }
        });

        // Stage selection
        sidebar.querySelector('#region-select')?.addEventListener('change', (e) => {
            const regionId = (e.target as HTMLSelectElement).value;
            this.selectedRegionId = regionId;
            
            // Reset to first sub-stage of the new region
            const region = this.stageData.regions.find(r => r.id === regionId);
            if (region && region.subStages.length > 0) {
                this.selectedSubStageId = region.subStages[0].id;
            }
            this.resetStageProgression();
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#substage-select')?.addEventListener('change', (e) => {
            const subStageId = (e.target as HTMLSelectElement).value;
            this.selectedSubStageId = subStageId;
            this.resetStageProgression();
            this.renderSidebar(sidebar);
        });

        // Battle actions
        sidebar.querySelector('#start-battle')?.addEventListener('click', () => {
            this.startBattle();
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#stop-battle')?.addEventListener('click', () => {
            this.stopBattle();
            this.stageProgressionState = 'selecting';
            this.renderSidebar(sidebar);
        });

        // Wave progression actions
        sidebar.querySelector('#next-wave')?.addEventListener('click', () => {
            this.progressToNextWave();
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#restart-stage')?.addEventListener('click', () => {
            this.resetStageProgression();
            this.renderSidebar(sidebar);
        });

        // Ally config changes
        sidebar.addEventListener('change', (e) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'SELECT' || target.tagName === 'INPUT') {
                this.handleAllyConfigChange(target as HTMLInputElement | HTMLSelectElement);
            }
        });

        // Remove ally
        sidebar.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            if (target.classList.contains('remove-ally')) {
                const index = parseInt(target.dataset.allyIndex || '0');
                this.allyConfigs.splice(index, 1);
                this.renderSidebar(sidebar);
            }
        });
    }

    private handleAllyConfigChange(element: HTMLInputElement | HTMLSelectElement): void {
        const allyIndex = element.dataset.allyIndex;
        const field = element.dataset.field;

        if (allyIndex !== undefined && field) {
            const index = parseInt(allyIndex);
            if (field === 'characterClassId') {
                this.allyConfigs[index].characterClassId = element.value;
            } else if (field === 'level') {
                this.allyConfigs[index].level = parseInt(element.value) || 1;
            }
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