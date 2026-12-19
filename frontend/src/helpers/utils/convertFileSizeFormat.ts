const bytesToKB = (bytes: number) => {
    const kilobytes = bytes / 1024;
    // return kilobytes.toFixed(1) + ' KB';
    return Math.round(kilobytes) + 'kb';
};

const bytesToMB = (bytes: number) => {
    const megabytes = bytes / (1024 * 1024);
    return megabytes.toFixed(2) + 'mb';
};

// const bytesToGB = (bytes: number, decimal: number = 2) => {
//     const gigabytes = bytes / (1024 * 1024 * 1024);
//     return gigabytes.toFixed(decimal) + ' GB';
// };

export const convertByteToHumanReadableFormat = (bytes: number) => {
    if (bytes > 1024 * 1024) {
        return bytesToMB(bytes);
    } else {
        return bytesToKB(bytes);
    }
};
