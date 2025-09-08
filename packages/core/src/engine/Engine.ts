import { Engine as BabylonEngine, Scene } from '@babylonjs/core';

export class Engine {
    private engine: BabylonEngine;
    private currentScene: Scene | null = null;
    private canvas: HTMLCanvasElement;
    private baseAspectRatio: number = 1536 / 1024; // Target 1.5 aspect ratio
    private currentAspectRatio: number = 1.5;
    private resizeCallbacks: Array<(aspectRatio: number) => void> = [];
    private resizeTimeout: number | null = null;

    constructor(canvas: HTMLCanvasElement, antialias: boolean = true) {
        this.canvas = canvas;
        this.engine = new BabylonEngine(canvas, antialias);
        this.updateAspectRatio();
        
        // Handle window resize with debouncing
        window.addEventListener('resize', () => {
            this.debouncedResize();
        });
    }

    private debouncedResize(): void {
        // Clear previous timeout
        if (this.resizeTimeout) {
            clearTimeout(this.resizeTimeout);
        }

        // Set new timeout for debounced resize
        this.resizeTimeout = window.setTimeout(() => {
            this.handleResize();
            this.resizeTimeout = null;
        }, 16); // ~60fps limit for resize events
    }

    private handleResize(): void {
        this.engine.resize();
        this.updateAspectRatio();
        
        // Notify all registered callbacks about aspect ratio change
        this.resizeCallbacks.forEach(callback => {
            callback(this.currentAspectRatio);
        });
    }

    private updateAspectRatio(): void {
        const rect = this.canvas.getBoundingClientRect();
        this.currentAspectRatio = rect.width / rect.height;
    }

    public getBaseAspectRatio(): number {
        return this.baseAspectRatio;
    }

    public getCurrentAspectRatio(): number {
        return this.currentAspectRatio;
    }

    public getAspectRatioScale(): number {
        return this.currentAspectRatio / this.baseAspectRatio;
    }

    public addResizeCallback(callback: (aspectRatio: number) => void): void {
        this.resizeCallbacks.push(callback);
    }

    public removeResizeCallback(callback: (aspectRatio: number) => void): void {
        const index = this.resizeCallbacks.indexOf(callback);
        if (index > -1) {
            this.resizeCallbacks.splice(index, 1);
        }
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