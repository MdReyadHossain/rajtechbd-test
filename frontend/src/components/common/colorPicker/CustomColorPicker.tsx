import React, { cloneElement, useState } from 'react';
import { Popover } from '@mui/material';
import { SketchPicker } from 'react-color';
import Box from '@mui/material/Box';

interface Props {
    color: string;
    onChange: (value: any) => void;
    children: React.ReactElement;
}

export const CustomColorPicker: React.FC<Props> = ({ color, onChange, children }) => {
    const [anchorEl, setAnchorEl] = useState(null);

    return (
        <>
            <Box>
                {cloneElement(children, {
                    onClick: (e: any) => setAnchorEl(e.currentTarget),
                })}
            </Box>
            <Popover
                open={Boolean(anchorEl)}
                anchorEl={anchorEl}
                onClose={() => setAnchorEl(null)}
                anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'center',
                }}
                transformOrigin={{
                    vertical: 'top',
                    horizontal: 'center',
                }}
            >
                <SketchPicker
                    color={color}
                    onChange={(color: any) => {
                        const c = color.rgb.a === 1 ? color.hex : `rgba(${color.rgb.r},${color.rgb.g},${color.rgb.b},${color.rgb.a})`;
                        onChange(c);
                    }}
                />
            </Popover>
        </>
    );
};
