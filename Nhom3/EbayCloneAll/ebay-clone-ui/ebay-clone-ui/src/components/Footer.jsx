import React from 'react';
import { Box, Typography, Container, Link } from '@mui/material';

const Footer = () => {
    return (
        <Box
            component="footer"
            sx={{
                py: 3,
                px: 2,
                mt: 'auto',
                backgroundColor: '#1F2937',
                borderTop: '1px solid #e2e8f0',
                color: '#64748b',
                position: 'sticky',
                bottom: 0,
                width: '100%',
                zIndex: (theme) => theme.zIndex.drawer + 1
            }}
        >
            <Container maxWidth="lg">
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                    <Typography variant="body2" color="#ffffff">
                        © {new Date().getFullYear()} Ebay Admin. Professional Management.
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 3 }}>
                        <Link href="#" variant="body2" color="#ffffff" underline="hover">
                            Bảo mật
                        </Link>
                        <Link href="#" variant="body2" color="#ffffff" underline="hover">
                            Điều khoản
                        </Link>
                    </Box>
                </Box>
            </Container>
        </Box>
    );
};

export default Footer;
