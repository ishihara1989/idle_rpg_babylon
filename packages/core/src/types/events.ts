// Event type definitions
export interface GameEvent {
    type: string;
    data?: any;
}

export type EventCallback = (event: GameEvent) => void;

export interface EventEmitter {
    on(eventType: string, callback: EventCallback): void;
    off(eventType: string, callback: EventCallback): void;
    emit(event: GameEvent): void;
}