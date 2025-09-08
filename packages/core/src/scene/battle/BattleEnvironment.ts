import { 
    Scene,
    HemisphericLight, 
    DirectionalLight,
    Color3,
    PlaneBuilder,
    StandardMaterial,
    Texture,
    Mesh,
    Vector3
} from '@babylonjs/core';
import { Region } from '../../types/common';

export interface BattleEnvironmentConfig {
    backgroundImage?: string;
    lightIntensity?: number;
    planeWidth?: number;
    planeHeight?: number;
}

export class BattleEnvironment {
    private scene: Scene;
    private config: Required<BattleEnvironmentConfig>;

    // 3D Components
    private baseMesh: Mesh | null = null;
    private backgroundPlane: Mesh | null = null;
    private backgroundMaterial: StandardMaterial | null = null;
    private hudOverlayMesh: Mesh | null = null;

    // Lighting
    private hemisphericLight: HemisphericLight | null = null;
    private directionalLight: DirectionalLight | null = null;

    constructor(scene: Scene, config: BattleEnvironmentConfig = {}) {
        this.scene = scene;
        this.config = {
            backgroundImage: 'forest.png',
            lightIntensity: 1.0,
            planeWidth: 15.36,
            planeHeight: 10.24,
            ...config
        };
    }

    public initialize(): void {
        this.setupLighting();
        this.setupBaseMesh();
        this.setupBackground();
        this.setupHUDOverlay();
        
        console.log('BattleEnvironment initialized');
    }

    private setupLighting(): void {
        // Ambient light
        this.hemisphericLight = new HemisphericLight('ambientLight', new Vector3(0, 1, 0), this.scene);
        this.hemisphericLight.intensity = 0.6 * this.config.lightIntensity;
        this.hemisphericLight.diffuse = new Color3(1, 1, 0.9);

        // Directional light (main light)
        this.directionalLight = new DirectionalLight('mainLight', new Vector3(-0.5, -1, 0.5), this.scene);
        this.directionalLight.intensity = 0.8 * this.config.lightIntensity;
        this.directionalLight.diffuse = new Color3(1, 0.95, 0.8);
        this.directionalLight.specular = new Color3(0.2, 0.2, 0.2);
    }

    private setupBaseMesh(): void {
        // Create the 1536x1024 base mesh that serves as our rendering canvas
        // Using world units where 1 unit = ~100 pixels for easy calculation
        this.baseMesh = PlaneBuilder.CreatePlane(
            'baseMesh', 
            { width: this.config.planeWidth, height: this.config.planeHeight }, 
            this.scene
        );
        this.baseMesh.position = new Vector3(0, 0, 0);
        
        // Make base mesh invisible but keep it for coordinate reference
        this.baseMesh.isVisible = false;
        
        console.log('Base mesh created: 1536x1024 coordinate system');
    }

    private setupBackground(): void {
        // Create background plane to fill the entire 1536x1024 base mesh
        this.backgroundPlane = PlaneBuilder.CreatePlane(
            'background', 
            { width: this.config.planeWidth, height: this.config.planeHeight }, 
            this.scene
        );
        this.backgroundPlane.position = new Vector3(0, 0, 1); // Behind sprites but in front of base mesh
        
        // Create background material
        this.backgroundMaterial = new StandardMaterial('backgroundMaterial', this.scene);
        this.backgroundMaterial.specularColor = Color3.Black(); // Remove specular reflection
        this.backgroundMaterial.backFaceCulling = false; // Show both sides
        this.backgroundPlane.material = this.backgroundMaterial;
        
        // Load initial background texture
        this.setBackgroundImage(this.config.backgroundImage);
    }

    public setBackgroundImage(imagePath: string): void {
        if (!this.backgroundMaterial || !this.scene || !this.backgroundPlane) return;

        try {
            const texture = new Texture(`/shared-data/images/background/${imagePath}`, this.scene);
            
            texture.onLoadObservable.add(() => {
                this.backgroundMaterial!.diffuseTexture = texture;
                this.backgroundMaterial!.emissiveTexture = texture;
                this.backgroundMaterial!.emissiveColor = new Color3(0.4, 0.4, 0.4); // Slight glow
                
                console.log(`[BattleEnvironment] Background texture loaded: ${imagePath}`);
            });

            // Handle error with timeout fallback since onErrorObservable may not exist
            setTimeout(() => {
                if (!this.backgroundMaterial?.diffuseTexture) {
                    console.warn(`[BattleEnvironment] Failed to load background texture: ${imagePath}`);
                    this.setFallbackBackground();
                }
            }, 3000);
        } catch (error) {
            console.error(`[BattleEnvironment] Error loading background texture: ${imagePath}`, error);
            this.setFallbackBackground();
        }
    }

    private setFallbackBackground(): void {
        if (!this.backgroundMaterial) return;
        
        // Use fallback color
        this.backgroundMaterial.diffuseColor = new Color3(0.2, 0.3, 0.2);
        this.backgroundMaterial.emissiveColor = new Color3(0.1, 0.15, 0.1);
        console.log(`[BattleEnvironment] Using fallback background color`);
    }

    private setupHUDOverlay(): void {
        // Create transparent overlay mesh for HUD elements (in front of everything else)
        this.hudOverlayMesh = PlaneBuilder.CreatePlane(
            'hudOverlay',
            { width: this.config.planeWidth, height: this.config.planeHeight },
            this.scene
        );
        this.hudOverlayMesh.position = new Vector3(0, 0, -0.5); // In front of sprites and background
        
        // Create a transparent material for the overlay mesh
        const overlayMaterial = new StandardMaterial('hudOverlayMaterial', this.scene);
        overlayMaterial.diffuseColor = new Color3(0, 0, 0); // Black but will be transparent
        overlayMaterial.specularColor = Color3.Black();
        overlayMaterial.backFaceCulling = false;
        overlayMaterial.alpha = 0; // Completely transparent
        this.hudOverlayMesh.material = overlayMaterial;
        
        console.log('HUD overlay mesh created');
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

    public getBaseMesh(): Mesh | null {
        return this.baseMesh;
    }

    public getBackgroundPlane(): Mesh | null {
        return this.backgroundPlane;
    }

    public getHUDOverlayMesh(): Mesh | null {
        return this.hudOverlayMesh;
    }

    public updateLightIntensity(intensity: number): void {
        if (this.hemisphericLight) {
            this.hemisphericLight.intensity = 0.6 * intensity;
        }
        if (this.directionalLight) {
            this.directionalLight.intensity = 0.8 * intensity;
        }
    }

    public dispose(): void {
        // Dispose lighting
        if (this.hemisphericLight) {
            this.hemisphericLight.dispose();
            this.hemisphericLight = null;
        }
        if (this.directionalLight) {
            this.directionalLight.dispose();
            this.directionalLight = null;
        }

        // Dispose background material and textures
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

        // Dispose meshes
        if (this.hudOverlayMesh) {
            this.hudOverlayMesh.dispose();
            this.hudOverlayMesh = null;
        }
        if (this.backgroundPlane) {
            this.backgroundPlane.dispose();
            this.backgroundPlane = null;
        }
        if (this.baseMesh) {
            this.baseMesh.dispose();
            this.baseMesh = null;
        }
    }
}