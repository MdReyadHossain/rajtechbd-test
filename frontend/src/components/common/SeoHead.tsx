import React from 'react';

interface Props {
    title?: string;
    description?: '';
    keywords?: '';
    image?: 'https://exp.com/favicon.png';
    twitterImage?: 'https://exp.com/favicon.png';
    url?: 'https://exmp.com';
    favicon?: '';
}

const SeoHead: React.FC<Props> = ({ title = 'exmp', description, keywords, image, twitterImage, url, favicon }) => {
    return (
        <head>
            <meta name='viewport' content='width=device-width, initial-scale=1, maximum-scale=1, user-scalable=0' />
            <meta charSet='utf-8' />
            <meta name='google-site-verification' content='najpWgohQnA6bjO-nrTRr6OpP4Wh7uJOynQ9lynYgS8' />
            <title>{title}</title>
            <meta name='description' content={description} />
            <meta name='keywords' content={keywords} />

            <meta property={'og:title'} content={title} />
            <meta property='og:description' content={description} key={'ogDesc'} />
            <meta property={'og:site'} content='jobfalo' key={'ogSite'} />
            <meta property={'og:url'} content={url} key={'ogUrl'} />
            <meta property='og:type' content='website' key={'ogArticle'} />
            <meta property='og:image' content={image} key={'ogImage'} />
            <meta property='og:image:type' content='image/png' />
            <meta property='og:image:width' content='1024' />
            <meta property='og:image:height' content='1024' />
            <meta property='fb:app_id' content={import.meta.env.VITE_FACEBOOK_APP_ID} />

            <meta name='twitter:card' content='summary' key={'twCard'} />
            <meta name='twitter:site' content='@jobfalo' key={'twSite'} />
            <meta property='twitter:title' content={title} key={'twTitle'} />
            <meta property='twitter:description' content={description} key={'twDesc'} />
            <meta property='twitter:image' content={twitterImage} key={'twImage'} />

            <meta name='application-name' content='jobfalo' />
            <meta name='apple-mobile-web-app-title' content='jobfalo' />

            {favicon ? (
                <link rel='icon' type='image/png' sizes={'32x32'} href={favicon} />
            ) : (
                <link
                    rel='icon'
                    type='image/png'
                    sizes={'32x32'}
                    href='https://exp.com/favicon.png'
                />
            )}
        </head>
    );
};

export default SeoHead;
