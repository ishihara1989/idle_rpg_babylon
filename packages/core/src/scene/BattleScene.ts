import { 
    FreeCamera, 
    Vector3, 
    HemisphericLight, 
    DirectionalLight,
    Color3,
    PlaneBuilder,
    StandardMaterial,
    Texture,
    Mesh
} from '@babylonjs/core';
import { BaseScene } from './BaseScene';
import { Engine } from '../engine/Engine';
import { UIManager } from '../ui/UIManager';
import { BattleEngine } from '../battle/BattleEngine';
import { BattleSprite, BattleSpriteConfig } from '../ui/components/battle/BattleSprite';
import { BattleHUD, BattleHUDConfig } from '../ui/components/battle/BattleHUD';
import { BattleAnimations } from './BattleAnimations';
import { 
    BattleState, 
    BattleConfig, 
    BattleUnit,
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
    private battleAnimations: BattleAnimations;
    private config: BattleSceneConfig;

    // 3D Components
    private camera: FreeCamera | null = null;
    private backgroundPlane: Mesh | null = null;
    private backgroundMaterial: StandardMaterial | null = null;

    // Battle Units
    private allySprites: Map<string, BattleSprite> = new Map();
    private enemySprites: Map<string, BattleSprite> = new Map();
    
    // Battle State
    private currentBattleState: BattleState | null = null;
    private characterClasses: CharacterClass[] = [];
    private enemies: Enemy[] = [];

    // Positioning
    private allyPositions: Vector3[] = [];
    private enemyPositions: Vector3[] = [];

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
        this.battleAnimations = new BattleAnimations(this.scene);
        
        this.setupPositions();
    }

    public init(): void {
        this.setupCamera();
        this.setupLighting();
        this.setupBackground();
        this.setupUI();
        
        console.log('BattleScene initialized');
    }

    private setupCamera(): void {
        this.camera = new FreeCamera('battleCamera', new Vector3(0, 3, -this.config.cameraDistance!), this.scene);
        this.camera.setTarget(Vector3.Zero());
        
        // Disable user controls for battle scene
        this.camera.setTarget(Vector3.Zero());
        this.scene.activeCamera = this.camera;
    }

    private setupLighting(): void {
        // Ambient light
        const hemisphericLight = new HemisphericLight('ambientLight', new Vector3(0, 1, 0), this.scene);
        hemisphericLight.intensity = 0.6 * this.config.lightIntensity!;
        hemisphericLight.diffuse = new Color3(1, 1, 0.9);

        // Directional light (main light)
        const directionalLight = new DirectionalLight('mainLight', new Vector3(-0.5, -1, 0.5), this.scene);
        directionalLight.intensity = 0.8 * this.config.lightIntensity!;
        directionalLight.diffuse = new Color3(1, 0.95, 0.8);
        directionalLight.specular = new Color3(0.2, 0.2, 0.2);
    }

    private setupBackground(): void {
        // Create background plane
        this.backgroundPlane = PlaneBuilder.CreatePlane('background', { size: 16 }, this.scene);
        this.backgroundPlane.position = new Vector3(0, 0, 5);
        
        // Create background material
        this.backgroundMaterial = new StandardMaterial('backgroundMaterial', this.scene);
        this.backgroundMaterial.specularColor = Color3.Black(); // Remove specular reflection
        this.backgroundPlane.material = this.backgroundMaterial;
        
        // Load background texture
        this.setBackgroundImage(this.config.backgroundImage!);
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

    private setupPositions(): void {
        // Setup ally positions (left side)
        const allyStartX = -4;
        const allySpacing = 1.2;
        this.allyPositions = [
            new Vector3(allyStartX, -1, 0),
            new Vector3(allyStartX, 0, 0),
            new Vector3(allyStartX, 1, 0),
            new Vector3(allyStartX - allySpacing, -1, 0),
            new Vector3(allyStartX - allySpacing, 0, 0),
            new Vector3(allyStartX - allySpacing, 1, 0),
        ];

        // Setup enemy positions (right side)
        const enemyStartX = 4;
        const enemySpacing = 1.2;
        this.enemyPositions = [
            new Vector3(enemyStartX, -1, 0),
            new Vector3(enemyStartX, 0, 0),
            new Vector3(enemyStartX, 1, 0),
            new Vector3(enemyStartX + enemySpacing, -1, 0),
            new Vector3(enemyStartX + enemySpacing, 0, 0),
            new Vector3(enemyStartX + enemySpacing, 1, 0),
        ];
    }

    public setBackgroundImage(imagePath: string): void {
        if (!this.backgroundMaterial || !this.scene) return;

        try {
            const texture = new Texture(`/shared-data/images/background/${imagePath}`, this.scene);
            texture.onLoadObservable.add(() => {
                this.backgroundMaterial!.diffuseTexture = texture;
                this.backgroundMaterial!.emissiveTexture = texture;
                this.backgroundMaterial!.emissiveColor = new Color3(0.4, 0.4, 0.4); // Slight glow
            });

            // Handle error with timeout fallback since onErrorObservable may not exist
            setTimeout(() => {
                if (!this.backgroundMaterial?.diffuseTexture) {
                    console.warn(`Failed to load background texture: ${imagePath}`);
                    // Use fallback color
                    this.backgroundMaterial!.diffuseColor = new Color3(0.2, 0.3, 0.2);
                    this.backgroundMaterial!.emissiveColor = new Color3(0.1, 0.15, 0.1);
                }
            }, 3000);
        } catch (error) {
            console.error('Error loading background texture:', error);
        }
    }

    public setBackgroundForRegion(region: Region): void {
        const backgroundMap: { [key: string]: string } = {
            'slime-forest': 'forest.png',
            'goblin-caves': 'cave.png',
            'mystic-swamp': 'swamp.png',
            'desert-ruins': 'desert.png',
            'mountain-peak': 'mountain.png',
            'seaside-cliffs': 'seaside.png',
            'river-valley': 'river.png',
            'crystal-caverns': 'jewel.png',
            'cosmic-void': 'cosmic.png'
        };

        const backgroundImage = backgroundMap[region.id] || 'forest.png';
        this.setBackgroundImage(backgroundImage);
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
        this.updateBattleSprites();
        
        // Update HUD
        if (this.battleHUD) {
            this.battleHUD.updateBattleUnits(battleState.allies, battleState.enemies);
            this.battleHUD.addLogEntries(battleState.logs.slice(-5)); // Add recent logs
        }

        // Process battle animations
        this.processBattleEffects();
    }

    private updateBattleSprites(): void {
        if (!this.currentBattleState) return;

        // Update ally sprites
        this.updateTeamSprites(
            this.currentBattleState.allies, 
            this.allySprites,
            this.allyPositions,
            'ally'
        );

        // Update enemy sprites
        this.updateTeamSprites(
            this.currentBattleState.enemies,
            this.enemySprites,
            this.enemyPositions,
            'enemy'
        );
    }

    private updateTeamSprites(
        battleUnits: BattleUnit[],
        spriteMap: Map<string, BattleSprite>,
        positions: Vector3[],
        team: 'ally' | 'enemy'
    ): void {
        // Remove sprites for units no longer in battle
        const currentIds = new Set(battleUnits.map(unit => unit.id));
        for (const [id, sprite] of spriteMap.entries()) {
            if (!currentIds.has(id)) {
                sprite.dispose();
                spriteMap.delete(id);
            }
        }

        // Update or create sprites for current units
        battleUnits.forEach((unit, index) => {
            let sprite = spriteMap.get(unit.id);
            
            if (!sprite) {
                // Create new sprite
                const position = positions[index % positions.length];
                const config: BattleSpriteConfig = {
                    size: 2,
                    position: position.clone(),
                    imagePath: unit.imagePath,
                    team: team
                };
                
                sprite = new BattleSprite(this.scene, unit, config);
                spriteMap.set(unit.id, sprite);
            } else {
                // Update existing sprite
                sprite.updateBattleUnit(unit);
            }
        });
    }

    private processBattleEffects(): void {
        if (!this.currentBattleState) return;

        // Process recent battle logs for animations
        const recentLogs = this.currentBattleState.logs.slice(-3); // Last 3 logs
        
        recentLogs.forEach(log => {
            switch (log.type) {
                case 'attack':
                    this.processAttackEffect(log);
                    break;
                case 'defeat':
                    this.processDefeatEffect(log);
                    break;
            }
        });
    }

    private processAttackEffect(log: any): void {
        if (!log.attackerId || !log.targetId) return;

        const attackerSprite = this.findSpriteById(log.attackerId);
        const targetSprite = this.findSpriteById(log.targetId);

        if (attackerSprite && targetSprite) {
            // Create attack animation
            const attackAnim = this.battleAnimations.createAttackAnimation(
                attackerSprite.getMesh(),
                targetSprite.getMesh(),
                { duration: 800 }
            );
            attackAnim.start();

            // Create damage animation on target
            setTimeout(() => {
                const damageAnim = this.battleAnimations.createDamageAnimation(
                    targetSprite.getMesh(),
                    { duration: 400 }
                );
                damageAnim.start();

                // Show damage numbers
                if (log.damage) {
                    this.battleAnimations.createDamageNumberAnimation(
                        targetSprite.getPosition(),
                        log.damage
                    );
                }
            }, 300);
        }
    }

    private processDefeatEffect(log: any): void {
        if (!log.targetId) return;

        const targetSprite = this.findSpriteById(log.targetId);
        if (targetSprite) {
            const defeatAnim = this.battleAnimations.createDefeatAnimation(
                targetSprite.getMesh(),
                { duration: 1200 }
            );
            defeatAnim.start();
        }
    }

    private findSpriteById(battleUnitId: string): BattleSprite | null {
        return this.allySprites.get(battleUnitId) || this.enemySprites.get(battleUnitId) || null;
    }

    public update(deltaTime: number): void {
        if (this.battleEngine?.isActive()) {
            this.battleEngine.update(deltaTime);
        }

        // Update HUD
        if (this.battleHUD && this.currentBattleState) {
            this.battleHUD.updateHPBars();
        }

        // Update sprite animations (idle animations)
        this.allySprites.forEach(sprite => sprite.playIdleAnimation());
        this.enemySprites.forEach(sprite => sprite.playIdleAnimation());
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
        // Clear all sprites
        this.allySprites.forEach(sprite => sprite.dispose());
        this.enemySprites.forEach(sprite => sprite.dispose());
        this.allySprites.clear();
        this.enemySprites.clear();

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
        
        this.battleAnimations.dispose();
        
        if (this.battleHUD) {
            this.battleHUD.dispose();
            this.battleHUD = null;
        }
        
        this.uiManager.dispose();

        if (this.backgroundMaterial) {
            if (this.backgroundMaterial.diffuseTexture) {
                this.backgroundMaterial.diffuseTexture.dispose();
            }
            if (this.backgroundMaterial.emissiveTexture) {
                this.backgroundMaterial.emissiveTexture.dispose();
            }
            this.backgroundMaterial.dispose();
            this.backgroundMaterial = null;
        }

        if (this.backgroundPlane) {
            this.backgroundPlane.dispose();
            this.backgroundPlane = null;
        }

        super.dispose();
    }
}