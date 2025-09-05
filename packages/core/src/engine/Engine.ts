import { Engine as BabylonEngine, Scene } from '@babylonjs/core';

export class Engine {
    private engine: BabylonEngine;
    private currentScene: Scene | null = null;

    constructor(canvas: HTMLCanvasElement, antialias: boolean = true) {
        this.engine = new BabylonEngine(canvas, antialias);
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.engine.resize();
        });
    }

    public setScene(scene: Scene): void {
        this.currentScene = scene;
    }

    public getCurrentScene(): Scene | null {
        return this.currentScene;
    }

    public startRenderLoop(): void {
        this.engine.runRenderLoop(() => {
            if (this.currentScene) {
                this.currentScene.render();
            }
        });
    }

    public dispose(): void {
        this.engine.dispose();
    }

    public getBabylonEngine(): BabylonEngine {
        return this.engine;
    }
}