import React from 'react';
import { Box, Typography, Link, Divider, Select, MenuItem } from '@mui/material';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';

const footerColumns = [
    {
        title: 'Buy',
        links: [
            { label: 'Registration', href: '#' },
            { label: 'Bidding & buying help', href: '#' },
            { label: 'Stores', href: '#' },
            { label: 'Creator Collections', href: '#' },
            { label: 'eBay for Charity', href: '#' },
            { label: 'Charity Shop', href: '#', blue: true },
            { label: 'Seasonal Sales and events', href: '#' },
            { label: 'eBay Gift Cards', href: '#' },
        ],
    },
    {
        title: 'Sell',
        links: [
            { label: 'Start selling', href: '#' },
            { label: 'How to sell', href: '#', blue: true },
            { label: 'Business sellers', href: '#' },
            { label: 'Affiliates', href: '#' },
        ],
        extraTitle: 'Tools & apps',
        extraLinks: [
            { label: 'Developers', href: '#' },
            { label: 'Security center', href: '#' },
            { label: 'Site map', href: '#' },
        ],
    },
    {
        title: 'eBay companies',
        links: [
            { label: 'TCGplayer', href: '#' },
        ],
        extraTitle: 'Stay connected',
        socialLinks: [
            { label: 'Facebook', icon: 'fb' },
            { label: 'X (Twitter)', icon: 'x' },
        ],
    },
    {
        title: 'About eBay',
        links: [
            { label: 'Company info', href: '#', blue: true },
            { label: 'News', href: '#', blue: true },
            { label: 'Deferred Prosecution Agreement with District of Massachusetts', href: '#' },
            { label: 'Investors', href: '#', blue: true },
            { label: 'Careers', href: '#' },
            { label: 'Diversity & Inclusion', href: '#', blue: true },
            { label: 'Global Impact', href: '#', blue: true },
            { label: 'Government relations', href: '#' },
            { label: 'Advertise with us', href: '#' },
            { label: 'Policies', href: '#' },
            { label: 'Verified Rights Owner (VeRO) Program', href: '#' },
            { label: 'eCl Licenses', href: '#' },
            { label: 'Product Safety Tips', href: '#' },
        ],
    },
    {
        title: 'Help & Contact',
        links: [
            { label: 'Seller Center', href: '#' },
            { label: 'Contact Us', href: '#' },
            { label: 'eBay Returns', href: '#' },
            { label: 'eBay Money Back Guarantee', href: '#' },
        ],
        extraTitle: 'Community',
        extraLinks: [
            { label: 'Announcements', href: '#' },
            { label: 'eBay Community', href: '#', blue: true },
            { label: 'eBay for Business Podcast', href: '#' },
        ],
        siteSection: true,
    },
];

const linkSx = (blue) => ({
    display: 'block',
    fontSize: '13px',
    fontFamily: 'Arial, sans-serif',
    color: blue ? '#3665f3' : '#191919',
    textDecoration: 'none',
    lineHeight: '22px',
    '&:hover': { textDecoration: 'underline' },
    cursor: 'pointer',
});

const titleSx = {
    fontSize: '14px',
    fontWeight: 700,
    fontFamily: 'Arial, sans-serif',
    color: '#191919',
    mb: '10px',
};

// Facebook icon SVG
const FbIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="#1877F2">
        <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.413c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073z"/>
    </svg>
);

// X (Twitter) icon SVG
const XIcon = () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="#000000">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
);

const UserFooter = () => {
    return (
        <Box
            component="footer"
            sx={{
                bgcolor: '#f7f7f7',
                borderTop: '1px solid #e0e0e0',
                fontFamily: 'Arial, sans-serif',
                mt: 'auto',
                width: '100%',
            }}
        >
            {/* Main footer columns */}
            <Box
                sx={{
                    maxWidth: '1280px',
                    mx: 'auto',
                    px: { xs: 2, md: 4 },
                    pt: 4,
                    pb: 3,
                    display: 'grid',
                    gridTemplateColumns: {
                        xs: '1fr 1fr',
                        sm: 'repeat(3, 1fr)',
                        md: 'repeat(5, 1fr)',
                    },
                    gap: { xs: 3, md: 2 },
                    alignItems: 'start',
                }}
            >
                {footerColumns.map((col) => (
                    <Box key={col.title}>
                        {/* Primary section */}
                        <Typography sx={titleSx}>{col.title}</Typography>
                        {col.links.map((link) => (
                            <Link key={link.label} href={link.href || '#'} underline="none" sx={linkSx(link.blue)}>
                                {link.label}
                            </Link>
                        ))}

                        {/* Social links */}
                        {col.socialLinks && (
                            <Box sx={{ mt: 1 }}>
                                {col.socialLinks.map((s) => (
                                    <Box key={s.label} sx={{ display: 'flex', alignItems: 'center', gap: '8px', mb: '6px', cursor: 'pointer', '&:hover span': { textDecoration: 'underline' } }}>
                                        {s.icon === 'fb' ? <FbIcon /> : <XIcon />}
                                        <Box component="span" sx={{ fontSize: '13px', color: '#191919', fontFamily: 'Arial, sans-serif' }}>
                                            {s.label}
                                        </Box>
                                    </Box>
                                ))}
                            </Box>
                        )}

                        {/* Extra section */}
                        {col.extraTitle && (
                            <Box sx={{ mt: 2.5 }}>
                                <Typography sx={titleSx}>{col.extraTitle}</Typography>
                                {col.extraLinks?.map((link) => (
                                    <Link key={link.label} href={link.href || '#'} underline="none" sx={linkSx(link.blue)}>
                                        {link.label}
                                    </Link>
                                ))}
                            </Box>
                        )}

                        {/* eBay Sites selector */}
                        {col.siteSection && (
                            <Box sx={{ mt: 2.5 }}>
                                <Typography sx={titleSx}>eBay Sites</Typography>
                                <Select
                                    value="vn"
                                    variant="outlined"
                                    IconComponent={KeyboardArrowDownIcon}
                                    sx={{
                                        height: 36,
                                        fontSize: '13px',
                                        fontFamily: 'Arial, sans-serif',
                                        bgcolor: '#fff',
                                        borderRadius: '4px',
                                        '& .MuiOutlinedInput-notchedOutline': { borderColor: '#c7c7c7' },
                                        '& .MuiSelect-select': { py: '6px', pl: '10px', display: 'flex', alignItems: 'center', gap: '6px' },
                                        minWidth: 160,
                                    }}
                                    renderValue={() => (
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            {/* US flag inline placeholder since site shows United States */}
                                            <svg viewBox="0 0 30 20" width="20" height="14" style={{ borderRadius: 2, flexShrink: 0 }}>
                                                <rect width="30" height="20" fill="#B22234"/>
                                                <rect y="1.54" width="30" height="2.31" fill="#fff"/>
                                                <rect y="4.62" width="30" height="2.31" fill="#B22234"/>
                                                <rect y="7.69" width="30" height="2.31" fill="#fff"/>
                                                <rect y="10.77" width="30" height="2.31" fill="#B22234"/>
                                                <rect y="13.85" width="30" height="2.31" fill="#fff"/>
                                                <rect y="16.92" width="30" height="2.31" fill="#B22234"/>
                                                <rect width="12" height="10.77" fill="#3C3B6E"/>
                                            </svg>
                                            <span>United States</span>
                                        </Box>
                                    )}
                                >
                                    <MenuItem value="vn" sx={{ fontSize: 13 }}>🇻🇳 Vietnam</MenuItem>
                                    <MenuItem value="us" sx={{ fontSize: 13 }}>🇺🇸 United States</MenuItem>
                                </Select>
                            </Box>
                        )}
                    </Box>
                ))}
            </Box>

            <Divider />

            {/* Bottom copyright bar */}
            <Box
                sx={{
                    maxWidth: '1280px',
                    mx: 'auto',
                    px: { xs: 2, md: 4 },
                    py: '12px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    gap: '4px',
                }}
            >
                <Typography sx={{ fontSize: '12px', color: '#191919', fontFamily: 'Arial, sans-serif', mr: 1 }}>
                    Copyright © 1995-{new Date().getFullYear()} eBay Inc. All Rights Reserved.
                </Typography>
                {[
                    'Accessibility',
                    'User Agreement',
                    'Privacy',
                    'Consumer Health Data',
                    'Payments Terms of Use',
                    'Cookies',
                    'CA Privacy Notice',
                    'Your Privacy Choices',
                    'AdChoice',
                ].map((item, i, arr) => (
                    <React.Fragment key={item}>
                        <Link href="#" underline="hover" sx={{ fontSize: '12px', color: '#3665f3', fontFamily: 'Arial, sans-serif' }}>
                            {item}
                        </Link>
                        {i < arr.length - 1 && (
                            <Typography component="span" sx={{ fontSize: '12px', color: '#767676', mx: '2px' }}>
                                ,
                            </Typography>
                        )}
                    </React.Fragment>
                ))}
            </Box>
        </Box>
    );
};

export default UserFooter;
