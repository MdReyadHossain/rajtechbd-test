import { Link } from 'react-router-dom';
import React from 'react';

interface Props {
    linkable?: boolean;
    width?: string;
    height?: string;
    hasCompanyLogo?: string;
}

const LogoWhite: React.FC<Props> = ({ linkable = true, width = 150, height = 'atuo', hasCompanyLogo }) => {
    return (
        <>
            {linkable ? (
                <Link to={'/'}>
                    <img src={hasCompanyLogo ? hasCompanyLogo : ''} width={width} height={height} alt={''} />
                </Link>
            ) : (
                <img src={''} width={width} height={height} alt={''} />
            )}
        </>
    );
};
export default LogoWhite;
