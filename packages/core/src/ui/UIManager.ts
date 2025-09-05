import { AdvancedDynamicTexture } from '@babylonjs/gui';

export class UIManager {
    private advancedTexture: AdvancedDynamicTexture;

    constructor() {
        this.advancedTexture = AdvancedDynamicTexture.CreateFullscreenUI('UI');
    }

    public getAdvancedTexture(): AdvancedDynamicTexture {
        return this.advancedTexture;
    }

    public clearAllControls(): void {
        // Remove all controls from the advanced texture
        const controls = this.advancedTexture.getChildren().slice();
        controls.forEach(control => {
            this.advancedTexture.removeControl(control);
        });
    }

    public dispose(): void {
        this.clearAllControls();
        this.advancedTexture.dispose();
    }
}