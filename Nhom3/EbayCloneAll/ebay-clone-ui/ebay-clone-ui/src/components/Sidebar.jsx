import React from 'react';
import {
    Box,
    Drawer,
    List,
    ListItem,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Divider,
    Toolbar,
    Typography,
    useMediaQuery,
    useTheme
} from '@mui/material';
import {
    PeopleAltOutlined as PeopleIcon,
    ShoppingCartOutlined as ShoppingCartIcon,
    BarChartOutlined as BarChartIcon,
    DashboardOutlined as DashboardIcon,
    LogoutOutlined as LogoutIcon,
    SettingsOutlined as SettingsIcon,
    RateReviewOutlined as RateReviewIcon,
    Inventory2Outlined as InventoryIcon,
    CloudUploadOutlined as UploadIcon,
    TvOutlined as DisplayIcon,
    SupportAgentOutlined as SupportIcon,
    CampaignOutlined as CampaignIcon,
    AdminPanelSettingsOutlined as AdminIcon,
    GavelOutlined as GavelIcon,
    EmailOutlined as EmailIcon,
    AccountBalanceWalletOutlined as WalletIcon,
    SecurityOutlined as SecurityIcon,
    HistoryOutlined as HistoryIcon,
    AssessmentOutlined as AssessmentIcon,
    ReportProblemOutlined as ReportIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
// import logo from '../assets/logo.png'; // Removed in favor of static public path
const logo = '/logo.png';
import { UserIcon } from 'lucide-react';

const drawerWidth = 280;

const menuItems = [
    { text: 'Thống kê', icon: <BarChartIcon />, path: '/admin/dashboard', roles: ['SuperAdmin', 'Admin'] },
    { text: 'Người dùng', icon: <UserIcon />, path: '/usermng', roles: ['SuperAdmin', 'Admin'] },
    { text: 'Người bán', icon: <PeopleIcon />, path: '/admin/sellers', roles: ['SuperAdmin', 'Admin'] },
    { text: 'Quản lý Tranh chấp', icon: <GavelIcon />, path: '/admin/dispute-admin', roles: ['SuperAdmin', 'Support'] },
    // { text: 'Giám Sát An Toàn', icon: <SecurityIcon />, path: '/admin/safety', roles: ['SuperAdmin', 'Monitor'] },
    // { text: 'Nhật Ký Hệ Thống', icon: <HistoryIcon />, path: '/admin/audit-logs', roles: ['SuperAdmin', 'Compliance'] },
    { text: 'Feedback Dashboard', icon: <RateReviewIcon />, path: '/feedback/dashboard', roles: ['SuperAdmin', 'Support'] },
    { text: 'Quản lý Đơn hàng', icon: <ShoppingCartIcon />, path: '/admin/order-admin', roles: ['Admin'] },
    { text: 'Quản lý đấu giá', icon: <GavelIcon />, path: ROUTES.ADMIN_AUCTIONS, roles: ['SuperAdmin', 'Admin'] },
    { text: 'Gửi Email', icon: <EmailIcon />, path: '/admin/email-management', roles: ['SuperAdmin', 'Admin'] },
    { text: 'Duyệt Tài Khoản', icon: <AdminIcon />, path: '/admin/account-approvals', roles: ['SuperAdmin', 'Admin'] },
    { text: 'Phân tích (Analytics)', icon: <AssessmentIcon />, path: '/analystic', roles: ['SuperAdmin', 'Admin'] },
    { text: 'Trang Báo cáo (Report)', icon: <ReportIcon />, path: '/report', roles: ['SuperAdmin', 'Admin'] },
    { text: 'Quản lý sản phẩm', icon: <InventoryIcon />, path: ROUTES.ADMIN_PRODUCT_MANAGEMENT, roles: ['SuperAdmin', 'Admin'] },
];

const Sidebar = ({ mobileOpen, onMobileClose }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('md'));

    const user = JSON.parse(localStorage.getItem('user') || '{"role": "Admin"}');

    const handleLogout = () => {
        localStorage.clear();
        navigate('/login');
    };

    const filteredMenuItems = menuItems.filter(item =>
        item.roles.includes(user.role)
    );

    const drawerContent = (
        <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%', bgcolor: '#1F2937', color: '#ffffff' }}>
            <Toolbar sx={{ display: 'flex', alignItems: 'center', px: 3, py: 4 }}>
                <img
                    src="https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg"
                    onError={(e) => {
                        e.target.src = 'https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg';
                    }}
                    alt="eBay Logo"
                    style={{ width: 100, height: 'auto', objectFit: 'contain' }}
                />
            </Toolbar>

            <Box sx={{ px: 2, pb: 2 }}>
                <List>
                    {filteredMenuItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        return (
                            <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
                                <ListItemButton
                                    onClick={() => {
                                        navigate(item.path);
                                        if (isMobile) onMobileClose();
                                    }}
                                    sx={{
                                        borderRadius: '10px',
                                        bgcolor: isActive ? '#f1f5f9' : 'transparent',
                                        color: isActive ? '#0ea5e9' : '#ffffff',
                                        '&:hover': {
                                            bgcolor: '#f8fafc',
                                            color: '#1e293b'
                                        },
                                        transition: 'all 0.2s',
                                        py: 1.5
                                    }}
                                >
                                    <ListItemIcon sx={{
                                        color: isActive ? '#0ea5e9' : '#94a3b8',
                                        minWidth: 40
                                    }}>
                                        {item.icon}
                                    </ListItemIcon>
                                    <ListItemText
                                        primary={item.text}
                                        primaryTypographyProps={{
                                            fontSize: '1rem',
                                            fontWeight: isActive ? 700 : 500
                                        }}
                                    />
                                </ListItemButton>
                            </ListItem>
                        );
                    })}
                </List>
            </Box>

            <Box sx={{ mt: 'auto', p: 2 }}>
                <Divider sx={{ mb: 2 }} />
                <ListItemButton
                    onClick={handleLogout}
                    sx={{
                        borderRadius: '10px',
                        color: '#ef4444',
                        '&:hover': {
                            bgcolor: '#fef2f2',
                        },
                        py: 1.2
                    }}
                >
                    <ListItemIcon sx={{ color: '#ef4444', minWidth: 40 }}>
                        <LogoutIcon />
                    </ListItemIcon>
                    <ListItemText primary="Đăng xuất" primaryTypographyProps={{ fontSize: '0.95rem', fontWeight: 600 }} />
                </ListItemButton>
            </Box>
        </Box>
    );

    return (
        <Box
            component="nav"
            sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        >
            <Drawer
                variant="temporary"
                open={mobileOpen}
                onClose={onMobileClose}
                ModalProps={{ keepMounted: true }}
                sx={{
                    display: { xs: 'block', md: 'none' },
                    '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth },
                }}
            >
                {drawerContent}
            </Drawer>
            <Drawer
                variant="permanent"
                sx={{
                    display: { xs: 'none', md: 'block' },
                    '& .MuiDrawer-paper': {
                        boxSizing: 'border-box',
                        width: drawerWidth,
                        borderRight: '1px solid #e2e8f0'
                    },
                }}
                open
            >
                {drawerContent}
            </Drawer>
        </Box>
    );
};

export default Sidebar;
