import {
    StageData,
    Region,
    SubStage,
    Wave,
    Enemy
} from '../types/common';

export type ProgressionState = 'selecting' | 'battling' | 'wave-cleared' | 'stage-complete';

export interface StageProgressionManagerOptions {
    autoSelectFirstStage?: boolean;
}

export class StageProgressionManager {
    private stageData: StageData = { regions: [] };
    private enemies: Enemy[] = [];

    // Current selection
    private selectedRegionId: string = '';
    private selectedSubStageId: string = '';
    private currentWaveIndex: number = 0;
    
    // Progression state
    private progressionState: ProgressionState = 'selecting';
    private options: Required<StageProgressionManagerOptions>;

    constructor(options: StageProgressionManagerOptions = {}) {
        this.options = {
            autoSelectFirstStage: true,
            ...options
        };
    }

    // Data Management
    public setStageData(stageData: StageData, enemies: Enemy[]): void {
        this.stageData = stageData;
        this.enemies = enemies;
        
        if (this.options.autoSelectFirstStage) {
            this.setupDefaultSelection();
        }
    }

    public getStageData(): StageData {
        return this.stageData;
    }

    public getEnemies(): Enemy[] {
        return this.enemies;
    }

    // Selection Management
    public getSelectedRegionId(): string {
        return this.selectedRegionId;
    }

    public getSelectedSubStageId(): string {
        return this.selectedSubStageId;
    }

    public getCurrentWaveIndex(): number {
        return this.currentWaveIndex;
    }

    public setRegion(regionId: string): void {
        const region = this.stageData.regions.find(r => r.id === regionId);
        if (!region) {
            throw new Error(`Region not found: ${regionId}`);
        }

        this.selectedRegionId = regionId;
        
        // Reset to first sub-stage of the new region
        if (region.subStages.length > 0) {
            this.selectedSubStageId = region.subStages[0].id;
        } else {
            this.selectedSubStageId = '';
        }
        
        this.resetStageProgression();
        console.log(`StageProgressionManager: Set region to ${regionId}`);
    }

    public setSubStage(subStageId: string): void {
        const currentRegion = this.getCurrentRegion();
        if (!currentRegion) {
            throw new Error('No region selected');
        }

        const subStage = currentRegion.subStages.find(s => s.id === subStageId);
        if (!subStage) {
            throw new Error(`Sub-stage not found: ${subStageId}`);
        }

        this.selectedSubStageId = subStageId;
        this.resetStageProgression();
        console.log(`StageProgressionManager: Set sub-stage to ${subStageId}`);
    }

    // Current Stage/Wave Access
    public getCurrentRegion(): Region | null {
        return this.stageData.regions.find(r => r.id === this.selectedRegionId) || null;
    }

    public getCurrentSubStage(): SubStage | null {
        const region = this.getCurrentRegion();
        if (!region) return null;
        return region.subStages.find(s => s.id === this.selectedSubStageId) || null;
    }

    public getCurrentWave(): Wave | null {
        const subStage = this.getCurrentSubStage();
        if (!subStage || this.currentWaveIndex >= subStage.waves.length) return null;
        return subStage.waves[this.currentWaveIndex];
    }

    public getWaveEnemyConfigs(wave?: Wave): Array<{ enemyId: string }> {
        const targetWave = wave || this.getCurrentWave();
        if (!targetWave) return [];

        const enemyConfigs: Array<{ enemyId: string }> = [];
        for (const enemyComp of targetWave.enemies) {
            for (let i = 0; i < enemyComp.count; i++) {
                enemyConfigs.push({ enemyId: enemyComp.enemyId });
            }
        }
        return enemyConfigs;
    }

    // Progression State Management
    public getProgressionState(): ProgressionState {
        return this.progressionState;
    }

    public setProgressionState(state: ProgressionState): void {
        this.progressionState = state;
        console.log(`StageProgressionManager: Set progression state to ${state}`);
    }

    public startBattle(): void {
        if (!this.getCurrentWave()) {
            throw new Error('No valid wave selected for battle');
        }
        this.setProgressionState('battling');
    }

    public handleBattleEnd(victory: boolean): void {
        if (!victory) {
            // Defeat - reset to selection state
            this.setProgressionState('selecting');
            return;
        }

        // Victory - check progression
        if (this.canProgressToNextWave()) {
            this.setProgressionState('wave-cleared');
        } else {
            this.setProgressionState('stage-complete');
        }
    }

    // Wave Progression
    public canProgressToNextWave(): boolean {
        const subStage = this.getCurrentSubStage();
        return subStage ? this.currentWaveIndex < subStage.waves.length - 1 : false;
    }

    public progressToNextWave(): void {
        if (!this.canProgressToNextWave()) {
            throw new Error('Cannot progress to next wave');
        }

        this.currentWaveIndex++;
        this.setProgressionState('selecting');
        console.log(`StageProgressionManager: Progressed to wave ${this.currentWaveIndex + 1}`);
    }

    public resetStageProgression(): void {
        this.currentWaveIndex = 0;
        this.setProgressionState('selecting');
        console.log('StageProgressionManager: Reset stage progression');
    }

    // Stage Information
    public getStageInfo(): {
        regionName: string;
        subStageName: string;
        currentWave: number;
        totalWaves: number;
        waveDescription: string;
        enemyComposition: Array<{ enemyName: string; count: number }>;
    } | null {
        const region = this.getCurrentRegion();
        const subStage = this.getCurrentSubStage();
        const wave = this.getCurrentWave();

        if (!region || !subStage || !wave) return null;

        const enemyComposition = wave.enemies.map(enemyComp => {
            const enemy = this.enemies.find(e => e.id === enemyComp.enemyId);
            return {
                enemyName: enemy?.nameJp || enemyComp.enemyId,
                count: enemyComp.count
            };
        });

        return {
            regionName: region.nameJp,
            subStageName: subStage.nameJp,
            currentWave: this.currentWaveIndex + 1,
            totalWaves: subStage.waves.length,
            waveDescription: wave.nameJp,
            enemyComposition
        };
    }

    public getAvailableRegions(): Region[] {
        return this.stageData.regions;
    }

    public getAvailableSubStages(): SubStage[] {
        const region = this.getCurrentRegion();
        return region ? region.subStages : [];
    }

    // Validation
    public hasValidStageData(): boolean {
        return this.stageData.regions.length > 0;
    }

    public hasValidSelection(): boolean {
        return !!(this.getCurrentRegion() && this.getCurrentSubStage() && this.getCurrentWave());
    }

    // Utility
    private setupDefaultSelection(): void {
        if (this.stageData.regions.length > 0 && !this.selectedRegionId) {
            const firstRegion = this.stageData.regions[0];
            this.selectedRegionId = firstRegion.id;
            
            if (firstRegion.subStages.length > 0) {
                this.selectedSubStageId = firstRegion.subStages[0].id;
            }
            
            this.currentWaveIndex = 0;
            this.setProgressionState('selecting');
            
            console.log(`StageProgressionManager: Set default selection: ${this.selectedRegionId}/${this.selectedSubStageId}`);
        }
    }

    public getBackgroundImage(): string {
        const region = this.getCurrentRegion();
        return region?.backgroundImage || 'forest.png';
    }

    public dispose(): void {
        this.selectedRegionId = '';
        this.selectedSubStageId = '';
        this.currentWaveIndex = 0;
        this.setProgressionState('selecting');
        this.stageData = { regions: [] };
        this.enemies = [];
    }
}