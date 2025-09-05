import { Engine, Scene, FreeCamera, Vector3, HemisphericLight, MeshBuilder, Color3 } from '@babylonjs/core';
import { AdvancedDynamicTexture, TextBlock, Button, Control } from '@babylonjs/gui';

class Game {
    private canvas: HTMLCanvasElement;
    private engine: Engine;
    private scene: Scene;

    constructor() {
        this.canvas = document.getElementById('renderCanvas') as HTMLCanvasElement;
        this.engine = new Engine(this.canvas, true);
        this.scene = new Scene(this.engine);
        
        this.init();
    }

    private init(): void {
        this.createTitleScene();
        
        // Handle window resize
        window.addEventListener('resize', () => {
            this.engine.resize();
        });

        // Start the render loop
        this.engine.runRenderLoop(() => {
            this.scene.render();
        });
    }

    private createTitleScene(): void {
        // Create camera
        const camera = new FreeCamera('camera1', new Vector3(0, 5, -10), this.scene);
        camera.setTarget(Vector3.Zero());

        // Create light
        const light = new HemisphericLight('light1', new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.7;

        // Create background color
        this.scene.clearColor = new Color3(0.2, 0.2, 0.4);

        // Create simple geometry for visual appeal
        const sphere = MeshBuilder.CreateSphere('sphere', {diameter: 2}, this.scene);
        sphere.position.y = 1;

        // Create GUI
        const advancedTexture = AdvancedDynamicTexture.CreateFullscreenUI('UI');

        // Title text
        const title = new TextBlock();
        title.text = 'IDLE RPG';
        title.color = 'white';
        title.fontSize = 60;
        title.fontWeight = 'bold';
        title.top = '-150px';
        advancedTexture.addControl(title);

        // Start button
        const startButton = Button.CreateSimpleButton('startButton', 'ゲームを始める');
        startButton.widthInPixels = 200;
        startButton.heightInPixels = 60;
        startButton.color = 'white';
        startButton.cornerRadius = 10;
        startButton.background = 'green';
        startButton.fontSize = 18;
        startButton.top = '50px';

        startButton.onPointerClickObservable.add(() => {
            console.log('ゲーム開始!');
            // TODO: ゲーム本編のシーンに遷移
        });

        advancedTexture.addControl(startButton);
    }
}

// Start the game
new Game();