const downloadFileFromFileUrl = (file_url = '') => {
    try {
        const link = document.createElement('a');
        link.href = file_url;
        link.download = `download.pdf`;
        document.body.appendChild(link);
        link.click();
    } catch (e) {
        console.log('Error:: ', e);
    }
};

export default downloadFileFromFileUrl;
