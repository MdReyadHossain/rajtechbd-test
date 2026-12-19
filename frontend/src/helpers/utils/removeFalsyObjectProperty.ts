const removeFalsyObjectProperty = (obj: any = {}) => {
    if (typeof obj !== 'object') return {};

    const newObject = { ...obj };
    for (const name in newObject) {
        if (!newObject[name]) delete newObject[name];
    }
    return newObject;
};

export default removeFalsyObjectProperty;
