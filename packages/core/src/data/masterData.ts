import { MasterData } from '../types/common';

let cachedMasterData: MasterData | null = null;

export function getMasterData(): MasterData | null {
    return cachedMasterData;
}

export function setMasterData(data: MasterData): void {
    if (cachedMasterData !== null) {
        console.warn('Master data has already been loaded. This should only happen once during initialization.');
    }
    cachedMasterData = Object.freeze(data);
}