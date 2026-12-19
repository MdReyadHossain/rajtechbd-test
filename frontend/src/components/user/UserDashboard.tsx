import { Box, Paper, Tab, Tabs } from 'convertupleads-theme';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import SeoHead from '../common/SeoHead';
import UserProfile from './UserProfile';
import Users from './Users';

function a11yProps(index: number) {
    return {
        id: `templates-tab-${index}`,
        'aria-controls': `templates-tabpanel-${index}`,
    };
}

function TabPanel(props: any) {
    // eslint-disable-next-line react/prop-types
    const { children, value, index, ...other } = props;

    return (
        <div
            role='tabpanel'
            hidden={value !== index}
            id={`templates-tabpanel-${index}`}
            aria-labelledby={`templates-tab-${index}`}
            {...other}
        >
            {value === index && <Box>{children}</Box>}
        </div>
    );
}

const UserDashboard = () => {
    const { t } = useTranslation();
    const [value, setValue] = useState(0);

    const handleChange = (_event: any, newValue: any) => {
        setValue(newValue);
    };
    return (
        <>
            <SeoHead title='Dashboard - User' />
            <Paper elevation={0} sx={{ height: 'calc(100vh - 50px)', borderRadius: 3 }}>
                <Tabs value={value} onChange={handleChange} sx={{ borderBottom: 1, borderColor: 'divider', px: 3 }}>
                    <Tab label={t('Profile')} {...a11yProps(0)} />
                    <Tab label={t('User List')} {...a11yProps(1)} />
                </Tabs>
                <TabPanel value={value} index={0}>
                    <UserProfile />
                </TabPanel>
                <TabPanel value={value} index={1}>
                    <Users />
                </TabPanel>
            </Paper>
        </>
    )
}

export default UserDashboard
