import { AdvancedDynamicTexture } from '@babylonjs/gui';

export class UIManager {
    private advancedTexture: AdvancedDynamicTexture;

    constructor() {
        this.advancedTexture = AdvancedDynamicTexture.CreateFullscreenUI('UI');
    }

    public getAdvancedTexture(): AdvancedDynamicTexture {
        return this.advancedTexture;
    }

    public dispose(): void {
        this.advancedTexture.dispose();
    }
}