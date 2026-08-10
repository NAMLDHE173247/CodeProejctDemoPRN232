import { useState, useMemo } from 'react';
import {
    Box,
    Typography,
    Chip,
    IconButton,
    Button,
    TextField,
    InputAdornment,
    Select,
    MenuItem,
    FormControl,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Dialog,
    DialogTitle,
    DialogContent,
    Divider,
    Tooltip,
    Grid,
    Avatar,
    List,
    ListItem,
    ListItemText,
    ListItemIcon,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import GavelIcon from '@mui/icons-material/Gavel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import StorefrontIcon from '@mui/icons-material/Storefront';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import ImageIcon from '@mui/icons-material/Image';
import VideoLibraryIcon from '@mui/icons-material/VideoLibrary';
import BoltIcon from '@mui/icons-material/Bolt';
import AssignmentIcon from '@mui/icons-material/Assignment';
import CloseIcon from '@mui/icons-material/Close';

// ─── Mock Data ────────────────────────────────────────────────────────────────
const MOCK_ORDERS = [
    {
        id: 'ORD-2026-1847',
        buyer: { name: 'Sarah Johnson', id: 'BYR-5012', email: 'sarah.j@email.com' },
        seller: { name: 'TechGear Pro', id: 'SEL-2341', email: 'support@techgearpro.com' },
        amount: 1299.99,
        orderDate: '2026-02-10',
        disputeDate: '2026-02-18',
        issueType: 'Delivery Problem',
        status: 'Under Review',
        disputeDescription: 'Package marked as delivered but buyer claims not received',
        timeline: [
            { event: 'Order Placed', date: '2026-02-10 14:23', by: 'Sarah Johnson', note: 'Order successfully placed and payment received' },
            { event: 'Order Shipped', date: '2026-02-12 09:15', by: 'TechGear Pro', note: 'Package shipped via Express Delivery, tracking: XPR123456789' },
            { event: 'Delivered', date: '2026-02-15 16:45', by: 'Courier System', note: 'Package marked as delivered to front door' },
            { event: 'Case Under Review', date: '2026-02-19 11:20', by: 'Admin Team', note: 'Case escalated to dispute resolution team' },
        ],
        evidence: [
            { name: 'delivery_confirmation.jpg', uploadedBy: 'seller', date: '2026-02-19 08:30', type: 'image' },
            { name: 'tracking_history.png', uploadedBy: 'seller', date: '2026-02-19 08:35', type: 'image' },
            { name: 'security_camera_footage.mp4', uploadedBy: 'buyer', date: '2026-02-19 14:20', type: 'video' },
        ],
    },
    {
        id: 'ORD-2026-1823',
        buyer: { name: 'Michael Chen', id: 'BYR-4891', email: 'michael.c@email.com' },
        seller: { name: 'Electronics Hub', id: 'SEL-1928', email: 'info@electronicshub.com' },
        amount: 549.50,
        orderDate: '2026-02-08',
        disputeDate: '2026-02-17',
        issueType: 'Buyer Claim',
        status: 'Awaiting Evidence',
        disputeDescription: 'Item received is not as described in the listing. Buyer claims product is a different model.',
        timeline: [
            { event: 'Order Placed', date: '2026-02-08 10:00', by: 'Michael Chen', note: 'Order placed and payment held' },
            { event: 'Order Shipped', date: '2026-02-10 13:40', by: 'Electronics Hub', note: 'Item dispatched via Standard Delivery' },
            { event: 'Dispute Opened', date: '2026-02-17 09:00', by: 'Michael Chen', note: 'Buyer filed item not as described claim' },
        ],
        evidence: [
            { name: 'product_photo.jpg', uploadedBy: 'buyer', date: '2026-02-17 09:05', type: 'image' },
        ],
    },
    {
        id: 'ORD-2026-1756',
        buyer: { name: 'Emily Rodriguez', id: 'BYR-3672', email: 'emily.r@email.com' },
        seller: { name: 'Global Supplies Inc', id: 'SEL-4521', email: 'orders@globalsupplies.com' },
        amount: 2750.00,
        orderDate: '2026-02-05',
        disputeDate: '2026-02-16',
        issueType: 'Payment Issue',
        status: 'On Hold',
        disputeDescription: 'Payment processing error. Funds deducted from buyer but not received by seller.',
        timeline: [
            { event: 'Order Placed', date: '2026-02-05 08:00', by: 'Emily Rodriguez', note: 'Order submitted with payment' },
            { event: 'Payment Error', date: '2026-02-05 08:02', by: 'Payment Gateway', note: 'Transaction flagged for manual review' },
            { event: 'Order On Hold', date: '2026-02-16 11:00', by: 'Admin System', note: 'Order placed on hold pending payment resolution' },
        ],
        evidence: [
            { name: 'bank_statement.pdf', uploadedBy: 'buyer', date: '2026-02-16 11:30', type: 'file' },
        ],
    },
    {
        id: 'ORD-2026-1698',
        buyer: { name: 'David Park', id: 'BYR-2945', email: 'david.p@email.com' },
        seller: { name: 'Premium Goods Co', id: 'SEL-3187', email: 'support@premiumgoods.com' },
        amount: 899.99,
        orderDate: '2026-02-03',
        disputeDate: '2026-02-14',
        issueType: 'Seller Appeal',
        status: 'Escalated',
        disputeDescription: 'Seller disputes refund decision. Claims buyer return was damaged and not in original condition.',
        timeline: [
            { event: 'Order Placed', date: '2026-02-03 16:30', by: 'David Park', note: 'Order placed successfully' },
            { event: 'Return Requested', date: '2026-02-10 09:00', by: 'David Park', note: 'Buyer requested return — item defective' },
            { event: 'Refund Issued', date: '2026-02-13 14:00', by: 'Admin Team', note: 'Refund approved and issued to buyer' },
            { event: 'Seller Appeal', date: '2026-02-14 10:00', by: 'Premium Goods Co', note: 'Seller filed appeal against refund decision' },
            { event: 'Escalated', date: '2026-02-15 09:30', by: 'Admin Team', note: 'Case escalated to senior review team' },
        ],
        evidence: [
            { name: 'return_item_photos.jpg', uploadedBy: 'seller', date: '2026-02-14 10:05', type: 'image' },
            { name: 'original_listing.pdf', uploadedBy: 'seller', date: '2026-02-14 10:07', type: 'file' },
        ],
    },
    {
        id: 'ORD-2026-1621',
        buyer: { name: 'Jennifer Lee', id: 'BYR-4123', email: 'jennifer.l@email.com' },
        seller: { name: 'Smart Solutions', id: 'SEL-2876', email: 'hello@smartsolutions.com' },
        amount: 3200.00,
        orderDate: '2026-02-01',
        disputeDate: '2026-02-12',
        issueType: 'Delivery Problem',
        status: 'On Hold',
        disputeDescription: 'High-value item lost in transit. Courier claims delivery but receiver denies.',
        timeline: [
            { event: 'Order Placed', date: '2026-02-01 11:00', by: 'Jennifer Lee', note: 'High-value order placed' },
            { event: 'Order Shipped', date: '2026-02-03 14:00', by: 'Smart Solutions', note: 'Shipped via Premium Insured Courier' },
            { event: 'Dispute Opened', date: '2026-02-12 15:00', by: 'Jennifer Lee', note: 'Item not received, delivery disputed' },
            { event: 'On Hold', date: '2026-02-12 15:30', by: 'Admin System', note: 'Order frozen pending investigation' },
        ],
        evidence: [
            { name: 'courier_proof.pdf', uploadedBy: 'seller', date: '2026-02-12 16:00', type: 'file' },
        ],
    },
    {
        id: 'ORD-2026-1589',
        buyer: { name: 'Robert Martinez', id: 'BYR-5234', email: 'robert.m@email.com' },
        seller: { name: 'Digital Warehouse', id: 'SEL-1654', email: 'info@digitalwarehouse.com' },
        amount: 425.75,
        orderDate: '2026-01-28',
        disputeDate: '2026-02-10',
        issueType: 'Buyer Claim',
        status: 'Under Review',
        disputeDescription: 'Buyer claims order was cancelled but charge still appears on statement.',
        timeline: [
            { event: 'Order Placed', date: '2026-01-28 09:00', by: 'Robert Martinez', note: 'Order placed' },
            { event: 'Cancellation Requested', date: '2026-01-29 10:00', by: 'Robert Martinez', note: 'Buyer requested cancellation within window' },
            { event: 'Cancellation Denied', date: '2026-01-30 08:00', by: 'Digital Warehouse', note: 'Item already shipped, cancellation denied' },
            { event: 'Dispute Opened', date: '2026-02-10 11:00', by: 'Robert Martinez', note: 'Buyer filed payment dispute with bank' },
        ],
        evidence: [
            { name: 'bank_charge_screenshot.png', uploadedBy: 'buyer', date: '2026-02-10 11:05', type: 'image' },
        ],
    },
];

const ACTIVITY_LOGS = [
    { id: 'LOG-2026-0421', orderId: 'ORD-2026-1512', action: 'Refund Issued to Buyer', by: 'Admin: James Wilson', timestamp: '2026-02-20 15:45', notes: 'Item not as described, evidence provided by buyer', color: 'error' },
    { id: 'LOG-2026-0420', orderId: 'ORD-2026-1489', action: 'Funds Released to Seller', by: 'Admin: Maria Garcia', timestamp: '2026-02-20 14:20', notes: 'Delivery confirmed, buyer claim dismissed', color: 'success' },
    { id: 'LOG-2026-0419', orderId: 'ORD-2026-1467', action: 'Case Escalated to Senior Team', by: 'Admin: Alex Kim', timestamp: '2026-02-20 11:30', notes: 'High-value transaction requiring additional review', color: 'warning' },
    { id: 'LOG-2026-0418', orderId: 'ORD-2026-1445', action: 'Order Cancelled', by: 'Admin: Sarah Thompson', timestamp: '2026-02-19 16:55', notes: 'Mutual agreement between parties to cancel order', color: 'default' },
    { id: 'LOG-2026-0417', orderId: 'ORD-2026-1423', action: 'Partial Refund Issued', by: 'Admin: James Wilson', timestamp: '2026-02-19 13:10', notes: 'Negotiated settlement: 50% refund for damaged items', color: 'warning' },
];

const ISSUE_TYPE_CONFIG = {
    'Delivery Problem': { color: '#8B5CF6', bg: '#EDE9FE' },
    'Buyer Claim': { color: '#EC4899', bg: '#FCE7F3' },
    'Payment Issue': { color: '#F59E0B', bg: '#FEF3C7' },
    'Seller Appeal': { color: '#10B981', bg: '#D1FAE5' },
};

const STATUS_CONFIG = {
    'Under Review': { color: '#8B5CF6', bg: '#EDE9FE' },
    'Awaiting Evidence': { color: '#F59E0B', bg: '#FEF3C7' },
    'On Hold': { color: '#6B7280', bg: '#F3F4F6' },
    'Escalated': { color: '#EF4444', bg: '#FEE2E2' },
    'Resolved': { color: '#10B981', bg: '#D1FAE5' },
};

const LOG_COLOR_MAP = {
    error: { bg: '#FEE2E2', color: '#EF4444' },
    success: { bg: '#D1FAE5', color: '#10B981' },
    warning: { bg: '#FEF9C3', color: '#D97706' },
    default: { bg: '#F3F4F6', color: '#6B7280' },
};

function IssueChip({ type }) {
    const cfg = ISSUE_TYPE_CONFIG[type] || { color: '#6B7280', bg: '#F3F4F6' };
    return <Chip label={type} size="small" sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 600, fontSize: '0.72rem', border: `1px solid ${cfg.color}33` }} />;
}

function StatusChip({ status }) {
    const cfg = STATUS_CONFIG[status] || { color: '#6B7280', bg: '#F3F4F6' };
    return <Chip label={status} size="small" sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 600, fontSize: '0.72rem', border: `1px solid ${cfg.color}33` }} />;
}

function EvidenceIcon({ type }) {
    if (type === 'image') return <ImageIcon sx={{ fontSize: 18, color: '#3B82F6' }} />;
    if (type === 'video') return <VideoLibraryIcon sx={{ fontSize: 18, color: '#8B5CF6' }} />;
    return <AttachFileIcon sx={{ fontSize: 18, color: '#6B7280' }} />;
}

export default function DisputedOrdersPage() {
    const [orders, setOrders] = useState(MOCK_ORDERS);
    const [logs, setLogs] = useState(ACTIVITY_LOGS);

    // filters
    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [issueFilter, setIssueFilter] = useState('All');

    // modals
    const [viewCase, setViewCase] = useState(null);
    const [confirmModal, setConfirmModal] = useState(null); // { order, actionType }
    const [actionNote, setActionNote] = useState('');

    // ── filtered rows
    const filtered = useMemo(() => {
        return orders.filter((o) => {
            const s = searchText.toLowerCase();
            const matchSearch = !s ||
                o.id.toLowerCase().includes(s) ||
                o.buyer.name.toLowerCase().includes(s) ||
                o.seller.name.toLowerCase().includes(s) ||
                o.buyer.id.toLowerCase().includes(s) ||
                o.seller.id.toLowerCase().includes(s);
            const matchStatus = statusFilter === 'All' || o.status === statusFilter;
            const matchIssue = issueFilter === 'All' || o.issueType === issueFilter;
            return matchSearch && matchStatus && matchIssue;
        });
    }, [orders, searchText, statusFilter, issueFilter]);

    const activeCount = orders.filter(o => !['Resolved', 'Cancelled'].includes(o.status)).length;

    const fmtDate = (iso) => {
        const d = new Date(iso);
        return d.toLocaleDateString('en-US', { day: 'numeric', month: '/numeric', year: 'numeric' })
            .replace(/\//g, '/');
    };

    const fmtShort = (iso) => {
        const [date, time] = iso.split(' ');
        const d = new Date(date);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) + (time ? ` ${time}` : '');
    };

    const addLog = (order, actionLabel, logColor) => {
        const now = '2026-02-22 13:40';
        setLogs(prev => [{
            id: `LOG-2026-${String(Number(prev[0]?.id?.split('-')[2] || 421) + 1).padStart(4, '0')}`,
            orderId: order.id,
            action: actionLabel,
            by: 'Admin: Current User',
            timestamp: now,
            notes: actionNote || `${actionLabel} applied`,
            color: logColor,
        }, ...prev]);
        setActionNote('');
    };

    const handleAction = (order, type) => {
        const newStatus = type === 'refund' ? 'Resolved' : type === 'release' ? 'Resolved' : type === 'cancel' ? 'Resolved' : 'Escalated';
        const label = type === 'refund' ? 'Refund Issued to Buyer' : type === 'release' ? 'Funds Released to Seller' : type === 'cancel' ? 'Order Cancelled' : 'Case Escalated to Senior Team';
        const color = type === 'refund' ? 'error' : type === 'release' ? 'success' : type === 'cancel' ? 'default' : 'warning';
        setOrders(prev => prev.map(o => o.id === order.id ? { ...o, status: newStatus } : o));
        addLog(order, label, color);
        setConfirmModal(null);
        if (viewCase?.id === order.id) setViewCase(prev => ({ ...prev, status: newStatus }));
    };

    const clearFilters = () => { setSearchText(''); setStatusFilter('All'); setIssueFilter('All'); };

    const ACTION_BTN_CONFIG = [
        { key: 'view', label: 'View Case', color: '#0284C7', bg: '#0284C7', icon: <VisibilityIcon sx={{ fontSize: 15 }} />, onClick: (o) => setViewCase(o) },
        { key: 'refund', label: 'Refund', color: '#DC2626', bg: '#DC2626', icon: <AttachMoneyIcon sx={{ fontSize: 15 }} />, onClick: (o) => setConfirmModal({ order: o, type: 'refund' }) },
        { key: 'release', label: 'Release', color: '#059669', bg: '#059669', icon: <CheckCircleIcon sx={{ fontSize: 15 }} />, onClick: (o) => setConfirmModal({ order: o, type: 'release' }) },
        { key: 'cancel', label: 'Cancel', color: '#6B7280', bg: 'transparent', icon: <CancelOutlinedIcon sx={{ fontSize: 15 }} />, onClick: (o) => setConfirmModal({ order: o, type: 'cancel' }), variant: 'outlined' },
        { key: 'escalate', label: 'Escalate', color: '#D97706', bg: 'transparent', icon: <WarningAmberIcon sx={{ fontSize: 15 }} />, onClick: (o) => setConfirmModal({ order: o, type: 'escalate' }), variant: 'outlined' },
    ];

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#F0F4F8', p: { xs: 2, md: 4 } }}>

            {/* ── HEADER ── */}
            <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                    <Box sx={{ width: 44, height: 44, bgcolor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <GavelIcon sx={{ color: '#2563EB', fontSize: 24 }} />
                    </Box>
                    <Box>
                        <Typography variant="h5" fontWeight={700} color="text.primary">Disputed & On-Hold Orders</Typography>
                        <Typography variant="body2" color="text.secondary">Resolve conflicts and blocked transactions</Typography>
                    </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                    <Chip
                        icon={<PersonOutlineIcon />}
                        label="Admin resolution required"
                        size="small"
                        variant="outlined"
                        sx={{ borderColor: '#3B82F6', color: '#2563EB', fontWeight: 500 }}
                    />
                    {activeCount > 0 && (
                        <Chip
                            label={`${activeCount} Active case${activeCount > 1 ? 's' : ''}`}
                            size="small"
                            sx={{ bgcolor: '#2563EB', color: '#fff', fontWeight: 600 }}
                        />
                    )}
                </Box>
            </Box>

            {/* ── FILTER BAR ── */}
            <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 2, border: '1px solid #E5E7EB' }}>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                    <TextField
                        size="small"
                        placeholder="Search by Order ID, Buyer, or Seller"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        sx={{ flex: '1 1 240px', minWidth: 200 }}
                        InputProps={{
                            startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} /></InputAdornment>,
                        }}
                    />
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                            <MenuItem value="All">All</MenuItem>
                            {Object.keys(STATUS_CONFIG).map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                        </Select>
                    </FormControl>
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                        <Select value={issueFilter} onChange={(e) => setIssueFilter(e.target.value)}>
                            <MenuItem value="All">All</MenuItem>
                            {Object.keys(ISSUE_TYPE_CONFIG).map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                        </Select>
                    </FormControl>
                    <Button
                        size="small" variant="outlined" startIcon={<CalendarMonthIcon sx={{ fontSize: 15 }} />}
                        sx={{ textTransform: 'none', color: 'text.secondary', borderColor: '#E5E7EB', fontWeight: 400 }}
                    >
                        — — — — — —
                    </Button>
                    <Button variant="text" color="inherit" startIcon={<ClearIcon />} onClick={clearFilters}
                        sx={{ color: 'text.secondary', textTransform: 'none', fontWeight: 500 }}>
                        Clear
                    </Button>
                </Box>
            </Paper>

            {/* ── TABLE ── */}
            <Paper elevation={0} sx={{ borderRadius: 2, border: '1px solid #E5E7EB', overflow: 'hidden', mb: 3 }}>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#F9FAFB' }}>
                                {['Order ID', 'Buyer', 'Seller', 'Order Amount', 'Issue Type', 'Case Status', 'Actions'].map(h => (
                                    <TableCell key={h} sx={{ fontWeight: 600, fontSize: '0.82rem', color: '#374151', borderBottom: '1px solid #E5E7EB', py: 1.5 }}>{h}</TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filtered.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                                        No orders match your filters.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filtered.map((order) => (
                                    <TableRow key={order.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                                        {/* Order ID */}
                                        <TableCell>
                                            <Typography
                                                variant="body2"
                                                sx={{ color: '#2563EB', fontWeight: 600, fontSize: '0.83rem', cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                                                onClick={() => setViewCase(order)}
                                            >
                                                {order.id}
                                            </Typography>
                                        </TableCell>
                                        {/* Buyer */}
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={500} fontSize="0.84rem">{order.buyer.name}</Typography>
                                            <Typography variant="body2" color="text.secondary" fontSize="0.74rem">{order.buyer.id}</Typography>
                                        </TableCell>
                                        {/* Seller */}
                                        <TableCell>
                                            <Typography variant="body2" fontWeight={500} fontSize="0.84rem">{order.seller.name}</Typography>
                                            <Typography variant="body2" color="text.secondary" fontSize="0.74rem">{order.seller.id}</Typography>
                                        </TableCell>
                                        {/* Amount */}
                                        <TableCell sx={{ fontWeight: 600, fontSize: '0.87rem' }}>${order.amount.toFixed(2)}</TableCell>
                                        {/* Issue Type */}
                                        <TableCell><IssueChip type={order.issueType} /></TableCell>
                                        {/* Status */}
                                        <TableCell><StatusChip status={order.status} /></TableCell>
                                        {/* Actions */}
                                        <TableCell>
                                            <Box sx={{ display: 'flex', gap: 0.6, flexWrap: 'nowrap', alignItems: 'center' }}>
                                                {ACTION_BTN_CONFIG.map(btn => (
                                                    btn.variant === 'outlined' ? (
                                                        <Button
                                                            key={btn.key}
                                                            size="small"
                                                            variant="outlined"
                                                            startIcon={btn.icon}
                                                            onClick={() => btn.onClick(order)}
                                                            sx={{
                                                                textTransform: 'none', fontWeight: 600, fontSize: '0.72rem', px: 1,
                                                                color: btn.color, borderColor: btn.color,
                                                                '&:hover': { bgcolor: `${btn.color}11`, borderColor: btn.color },
                                                            }}
                                                        >
                                                            {btn.label}
                                                        </Button>
                                                    ) : (
                                                        <Button
                                                            key={btn.key}
                                                            size="small"
                                                            variant="contained"
                                                            startIcon={btn.icon}
                                                            onClick={() => btn.onClick(order)}
                                                            sx={{
                                                                textTransform: 'none', fontWeight: 600, fontSize: '0.72rem', px: 1,
                                                                bgcolor: btn.bg,
                                                                '&:hover': { bgcolor: btn.bg, filter: 'brightness(0.88)' },
                                                                boxShadow: 'none',
                                                            }}
                                                        >
                                                            {btn.label}
                                                        </Button>
                                                    )
                                                ))}
                                            </Box>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            {/* ── ACTIVITY LOG ── */}
            <Paper elevation={0} sx={{ borderRadius: 2, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                <Box sx={{ px: 3, py: 2, borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: 1 }}>
                    <BoltIcon sx={{ color: '#3B82F6', fontSize: 20 }} />
                    <Box>
                        <Typography variant="subtitle1" fontWeight={700}>Dispute Activity Log</Typography>
                        <Typography variant="body2" color="text.secondary" fontSize="0.78rem">Recent resolution actions and admin decisions</Typography>
                    </Box>
                </Box>
                <TableContainer>
                    <Table size="small">
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#F9FAFB' }}>
                                {['Log ID', 'Order ID', 'Action Taken', 'Performed By', 'Timestamp', 'Notes'].map(h => (
                                    <TableCell key={h} sx={{ fontWeight: 600, fontSize: '0.8rem', color: '#374151', py: 1.2 }}>{h}</TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {logs.map(log => (
                                <TableRow key={log.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                                    <TableCell sx={{ fontWeight: 600, fontSize: '0.83rem', color: '#374151' }}>{log.id}</TableCell>
                                    <TableCell sx={{ color: '#2563EB', fontWeight: 600, fontSize: '0.83rem' }}>{log.orderId}</TableCell>
                                    <TableCell>
                                        <Chip
                                            label={log.action}
                                            size="small"
                                            sx={{
                                                bgcolor: LOG_COLOR_MAP[log.color]?.bg || '#F3F4F6',
                                                color: LOG_COLOR_MAP[log.color]?.color || '#6B7280',
                                                fontWeight: 600, fontSize: '0.72rem',
                                            }}
                                        />
                                    </TableCell>
                                    <TableCell sx={{ fontSize: '0.83rem', color: '#374151' }}>{log.by}</TableCell>
                                    <TableCell sx={{ color: '#2563EB', fontSize: '0.83rem' }}>{log.timestamp}</TableCell>
                                    <TableCell sx={{ color: log.color === 'warning' ? '#D97706' : '#6B7280', fontSize: '0.83rem' }}>{log.notes}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            {/* ══════════════════════════════════════════════════════════════════════
          MODAL: View Case Details
        ══════════════════════════════════════════════════════════════════════ */}
            <Dialog
                open={!!viewCase}
                onClose={() => setViewCase(null)}
                maxWidth="md"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3, maxHeight: '90vh' } }}
            >
                {viewCase && (
                    <>
                        <DialogTitle sx={{ pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <Box>
                                <Typography variant="h6" fontWeight={700}>Order Case Details</Typography>
                                <Typography variant="body2" color="text.secondary" fontSize="0.8rem">
                                    Review all information and evidence for this dispute
                                </Typography>
                            </Box>
                            <IconButton size="small" onClick={() => setViewCase(null)} sx={{ mt: -0.5 }}>
                                <CloseIcon fontSize="small" />
                            </IconButton>
                        </DialogTitle>
                        <Divider />
                        <DialogContent sx={{ pt: 2.5, pb: 3 }}>

                            {/* ── Order Summary ── */}
                            <Paper sx={{ bgcolor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 2, p: 2, mb: 2.5 }}>
                                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1.5, color: '#1E3A5F' }}>Order Summary</Typography>
                                <Grid container spacing={2}>
                                    <Grid item xs={6}>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.75rem">Order ID</Typography>
                                        <Typography variant="body2" sx={{ color: '#2563EB', fontWeight: 700, fontSize: '0.88rem' }}>{viewCase.id}</Typography>
                                    </Grid>
                                    <Grid item xs={6}>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.75rem">Order Amount</Typography>
                                        <Typography variant="body2" fontWeight={700} fontSize="0.88rem">${viewCase.amount.toFixed(2)}</Typography>
                                    </Grid>
                                    <Grid item xs={6}>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.75rem">Order Date</Typography>
                                        <Typography variant="body2" fontSize="0.88rem">
                                            {new Date(viewCase.orderDate).toLocaleDateString('en-US', { day: 'numeric', month: 'numeric', year: 'numeric' })}
                                        </Typography>
                                    </Grid>
                                    <Grid item xs={6}>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.75rem">Dispute Date</Typography>
                                        <Typography variant="body2" fontSize="0.88rem">
                                            {new Date(viewCase.disputeDate).toLocaleDateString('en-US', { day: 'numeric', month: 'numeric', year: 'numeric' })}
                                        </Typography>
                                    </Grid>
                                    <Grid item xs={6}>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.75rem">Issue Type</Typography>
                                        <Box mt={0.5}><IssueChip type={viewCase.issueType} /></Box>
                                    </Grid>
                                    <Grid item xs={6}>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.75rem">Case Status</Typography>
                                        <Box mt={0.5}><StatusChip status={viewCase.status} /></Box>
                                    </Grid>
                                </Grid>
                            </Paper>

                            {/* ── Buyer & Seller Info ── */}
                            <Grid container spacing={2} sx={{ mb: 2.5 }}>
                                {/* Buyer */}
                                <Grid item xs={12} sm={6}>
                                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%' }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                            <PersonOutlineIcon sx={{ color: '#2563EB', fontSize: 18 }} />
                                            <Typography variant="subtitle2" fontWeight={700}>Buyer Information</Typography>
                                        </Box>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.74rem">Name</Typography>
                                        <Typography variant="body2" fontWeight={600} fontSize="0.88rem" mb={1}>{viewCase.buyer.name}</Typography>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.74rem">Email</Typography>
                                        <Typography variant="body2" fontSize="0.88rem" mb={1}>{viewCase.buyer.email}</Typography>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.74rem">ID</Typography>
                                        <Typography variant="body2" fontSize="0.88rem">{viewCase.buyer.id}</Typography>
                                    </Paper>
                                </Grid>
                                {/* Seller */}
                                <Grid item xs={12} sm={6}>
                                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%' }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                            <StorefrontIcon sx={{ color: '#059669', fontSize: 18 }} />
                                            <Typography variant="subtitle2" fontWeight={700}>Seller Information</Typography>
                                        </Box>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.74rem">Name</Typography>
                                        <Typography variant="body2" fontWeight={600} fontSize="0.88rem" mb={1}>{viewCase.seller.name}</Typography>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.74rem">Email</Typography>
                                        <Typography variant="body2" fontSize="0.88rem" mb={1}>{viewCase.seller.email}</Typography>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.74rem">ID</Typography>
                                        <Typography variant="body2" fontSize="0.88rem">{viewCase.seller.id}</Typography>
                                    </Paper>
                                </Grid>
                            </Grid>

                            {/* ── Dispute Description ── */}
                            <Paper sx={{ bgcolor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 2, p: 2, mb: 2.5 }}>
                                <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>Dispute Description</Typography>
                                <Typography variant="body2" fontSize="0.88rem" color="text.secondary">{viewCase.disputeDescription}</Typography>
                            </Paper>

                            {/* ── Timeline ── */}
                            <Box sx={{ mb: 2.5 }}>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                    <BoltIcon sx={{ color: '#2563EB', fontSize: 18 }} />
                                    <Typography variant="subtitle2" fontWeight={700}>Timeline of Events</Typography>
                                </Box>
                                {viewCase.timeline.map((t, i) => (
                                    <Box key={i} sx={{ display: 'flex', gap: 1.5, mb: 1.5 }}>
                                        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                            <FiberManualRecordIcon sx={{ color: '#2563EB', fontSize: 14, mt: '3px' }} />
                                            {i < viewCase.timeline.length - 1 && (
                                                <Box sx={{ width: 2, flex: 1, bgcolor: '#BFDBFE', mt: 0.3, minHeight: 24 }} />
                                            )}
                                        </Box>
                                        <Box sx={{ pb: 0.5 }}>
                                            <Box sx={{ display: 'flex', gap: 2, alignItems: 'baseline', flexWrap: 'wrap' }}>
                                                <Typography variant="body2" fontWeight={700} fontSize="0.87rem">{t.event}</Typography>
                                                <Typography variant="body2" color="text.secondary" fontSize="0.76rem">{t.date}</Typography>
                                            </Box>
                                            <Typography variant="body2" color="text.secondary" fontSize="0.76rem" mb={0.3}>by {t.by}</Typography>
                                            <Typography variant="body2" fontSize="0.84rem" color="#374151">{t.note}</Typography>
                                        </Box>
                                    </Box>
                                ))}
                            </Box>

                            {/* ── Evidence & Attachments ── */}
                            {viewCase.evidence?.length > 0 && (
                                <Box>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                        <AttachFileIcon sx={{ color: '#374151', fontSize: 18 }} />
                                        <Typography variant="subtitle2" fontWeight={700}>Evidence & Attachments</Typography>
                                    </Box>
                                    {viewCase.evidence.map((ev, i) => (
                                        <Paper
                                            key={i}
                                            variant="outlined"
                                            sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.2, mb: 1, borderRadius: 2 }}
                                        >
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                <Box sx={{ width: 34, height: 34, bgcolor: '#F3F4F6', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                                    <EvidenceIcon type={ev.type} />
                                                </Box>
                                                <Box>
                                                    <Typography variant="body2" fontWeight={600} fontSize="0.85rem">{ev.name}</Typography>
                                                    <Typography variant="body2" color="text.secondary" fontSize="0.74rem">
                                                        Uploaded by {ev.uploadedBy} • {ev.date}
                                                    </Typography>
                                                </Box>
                                            </Box>
                                            <Button size="small" variant="outlined" sx={{ textTransform: 'none', fontSize: '0.78rem', borderColor: '#E5E7EB', color: '#374151' }}>
                                                View
                                            </Button>
                                        </Paper>
                                    ))}
                                </Box>
                            )}

                            {/* ── Quick Actions in modal ── */}
                            <Divider sx={{ my: 2 }} />
                            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1 }}>Quick Actions</Typography>
                            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                                {viewCase.status !== 'Resolved' && (
                                    <>
                                        <Button variant="contained" startIcon={<AttachMoneyIcon />}
                                            onClick={() => { setConfirmModal({ order: viewCase, type: 'refund' }); setViewCase(null); }}
                                            sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#DC2626', boxShadow: 'none', '&:hover': { bgcolor: '#B91C1C', boxShadow: 'none' } }}>
                                            Issue Refund
                                        </Button>
                                        <Button variant="contained" startIcon={<CheckCircleIcon />}
                                            onClick={() => { setConfirmModal({ order: viewCase, type: 'release' }); setViewCase(null); }}
                                            sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#059669', boxShadow: 'none', '&:hover': { bgcolor: '#047857', boxShadow: 'none' } }}>
                                            Release to Seller
                                        </Button>
                                        <Button variant="outlined" startIcon={<WarningAmberIcon />}
                                            onClick={() => { setConfirmModal({ order: viewCase, type: 'escalate' }); setViewCase(null); }}
                                            sx={{ textTransform: 'none', fontWeight: 600, color: '#D97706', borderColor: '#D97706' }}>
                                            Escalate
                                        </Button>
                                        <Button variant="outlined" startIcon={<CancelOutlinedIcon />}
                                            onClick={() => { setConfirmModal({ order: viewCase, type: 'cancel' }); setViewCase(null); }}
                                            sx={{ textTransform: 'none', fontWeight: 600, color: '#6B7280', borderColor: '#D1D5DB' }}>
                                            Cancel Order
                                        </Button>
                                    </>
                                )}
                                <Button variant="outlined" onClick={() => setViewCase(null)}
                                    sx={{ textTransform: 'none', color: '#374151', borderColor: '#D1D5DB' }}>
                                    Close
                                </Button>
                            </Box>
                        </DialogContent>
                    </>
                )}
            </Dialog>

            {/* ══════════════════════════════════════════════════════════════════════
          MODAL: Confirm Action (4 distinct designs)
        ══════════════════════════════════════════════════════════════════════ */}
            <Dialog
                open={!!confirmModal}
                onClose={() => setConfirmModal(null)}
                maxWidth="xs"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}
            >
                {confirmModal && (() => {
                    const { order, type } = confirmModal;

                    // ── per-type config ──────────────────────────────────────
                    const MODAL_CFG = {
                        refund: {
                            iconBg: '#FEE2E2',
                            icon: <AttachMoneyIcon sx={{ color: '#DC2626', fontSize: 26 }} />,
                            title: 'Confirm Refund to Buyer',
                            subtitle: `Are you sure you want to issue a full refund of $${order.amount.toFixed(2)} to ${order.buyer.name}?`,
                            warning: 'The seller will not receive payment for this order. This action cannot be undone.',
                            btnLabel: 'Confirm Refund',
                            btnColor: '#DC2626',
                            btnHover: '#B91C1C',
                        },
                        release: {
                            iconBg: '#D1FAE5',
                            icon: <CheckCircleIcon sx={{ color: '#059669', fontSize: 26 }} />,
                            title: 'Confirm Payment Release',
                            subtitle: `Are you sure you want to release $${order.amount.toFixed(2)} to ${order.seller.name}?`,
                            warning: 'The buyer will no longer be eligible for a refund. This action cannot be undone.',
                            btnLabel: 'Release Funds',
                            btnColor: '#059669',
                            btnHover: '#047857',
                        },
                        cancel: {
                            iconBg: '#F3F4F6',
                            icon: <CancelOutlinedIcon sx={{ color: '#374151', fontSize: 26 }} />,
                            title: 'Cancel Order',
                            subtitle: `Are you sure you want to cancel order ${order.id}?`,
                            warning: 'This order will be permanently cancelled. Any payments will be refunded to the buyer.',
                            btnLabel: 'Cancel Order',
                            btnColor: '#1E293B',
                            btnHover: '#0F172A',
                        },
                        escalate: {
                            iconBg: '#FEF3C7',
                            icon: <WarningAmberIcon sx={{ color: '#D97706', fontSize: 26 }} />,
                            title: 'Escalate Case',
                            subtitle: `Are you sure you want to escalate order ${order.id} to the senior resolution team?`,
                            warning: 'This case requires additional review and will be assigned to a senior administrator.',
                            btnLabel: 'Escalate Case',
                            btnColor: '#D97706',
                            btnHover: '#B45309',
                        },
                    };
                    const cfg = MODAL_CFG[type];

                    return (
                        <>
                            {/* ── Title row with colored icon ── */}
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: 3, pt: 3, pb: 1.5 }}>
                                <Box sx={{
                                    width: 44, height: 44, borderRadius: '50%',
                                    bgcolor: cfg.iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                                }}>
                                    {cfg.icon}
                                </Box>
                                <Box sx={{ flex: 1 }}>
                                    <Typography variant="h6" fontWeight={700} fontSize="1rem">{cfg.title}</Typography>
                                </Box>
                                <IconButton size="small" onClick={() => setConfirmModal(null)} sx={{ alignSelf: 'flex-start' }}>
                                    <CloseIcon fontSize="small" />
                                </IconButton>
                            </Box>

                            <Box sx={{ px: 3, pb: 0.5 }}>
                                <Typography variant="body2" color="text.secondary" fontSize="0.87rem">
                                    {cfg.subtitle}
                                </Typography>
                            </Box>

                            <DialogContent sx={{ pt: 2, pb: 1 }}>
                                {/* ── Important warning box ── */}
                                <Paper sx={{ bgcolor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 2, p: 1.5, mb: 2.5, display: 'flex', gap: 1 }}>
                                    <WarningAmberIcon sx={{ color: '#D97706', fontSize: 18, mt: '1px', flexShrink: 0 }} />
                                    <Box>
                                        <Typography variant="body2" fontWeight={700} color="#92400E" fontSize="0.83rem">Important</Typography>
                                        <Typography variant="body2" color="#92400E" fontSize="0.81rem">{cfg.warning}</Typography>
                                    </Box>
                                </Paper>

                                {/* ── Order summary rows ── */}
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                    {[
                                        { label: 'Order ID:', value: order.id, valueColor: '#2563EB', valueBold: true },
                                        { label: 'Buyer:', value: order.buyer.name, valueBold: true },
                                        { label: 'Seller:', value: order.seller.name, valueBold: true },
                                        { label: 'Amount:', value: `$${order.amount.toFixed(2)}`, valueBold: true },
                                    ].map(row => (
                                        <Box key={row.label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <Typography variant="body2" color="text.secondary" fontSize="0.85rem">{row.label}</Typography>
                                            <Typography
                                                variant="body2"
                                                fontWeight={row.valueBold ? 600 : 400}
                                                fontSize="0.87rem"
                                                sx={{ color: row.valueColor || 'text.primary' }}
                                            >
                                                {row.value}
                                            </Typography>
                                        </Box>
                                    ))}
                                </Box>
                            </DialogContent>

                            <Divider sx={{ mt: 1 }} />
                            <Box sx={{ px: 3, py: 2, display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                                <Button
                                    onClick={() => setConfirmModal(null)}
                                    variant="outlined"
                                    sx={{ textTransform: 'none', borderColor: '#D1D5DB', color: '#374151', fontWeight: 500 }}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    variant="contained"
                                    onClick={() => handleAction(order, type)}
                                    sx={{
                                        textTransform: 'none', fontWeight: 700,
                                        bgcolor: cfg.btnColor, boxShadow: 'none',
                                        '&:hover': { bgcolor: cfg.btnHover, boxShadow: 'none' },
                                    }}
                                >
                                    {cfg.btnLabel}
                                </Button>
                            </Box>
                        </>
                    );
                })()}
            </Dialog>
        </Box>
    );
}
