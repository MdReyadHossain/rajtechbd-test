const compressStringMiddle = (str = '', length = 10, endLength = 5, showAll = false) => {
    if (showAll) return str;
    if (str && str.length > length) {
        return str.slice(0, length - endLength - 3) + '...' + str.slice(str.length - endLength);
    }
    return str;
};

export default compressStringMiddle;
