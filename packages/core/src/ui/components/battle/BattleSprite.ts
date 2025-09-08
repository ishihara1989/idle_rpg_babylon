import { Scene, Mesh, CreatePlane, StandardMaterial, Texture, Vector3, Color3, LinesMesh, MeshBuilder } from '@babylonjs/core';
import { BattleUnit } from '../../../types/common';

export interface BattleSpriteConfig {
    size?: number;
    position?: Vector3;
    imagePath?: string;
    team: 'ally' | 'enemy';
    showBorder?: boolean;
    borderColor?: Color3;
    fixedSize?: boolean; // Force fixed size instead of texture-based sizing
}

export class BattleSprite {
    private scene: Scene;
    private mesh!: Mesh;
    private material!: StandardMaterial;
    private battleUnit: BattleUnit;
    private config: BattleSpriteConfig;
    private originalPosition!: Vector3;
    private originalScaling!: Vector3;
    private borderMesh: LinesMesh | null = null;
    private textureAspectRatio: number = 1.0;

    constructor(scene: Scene, battleUnit: BattleUnit, config: BattleSpriteConfig) {
        this.scene = scene;
        this.battleUnit = battleUnit;
        this.config = {
            size: 1.5, // Base size for sprites
            fixedSize: true,
            ...config
        };

        // Load texture first, then create sprite with proper dimensions
        this.loadTextureAndCreateSprite();
    }

    private createSpriteWithProperDimensions(textureWidth: number, textureHeight: number): void {
        // Calculate dimensions based on texture aspect ratio
        const baseSize = this.config.size || 1.5;
        this.textureAspectRatio = textureWidth / textureHeight;
        
        let meshWidth: number;
        let meshHeight: number;
        
        if (this.textureAspectRatio > 1.0) {
            // Wide texture
            meshWidth = baseSize * this.textureAspectRatio;
            meshHeight = baseSize;
        } else {
            // Tall or square texture
            meshWidth = baseSize;
            meshHeight = baseSize / this.textureAspectRatio;
        }
        
        // Store dimensions for reference if needed
        
        // Create plane mesh with proper dimensions
        this.mesh = CreatePlane(
            `battleSprite_${this.battleUnit.id}`,
            { width: meshWidth, height: meshHeight },
            this.scene
        );

        // Position the sprite
        if (this.config.position) {
            this.mesh.position = this.config.position.clone();
        }

        // Create material
        this.material = new StandardMaterial(`battleSpriteMaterial_${this.battleUnit.id}`, this.scene);
        this.material.diffuseColor = Color3.White();
        this.material.specularColor = Color3.Black(); // Remove specular highlights
        this.material.backFaceCulling = false; // Show both sides
        this.mesh.material = this.material;

        // Set metadata
        this.mesh.metadata = {
            battleUnitId: this.battleUnit.id,
            battleUnitName: this.battleUnit.nameJp,
            team: this.config.team
        };

        // Set original position and scaling
        this.originalPosition = this.mesh.position.clone();
        this.originalScaling = new Vector3(1, 1, 1);

        // Create border with proper dimensions
        if (this.config.showBorder !== false) {
            this.createBorderForSize(meshWidth, meshHeight);
        }
    }

    private loadTextureAndCreateSprite(): void {
        if (!this.battleUnit.imagePath) {
            // Create sprite with default square dimensions for fallback
            this.createSpriteWithProperDimensions(1, 1);
            
            // Use fallback color if no texture
            const fallbackColor = this.config.team === 'ally' ? Color3.Blue() : Color3.Red();
            this.material.diffuseColor = fallbackColor;
            this.material.emissiveColor = fallbackColor.scale(0.3);
            return;
        }

        try {
            // Determine the correct path based on team
            let texturePath: string;
            if (this.config.team === 'ally') {
                texturePath = `/shared-data/images/character/${this.battleUnit.imagePath}`;
            } else {
                texturePath = `/shared-data/images/mob/${this.battleUnit.imagePath}`;
            }

            const texture = new Texture(texturePath, this.scene);
            texture.hasAlpha = true;

            texture.onLoadObservable.add(() => {
                // Get texture dimensions and create sprite with proper aspect ratio
                if (texture.getBaseSize) {
                    const baseSize = texture.getBaseSize();
                    this.createSpriteWithProperDimensions(baseSize.width, baseSize.height);
                } else {
                    // Fallback to square if dimensions can't be determined
                    this.createSpriteWithProperDimensions(1, 1);
                }
                
                // Apply texture to material
                this.material.diffuseTexture = texture;
                this.material.emissiveTexture = texture;
                this.material.emissiveColor = new Color3(0.3, 0.3, 0.3);
                this.material.opacityTexture = texture;
            });

            // Fallback if texture fails to load
            setTimeout(() => {
                if (!this.mesh) {
                    console.warn(`[BattleSprite] Failed to load texture: ${texturePath}, creating fallback sprite`);
                    this.createSpriteWithProperDimensions(1, 1);
                    const fallbackColor = this.config.team === 'ally' ? Color3.Blue() : Color3.Red();
                    this.material.diffuseColor = fallbackColor;
                    this.material.emissiveColor = fallbackColor.scale(0.3);
                }
            }, 3000);
        } catch (error) {
            console.error(`[BattleSprite] Error loading texture for ${this.battleUnit.nameJp}:`, error);
            this.createSpriteWithProperDimensions(1, 1);
            const fallbackColor = this.config.team === 'ally' ? Color3.Blue() : Color3.Red();
            this.material.diffuseColor = fallbackColor;
            this.material.emissiveColor = fallbackColor.scale(0.3);
        }
    }

    private createBorderForSize(width: number, height: number): void {
        // Create border using exact sprite dimensions
        const borderPoints = [
            new Vector3(-width/2, -height/2, -0.001),
            new Vector3(width/2, -height/2, -0.001),
            new Vector3(width/2, height/2, -0.001),
            new Vector3(-width/2, height/2, -0.001),
            new Vector3(-width/2, -height/2, -0.001) // Close the rectangle
        ];

        this.borderMesh = MeshBuilder.CreateLines(
            `battleSpriteBorder_${this.battleUnit.id}`,
            { points: borderPoints },
            this.scene
        );

        // Position the border at the same location as the sprite
        if (this.config.position) {
            this.borderMesh.position = this.config.position.clone();
        }

        // Set border color based on team or config
        const borderColor = this.config.borderColor || 
            (this.config.team === 'ally' ? Color3.Blue() : Color3.Red());
        this.borderMesh.color = borderColor;

        // Make border slightly transparent
        this.borderMesh.alpha = 0.8;
    }

    public updateBattleUnit(battleUnit: BattleUnit): void {
        this.battleUnit = battleUnit;

        // Update visual state based on battle unit status
        if (!battleUnit.isAlive) {
            this.setDefeatedState();
        } else {
            this.setAliveState();
        }

        // Update HP-based visual effects
        this.updateHPEffects();
    }

    private setDefeatedState(): void {
        // Make sure material exists before modifying it
        if (!this.material) return;
        
        // Make sprite semi-transparent and grayscale when defeated
        this.material.alpha = 0.5;

        // Apply grayscale effect by removing color channels
        if (this.material.diffuseTexture) {
            // Reduce emissive to make it darker and more grayscale
            this.material.emissiveColor = Color3.Gray().scale(0.1);
            this.material.diffuseColor = Color3.Gray().scale(0.7);
        } else {
            // For fallback colors, make them darker
            const fallbackColor = this.config.team === 'ally' ? Color3.Blue() : Color3.Red();
            this.material.diffuseColor = fallbackColor.scale(0.3);
            this.material.emissiveColor = fallbackColor.scale(0.1);
        }

        // Tilt the sprite to indicate defeat and scale down while preserving aspect ratio
        if (this.mesh && this.originalScaling) {
            this.mesh.rotation.z = -0.3;
            this.mesh.scaling = this.originalScaling.clone().scale(0.8);
        }
    }

    private setAliveState(): void {
        // Make sure material exists before modifying it
        if (!this.material) return;
        
        // Restore normal appearance
        this.material.alpha = 1.0;

        if (this.material.diffuseTexture) {
            this.material.emissiveColor = new Color3(0.3, 0.3, 0.3);
            this.material.diffuseColor = Color3.White();
        } else {
            // Restore fallback colors
            const fallbackColor = this.config.team === 'ally' ? Color3.Blue() : Color3.Red();
            this.material.diffuseColor = fallbackColor;
            this.material.emissiveColor = fallbackColor.scale(0.3);
        }

        // Reset rotation and scaling
        if (this.mesh && this.originalScaling) {
            this.mesh.rotation.z = 0;
            this.mesh.scaling = this.originalScaling.clone();
        }
    }

    private updateHPEffects(): void {
        if (!this.battleUnit.isAlive || !this.material) return;

        const hpPercentage = this.battleUnit.currentHp / this.battleUnit.maxHp;

        if (hpPercentage <= 0.25) {
            // Low HP - red tint only (no shake animation)
            this.material.emissiveColor = new Color3(0.5, 0.1, 0.1);
        } else if (hpPercentage <= 0.5) {
            // Medium HP - yellow tint
            this.material.emissiveColor = new Color3(0.4, 0.4, 0.1);
        } else {
            // High HP - normal appearance
            this.material.emissiveColor = new Color3(0.3, 0.3, 0.3);
        }
    }


    public getPosition(): Vector3 {
        return this.mesh.position.clone();
    }

    public setPosition(position: Vector3): void {
        this.mesh.position = position.clone();
        this.originalPosition = position.clone();

        // Update border position
        if (this.borderMesh) {
            this.borderMesh.position = position.clone();
        }
    }

    public getMesh(): Mesh {
        return this.mesh;
    }

    public getBattleUnit(): BattleUnit {
        return this.battleUnit;
    }

    public getTeam(): 'ally' | 'enemy' {
        return this.config.team;
    }

    public setVisible(visible: boolean): void {
        this.mesh.setEnabled(visible);

        // Update border visibility
        if (this.borderMesh) {
            this.borderMesh.setEnabled(visible);
        }
    }


    public resetPosition(): void {
        // Safety check - ensure mesh and original values are initialized
        if (!this.mesh || !this.originalPosition || !this.originalScaling) {
            return;
        }

        this.mesh.position = this.originalPosition.clone();

        // Reset border position
        if (this.borderMesh) {
            this.borderMesh.position = this.originalPosition.clone();
        }
    }

    

    // Method removed - aspect ratio is now handled during mesh creation

    public dispose(): void {
        if (this.material.diffuseTexture) {
            this.material.diffuseTexture.dispose();
        }
        if (this.material.emissiveTexture) {
            this.material.emissiveTexture.dispose();
        }
        this.material.dispose();
        this.mesh.dispose();

        // Dispose border mesh
        if (this.borderMesh) {
            this.borderMesh.dispose();
            this.borderMesh = null;
        }
    }
}