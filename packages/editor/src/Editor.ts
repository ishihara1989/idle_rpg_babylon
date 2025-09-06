import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { ModeManager } from './managers/ModeManager';
import { EditorMode } from './modes/EditorMode';

export class Editor {
    private engine: Engine;
    private scene: Scene;
    private camera!: FreeCamera;
    private modeManager: ModeManager;
    private canvas: HTMLCanvasElement;
    private running = false;

    constructor() {
        this.canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
        if (!this.canvas) {
            throw new Error('Canvas element with id "renderCanvas" not found');
        }

        this.engine = new Engine(this.canvas, true);
        this.scene = new Scene(this.engine);
        
        this.setupCamera();
        this.setupLighting();
        this.setupResizeHandling();
        
        const sidebarElement = document.querySelector('.sidebar') as HTMLElement;
        if (!sidebarElement) {
            throw new Error('Sidebar element not found');
        }
        
        this.modeManager = new ModeManager(sidebarElement);
        this.setupModeChangeHandler();
    }

    private setupCamera(): void {
        this.camera = new FreeCamera('camera', new Vector3(0, 5, -10), this.scene);
        this.camera.setTarget(Vector3.Zero());
        this.camera.attachControl(this.canvas, true);
    }

    private setupLighting(): void {
        const light = new HemisphericLight('light', new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;
    }

    private setupResizeHandling(): void {
        window.addEventListener('resize', () => {
            this.engine.resize();
        });
    }

    private setupModeChangeHandler(): void {
        this.modeManager.onModeChange((mode: EditorMode) => {
            this.updateToolbarTitle(mode);
        });
    }

    private updateToolbarTitle(mode: EditorMode): void {
        const titleElement = document.querySelector('.toolbar h3');
        if (titleElement) {
            titleElement.textContent = `Idle RPG Editor - ${mode.name}`;
        }
    }

    registerMode(mode: EditorMode): void {
        this.modeManager.registerMode(mode);
    }

    setActiveMode(modeId: string | null): void {
        this.modeManager.setActiveMode(modeId);
    }

    getCurrentMode(): EditorMode | null {
        return this.modeManager.getCurrentMode();
    }

    getAllModes(): EditorMode[] {
        return this.modeManager.getAllModes();
    }

    start(): void {
        if (this.running) return;
        
        this.running = true;
        console.log('Idle RPG Editor starting...');
        
        this.engine.runRenderLoop(() => {
            const deltaTime = this.engine.getDeltaTime();
            
            this.modeManager.update(deltaTime);
            this.scene.render();
        });
    }

    stop(): void {
        if (!this.running) return;
        
        this.running = false;
        this.engine.stopRenderLoop();
    }

    dispose(): void {
        this.stop();
        this.modeManager.dispose();
        this.scene.dispose();
        this.engine.dispose();
    }

    getScene(): Scene {
        return this.scene;
    }

    getEngine(): Engine {
        return this.engine;
    }

    getCanvas(): HTMLCanvasElement {
        return this.canvas;
    }
}