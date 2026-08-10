import React, { useState } from 'react';
import { Box, CssBaseline, Toolbar } from '@mui/material';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import Footer from './Footer';
import FeedbackWidget from './FeedbackWidget';

const MainLayout = () => {
    const [mobileOpen, setMobileOpen] = useState(false);

    const handleDrawerToggle = () => {
        setMobileOpen(!mobileOpen);
    };

    return (
        <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: '#f8fafc' }}>
            <CssBaseline />

            {/* Sidebar Navigation */}
            <Sidebar
                mobileOpen={mobileOpen}
                onMobileClose={() => setMobileOpen(false)}
            />

            <Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
                {/* Top Navbar */}
                <Navbar onMenuClick={handleDrawerToggle} />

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
                    {/* Outlet renders the child routes defined in App.jsx */}
                    <Outlet />
                </Box>

                {/* System Footer */}
                <Footer />
            </Box>

            {/* Global User Feedback Widget */}
            <FeedbackWidget />
        </Box>
    );
};

export default MainLayout;
