import { BaseScene } from './BaseScene';

export class SceneManager {
    private scenes: Map<string, BaseScene> = new Map();
    private currentSceneName: string | null = null;

    constructor() {
        // SceneManager initialized without direct engine dependency
    }

    public addScene(name: string, scene: BaseScene): void {
        this.scenes.set(name, scene);
    }

    public switchToScene(name: string): void {
        const scene = this.scenes.get(name);
        if (!scene) {
            throw new Error(`Scene '${name}' not found`);
        }

        // Properly dispose current scene if exists
        if (this.currentSceneName) {
            const currentScene = this.scenes.get(this.currentSceneName);
            if (currentScene) {
                currentScene.dispose();
                this.scenes.delete(this.currentSceneName);
            }
        }

        this.currentSceneName = name;
        scene.activate();
    }

    public getCurrentScene(): BaseScene | null {
        if (this.currentSceneName) {
            return this.scenes.get(this.currentSceneName) || null;
        }
        return null;
    }

    public getScene(name: string): BaseScene | undefined {
        return this.scenes.get(name);
    }
}