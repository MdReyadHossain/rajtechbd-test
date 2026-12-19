import React from 'react';
import { Box, Stack, styled, Typography } from '@mui/material';

const WrapperBox = styled(Box)(() => ({
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
}));

const MessageBox = styled(Stack)(() => ({
    position: 'relative',
    '&:before': {
        content: '"404!!"',
        position: 'absolute',
        backgroundColor: 'transparent',
        fontSize: '12rem',
        top: '0',
        left: '100%',
        color: '#006df50f',
        transform: 'rotate(13deg)',
    },
    '&:after': {
        content: '"404!!"',
        position: 'absolute',
        backgroundColor: 'transparent',
        fontSize: '12rem',
        bottom: '-80px',
        right: '100%',
        color: '#006df50f',
        transform: 'rotate(-13deg)',
    },
}));

interface Props {
    title?: 'Page Not Found!';
}

const PageNotFound: React.FC<Props> = ({ title }) => {
    return (
        <>
            {/*<Head>*/}
            {/*    <title>Jobfalo | {title}</title>*/}
            {/*    <link rel='icon' type='image/png' sizes={'32x32'} href='https://jobfalo.sfo3.digitaloceanspaces.com/images/favicon.png' />*/}
            {/*</Head>*/}

            <WrapperBox>
                <MessageBox direction='column' alignItems='center' spacing={1}>
                    <Typography variant='h1' color={'secondary.main'} sx={{ fontSize: '14rem', lineHeight: 'normal' }}>
                        404!!
                    </Typography>
                    <Typography variant='h3' color='primary'>
                        {title}
                    </Typography>
                </MessageBox>
            </WrapperBox>
        </>
    );
};
export default PageNotFound;
