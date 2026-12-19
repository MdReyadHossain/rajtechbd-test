import React from 'react';
import { Box, styled } from 'convertupleads-theme';
import PhoneInput from 'react-phone-input-2';
import 'react-phone-input-2/lib/material.css';

const WrapperBox = styled(Box)(({ theme }) => ({
    // backgroundColor: theme.palette.background.default,
    '& .form-control': {
        width: '100% !important',
        padding: '8.5px 14px 11.5px 58px !important',
        backgroundColor: `${theme.palette.background.paper} !important`,
        height: '40px',
        color: `${theme.palette.text.primary} !important`,
        '&:focus': {
            borderColor: `${theme.palette.primary.main} !important`,
            boxShadow: `0 0 0 1px ${theme.palette.primary.main} !important`,
        },
    },
    '& .special-label': {
        color: `${theme.palette.text.secondary}`,
        top: '-13px !important',
        fontSize: '11px !important',
        height: '15px',
        backgroundColor: `${theme.palette.background.paper} !important`,
    },
}));

interface IProps {
    value: string;
    onChange: (value: any) => void;
    name?: string;
    country?: string;
    disableDropdown?: boolean;
    backgroundColor?: string;
}

const PhoneInputField: React.FC<IProps> = ({
    value = '',
    onChange,
    name,
    country = 'us',
    disableDropdown = false,
    backgroundColor = '#FAFAFA',
    ...rest
}) => {
    return (
        <WrapperBox
            sx={{
                ...(backgroundColor && {
                    '& .form-control': {
                        backgroundColor: `${backgroundColor} !important`,
                    },
                    '& .special-label': {
                        backgroundColor: `${backgroundColor} !important`,
                    },
                }),
            }}
        >
            <PhoneInput
                country={country}
                value={value}
                disableDropdown={disableDropdown}
                specialLabel=''
                inputProps={{
                    name: name,
                    required: true,
                    autoFocus: false,
                }}
                onChange={onChange}
                // onlyCountries={['bd', 'us']}
                {...rest}
            />
        </WrapperBox>
    );
};

export default PhoneInputField;
