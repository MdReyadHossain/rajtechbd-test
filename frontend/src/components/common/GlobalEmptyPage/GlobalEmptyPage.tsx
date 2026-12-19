import React from 'react';
import { Box, styled, Typography } from 'convertupleads-theme';

const Wrapper = styled(Box)(({ theme }) => ({
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'column',
    padding: theme.spacing(2),
    width: '100%',
    gap: theme.spacing(1),
}));

interface Props {
    image?: string;
    title?: string;
    description?: string;
    imgHeight?: number;
    imgWidth?: number;
    height?: string;
    minHeight?: string;
    descriptionMaxWidth?: string;
    pageHeight?: string;
}

const GlobalEmptyPage: React.FC<Props> = ({
    image,
    title,
    description,
    imgWidth = 320,
    height = '100%',
    minHeight = '300px',
    descriptionMaxWidth = '520px',
    pageHeight = '',
}) => {
    return (
        <Wrapper height={height} minHeight={minHeight} sx={{ height: pageHeight }}>
            {image && <img src={image} width={imgWidth} alt='Not Found' />}
            <Typography variant='h6' mt={1} sx={{ maxWidth: '520px', textAlign: 'center' }}>
                {title}
            </Typography>
            <Typography variant='body1' sx={{ m: 0, maxWidth: descriptionMaxWidth, textAlign: 'center' }}>
                {description}
            </Typography>
        </Wrapper>
    );
};

export default GlobalEmptyPage;
