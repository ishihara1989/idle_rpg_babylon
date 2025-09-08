import { FreeCamera, Camera, Vector3, Scene } from '@babylonjs/core';
import { Engine } from '../../engine/Engine';

export interface BattleCameraConfig {
    distance?: number;
    targetAspectRatio?: number;
    planeWidth?: number;
    planeHeight?: number;
}

export class BattleCamera {
    private scene: Scene;
    private engine: Engine;
    private camera: FreeCamera | null = null;
    private config: Required<BattleCameraConfig>;

    // Aspect Ratio
    private readonly targetAspectRatio: number;
    private readonly planeWidth: number;
    private readonly planeHeight: number;

    constructor(scene: Scene, engine: Engine, config: BattleCameraConfig = {}) {
        this.scene = scene;
        this.engine = engine;
        
        this.config = {
            distance: 10,
            targetAspectRatio: 3 / 2,
            planeWidth: 15.36,
            planeHeight: 10.24,
            ...config
        };

        this.targetAspectRatio = this.config.targetAspectRatio;
        this.planeWidth = this.config.planeWidth;
        this.planeHeight = this.config.planeHeight;
    }

    public initialize(): void {
        this.setupCamera();
        this.setupResizeHandler();
        
        // Force initial resize to ensure correct viewport
        this.handleResize();
    }

    private setupCamera(): void {
        this.camera = new FreeCamera('battleCamera', new Vector3(0, 0, -this.config.distance), this.scene);
        this.camera.mode = Camera.ORTHOGRAPHIC_CAMERA;
        this.camera.setTarget(Vector3.Zero());
        this.scene.activeCamera = this.camera;

        console.log('BattleCamera initialized');
    }

    private setupResizeHandler(): void {
        // Register for resize events to maintain aspect ratio
        this.engine.addResizeCallback(() => {
            this.handleResize();
        });
    }

    private handleResize(): void {
        if (!this.camera) return;

        const canvas = this.engine.getBabylonEngine().getRenderingCanvas();
        if (!canvas) return;

        const canvasAspectRatio = canvas.width / canvas.height;

        if (canvasAspectRatio > this.targetAspectRatio) {
            // Window is wider than the target aspect ratio (add pillarboxes)
            const newWidth = this.planeHeight * canvasAspectRatio;
            this.camera.orthoLeft = -newWidth / 2;
            this.camera.orthoRight = newWidth / 2;
            this.camera.orthoTop = this.planeHeight / 2;
            this.camera.orthoBottom = -this.planeHeight / 2;
        } else {
            // Window is taller than the target aspect ratio (add letterboxes)
            const newHeight = this.planeWidth / canvasAspectRatio;
            this.camera.orthoLeft = -this.planeWidth / 2;
            this.camera.orthoRight = this.planeWidth / 2;
            this.camera.orthoTop = newHeight / 2;
            this.camera.orthoBottom = -newHeight / 2;
        }

        console.log(`[BattleCamera] Handling resize, aspect ratio: ${canvasAspectRatio}`);
    }

    public getCamera(): FreeCamera | null {
        return this.camera;
    }

    public forceResize(): void {
        // Force a resize - useful for initial setup
        setTimeout(() => {
            if (this.camera) {
                this.engine.getBabylonEngine().resize();
            }
        }, 100);
    }

    public dispose(): void {
        // Remove resize callback
        this.engine.removeResizeCallback(() => {
            this.handleResize();
        });

        if (this.camera) {
            this.camera.dispose();
            this.camera = null;
        }
    }
}