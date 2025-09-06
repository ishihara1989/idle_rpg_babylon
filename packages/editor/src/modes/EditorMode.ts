export interface EditorMode {
    readonly id: string;
    readonly name: string;
    readonly description: string;

    onActivate(): void;
    onDeactivate(): void;
    onUpdate(deltaTime: number): void;
    renderSidebar(sidebarElement: HTMLElement): void;
    dispose(): void;
}

export abstract class BaseEditorMode implements EditorMode {
    constructor(
        public readonly id: string,
        public readonly name: string,
        public readonly description: string
    ) {}

    abstract onActivate(): void;
    abstract onDeactivate(): void;
    abstract renderSidebar(sidebarElement: HTMLElement): void;

    onUpdate(_deltaTime: number): void {
        // Default implementation - can be overridden
    }

    dispose(): void {
        // Default implementation - can be overridden
    }
}