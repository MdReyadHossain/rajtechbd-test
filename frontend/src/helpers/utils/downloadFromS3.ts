async function downloadFromS3(url: string, filename: string) {
    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error('Network response was not ok');
        }

        const blob = await response.blob();
        const link = document.createElement('a');
        link.href = window.URL.createObjectURL(blob);
        link.download = filename;

        // Append to the DOM (invisible)
        document.body.appendChild(link);

        // Trigger download
        link.click();

        // Remove the link after download
        document.body.removeChild(link);
    } catch (error) {
        console.error('Download error:', error);
    }
}

export default downloadFromS3;
