import { Scene } from '@babylonjs/core';
import { Engine } from '../engine/Engine';
import { BattleEngine } from './BattleEngine';
import { BattleCamera } from '../scene/battle/BattleCamera';
import { BattleEnvironment } from '../scene/battle/BattleEnvironment';
import { BattleRenderer } from '../scene/battle/BattleRenderer';
import { BattleHUD, BattleHUDConfig } from '../ui/components/battle/BattleHUD';
import { UIManager } from '../ui/UIManager';
import { 
    BattleState, 
    BattleConfig, 
    CharacterClass,
    Enemy,
    Region
} from '../types/common';

export interface BattleCoordinatorConfig {
    backgroundImage?: string;
    showActionButtons?: boolean;
    cameraDistance?: number;
    lightIntensity?: number;
    hudConfig?: BattleHUDConfig;
}

export class BattleCoordinator {
    private scene: Scene;
    private engine: Engine;
    private config: BattleCoordinatorConfig;

    // Core Components
    private battleEngine: BattleEngine | null = null;
    private battleCamera: BattleCamera | null = null;
    private battleEnvironment: BattleEnvironment | null = null;
    private battleRenderer: BattleRenderer | null = null;
    private battleHUD: BattleHUD | null = null;
    private uiManager: UIManager;

    // Battle State
    private currentBattleState: BattleState | null = null;
    private characterClasses: CharacterClass[] = [];
    private enemies: Enemy[] = [];

    constructor(scene: Scene, engine: Engine, config: BattleCoordinatorConfig = {}) {
        this.scene = scene;
        this.engine = engine;
        this.config = {
            backgroundImage: 'forest.png',
            showActionButtons: false,
            cameraDistance: 12,
            lightIntensity: 1.0,
            hudConfig: {},
            ...config
        };

        this.uiManager = new UIManager();
    }

    public initialize(): void {
        this.initializeComponents();
        this.setupUI();
        
        console.log('BattleCoordinator initialized');
    }

    private initializeComponents(): void {
        // Initialize battle camera
        this.battleCamera = new BattleCamera(this.scene, this.engine, {
            distance: this.config.cameraDistance
        });
        this.battleCamera.initialize();

        // Initialize battle environment
        this.battleEnvironment = new BattleEnvironment(this.scene, {
            backgroundImage: this.config.backgroundImage,
            lightIntensity: this.config.lightIntensity
        });
        this.battleEnvironment.initialize();

        // Initialize battle renderer
        this.battleRenderer = new BattleRenderer(this.scene);
        this.battleRenderer.initialize();
    }

    private setupUI(): void {
        const advancedTexture = this.uiManager.getAdvancedTexture();
        
        this.battleHUD = new BattleHUD(advancedTexture, {
            showActionButtons: this.config.showActionButtons,
            showBattleLog: true,
            maxLogEntries: 20,
            ...this.config.hudConfig
        });
    }

    // Battle Management
    public initializeBattle(
        battleConfig: BattleConfig, 
        characterClasses: CharacterClass[], 
        enemies: Enemy[]
    ): void {
        this.characterClasses = characterClasses;
        this.enemies = enemies;

        // Clean up existing battle
        this.clearBattle();

        // Initialize battle engine
        this.battleEngine = new BattleEngine(
            this.characterClasses,
            this.enemies,
            (state: BattleState) => this.onBattleStateChange(state)
        );

        // Start the battle
        try {
            this.battleEngine.startBattle(battleConfig);
            console.log('BattleCoordinator: Battle initialized successfully');
        } catch (error) {
            console.error('BattleCoordinator: Failed to start battle:', error);
            throw error;
        }
    }

    private onBattleStateChange(battleState: BattleState): void {
        this.currentBattleState = battleState;
        
        // Update battle renderer
        if (this.battleRenderer) {
            this.battleRenderer.updateBattleSprites(battleState.allies, battleState.enemies);
        }
        
        // Update HUD
        if (this.battleHUD) {
            this.battleHUD.updateBattleUnits(battleState.allies, battleState.enemies);
            this.battleHUD.addLogEntries(battleState.logs.slice(-5)); // Add recent logs
        }

        console.log(`BattleCoordinator: Battle state updated - ${battleState.allies.length} allies, ${battleState.enemies.length} enemies`);
    }

    public update(deltaTime: number): void {
        if (this.battleEngine?.isActive()) {
            this.battleEngine.update(deltaTime);
        }

        // Update HUD
        if (this.battleHUD && this.currentBattleState) {
            this.battleHUD.updateHPBars();
        }
    }

    // Environment Management
    public setBackgroundImage(imagePath: string): void {
        if (this.battleEnvironment) {
            this.battleEnvironment.setBackgroundImage(imagePath);
        }
    }

    public setBackgroundForRegion(region: Region): void {
        if (this.battleEnvironment) {
            this.battleEnvironment.setBackgroundForRegion(region);
        }
    }

    public updateLightIntensity(intensity: number): void {
        if (this.battleEnvironment) {
            this.battleEnvironment.updateLightIntensity(intensity);
        }
    }

    // Camera Management
    public forceResize(): void {
        if (this.battleCamera) {
            this.battleCamera.forceResize();
        }
    }

    // Battle Control
    public stopBattle(): void {
        if (this.battleEngine) {
            this.battleEngine.stopBattle();
        }
    }

    public clearBattle(): void {
        // Clear battle renderer
        if (this.battleRenderer) {
            this.battleRenderer.clearBattle();
        }

        // Clear HUD
        if (this.battleHUD) {
            this.battleHUD.clearAll();
        }

        // Reset battle state
        this.currentBattleState = null;

        if (this.battleEngine) {
            this.battleEngine.dispose();
            this.battleEngine = null;
        }

        console.log('BattleCoordinator: Battle cleared');
    }

    // State Access
    public getBattleEngine(): BattleEngine | null {
        return this.battleEngine;
    }

    public getBattleState(): BattleState | null {
        return this.currentBattleState;
    }

    public isActive(): boolean {
        return this.battleEngine?.isActive() ?? false;
    }

    public getBattleCamera(): BattleCamera | null {
        return this.battleCamera;
    }

    public getBattleEnvironment(): BattleEnvironment | null {
        return this.battleEnvironment;
    }

    public getBattleRenderer(): BattleRenderer | null {
        return this.battleRenderer;
    }

    public getBattleHUD(): BattleHUD | null {
        return this.battleHUD;
    }

    // Configuration
    public updateConfig(newConfig: Partial<BattleCoordinatorConfig>): void {
        this.config = { ...this.config, ...newConfig };
        
        // Apply configuration changes to components
        if (newConfig.lightIntensity !== undefined) {
            this.updateLightIntensity(newConfig.lightIntensity);
        }
        
        if (newConfig.backgroundImage !== undefined) {
            this.setBackgroundImage(newConfig.backgroundImage);
        }
    }

    // Cleanup
    public dispose(): void {
        this.clearBattle();
        
        // Dispose all components
        if (this.battleCamera) {
            this.battleCamera.dispose();
            this.battleCamera = null;
        }
        
        if (this.battleEnvironment) {
            this.battleEnvironment.dispose();
            this.battleEnvironment = null;
        }
        
        if (this.battleRenderer) {
            this.battleRenderer.dispose();
            this.battleRenderer = null;
        }
        
        if (this.battleHUD) {
            this.battleHUD.dispose();
            this.battleHUD = null;
        }
        
        this.uiManager.dispose();

        console.log('BattleCoordinator disposed');
    }
}