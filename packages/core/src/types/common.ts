// Common type definitions
export interface Vec2 {
    x: number;
    y: number;
}

export interface Vec3 {
    x: number;
    y: number;
    z: number;
}

export interface GameConfig {
    canvas: HTMLCanvasElement;
    antialias?: boolean;
    width?: number;
    height?: number;
}