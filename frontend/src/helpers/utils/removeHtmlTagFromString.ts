const removeHtmlTagFromString = (unStripped = '') => {
    if (unStripped === null || unStripped === '') return false;
    let str = unStripped.toString();

    str = str.replace(/<\/?[^>]+(>|$)/gi, '');
    return str.replace(/&nbsp;/gi, ' ');
};

export default removeHtmlTagFromString;
