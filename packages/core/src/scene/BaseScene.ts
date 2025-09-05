import { Scene } from '@babylonjs/core';
import { Engine } from '../engine/Engine';

export abstract class BaseScene {
    protected scene: Scene;
    protected engine: Engine;

    constructor(engine: Engine, name: string) {
        this.engine = engine;
        this.scene = new Scene(engine.getBabylonEngine());
        // Store the scene name internally if needed
        (this.scene as any).name = name;
    }

    public abstract init(): void;
    public abstract update(deltaTime: number): void;

    public getScene(): Scene {
        return this.scene;
    }

    public activate(): void {
        this.engine.setScene(this.scene);
    }

    public dispose(): void {
        this.scene.dispose();
    }
}