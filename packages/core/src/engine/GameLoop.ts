export class GameLoop {
    private isRunning: boolean = false;
    private updateCallbacks: Array<(deltaTime: number) => void> = [];
    private lastTime: number = 0;

    public start(): void {
        if (this.isRunning) return;
        
        this.isRunning = true;
        this.lastTime = performance.now();
        this.loop();
    }

    public stop(): void {
        this.isRunning = false;
    }

    public addUpdateCallback(callback: (deltaTime: number) => void): void {
        this.updateCallbacks.push(callback);
    }

    public removeUpdateCallback(callback: (deltaTime: number) => void): void {
        const index = this.updateCallbacks.indexOf(callback);
        if (index > -1) {
            this.updateCallbacks.splice(index, 1);
        }
    }

    private loop(): void {
        if (!this.isRunning) return;

        const currentTime = performance.now();
        const deltaTime = currentTime - this.lastTime;
        this.lastTime = currentTime;

        // Execute all update callbacks
        this.updateCallbacks.forEach(callback => {
            callback(deltaTime);
        });

        requestAnimationFrame(() => this.loop());
    }
}