import { Scene, Mesh, CreatePlane, StandardMaterial, Texture, Vector3, Color3 } from '@babylonjs/core';
import { BattleUnit } from '../../../types/common';

export interface BattleSpriteConfig {
    size?: number;
    position?: Vector3;
    imagePath?: string;
    team: 'ally' | 'enemy';
}

export class BattleSprite {
    private scene: Scene;
    private mesh!: Mesh;
    private material!: StandardMaterial;
    private battleUnit: BattleUnit;
    private config: BattleSpriteConfig;
    private originalPosition!: Vector3;
    private aspectRatioAdjusted = false;

    constructor(scene: Scene, battleUnit: BattleUnit, config: BattleSpriteConfig) {
        this.scene = scene;
        this.battleUnit = battleUnit;
        this.config = config;

        this.createSprite();
        this.loadTexture();

        this.originalPosition = this.mesh.position.clone();
    }

    private createSprite(): void {
        // Create a unit plane mesh for the character sprite (will be resized when texture loads)
        this.mesh = CreatePlane(
            `battleSprite_${this.battleUnit.id}`,
            { width: 1, height: 1 },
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

        // Set default name tag
        this.mesh.metadata = {
            battleUnitId: this.battleUnit.id,
            battleUnitName: this.battleUnit.nameJp,
            team: this.config.team
        };
    }

    private async loadTexture(): Promise<void> {
        if (this.battleUnit.imagePath) {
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

                // Handle texture load events
                texture.onLoadObservable.add(() => {
                    this.material.diffuseTexture = texture;
                    this.material.emissiveTexture = texture;
                    this.material.emissiveColor = new Color3(0.3, 0.3, 0.3); // Slight glow

                    // Apply correct aspect ratio
                    this.adjustSpriteAspectRatio(texture);
                });

                // Handle texture loading errors with timeout fallback
                setTimeout(() => {
                    if (!this.material.diffuseTexture) {
                        console.warn(`Failed to load texture for ${this.battleUnit.nameJp}: ${texturePath}`);
                        this.createFallbackTexture();
                    }
                }, 3000);

            } catch (error) {
                console.error(`Error loading texture for ${this.battleUnit.nameJp}:`, error);
                this.createFallbackTexture();
            }
        } else {
            this.createFallbackTexture();
        }
    }

    private createFallbackTexture(): void {
        // Create a simple colored plane as fallback
        const fallbackColor = this.config.team === 'ally' ? Color3.Blue() : Color3.Red();
        this.material.diffuseColor = fallbackColor;
        this.material.emissiveColor = fallbackColor.scale(0.3);
    }

    private adjustSpriteAspectRatio(texture: Texture): void {
        if (this.aspectRatioAdjusted) return;

        const targetSize = this.config.size || 2;

        try {
            const size = texture.getSize();
            if (size.width > 0 && size.height > 0) {
                // Scale based on the larger dimension
                const maxDimension = Math.max(size.width, size.height);
                const scaleFactor = targetSize / maxDimension;
                
                // Apply uniform scaling to maintain aspect ratio
                const scaleX = size.width * scaleFactor;
                const scaleY = size.height * scaleFactor;
                
                console.log(`[BattleSprite] ${this.battleUnit.nameJp}: Original size ${size.width}x${size.height}, Target: ${targetSize}, Scale: ${scaleFactor}, Final: ${scaleX}x${scaleY}`);
                
                this.mesh.scaling = new Vector3(scaleX, scaleY, 1);
                this.aspectRatioAdjusted = true;
            }
        } catch (error) {
            // If getSize() fails, try to get dimensions from the internal texture
            const internalTexture = texture.getInternalTexture();
            if (internalTexture && internalTexture.width > 0 && internalTexture.height > 0) {
                // Scale based on the larger dimension
                const maxDimension = Math.max(internalTexture.width, internalTexture.height);
                const scaleFactor = targetSize / maxDimension;
                
                // Apply uniform scaling to maintain aspect ratio
                const scaleX = internalTexture.width * scaleFactor;
                const scaleY = internalTexture.height * scaleFactor;
                
                console.log(`[BattleSprite] ${this.battleUnit.nameJp}: Internal size ${internalTexture.width}x${internalTexture.height}, Target: ${targetSize}, Scale: ${scaleFactor}, Final: ${scaleX}x${scaleY}`);
                
                this.mesh.scaling = new Vector3(scaleX, scaleY, 1);
                this.aspectRatioAdjusted = true;
            } else {
                // Fallback to target size square scaling
                console.log(`[BattleSprite] ${this.battleUnit.nameJp}: Fallback to square scaling ${targetSize}x${targetSize}`);
                this.mesh.scaling = new Vector3(targetSize, targetSize, 1);
                this.aspectRatioAdjusted = true;
            }
        }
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
        // Make sprite semi-transparent and grayscale when defeated
        this.material.alpha = 0.4;
        if (this.material.diffuseTexture) {
            // Convert to grayscale effect (approximation)
            this.material.emissiveColor = Color3.Gray().scale(0.2);
        }

        // Tilt the sprite to indicate defeat and scale down while preserving aspect ratio
        this.mesh.rotation.z = -0.3;
        const currentScale = this.mesh.scaling.clone();
        this.mesh.scaling = currentScale.scale(0.8);
    }

    private setAliveState(): void {
        // Restore normal appearance
        this.material.alpha = 1.0;
        if (this.material.diffuseTexture) {
            this.material.emissiveColor = new Color3(0.3, 0.3, 0.3);
        }

        // Reset rotation (aspect ratio already set once during texture load)
        this.mesh.rotation.z = 0;
        
        // Reset to original scaling if aspect ratio was adjusted, otherwise default
        if (!this.aspectRatioAdjusted) {
            const targetSize = this.config.size || 2;
            this.mesh.scaling = new Vector3(targetSize, targetSize, 1);
        }
    }

    private updateHPEffects(): void {
        if (!this.battleUnit.isAlive) return;

        const hpPercentage = this.battleUnit.currentHp / this.battleUnit.maxHp;

        if (hpPercentage <= 0.25) {
            // Low HP - red tint and slight shake
            this.material.emissiveColor = new Color3(0.5, 0.1, 0.1);
            this.addShakeEffect();
        } else if (hpPercentage <= 0.5) {
            // Medium HP - yellow tint
            this.material.emissiveColor = new Color3(0.4, 0.4, 0.1);
        } else {
            // High HP - normal appearance
            this.material.emissiveColor = new Color3(0.3, 0.3, 0.3);
        }
    }

    private addShakeEffect(): void {
        // Subtle shake effect for low HP
        const shakeIntensity = 0.02;
        const originalPos = this.originalPosition.clone();

        const shakeOffset = new Vector3(
            (Math.random() - 0.5) * shakeIntensity,
            (Math.random() - 0.5) * shakeIntensity,
            0
        );

        this.mesh.position = originalPos.add(shakeOffset);
    }

    public getPosition(): Vector3 {
        return this.mesh.position.clone();
    }

    public setPosition(position: Vector3): void {
        this.mesh.position = position.clone();
        this.originalPosition = position.clone();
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
    }

    public playIdleAnimation(): void {
        // Simple breathing/floating animation
        const breathingAmount = 0.05;
        const time = Date.now() * 0.001;

        const offset = Math.sin(time * 2) * breathingAmount;
        this.mesh.position.y = this.originalPosition.y + offset;
    }

    public resetPosition(): void {
        this.mesh.position = this.originalPosition.clone();
    }

    public dispose(): void {
        if (this.material.diffuseTexture) {
            this.material.diffuseTexture.dispose();
        }
        if (this.material.emissiveTexture) {
            this.material.emissiveTexture.dispose();
        }
        this.material.dispose();
        this.mesh.dispose();
    }
}