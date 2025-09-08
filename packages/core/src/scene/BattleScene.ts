import { BaseScene } from './BaseScene';
import { Engine } from '../engine/Engine';
import { UIManager } from '../ui/UIManager';
import { BattleEngine } from '../battle/BattleEngine';
import { BattleHUD, BattleHUDConfig } from '../ui/components/battle/BattleHUD';
import { BattleCamera } from './battle/BattleCamera';
import { BattleEnvironment } from './battle/BattleEnvironment';
import { BattleRenderer } from './battle/BattleRenderer';
import { 
    BattleState, 
    BattleConfig, 
    CharacterClass,
    Enemy,
    Region
} from '../types/common';

export interface BattleSceneConfig {
    backgroundImage?: string;
    showActionButtons?: boolean;
    cameraDistance?: number;
    lightIntensity?: number;
    hudConfig?: BattleHUDConfig;
}

export class BattleScene extends BaseScene {
    private uiManager: UIManager;
    private battleEngine: BattleEngine | null = null;
    private battleHUD: BattleHUD | null = null;
    private config: BattleSceneConfig;

    // 3D Components
    private battleCamera: BattleCamera | null = null;
    private battleEnvironment: BattleEnvironment | null = null;
    private battleRenderer: BattleRenderer | null = null;
    
    // Battle State
    private currentBattleState: BattleState | null = null;
    private characterClasses: CharacterClass[] = [];
    private enemies: Enemy[] = [];

    constructor(engine: Engine, config: BattleSceneConfig = {}) {
        super(engine, 'BattleScene');
        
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

    public init(): void {
        this.initializeComponents();
        // UI setup is now handled in initializeComponents after background mesh is created
        
        console.log('BattleScene initialized');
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

        // Setup UI after environment is ready
        this.setupUI();
    }

    private setupUI(): void {
        // Get the HUD overlay mesh from battle environment
        const hudOverlayMesh = this.battleEnvironment?.getHUDOverlayMesh();
        
        if (hudOverlayMesh) {
            this.battleHUD = new BattleHUD(hudOverlayMesh, {
                showActionButtons: this.config.showActionButtons,
                showBattleLog: true,
                maxLogEntries: 20,
                ...this.config.hudConfig
            });
        } else {
            console.error('[BattleScene] No HUD overlay mesh available for HUD');
        }
    }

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

    public initializeBattle(
        battleConfig: BattleConfig, 
        characterClasses: CharacterClass[], 
        enemies: Enemy[]
    ): void {
        this.characterClasses = characterClasses;
        this.enemies = enemies;

        // Initialize battle engine
        if (this.battleEngine) {
            this.battleEngine.dispose();
        }

        this.battleEngine = new BattleEngine(
            this.characterClasses,
            this.enemies,
            (state: BattleState) => this.onBattleStateChange(state)
        );

        // Start the battle
        try {
            this.battleEngine.startBattle(battleConfig);
        } catch (error) {
            console.error('Failed to start battle:', error);
            throw error;
        }
    }

    private onBattleStateChange(battleState: BattleState): void {
        this.currentBattleState = battleState;
        
        // Update or create sprites for battle units
        if (this.battleRenderer) {
            this.battleRenderer.updateBattleSprites(battleState.allies, battleState.enemies);
        }
        
        // Update HUD
        if (this.battleHUD) {
            this.battleHUD.updateBattleUnits(battleState.allies, battleState.enemies);
            this.battleHUD.addLogEntries(battleState.logs.slice(-5)); // Add recent logs
        }

        // No animations - static battle state only
    }

    public update(deltaTime: number): void {
        if (this.battleEngine?.isActive()) {
            this.battleEngine.update(deltaTime);
        }

        // Update HUD
        if (this.battleHUD && this.currentBattleState) {
            this.battleHUD.updateHPBars();
        }

        // No sprite animations - keep static positioning
    }

    public getBattleEngine(): BattleEngine | null {
        return this.battleEngine;
    }

    public getBattleState(): BattleState | null {
        return this.currentBattleState;
    }

    public stopBattle(): void {
        if (this.battleEngine) {
            this.battleEngine.stopBattle();
        }
    }

    public clearBattle(): void {
        // Clear all sprites using battle renderer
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
    }

    public dispose(): void {
        this.clearBattle();
        
        // Dispose 3D components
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

        super.dispose();
    }
}