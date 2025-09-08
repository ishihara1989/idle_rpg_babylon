import { Scene, Vector3 } from '@babylonjs/core';
import { BattleSprite, BattleSpriteConfig } from '../../ui/components/battle/BattleSprite';
import { BattleUnit } from '../../types/common';

export interface BattleRendererConfig {
    spriteSize?: number;
    planeWidth?: number;
    planeHeight?: number;
}

export class BattleRenderer {
    private scene: Scene;
    private config: Required<BattleRendererConfig>;

    // Battle Units
    private allySprites: Map<string, BattleSprite> = new Map();
    private enemySprites: Map<string, BattleSprite> = new Map();
    
    // Track all battle units that have been created (including defeated ones)
    private allAllyUnits: Map<string, BattleUnit> = new Map();
    private allEnemyUnits: Map<string, BattleUnit> = new Map();

    // Positioning
    private allyPositions: Vector3[] = [];
    private enemyPositions: Vector3[] = [];

    constructor(scene: Scene, config: BattleRendererConfig = {}) {
        this.scene = scene;
        this.config = {
            spriteSize: 1.5,  // Smaller sprites to fit better
            planeWidth: 15.36,
            planeHeight: 10.24,
            ...config
        };

        this.setupPositions();
    }

    public initialize(): void {
        // No additional initialization needed for now
        console.log('BattleRenderer initialized');
    }

    private setupPositions(): void {
        // Setup ally positions (left side of 1536x1024 base mesh)
        // Moved down to accommodate log panel at top
        const leftColumn = -6; // Around 200px from left edge
        const rightColumn = -4; // Around 400px from left edge
        const topRow = -0.5; // Moved down from center
        const middleRow = -2; // Moved down significantly
        const bottomRow = -3.5; // Moved down further
        
        this.allyPositions = [
            new Vector3(leftColumn, middleRow, 0),
            new Vector3(leftColumn, topRow, 0),
            new Vector3(leftColumn, bottomRow, 0),
            new Vector3(rightColumn, middleRow, 0),
            new Vector3(rightColumn, topRow, 0),
            new Vector3(rightColumn, bottomRow, 0),
        ];

        // Setup enemy positions (right side of 1536x1024 base mesh)
        const enemyLeftColumn = 4; // Around 1100px from left edge
        const enemyRightColumn = 6; // Around 1300px from left edge
        
        this.enemyPositions = [
            new Vector3(enemyLeftColumn, middleRow, 0),
            new Vector3(enemyLeftColumn, topRow, 0),
            new Vector3(enemyLeftColumn, bottomRow, 0),
            new Vector3(enemyRightColumn, middleRow, 0),
            new Vector3(enemyRightColumn, topRow, 0),
            new Vector3(enemyRightColumn, bottomRow, 0),
        ];
    }

    public updateBattleSprites(allies: BattleUnit[], enemies: BattleUnit[]): void {
        // Update ally sprites
        this.updateTeamSprites(
            allies, 
            this.allySprites,
            this.allyPositions,
            'ally'
        );

        // Update enemy sprites
        this.updateTeamSprites(
            enemies,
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
        const allUnitsMap = team === 'ally' ? this.allAllyUnits : this.allEnemyUnits;
        
        // Update our tracking of all units (alive and dead)
        battleUnits.forEach(unit => {
            allUnitsMap.set(unit.id, unit);
        });

        // Create or update sprites for all known units (including defeated ones)
        let positionIndex = 0;
        for (const [unitId, unit] of allUnitsMap.entries()) {
            let sprite = spriteMap.get(unitId);
            
            if (!sprite) {
                // Create new sprite
                const position = positions[positionIndex % positions.length];
                const config: BattleSpriteConfig = {
                    size: this.config.spriteSize,
                    position: position.clone(),
                    imagePath: unit.imagePath,
                    team: team
                };
                
                sprite = new BattleSprite(this.scene, unit, config);
                spriteMap.set(unitId, sprite);
                console.log(`[BattleRenderer] Created sprite for ${unit.nameJp} (${team})`);
            } else {
                // Update existing sprite with current unit state
                sprite.updateBattleUnit(unit);
            }
            
            positionIndex++;
        }
    }

    public getAllySprites(): Map<string, BattleSprite> {
        return this.allySprites;
    }

    public getEnemySprites(): Map<string, BattleSprite> {
        return this.enemySprites;
    }

    public getAllAllyUnits(): Map<string, BattleUnit> {
        return this.allAllyUnits;
    }

    public getAllEnemyUnits(): Map<string, BattleUnit> {
        return this.allEnemyUnits;
    }

    public clearBattle(): void {
        // Clear all sprites
        this.allySprites.forEach(sprite => sprite.dispose());
        this.enemySprites.forEach(sprite => sprite.dispose());
        this.allySprites.clear();
        this.enemySprites.clear();

        // Clear unit tracking
        this.allAllyUnits.clear();
        this.allEnemyUnits.clear();

        console.log('BattleRenderer cleared all sprites');
    }

    public dispose(): void {
        this.clearBattle();
        
        console.log('BattleRenderer disposed');
    }
}