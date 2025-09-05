import { Button as BabylonButton } from '@babylonjs/gui';

export interface ButtonConfig {
    text: string;
    width?: number;
    height?: number;
    color?: string;
    backgroundColor?: string;
    fontSize?: number;
    cornerRadius?: number;
    top?: string;
    left?: string;
}

export function createButton(name: string, config: ButtonConfig): BabylonButton {
    const button = BabylonButton.CreateSimpleButton(name, config.text);
    
    if (config.width) button.widthInPixels = config.width;
    if (config.height) button.heightInPixels = config.height;
    if (config.color) button.color = config.color;
    if (config.backgroundColor) button.background = config.backgroundColor;
    if (config.fontSize) button.fontSize = config.fontSize;
    if (config.cornerRadius) button.cornerRadius = config.cornerRadius;
    if (config.top) button.top = config.top;
    if (config.left) button.left = config.left;

    return button;
}