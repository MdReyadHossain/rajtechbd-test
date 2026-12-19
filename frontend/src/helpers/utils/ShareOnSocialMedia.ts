class ShareOnSocialMedia {
    facebook(link = '') {
        // return `https://www.facebook.com/dialog/share?app_id=${import.meta.env.REACT_APP_FACE_BOOK_APP_ID}&href=${link}&display=popup`;
        return `https://www.facebook.com/sharer.php?u=${link}`;
    }

    twitter(link = '') {
        return 'https://twitter.com/intent/tweet?url=' + link;
    }

    linkedIn(link = '') {
        return 'https://www.linkedin.com/sharing/share-offsite/?url=' + link;
    }
}

export default new ShareOnSocialMedia();
