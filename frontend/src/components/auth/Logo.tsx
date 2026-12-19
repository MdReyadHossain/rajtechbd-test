import { Link } from 'react-router-dom';
import React from 'react';

interface Props {
    linkable?: boolean;
    width?: string;
    height?: string;
}

const Logo: React.FC<Props> = ({ linkable = true, width = 150, height = 'atuo' }) => {
    return (
        <>
            {linkable ? (
                <Link to={'/'}>
                    <img src={''} width={width} height={height} alt={''} />
                </Link>
            ) : (
                <img src={''} width={width} height={height} alt={''} />
            )}
        </>
    );
};
export default Logo;
