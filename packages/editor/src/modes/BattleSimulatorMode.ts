import { BaseEditorMode } from './EditorMode';
import { 
    BattleEngine, 
    getMasterData,
    BattleScene,
    Engine,
    BattleConfigManager,
    StageProgressionManager,
    ProgressionState
} from '@idle-rpg/core';

export class BattleSimulatorMode extends BaseEditorMode {
    private battleEngine: BattleEngine | null = null;
    
    // Management components
    private battleConfigManager: BattleConfigManager;
    private stageProgressionManager: StageProgressionManager;

    // Babylon.js components
    private engine: Engine | null = null;
    private battleScene: BattleScene | null = null;
    private canvas: HTMLCanvasElement | null = null;

    constructor() {
        super(
            'battle-simulator',
            'Battle Simulator',
            'Simulate battles with configurable parties'
        );
        
        this.battleConfigManager = new BattleConfigManager();
        this.stageProgressionManager = new StageProgressionManager();
        
        this.loadMasterData();
    }

    private loadMasterData(): void {
        console.log('BattleSimulatorMode: Loading master data...');
        const masterData = getMasterData();
        if (masterData) {
            this.battleConfigManager.setMasterData(masterData.characterClasses, masterData.enemies);
            this.stageProgressionManager.setStageData(masterData.stages, masterData.enemies);
            console.log(`BattleSimulatorMode: Loaded ${masterData.characterClasses.length} character classes, ${masterData.enemies.length} enemies, ${masterData.stages.regions.length} regions`);
        } else {
            console.warn('BattleSimulatorMode: Master data not available - using empty arrays');
            this.battleConfigManager.setMasterData([], []);
            this.stageProgressionManager.setStageData({ regions: [] }, []);
        }
    }

    onActivate(): void {
        console.log('Battle Simulator Mode activated');
        this.loadMasterData();
        this.initializeBabylonJS();
        
        const battleMainView = document.getElementById('battle-main-view');
        if (battleMainView) {
            battleMainView.style.display = 'flex';
        }
        
        const battleDisplay = document.getElementById('battle-display');
        if (battleDisplay) {
            battleDisplay.style.display = 'none';
        }
    }

    onDeactivate(): void {
        if (this.battleScene) {
            this.battleScene.dispose();
            this.battleScene = null;
        }
        if (this.engine) {
            this.engine.dispose();
            this.engine = null;
        }
        
        if (this.battleEngine) {
            this.battleEngine.dispose();
            this.battleEngine = null;
        }
        
        const battleMainView = document.getElementById('battle-main-view');
        const battleDisplay = document.getElementById('battle-display');
        if (battleMainView) {
            battleMainView.style.display = 'none';
        }
        if (battleDisplay) {
            battleDisplay.style.display = 'none';
        }
    }

    onUpdate(deltaTime: number): void {
        if (this.battleScene) {
            this.battleScene.update(deltaTime);
            
            const currentState = this.battleScene.getBattleState();
            const battleEngine = this.battleScene.getBattleEngine();
            
            if (currentState && battleEngine && !battleEngine.isActive() && 
                this.stageProgressionManager.getProgressionState() === 'battling') {
                this.handleBattleEnd();
            }
        }
    }

    private initializeBabylonJS(): void {
        try {
            this.canvas = document.createElement('canvas');
            this.canvas.id = 'battleCanvas';
            this.canvas.style.width = '100%';
            this.canvas.style.height = '100%';
            this.canvas.style.display = 'block';

            const battleViewport = document.querySelector('.battle-viewport');
            if (battleViewport) {
                battleViewport.innerHTML = '';
                battleViewport.appendChild(this.canvas);
            } else {
                console.error('Battle viewport not found');
                return;
            }

            this.engine = new Engine(this.canvas, true);

            const backgroundImage = this.stageProgressionManager.getBackgroundImage();
            this.battleScene = new BattleScene(this.engine, {
                backgroundImage: backgroundImage,
                showActionButtons: false,
                hudConfig: {
                    showBattleLog: true,
                    maxLogEntries: 20
                }
            });

            this.battleScene.init();
            this.battleScene.activate();

            this.engine.getBabylonEngine().runRenderLoop(() => {
                if (this.battleScene) {
                    this.battleScene.getScene().render();
                }
            });

            window.addEventListener('resize', () => {
                if (this.engine) {
                    this.engine.getBabylonEngine().resize();
                }
            });

            setTimeout(() => {
                if (this.engine) {
                    this.engine.getBabylonEngine().resize();
                }
            }, 100);

            console.log('Babylon.js battle scene initialized successfully');

        } catch (error) {
            console.error('Failed to initialize Babylon.js:', error);
        }
    }

    private startBattle(): void {
        const currentWave = this.stageProgressionManager.getCurrentWave();
        if (!currentWave || !this.battleConfigManager.canStartBattleFromWave(currentWave)) {
            alert('戦闘設定またはステージ選択に問題があります');
            return;
        }

        if (!this.battleScene) {
            alert('バトルシーンが初期化されていません');
            return;
        }

        try {
            const config = this.battleConfigManager.buildBattleConfigFromWave(currentWave);

            this.battleScene.clearBattle();
            const region = this.stageProgressionManager.getCurrentRegion();
            if (region) {
                this.battleScene.setBackgroundForRegion(region);
            }

            this.battleScene.initializeBattle(
                config, 
                this.battleConfigManager.getCharacterClasses(), 
                this.battleConfigManager.getEnemies()
            );
            
            this.battleEngine = this.battleScene.getBattleEngine();
            this.stageProgressionManager.startBattle();

            console.log('Battle started using BattleScene');
        } catch (error) {
            console.error('Battle start error:', error);
            alert('戦闘開始時にエラーが発生しました: ' + (error as Error).message);
        }
    }

    private handleBattleEnd(): void {
        const state = this.battleScene?.getBattleState();
        if (!state) return;

        const alliesAlive = state.allies.some(unit => unit.isAlive);
        const enemiesAlive = state.enemies.some(unit => unit.isAlive);
        
        this.stageProgressionManager.handleBattleEnd(alliesAlive && !enemiesAlive);
        
        setTimeout(() => {
            this.renderSidebar(document.querySelector('.sidebar') as HTMLElement);
        }, 100);
    }

    private stopBattle(): void {
        if (this.battleScene) {
            this.battleScene.stopBattle();
        }
        this.stageProgressionManager.setProgressionState('selecting');
    }

    renderSidebar(sidebarElement: HTMLElement): void {
        const stageInfo = this.stageProgressionManager.getStageInfo();
        const currentWave = this.stageProgressionManager.getCurrentWave();
        const allyConfigs = this.battleConfigManager.getAllyConfigs();
        const characterClasses = this.battleConfigManager.getCharacterClasses();
        const availableRegions = this.stageProgressionManager.getAvailableRegions();
        const availableSubStages = this.stageProgressionManager.getAvailableSubStages();

        // Simplified UI rendering
        sidebarElement.innerHTML = `
            <div class="battle-simulator-controls" style="padding: 12px; color: white;">
                <h3>戦闘シミュレーター</h3>
                
                <div class="section">
                    <h4>味方設定</h4>
                    <div id="ally-config">
                        ${this.renderAllyConfig(allyConfigs, characterClasses)}
                    </div>
                    <button id="add-ally" ${allyConfigs.length >= 6 ? 'disabled' : ''}>味方を追加</button>
                </div>

                <div class="section">
                    <h4>ステージ選択</h4>
                    <select id="region-select">
                        ${availableRegions.map(region => `
                            <option value="${region.id}" ${region.id === this.stageProgressionManager.getSelectedRegionId() ? 'selected' : ''}>
                                ${region.nameJp}
                            </option>
                        `).join('')}
                    </select>
                    <select id="substage-select">
                        ${availableSubStages.map(subStage => `
                            <option value="${subStage.id}" ${subStage.id === this.stageProgressionManager.getSelectedSubStageId() ? 'selected' : ''}>
                                ${subStage.nameJp}
                            </option>
                        `).join('')}
                    </select>
                    ${stageInfo ? `
                        <div>現在: ${stageInfo.waveDescription} (${stageInfo.currentWave}/${stageInfo.totalWaves})</div>
                        <div>敵: ${stageInfo.enemyComposition.map(e => `${e.enemyName} x${e.count}`).join(', ')}</div>
                    ` : ''}
                </div>

                <div class="section">
                    ${this.renderProgressionStatus()}
                </div>

                <div class="section">
                    ${this.renderActionButtons()}
                </div>
            </div>
        `;

        this.attachEventListeners();
    }

    private renderAllyConfig(allyConfigs: any[], characterClasses: any[]): string {
        return allyConfigs.map((config, index) => `
            <div class="config-item">
                <select data-ally-index="${index}" data-field="characterClassId">
                    ${characterClasses.map(cc => `
                        <option value="${cc.id}" ${cc.id === config.characterClassId ? 'selected' : ''}>${cc.nameJp}</option>
                    `).join('')}
                </select>
                <input type="number" min="1" max="100" value="${config.level}" 
                       data-ally-index="${index}" data-field="level">
                <button data-ally-index="${index}" class="remove-ally">削除</button>
            </div>
        `).join('');
    }

    private renderProgressionStatus(): string {
        const state = this.stageProgressionManager.getProgressionState();
        switch (state) {
            case 'wave-cleared':
                return '<div style="background: #2196F3; padding: 8px; text-align: center;">ウェーブクリア！</div>';
            case 'stage-complete':
                return '<div style="background: #4CAF50; padding: 8px; text-align: center;">ステージクリア！</div>';
            default:
                return '';
        }
    }

    private renderActionButtons(): string {
        const state = this.stageProgressionManager.getProgressionState();
        const canStart = this.battleConfigManager.hasValidData() && 
                        this.stageProgressionManager.hasValidSelection() &&
                        this.battleConfigManager.getAllyConfigs().length > 0;

        switch (state) {
            case 'selecting':
                return `
                    <button id="start-battle" ${!canStart ? 'disabled' : ''}>戦闘開始</button>
                    <button id="stop-battle" disabled>戦闘停止</button>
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
                `;
            case 'stage-complete':
                return `<button id="restart-stage">最初からやり直し</button>`;
            default:
                return '';
        }
    }

    private attachEventListeners(): void {
        const sidebar = document.querySelector('.sidebar') as HTMLElement;
        if (!sidebar) return;

        sidebar.querySelector('#add-ally')?.addEventListener('click', () => {
            if (this.battleConfigManager.canAddAlly()) {
                this.battleConfigManager.addAlly();
                this.renderSidebar(sidebar);
            }
        });

        sidebar.querySelector('#region-select')?.addEventListener('change', (e) => {
            const regionId = (e.target as HTMLSelectElement).value;
            this.stageProgressionManager.setRegion(regionId);
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#substage-select')?.addEventListener('change', (e) => {
            const subStageId = (e.target as HTMLSelectElement).value;
            this.stageProgressionManager.setSubStage(subStageId);
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#start-battle')?.addEventListener('click', () => {
            this.startBattle();
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#stop-battle')?.addEventListener('click', () => {
            this.stopBattle();
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#next-wave')?.addEventListener('click', () => {
            this.stageProgressionManager.progressToNextWave();
            this.renderSidebar(sidebar);
        });

        sidebar.querySelector('#restart-stage')?.addEventListener('click', () => {
            this.stageProgressionManager.resetStageProgression();
            this.renderSidebar(sidebar);
        });

        sidebar.addEventListener('change', (e) => {
            const target = e.target as HTMLElement;
            if (target.tagName === 'SELECT' || target.tagName === 'INPUT') {
                this.handleAllyConfigChange(target as HTMLInputElement | HTMLSelectElement);
            }
        });

        sidebar.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            if (target.classList.contains('remove-ally')) {
                const index = parseInt(target.dataset.allyIndex || '0');
                this.battleConfigManager.removeAlly(index);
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
                this.battleConfigManager.updateAllyConfig(index, { characterClassId: element.value });
            } else if (field === 'level') {
                this.battleConfigManager.updateAllyConfig(index, { level: parseInt(element.value) || 1 });
            }
        }
    }

    dispose(): void {
        super.dispose();
        if (this.battleEngine) {
            this.battleEngine.dispose();
            this.battleEngine = null;
        }
        this.battleConfigManager.dispose();
        this.stageProgressionManager.dispose();
    }
}