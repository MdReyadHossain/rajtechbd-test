export function removeKeys<T extends object, K extends keyof T>(obj: T | null, keys: K[]): Omit<T, K> | null {
    if (obj === null) return null;
    return Object.fromEntries(
        Object.entries(obj).filter(([key]) => !keys.includes(key as K))
    ) as Omit<T, K>;
}
