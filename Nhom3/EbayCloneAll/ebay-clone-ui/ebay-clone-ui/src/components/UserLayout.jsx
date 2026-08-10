import React from 'react';
import { Box, CssBaseline } from '@mui/material';
import { Outlet } from 'react-router-dom';
import UserNavbar from './UserNavbar';
import UserFooter from './UserFooter';

const UserLayout = () => {
    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', bgcolor: '#f8fafc' }}>
            <CssBaseline />

            {/* User Top Navbar */}
            <UserNavbar />

            {/* Main Content Area */}
            <Box
                component="main"
                sx={{
                    flexGrow: 1,
                    p: { xs: 2, md: 3 },
                    width: '100%',
                    overflowX: 'hidden'
                }}
            >
                <Outlet />
            </Box>

            {/* User Footer */}
            <UserFooter />
        </Box>
    );
};

export default UserLayout;
