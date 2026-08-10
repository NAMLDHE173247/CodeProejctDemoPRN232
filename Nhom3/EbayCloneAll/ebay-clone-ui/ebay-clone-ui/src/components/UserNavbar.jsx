import React, { useEffect, useState } from 'react';
import {
    Box,
    Badge,
    Avatar,
    Tooltip,
    Menu,
    MenuItem,
    ListItemText,
    Divider,
    Typography,
    IconButton,
    Button,
    Select,
    OutlinedInput,
    InputBase,
    Collapse,
} from '@mui/material';
import {
    NotificationsNoneOutlined as NotificationsIcon,
    ShoppingCartOutlined as CartIcon,
    KeyboardArrowDown as ArrowDownIcon,
    Search as SearchIcon,
    ExpandMore as ExpandMoreIcon,
} from '@mui/icons-material';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import notificationService from '../apis/notificationApi';
import requestApi from '../apis/apis';

const navItems = [
    { text: 'Quản lý người dùng', path: '/usermng', roles: ['Admin'] },
    { text: 'Đấu giá', path: '/admin/auctions', roles: ['Admin'] },
    { text: 'Tranh chấp', path: '/admin/disputes', roles: ['Admin'] },
    { text: 'Trang chủ', path: '/', roles: ['User', 'Admin', 'Seller'] },
    { text: 'Đơn hàng', path: '/orders', roles: ['User'] },
    { text: 'Xác nhận đơn hàng', path: '/orders', roles: ['User'], initialTab: 1 },
    { text: 'Giỏ hàng', path: '/cart', roles: ['User'] },
    { text: 'Đơn bán', path: '/seller/orders', roles: ['Seller'] },
    { text: 'Tin nhắn', path: '/seller/messages', roles: ['Seller'] },
];

// eBay official logo — sourced from Wikimedia Commons (accurate colors & letterforms)
const EbayLogo = () => (
    <img
        src="https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg"
        alt="eBay"
        style={{ width: 80, height: 32, objectFit: 'contain', display: 'block' }}
    />
);

const UserNavbar = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const userString = localStorage.getItem('user');
    const user = userString ? JSON.parse(userString) : { fullName: 'Người dùng', role: 'Khách' };

    const [notifications, setNotifications] = useState([]);
    const [anchorEl, setAnchorEl] = useState(null);
    const [userAnchorEl, setUserAnchorEl] = useState(null);
    const [cartCount, setCartCount] = useState(0);
    const [searchValue, setSearchValue] = useState('');
    const [watchlistAnchorEl, setWatchlistAnchorEl] = useState(null);
    const [categoryValue, setCategoryValue] = useState('all');

    const handleOpenWatchlist = (event) => setWatchlistAnchorEl(event.currentTarget);
    const handleCloseWatchlist = () => setWatchlistAnchorEl(null);

    const handleOpenUserMenu = (event) => setUserAnchorEl(event.currentTarget);
    const handleCloseUserMenu = () => setUserAnchorEl(null);

    const handleLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('accessToken');
        navigate('/login');
    };

    useEffect(() => {
        const fetchCart = async () => {
            if (user.role === 'Buyer' || user.role === 'Seller') {
                try {
                    const result = await requestApi('cart', 'GET');
                    const cartData = result?.data?.data || {};
                    const itemsCount = cartData.items?.length || 0;
                    setCartCount(cartData.totalQuantity ?? cartData.totalItems ?? itemsCount);
                } catch {
                    setCartCount(0);
                }
            }
        };
        fetchCart();

        const handleCartUpdate = () => fetchCart();
        window.addEventListener('cartUpdated', handleCartUpdate);

        const load = async () => {
            if (user.role === 'Khách' || !localStorage.getItem('accessToken')) return;
            const existing = await notificationService.getNotifications();
            if (existing.length > 0) setNotifications(existing);
        };
        load();

        if (user.role !== 'Khách' && localStorage.getItem('accessToken')) {
            notificationService.startConnection();
        }
        const handler = (newNotif) => {
            setNotifications((prev) => {
                const isDuplicate = prev.some(
                    (n) =>
                        n.title === newNotif.title &&
                        n.content === newNotif.content &&
                        Math.abs(new Date(n.createdAt) - new Date()) < 5000
                );
                if (isDuplicate) return prev;
                return [
                    {
                        id: newNotif.id || Date.now(),
                        title: newNotif.title,
                        content: newNotif.content,
                        createdAt: new Date(),
                        isRead: false,
                    },
                    ...prev,
                ];
            });
        };
        notificationService.onReceiveNotification(handler);

        return () => {
            notificationService.offReceiveNotification(handler);
            window.removeEventListener('cartUpdated', handleCartUpdate);
        };
    }, [user.role]);

    const handleOpenNotifications = (event) => setAnchorEl(event.currentTarget);
    const handleCloseNotifications = () => setAnchorEl(null);

    const filteredNavItems = navItems.filter((item) => item.roles.includes(user.role));

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    const topBarItemSx = {
        color: '#191919',
        fontSize: '12px',
        textDecoration: 'none',
        fontFamily: 'Arial, sans-serif',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        '&:hover': { textDecoration: 'underline', color: '#191919' },
    };

    const categories = [
        { value: 'all', label: 'Tất cả danh mục' },
        { value: 'electronics', label: 'Điện tử' },
        { value: 'clothing', label: 'Thời trang' },
        { value: 'home', label: 'Nhà & Vườn' },
        { value: 'toys', label: 'Đồ chơi' },
        { value: 'sports', label: 'Thể thao' },
    ];

    return (
        <Box
            sx={{
                position: 'sticky',
                top: 0,
                zIndex: 1200,
                bgcolor: '#ffffff',
                borderBottom: '1px solid #e0e0e0',
                fontFamily: 'Arial, sans-serif',
            }}
        >
            {/* ── TOP BAR ── */}
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    px: { xs: '12px', md: '20px' },
                    py: '5px',
                    borderBottom: '1px solid #ededed',
                    minHeight: 34,
                    flexWrap: 'wrap',
                    gap: 0.5,
                }}
            >
                {/* Left: greeting + utility links */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    {/* Greeting — "Hi" normal, name bold */}
                    {user.role !== 'Khách' && localStorage.getItem('accessToken') ? (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: '2px', cursor: 'pointer' }} onClick={handleOpenUserMenu}>
                            <Typography sx={{ ...topBarItemSx, fontWeight: 400 }}>
                                Hi{' '}
                                <span style={{ fontWeight: 700, color: '#191919' }}>
                                    {user.fullName?.split(' ').pop() || 'bạn'}
                                </span>!
                            </Typography>
                            <ArrowDownIcon sx={{ fontSize: 14, color: '#191919' }} />
                        </Box>
                    ) : (
                        <Typography sx={{ ...topBarItemSx, fontWeight: 400 }}>
                            Hi! <Link to="/login" style={{ color: '#3665f3', textDecoration: 'underline' }}>Sign in</Link> or <Link to="/register" style={{ color: '#3665f3', textDecoration: 'underline' }}>register</Link>
                        </Typography>
                    )}

                    {/* Utility links */}
                    {filteredNavItems.map((item) => (
                        <Typography
                            key={item.text + item.path}
                            component={Link}
                            to={item.path}
                            state={{ defaultTab: item.initialTab }}
                            sx={{
                                ...topBarItemSx,
                                color: location.pathname === item.path ? '#3665f3' : '#191919',
                                fontWeight: location.pathname === item.path ? 700 : 400,
                            }}
                        >
                            {item.text}
                        </Typography>
                    ))}
                </Box>

                {/* Right: Ship to, Sell, Watchlist, My eBay, notifications, cart */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {/* Ship to Vietnam */}
                    <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: '4px', cursor: 'pointer', '&:hover .shipto-text': { textDecoration: 'underline' } }}>
                        {/* Vietnam flag inline SVG */}
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 20" width="22" height="15" style={{ borderRadius: 2, display: 'block', flexShrink: 0 }}>
                            <rect width="30" height="20" fill="#DA251D" />
                            <polygon points="15,3 16.76,8.42 22.5,8.42 17.87,11.58 19.63,17 15,13.84 10.37,17 12.13,11.58 7.5,8.42 13.24,8.42" fill="#FFFF00" />
                        </svg>
                        <Typography className="shipto-text" sx={{ ...topBarItemSx }}>Ship to</Typography>
                    </Box>


                    {/* Sell */}
                    <Box sx={{ display: { xs: 'none', sm: 'flex' }, alignItems: 'center', gap: '2px', cursor: 'pointer', '&:hover .sell-text': { textDecoration: 'underline' } }}>
                        <Typography className="sell-text" component={Link} to="/seller/orders" sx={topBarItemSx}>
                            Sell
                        </Typography>
                        <ArrowDownIcon sx={{ fontSize: 14, color: '#191919' }} />
                    </Box>

                    {/* Watchlist */}
                    <Box
                        onClick={handleOpenWatchlist}
                        sx={{
                            display: { xs: 'none', md: 'flex' },
                            alignItems: 'center',
                            gap: '2px',
                            cursor: 'pointer',
                            '&:hover .watchlist-text': { textDecoration: 'underline' },
                        }}
                    >
                        <Typography className="watchlist-text" sx={topBarItemSx}>Watchlist</Typography>
                        <ArrowDownIcon sx={{ fontSize: 14, color: '#191919' }} />
                    </Box>

                    {/* My eBay */}
                    <Box
                        sx={{
                            display: { xs: 'none', md: 'flex' },
                            alignItems: 'center',
                            gap: '2px',
                            cursor: 'pointer',
                            '&:hover .myebay-text': { textDecoration: 'underline' },
                        }}
                        onClick={handleOpenUserMenu}
                    >
                        <Typography className="myebay-text" sx={{ ...topBarItemSx, fontWeight: 400 }}>
                            My eBay
                        </Typography>
                        <ArrowDownIcon sx={{ fontSize: 14, color: '#191919' }} />
                    </Box>

                    {/* Notification Bell */}
                    <Tooltip title="Thông báo">
                        <IconButton
                            size="small"
                            sx={{ p: '2px', color: '#191919' }}
                            onClick={handleOpenNotifications}
                        >
                            <Badge badgeContent={unreadCount} color="error" sx={{ '& .MuiBadge-badge': { fontSize: 9, height: 14, minWidth: 14 } }}>
                                <NotificationsIcon sx={{ fontSize: 20 }} />
                            </Badge>
                        </IconButton>
                    </Tooltip>

                    {/* Cart */}
                    <Tooltip title="Giỏ hàng">
                        <IconButton component={Link} to="/cart" size="small" sx={{ p: '2px', color: '#191919' }}>
                            <Badge badgeContent={cartCount} color="error" sx={{ '& .MuiBadge-badge': { fontSize: 9, height: 14, minWidth: 14 } }}>
                                <CartIcon sx={{ fontSize: 20 }} />
                            </Badge>
                        </IconButton>
                    </Tooltip>
                </Box>
            </Box>

            {/* ── BOTTOM BAR (logo + search) ── */}
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    px: { xs: 1, md: 2 },
                    py: '8px',
                    gap: { xs: 1, md: 2 },
                    minHeight: 56,
                }}
            >
                {/* eBay Logo */}
                <Box component={Link} to="/" sx={{ textDecoration: 'none', flexShrink: 0, lineHeight: 0 }}>
                    <EbayLogo />
                </Box>

                {/* Shop by category */}
                <Box
                    sx={{
                        display: { xs: 'none', md: 'flex' },
                        alignItems: 'center',
                        gap: '2px',
                        cursor: 'pointer',
                        flexShrink: 0,
                        '&:hover .shopcat-text': { textDecoration: 'underline' },
                    }}
                >
                    <Typography
                        className="shopcat-text"
                        sx={{
                            fontSize: '13px',
                            color: '#191919',
                            fontFamily: 'Arial, sans-serif',
                            lineHeight: 1.2,
                            maxWidth: 60,
                            textAlign: 'center',
                        }}
                    >
                        Shop by
                        <br />
                        category
                    </Typography>
                    <ExpandMoreIcon sx={{ fontSize: 16, color: '#191919' }} />
                </Box>

                {/* Search Bar */}
                <Box
                    sx={{
                        display: 'flex',
                        alignItems: 'center',
                        flexGrow: 1,
                        border: '1.5px solid #3665f3',
                        borderRadius: '25px',
                        overflow: 'hidden',
                        height: 42,
                        bgcolor: '#fff',
                        '&:focus-within': { boxShadow: '0 0 0 2px rgba(54,101,243,0.18)' },
                    }}
                >
                    {/* Search icon */}
                    <Box sx={{ display: 'flex', alignItems: 'center', pl: '14px', pr: '8px', color: '#707070', flexShrink: 0 }}>
                        <SearchIcon sx={{ fontSize: 20 }} />
                    </Box>

                    {/* Input */}
                    <InputBase
                        value={searchValue}
                        onChange={(e) => setSearchValue(e.target.value)}
                        placeholder="Search for anything"
                        sx={{
                            flexGrow: 1,
                            fontSize: '14px',
                            fontFamily: 'Arial, sans-serif',
                            color: '#191919',
                            '& input::placeholder': { color: '#767676', opacity: 1 },
                            '& input': { p: 0 },
                        }}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && searchValue.trim()) {
                                navigate(`/search?q=${encodeURIComponent(searchValue.trim())}`);
                            }
                        }}
                    />

                    {/* Category Divider + Select */}
                    <Box
                        sx={{
                            display: { xs: 'none', sm: 'flex' },
                            alignItems: 'center',
                            borderLeft: '1px solid #d3d3d3',
                            height: '60%',
                        }}
                    >
                        <Select
                            value={categoryValue}
                            onChange={(e) => setCategoryValue(e.target.value)}
                            variant="standard"
                            disableUnderline
                            IconComponent={ArrowDownIcon}
                            sx={{
                                fontSize: '12px',
                                fontFamily: 'Arial, sans-serif',
                                color: '#191919',
                                pl: '10px',
                                pr: '4px',
                                minWidth: 130,
                                '& .MuiSelect-icon': { fontSize: 14, right: 4 },
                                '& .MuiSelect-select': { py: 0, pr: '20px !important', background: 'transparent' },
                            }}
                            MenuProps={{ PaperProps: { sx: { maxHeight: 300, fontSize: 13 } } }}
                        >
                            {categories.map((cat) => (
                                <MenuItem key={cat.value} value={cat.value} sx={{ fontSize: 13 }}>
                                    {cat.label}
                                </MenuItem>
                            ))}
                        </Select>
                    </Box>
                </Box>

                {/* Search Button */}
                <Button
                    variant="contained"
                    onClick={() => {
                        if (searchValue.trim()) navigate(`/search?q=${encodeURIComponent(searchValue.trim())}`);
                    }}
                    sx={{
                        bgcolor: '#3665f3',
                        color: '#fff',
                        borderRadius: '25px',
                        textTransform: 'none',
                        fontFamily: 'Arial, sans-serif',
                        fontWeight: 700,
                        fontSize: '15px',
                        px: 3,
                        height: 42,
                        flexShrink: 0,
                        boxShadow: 'none',
                        '&:hover': { bgcolor: '#2952d9', boxShadow: 'none' },
                    }}
                >
                    Search
                </Button>

                {/* Advanced */}
                <Typography
                    component={Link}
                    to="/search/advanced"
                    sx={{
                        display: { xs: 'none', lg: 'block' },
                        fontSize: '12px',
                        color: '#191919',
                        textDecoration: 'none',
                        flexShrink: 0,
                        fontFamily: 'Arial, sans-serif',
                        '&:hover': { textDecoration: 'underline' },
                    }}
                >
                    Advanced
                </Typography>
            </Box>

            {/* ── NOTIFICATION MENU ── */}
            <Menu
                anchorEl={anchorEl}
                open={Boolean(anchorEl)}
                onClose={handleCloseNotifications}
                PaperProps={{ sx: { width: 320, maxHeight: 400, mt: 1 } }}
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
                                    setNotifications((prev) =>
                                        prev.map((n) => (n === notif ? { ...n, isRead: true } : n))
                                    );
                                }
                                handleCloseNotifications();
                            }}
                            sx={{ py: 1.5, bgcolor: notif.isRead ? 'transparent' : 'action.hover' }}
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

            {/* ── WATCHLIST MENU ── */}
            <Menu
                anchorEl={watchlistAnchorEl}
                open={Boolean(watchlistAnchorEl)}
                onClose={handleCloseWatchlist}
                PaperProps={{ sx: { mt: 1, width: 180 } }}
                transformOrigin={{ horizontal: 'left', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
            >
            <MenuItem
                component={Link}
                to="/orders"
                onClick={handleCloseWatchlist}
            >
                <ListItemText primary="Purchases" />
            </MenuItem>
            <MenuItem
                component={Link}
                to="/products/display"
                onClick={handleCloseWatchlist}
            >
                <ListItemText primary="My Products" />
            </MenuItem>
            <MenuItem
                component={Link}
                to="/products/upload"
                onClick={handleCloseWatchlist}
            >
                <ListItemText primary="Product Upload" />
            </MenuItem>
            </Menu>

            {/* ── USER MENU ── */}
            <Menu
                anchorEl={userAnchorEl}
                open={Boolean(userAnchorEl)}
                onClose={handleCloseUserMenu}
                PaperProps={{ sx: { mt: 1, width: 200 } }}
                transformOrigin={{ horizontal: 'left', vertical: 'top' }}
                anchorOrigin={{ horizontal: 'left', vertical: 'bottom' }}
            >
                <Box sx={{ px: 2, py: 1.5, borderBottom: '1px solid #ededed' }}>
                    <Typography variant="body2" sx={{ fontWeight: 700 }}>{user.fullName}</Typography>
                    <Typography variant="caption" sx={{ color: '#767676' }}>{user.role}</Typography>
                </Box>
                <MenuItem onClick={handleCloseUserMenu} component={Link} to="/profile">
                    <ListItemText primary="Trang cá nhân" />
                </MenuItem>
                <MenuItem onClick={handleLogout}>
                    <ListItemText primary="Đăng xuất" />
                </MenuItem>
            </Menu>
        </Box>
    );
};

export default UserNavbar;
