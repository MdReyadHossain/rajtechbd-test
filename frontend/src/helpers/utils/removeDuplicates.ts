const removeDuplicates = (arr: any) => {
    if (!Array.isArray(arr)) return [];
    return [...new Set(arr)];
};

export default removeDuplicates;
