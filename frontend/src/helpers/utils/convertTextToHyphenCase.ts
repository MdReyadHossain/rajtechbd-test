const convertTextToHyphenCase = (text = '') => {
    if (typeof text === 'string') {
        text = text.replace(/[`~!@#$%^&*()_|+\-=?;:'",.<>\{\}\[\]\\\/]/gi, '');
        return text.toLowerCase().split(' ').join('-');
    }
    return '';
};

export default convertTextToHyphenCase;
