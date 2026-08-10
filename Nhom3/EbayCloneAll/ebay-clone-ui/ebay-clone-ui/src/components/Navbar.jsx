import React from 'react';
import {
    AppBar,
    Toolbar,
    IconButton,
    Typography,
    Badge,
    Box,
    Avatar,
    Tooltip,
    InputBase,
    alpha,
    styled,
    Menu,
    MenuItem,
    ListItemText,
    Divider
} from '@mui/material';
import {
    Menu as MenuIcon,
    NotificationsNoneOutlined as NotificationsIcon,
    Search as SearchIcon,
    MailOutline as MailIcon,
} from '@mui/icons-material';
// import logo from '../assets/logo.png'; // Removed in favor of static public path
const logo = '/logo.png';

const Search = styled('div')(({ theme }) => ({
    position: 'relative',
    borderRadius: '12px',
    backgroundColor: '#f1f5f9',
    '&:hover': {
        backgroundColor: '#e2e8f0',
    },
    marginRight: theme.spacing(2),
    marginLeft: 0,
    width: '100%',
    [theme.breakpoints.up('sm')]: {
        marginLeft: theme.spacing(3),
        width: 'auto',
    },
    transition: 'all 0.2s ease',
}));

const SearchIconWrapper = styled('div')(({ theme }) => ({
    padding: theme.spacing(0, 2),
    height: '100%',
    position: 'absolute',
    pointerEvents: 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#64748b',
}));

const StyledInputBase = styled(InputBase)(({ theme }) => ({
    color: '#1e293b',
    fontWeight: 500,
    '& .MuiInputBase-input': {
        padding: theme.spacing(1.2, 1, 1.2, 0),
        paddingLeft: `calc(1em + ${theme.spacing(4)})`,
        transition: theme.transitions.create('width'),
        width: '100%',
        [theme.breakpoints.up('md')]: {
            width: '30ch',
        },
        '&::placeholder': {
            color: '#94a3b8',
            opacity: 1,
        },
    },
}));

import { useEffect, useState } from 'react';
import notificationService from '../apis/notificationApi';

const Navbar = ({ onMenuClick }) => {
    const user = JSON.parse(localStorage.getItem('user') || '{"fullName": "Admin", "role": "SUPER_ADMIN"}');
    const [notifications, setNotifications] = useState([]);
    const [anchorEl, setAnchorEl] = useState(null);

    useEffect(() => {
        // 1. Lấy các thông báo đã lưu trong DB (bao gồm thông báo đăng nhập)
        const load = async () => {
            const existing = await notificationService.getNotifications();
            if (existing.length > 0) {
                setNotifications(existing);
            }
        };
        load();

        // 2. Kết nối SignalR để nhận thông báo realtime mới
        notificationService.startConnection();
        const handler = (newNotif) => {
            setNotifications(prev => {
                // Tránh hiển thị trùng — DB đã có rồi thì không thêm nữa
                const isDuplicate = prev.some(
                    n => n.title === newNotif.title && n.content === newNotif.content &&
                        Math.abs(new Date(n.createdAt) - new Date()) < 5000
                );
                if (isDuplicate) return prev;
                return [{ id: newNotif.id || Date.now(), title: newNotif.title, content: newNotif.content, createdAt: new Date(), isRead: false }, ...prev];
            });
        };
        notificationService.onReceiveNotification(handler);

        return () => {
            notificationService.offReceiveNotification(handler);
        };
    }, []);

    const handleOpenNotifications = (event) => {
        setAnchorEl(event.currentTarget);
    };

    const handleCloseNotifications = () => {
        setAnchorEl(null);
    };

    return (
        <AppBar
            position="sticky"
            elevation={0}
            sx={{
                zIndex: (theme) => theme.zIndex.drawer + 1,
                bgcolor: '#1F2937',
                borderBottom: '1px solid #e2e8f0',
                color: '#1e293b'
            }}
        >
            <Toolbar sx={{ height: 70 }}>
                <IconButton
                    size="large"
                    edge="start"
                    color="inherit"
                    aria-label="open drawer"
                    sx={{ mr: 2, display: { md: 'none' } }}
                    onClick={onMenuClick}
                >
                    <MenuIcon />
                </IconButton>

                <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: 1.5 }}>
                    <img
                        src="https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg"
                        onError={(e) => {
                            e.target.src = 'https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg';
                        }}
                        alt="eBay Logo"
                        style={{ width: 90, height: 'auto', objectFit: 'contain' }}
                    />
                    <Typography
                        variant="h6"
                        noWrap
                        component="div"
                        sx={{ fontWeight: 700, letterSpacing: -0.5, color: '#ffffff', ml: 1, opacity: 0.8, fontSize: '0.875rem' }}
                    >
                        ADMIN
                    </Typography>
                </Box>

                <Search>
                    <SearchIconWrapper>
                        <SearchIcon />
                    </SearchIconWrapper>
                    <StyledInputBase
                        placeholder="Tìm kiếm..."
                        inputProps={{ 'aria-label': 'search' }}
                    />
                </Search>

                <Box sx={{ flexGrow: 1 }} />

                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <Tooltip title="Tin nhắn">
                        <IconButton size="large" sx={{ color: '#ffffff' }}>
                            <Badge badgeContent={4} color="primary">
                                <MailIcon />
                            </Badge>
                        </IconButton>
                    </Tooltip>
                    <Tooltip title="Thông báo">
                        <IconButton
                            size="large"
                            sx={{ color: '#ffffff' }}
                            onClick={handleOpenNotifications}
                        >
                            <Badge badgeContent={notifications.filter(n => !n.isRead).length} color="error">
                                <NotificationsIcon />
                            </Badge>
                        </IconButton>
                    </Tooltip>

                    <Menu
                        anchorEl={anchorEl}
                        open={Boolean(anchorEl)}
                        onClose={handleCloseNotifications}
                        PaperProps={{
                            sx: { width: 320, maxHeight: 400, mt: 1.5 }
                        }}
                        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
                        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
                    >
                        <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>Thông báo</Typography>
                            {notifications.length > 0 && (
                                <Typography
                                    variant="caption"
                                    sx={{ color: 'primary.main', cursor: 'pointer' }}
                                    onClick={() => setNotifications([])}
                                >
                                    Xóa tất cả
                                </Typography>
                            )}
                        </Box>
                        <Divider />
                        {notifications.length === 0 ? (
                            <MenuItem sx={{ py: 3, justifyContent: 'center' }}>
                                <Typography variant="body2" color="text.secondary">Không có thông báo mới</Typography>
                            </MenuItem>
                        ) : (
                            notifications.map((notif, index) => (
                                <MenuItem
                                    key={index}
                                    onClick={() => {
                                        if (!notif.isRead) {
                                            if (notif.id) notificationService.markAsRead(notif.id);
                                            setNotifications(prev => prev.map(n => n === notif ? { ...n, isRead: true } : n));
                                        }
                                        handleCloseNotifications();
                                    }}
                                    sx={{
                                        py: 1.5,
                                        bgcolor: notif.isRead ? 'transparent' : 'action.hover'
                                    }}
                                >
                                    <ListItemText
                                        primary={notif.title}
                                        secondary={notif.content}
                                        primaryTypographyProps={{ variant: 'body2', fontWeight: notif.isRead ? 400 : 600 }}
                                        secondaryTypographyProps={{ variant: 'caption', sx: { display: 'block', mt: 0.5 } }}
                                    />
                                </MenuItem>
                            ))
                        )}
                    </Menu>

                    <Box sx={{ display: 'flex', alignItems: 'center', ml: 2, gap: 1.5, pl: 2, borderLeft: '1px solid #e2e8f0' }}>
                        <Box sx={{ display: { xs: 'none', md: 'block' }, textAlign: 'right' }}>
                            <Typography variant="body2" sx={{ fontWeight: 700, color: '#ffffff', lineHeight: 1.2 }}>
                                {user.fullName}
                            </Typography>
                            <Typography variant="caption" sx={{ color: '#ffffff', fontWeight: 500 }}>
                                {user.role}
                            </Typography>
                        </Box>
                        <Avatar
                            sx={{
                                width: 40,
                                height: 40,
                                bgcolor: '#0ea5e9'
                            }}
                        >
                            {user.fullName?.charAt(0) || 'A'}
                        </Avatar>
                    </Box>
                </Box>
            </Toolbar>
        </AppBar>
    );
};

export default Navbar;
