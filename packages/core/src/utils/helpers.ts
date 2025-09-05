// Helper utility functions
export const Helpers = {
    wait: (ms: number): Promise<void> => {
        return new Promise(resolve => setTimeout(resolve, ms));
    },
    
    debounce: <T extends (...args: any[]) => any>(
        func: T,
        delay: number
    ): (...args: Parameters<T>) => void => {
        let timeoutId: ReturnType<typeof setTimeout>;
        return (...args: Parameters<T>) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => func.apply(null, args), delay);
        };
    }
};