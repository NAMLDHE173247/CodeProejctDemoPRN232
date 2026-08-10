import { useState, useMemo, useEffect, useRef } from 'react';
import requestApi from '../apis/apis';
import notificationService from '../apis/notificationApi';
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
    DialogActions,
    Divider,
    Alert,
    Tooltip,
    Badge,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import ClearIcon from '@mui/icons-material/Clear';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import PersonIcon from '@mui/icons-material/Person';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AssignmentIcon from '@mui/icons-material/Assignment';
import GavelIcon from '@mui/icons-material/Gavel';
import DisputeChatPanel from '../components/common/DisputeChatPanel';
import * as signalR from '@microsoft/signalr';
import { HUB_DISPUTE } from '../constants/apiEndpoints';

// ─── Mock Data ───────────────────────────────────────────────────────────────
const MOCK_ORDERS = [
    {
        id: 'ORD-2026-001',
        buyer: 'Sarah Johnson',
        buyerEmail: 'sarah.johnson@email.com',
        buyerPhone: '+1 (415) 555-0192',
        amount: 249.99,
        itemsCount: 3,
        date: '2026-02-21',
        status: 'Awaiting Confirmation',
        shippingAddress: '1234 Oak Street, San Francisco, CA 94102',
        items: [
            { name: 'Premium Wireless Headphones', variant: 'Black', price: 129.99, qty: 1 },
            { name: 'USB-C Fast Charger 65W', variant: null, price: 69.99, qty: 1 },
            { name: 'Protective Carrying Case', variant: null, price: 50.01, qty: 1 },
        ],
    },
    {
        id: 'ORD-2026-002',
        buyer: 'Michael Chen',
        buyerEmail: 'michael.chen@email.com',
        buyerPhone: '+1 (312) 555-0847',
        amount: 599.0,
        itemsCount: 2,
        date: '2026-02-21',
        status: 'Awaiting Confirmation',
        shippingAddress: '567 Maple Ave, Chicago, IL 60601',
        items: [
            { name: 'Smart Watch Series X', variant: 'Silver 44mm', price: 399.0, qty: 1 },
            { name: 'Sport Band', variant: 'Navy Blue', price: 200.0, qty: 1 },
        ],
    },
    {
        id: 'ORD-2026-003',
        buyer: 'Emily Rodriguez',
        buyerEmail: 'emily.rodriguez@email.com',
        buyerPhone: '+1 (213) 555-0334',
        amount: 1299.99,
        itemsCount: 1,
        date: '2026-02-20',
        status: 'Confirmed',
        shippingAddress: '890 Sunset Blvd, Los Angeles, CA 90028',
        items: [
            { name: 'Gaming Laptop Pro 16"', variant: 'Space Gray / 32GB RAM', price: 1299.99, qty: 1 },
        ],
    },
    {
        id: 'ORD-2026-004',
        buyer: 'David Park',
        buyerEmail: 'david.park@email.com',
        buyerPhone: '+1 (646) 555-0571',
        amount: 89.99,
        itemsCount: 4,
        date: '2026-02-20',
        status: 'Awaiting Confirmation',
        shippingAddress: '23 Broadway, New York, NY 10006',
        items: [
            { name: 'Mechanical Keyboard', variant: 'TKL Blue Switch', price: 49.99, qty: 1 },
            { name: 'Mouse Pad XL', variant: null, price: 19.99, qty: 2 },
            { name: 'USB Hub 4-Port', variant: null, price: 10.01, qty: 1 },
        ],
    },
    {
        id: 'ORD-2026-005',
        buyer: 'Jennifer Williams',
        buyerEmail: 'jennifer.w@email.com',
        buyerPhone: '+1 (713) 555-0223',
        amount: 179.5,
        itemsCount: 2,
        date: '2026-02-19',
        status: 'Shipped',
        shippingAddress: '4455 Travis St, Houston, TX 77002',
        items: [
            { name: 'Yoga Mat Premium', variant: 'Purple', price: 89.5, qty: 1 },
            { name: 'Resistance Bands Set', variant: null, price: 90.0, qty: 1 },
        ],
    },
    {
        id: 'ORD-2026-006',
        buyer: 'Robert Anderson',
        buyerEmail: 'robert.a@email.com',
        buyerPhone: '+1 (602) 555-0098',
        amount: 449.0,
        itemsCount: 1,
        date: '2026-02-19',
        status: 'Declined',
        shippingAddress: '789 Central Ave, Phoenix, AZ 85004',
        items: [
            { name: 'Drone Camera 4K', variant: 'Gray', price: 449.0, qty: 1 },
        ],
    },
    {
        id: 'ORD-2026-007',
        buyer: 'Lisa Thompson',
        buyerEmail: 'lisa.thompson@email.com',
        buyerPhone: '+1 (206) 555-0761',
        amount: 329.99,
        itemsCount: 5,
        date: '2026-02-21',
        status: 'Awaiting Confirmation',
        shippingAddress: '321 Pine St, Seattle, WA 98101',
        items: [
            { name: 'Coffee Maker Deluxe', variant: 'Stainless Steel', price: 149.99, qty: 1 },
            { name: 'Coffee Capsules Pack', variant: 'Arabica Blend', price: 39.99, qty: 3 },
            { name: 'Mug Set Ceramic', variant: null, price: 30.04, qty: 1 },
        ],
    },
];

const INITIAL_LOGS = [
    { id: 'LOG-001', orderId: 'ORD-2026-003', action: 'Confirmed', timestamp: 'Feb 20, 2026 2:45 PM', notes: 'All items in stock, will ship within 24 hours' },
    { id: 'LOG-002', orderId: 'ORD-2026-006', action: 'Declined', timestamp: 'Feb 19, 2026 4:30 PM', notes: 'Item currently out of stock, unable to fulfill' },
    { id: 'LOG-003', orderId: 'ORD-2026-005', action: 'Confirmed', timestamp: 'Feb 19, 2026 10:15 AM', notes: 'Priority shipping requested by buyer' },
];

const STATUS_CONFIG = {
    'Pending Payment': { color: '#D97706', bg: '#FEF3C7', label: 'Pending Payment' },
    'Awaiting Confirmation': { color: '#F59E0B', bg: '#FEF3C7', label: 'Awaiting Confirmation' },
    'Good Preparation': { color: '#6366F1', bg: '#EEF2FF', label: 'Good Preparation' },
    'Shipped': { color: '#3B82F6', bg: '#DBEAFE', label: 'Shipped' },
    'Delivered': { color: '#10B981', bg: '#D1FAE5', label: 'Delivered' },
    'Completed': { color: '#059669', bg: '#D1FAE5', label: 'Completed' },
    'Refunded': { color: '#8B5CF6', bg: '#EDE9FE', label: 'Refunded' },
    'Cancelled by Buyer': { color: '#EF4444', bg: '#FEE2E2', label: 'Cancelled by Buyer' },
    'Cancelled by Seller': { color: '#EF4444', bg: '#FEE2E2', label: 'Cancelled by Seller' },
    'Cancelled by Admin': { color: '#6B7280', bg: '#F3F4F6', label: 'Cancelled by Admin' },
    'Return Requested': { color: '#F97316', bg: '#FFEDD5', label: 'Return Requested' },
    'Return Rejected': { color: '#EF4444', bg: '#FEE2E2', label: 'Return Rejected' },
    'Returning': { color: '#F59E0B', bg: '#FEF3C7', label: 'Returning' },
    'Returned': { color: '#6B7280', bg: '#F3F4F6', label: 'Returned' },
    'Disputed': { color: '#DC2626', bg: '#FEE2E2', label: 'Disputed' },
    // legacy keys kept for compat
    'Confirmed': { color: '#10B981', bg: '#D1FAE5', label: 'Confirmed' },
    'Declined': { color: '#EF4444', bg: '#FEE2E2', label: 'Declined' },
    'Cancelled': { color: '#6B7280', bg: '#F3F4F6', label: 'Cancelled' },
};

const DATE_FILTER_OPTIONS = [
    { value: 'all', label: 'All Dates' },
    { value: 'today', label: 'Today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: 'last7', label: 'Last 7 Days' },
    { value: 'last30', label: 'Last 30 Days' },
];

// ─── Helper: Status Chip ─────────────────────────────────────────────────────
function StatusChip({ status }) {
    const cfg = STATUS_CONFIG[status] || { color: '#6B7280', bg: '#F3F4F6', label: status };
    return (
        <Chip
            label={cfg.label}
            size="small"
            sx={{
                backgroundColor: cfg.bg,
                color: cfg.color,
                fontWeight: 600,
                fontSize: '0.72rem',
                border: `1px solid ${cfg.color}33`,
            }}
        />
    );
}

// ─── Helper: Order Detail Info Row ───────────────────────────────────────────
function InfoRow({ icon, label, value, bold }) {
    return (
        <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, py: 1 }}>
            <Box sx={{ color: 'text.secondary', mt: '2px', flexShrink: 0 }}>{icon}</Box>
            <Box sx={{ flex: 1 }}>
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.78rem' }}>{label}</Typography>
                <Typography variant="body2" sx={{ fontWeight: bold ? 700 : 400, fontSize: '0.9rem' }}>{value}</Typography>
            </Box>
        </Box>
    );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function SellerOrderConfirmation() {
    const [orders, setOrders] = useState([]);
    const [logs, setLogs] = useState(INITIAL_LOGS);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // ── Filter state
    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState('All');
    const [dateFilter, setDateFilter] = useState('all');

    // ── Modal state
    const [viewOrder, setViewOrder] = useState(null);     // "view detail" modal
    const [confirmOrder, setConfirmOrder] = useState(null); // confirm modal
    const [declineOrder, setDeclineOrder] = useState(null); // decline modal
    const [trackingModalOrder, setTrackingModalOrder] = useState(null); // tracking number modal
    const [sellerNote, setSellerNote] = useState('');
    const [declineReason, setDeclineReason] = useState('');
    const [trackingNumber, setTrackingNumber] = useState('');

    const [loadingDetail, setLoadingDetail] = useState(false);
    const [confirming, setConfirming] = useState(false);
    const [declining, setDeclining] = useState(false);
    const [markingShipped, setMarkingShipped] = useState(false);
    const [actionError, setActionError] = useState(null);
    const [declineError, setDeclineError] = useState(null);
    const [shippingError, setShippingError] = useState(null);

    // Dispute panel state
    const [disputePanel, setDisputePanel] = useState(null); // { order, disputeId? }
    const disputeConnectionRef = useRef(null);
    const joinedOrderIdsRef = useRef(new Set());
    const ordersRef = useRef([]);
    const currentUserId = (() => {
        try { return JSON.parse(localStorage.getItem('user') || '{}')?.id || null; }
        catch { return null; }
    })();

    // ─── Fetch Data ──────────────────────────────────────────────────────────
    const fetchPendingOrders = async () => {
        setLoading(true);
        try {
            const timestamp = new Date().getTime();
            const result = await requestApi(`orders/seller/history?t=${timestamp}`, "GET");
            const apiData = result?.data?.data || [];

            const statusMap = {
                1: 'Pending Payment',
                2: 'Awaiting Confirmation',
                3: 'Good Preparation',
                4: 'Shipped',
                5: 'Delivered',
                6: 'Completed',
                7: 'Refunded',
                8: 'Cancelled by Buyer',
                9: 'Cancelled by Seller',
                10: 'Cancelled by Admin',
                11: 'Return Requested',
                12: 'Return Rejected',
                13: 'Returning',
                14: 'Returned',
                15: 'Disputed',
            };

            // Map API data to component structure
            const mappedOrders = apiData.map(order => ({
                id: order.id.toString(),
                buyer: order.buyerName || 'Unknown Buyer',
                buyerEmail: 'N/A', // Not provided in list API
                buyerPhone: 'N/A', // Not provided in list API
                amount: order.total,
                itemsCount: order.totalItems,
                date: order.orderDate,
                originalStatus: order.status,
                status: statusMap[order.status] || 'Unknown',
                shippingAddress: 'N/A', // Not provided in list API
                items: [], // Will be fetched via detailLink
                detailLink: order.detailLink,
                disputeId: order.disputeId || null,  // ← include active dispute ID
            }));

            setOrders(mappedOrders);
        } catch (err) {
            console.error("Fetch pending orders error:", err);
            setError("Failed to load orders. Please try again later.");
        } finally {
            setLoading(false);
        }
    };

    const loadFullOrderDetails = async (order) => {
        try {
            const result = await requestApi(`orders/confirm-detail/${order.id}`, "GET");
            const detailData = result?.data?.data;
            if (detailData) {
                const itemsList = (detailData.items || []).map(item => ({
                    name: item.productName,
                    variant: item.variantName,
                    price: item.unitPrice,
                    qty: item.quantity,
                    image: item.productImage
                }));

                return {
                    ...order,
                    buyerEmail: detailData.recipientName || order.buyer || 'N/A',
                    buyerPhone: detailData.recipientPhone || 'N/A',
                    shippingAddress: detailData.fullAddress || 'N/A',
                    items: itemsList,
                    itemsCount: itemsList.reduce((sum, item) => sum + item.qty, 0)
                };
            }
        } catch (err) {
            console.error("Fetch order detail error:", err);
        }
        return order;
    };

    const fetchOrderDetail = async (order) => {
        if (!order.id) return;
        setLoadingDetail(true);
        setViewOrder({ ...order, loading: true });
        const fullOrder = await loadFullOrderDetails(order);
        setViewOrder({ ...fullOrder, loading: false });
        setLoadingDetail(false);
        setOrders(prev => prev.map(o => o.id === order.id ? { ...o, itemsCount: fullOrder.itemsCount } : o));
    };

    const handleOpenConfirm = async (order) => {
        if (!order.id) return;
        setConfirmOrder({ ...order, loading: true });
        setSellerNote('');
        const fullOrder = await loadFullOrderDetails(order);
        setConfirmOrder({ ...fullOrder, loading: false });
        setOrders(prev => prev.map(o => o.id === order.id ? { ...o, itemsCount: fullOrder.itemsCount } : o));
    };

    useEffect(() => {
        fetchPendingOrders();

        const handleNotification = (notif) => {
            // Re-fetch orders when any notification arrives (e.g. order placed/confirmed)
            fetchPendingOrders();
        };

        notificationService.onReceiveNotification(handleNotification);
        return () => {
            notificationService.offReceiveNotification(handleNotification);
        };
    }, []);

    useEffect(() => {
        ordersRef.current = orders;
    }, [orders]);

    const syncOrderGroups = async (connection, nextOrderIds) => {
        if (!connection || connection.state !== signalR.HubConnectionState.Connected) return;

        const nextIds = new Set(
            nextOrderIds
                .map((id) => String(id))
                .filter(Boolean)
        );

        const joinedIds = joinedOrderIdsRef.current;

        for (const orderId of joinedIds) {
            if (!nextIds.has(orderId)) {
                await connection.invoke('LeaveOrderGroup', orderId).catch(() => { });
                joinedIds.delete(orderId);
            }
        }

        for (const orderId of nextIds) {
            if (!joinedIds.has(orderId)) {
                await connection.invoke('JoinOrderGroup', orderId).catch(() => { });
                joinedIds.add(orderId);
            }
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        if (!token) return undefined;

        const connection = new signalR.HubConnectionBuilder()
            .withUrl(HUB_DISPUTE, {
                accessTokenFactory: () => localStorage.getItem('accessToken'),
            })
            .withAutomaticReconnect()
            .build();
        disputeConnectionRef.current = connection;
        let isDisposed = false;

        connection.onreconnected(() => syncOrderGroups(connection, ordersRef.current.map((item) => item.id)));

        connection.on('ReceiveDisputeListChanged', (payload) => {
            if (!payload?.orderId || !payload?.id) return;

            setOrders((prev) => prev.map((item) => (
                Number(item.id) === Number(payload.orderId)
                    ? { ...item, disputeId: payload.id }
                    : item
            )));

            setDisputePanel((prev) => {
                if (!prev?.order || Number(prev.order.id) !== Number(payload.orderId)) return prev;
                return {
                    ...prev,
                    order: {
                        ...prev.order,
                        disputeId: payload.id,
                    },
                };
            });
        });

        connection.start()
            .then(() => syncOrderGroups(connection, ordersRef.current.map((item) => item.id)))
            .catch((err) => {
                if (isDisposed || err?.name === 'AbortError' || err?.message?.includes('stopped during negotiation')) {
                    return;
                }
                console.error('Dispute SignalR connection failed:', err);
            });

        return () => {
            isDisposed = true;
            if (disputeConnectionRef.current === connection) {
                disputeConnectionRef.current = null;
            }

            if (connection.state !== signalR.HubConnectionState.Disconnected) {
                connection.stop().catch(() => { });
            }
            joinedOrderIdsRef.current.clear();
        };
    }, []);

    useEffect(() => {
        syncOrderGroups(disputeConnectionRef.current, orders.map((item) => item.id));
    }, [orders]);

    // ─── Filtered orders ───────────────────────────────────────────────────────
    const filteredOrders = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return orders.filter((o) => {
            // Search by Order ID or Buyer name
            const search = searchText.toLowerCase();
            const matchSearch =
                !search ||
                o.id.toLowerCase().includes(search) ||
                o.buyer.toLowerCase().includes(search) ||
                o.buyerEmail.toLowerCase().includes(search);

            // Status filter
            const matchStatus = statusFilter === 'All' || o.status === statusFilter;

            // Date filter
            let matchDate = true;
            const orderDate = new Date(o.date);
            orderDate.setHours(0, 0, 0, 0);
            const diffDays = Math.round((today - orderDate) / 86400000);
            if (dateFilter === 'today') matchDate = diffDays === 0;
            else if (dateFilter === 'yesterday') matchDate = diffDays === 1;
            else if (dateFilter === 'last7') matchDate = diffDays <= 7;
            else if (dateFilter === 'last30') matchDate = diffDays <= 30;

            return matchSearch && matchStatus && matchDate;
        });
    }, [orders, searchText, statusFilter, dateFilter]);

    const pendingCount = orders.filter((o) => o.status === 'Awaiting Confirmation').length;

    // format date display
    const fmtDate = (iso) => {
        const d = new Date(iso);
        return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    // ─── Actions ───────────────────────────────────────────────────────────────
    const handleConfirm = async () => {
        if (!confirmOrder) return;

        setConfirming(true);
        setActionError(null);
        try {
            // Updated to use the requested endpoint format
            const result = await requestApi(`orders/seller/confirm/${confirmOrder.id}`, "POST");

            if (result.status === 200 || result.data?.code === 200) {
                const now = new Date();
                const timestamp = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
                    ' ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

                setOrders((prev) =>
                    prev.map((o) => o.id === confirmOrder.id ? { ...o, status: 'Confirmed' } : o)
                );
                setLogs((prev) => [
                    {
                        id: `LOG-${String(prev.length + 1).padStart(3, '0')}`,
                        orderId: confirmOrder.id,
                        action: 'Confirmed',
                        timestamp,
                        notes: sellerNote || 'Order confirmed by seller',
                    },
                    ...prev,
                ]);
                setConfirmOrder(null);
                setSellerNote('');
            } else {
                setActionError(result.data?.message || "Failed to confirm order.");
            }
        } catch (err) {
            console.error("Confirm order error:", err);
            setActionError(err.response?.data?.message || "An error occurred while confirming the order.");
        } finally {
            setConfirming(false);
        }
    };

    const handleDecline = async () => {
        if (!declineOrder) return;

        setDeclining(true);
        setDeclineError(null);
        try {
            const result = await requestApi(`orders/seller/decline/${declineOrder.id}`, 'POST');

            if (result.status === 200 || result.data?.code === 200) {
                const now = new Date();
                const timestamp = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
                    ' ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

                setOrders((prev) =>
                    prev.map((o) => o.id === declineOrder.id ? { ...o, status: 'Cancelled by Seller' } : o)
                );
                setLogs((prev) => [
                    {
                        id: `LOG-${String(prev.length + 1).padStart(3, '0')}`,
                        orderId: declineOrder.id,
                        action: 'Declined',
                        timestamp,
                        notes: declineReason || 'Order declined by seller',
                    },
                    ...prev,
                ]);
                setDeclineOrder(null);
                setDeclineReason('');
            } else {
                setDeclineError(result.data?.message || 'Failed to decline order.');
            }
        } catch (err) {
            console.error('Decline order error:', err);
            setDeclineError(err.response?.data?.message || 'An error occurred while declining the order.');
        } finally {
            setDeclining(false);
        }
    };

    const handleOpenTrackingModal = (order) => {
        setTrackingModalOrder(order);
        setTrackingNumber('');
        setShippingError(null);
    };

    const handleConfirmShipping = async () => {
        if (!trackingModalOrder) return;
        if (!trackingNumber.trim()) {
            setShippingError("Tracking number is required.");
            return;
        }

        setMarkingShipped(true);
        setShippingError(null);
        try {
            const result = await requestApi(`orders/seller/ship?orderId=${trackingModalOrder.id}&trackingNumber=${encodeURIComponent(trackingNumber)}`, 'POST');

            if (result.status === 200 || result.data?.code === 200) {
                const now = new Date();
                const timestamp = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) +
                    ' ' + now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

                setOrders((prev) =>
                    prev.map((o) => o.id === trackingModalOrder.id ? { ...o, status: 'Shipped' } : o)
                );
                setLogs((prev) => [
                    {
                        id: `LOG-${String(prev.length + 1).padStart(3, '0')}`,
                        orderId: trackingModalOrder.id,
                        action: 'Shipped',
                        timestamp,
                        notes: `Order marked as shipped. Tracking: ${trackingNumber}`,
                    },
                    ...prev,
                ]);
                setTrackingModalOrder(null);
            } else {
                setShippingError(result.data?.message || 'Failed to mark order as shipped.');
            }
        } catch (err) {
            console.error('Ship order error:', err);
            setShippingError(err.response?.data?.message || 'An error occurred while shipping the order.');
        } finally {
            setMarkingShipped(false);
        }
    };

    const canAct = (status) => status === 'Awaiting Confirmation';

    const clearFilters = () => {
        setSearchText('');
        setStatusFilter('All');
        setDateFilter('all');
    };

    // ─── Render ────────────────────────────────────────────────────────────────
    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#F0F4F8', p: { xs: 2, md: 4 } }}>
            {/* ── HEADER ── */}
            <Box sx={{ mb: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
                    <Box sx={{ width: 44, height: 44, bgcolor: '#2563EB', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ShoppingCartCheckoutIcon sx={{ color: '#fff', fontSize: 24 }} />
                    </Box>
                    <Box>
                        <Typography variant="h5" fontWeight={700} color="text.primary">Order Confirmation</Typography>
                        <Typography variant="body2" color="text.secondary">Review and confirm newly placed orders</Typography>
                    </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1, mt: 1.5, flexWrap: 'wrap' }}>
                    <Chip
                        icon={<CheckCircleOutlineIcon />}
                        label="Seller action required"
                        size="small"
                        variant="outlined"
                        sx={{ borderColor: '#3B82F6', color: '#2563EB', fontWeight: 500 }}
                    />
                    {pendingCount > 0 && (
                        <Chip
                            label={`${pendingCount} Pending Confirmation${pendingCount > 1 ? 's' : ''}`}
                            size="small"
                            sx={{ bgcolor: '#F59E0B', color: '#fff', fontWeight: 600 }}
                        />
                    )}
                </Box>
            </Box>

            {/* ── FILTER BAR ── */}
            <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 2, border: '1px solid #E5E7EB' }}>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                    {/* Search */}
                    <TextField
                        size="small"
                        placeholder="Search by Order ID or Buyer"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        sx={{ flex: '1 1 240px', minWidth: 200 }}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} />
                                </InputAdornment>
                            ),
                        }}
                    />

                    {/* Status filter */}
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                        <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} displayEmpty>
                            <MenuItem value="All">All</MenuItem>
                            {Object.keys(STATUS_CONFIG).map((s) => (
                                <MenuItem key={s} value={s}>{s}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {/* Date filter */}
                    <FormControl size="small" sx={{ minWidth: 150 }}>
                        <Select
                            value={dateFilter}
                            onChange={(e) => setDateFilter(e.target.value)}
                            startAdornment={<CalendarTodayIcon sx={{ fontSize: 16, mr: 0.5, color: 'text.secondary' }} />}
                        >
                            {DATE_FILTER_OPTIONS.map((o) => (
                                <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>

                    {/* Clear */}
                    <Button
                        variant="text"
                        color="inherit"
                        startIcon={<ClearIcon />}
                        onClick={clearFilters}
                        sx={{ color: 'text.secondary', textTransform: 'none', fontWeight: 500 }}
                    >
                        Clear
                    </Button>
                </Box>
            </Paper>

            {/* ── ORDERS TABLE ── */}
            <Paper elevation={0} sx={{ borderRadius: 2, border: '1px solid #E5E7EB', overflow: 'hidden', mb: 3 }}>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#F9FAFB' }}>
                                {['Order ID', 'Buyer', 'Order Amount', 'Items Count', 'Order Date', 'Order Status', '', 'Actions'].map((h) => (
                                    <TableCell
                                        key={h}
                                        sx={{ fontWeight: 600, fontSize: '0.82rem', color: '#374151', borderBottom: '1px solid #E5E7EB', py: 1.5 }}
                                    >
                                        {h}
                                    </TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredOrders.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} align="center" sx={{ py: 6, color: 'text.secondary' }}>
                                        No orders match your filters.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredOrders.map((order) => {
                                    const actionable = canAct(order.status);
                                    return (
                                        <TableRow key={order.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                                            <TableCell sx={{ fontWeight: 500, fontSize: '0.87rem', color: '#111827' }}>{order.id}</TableCell>
                                            <TableCell sx={{ fontSize: '0.87rem', color: '#2563EB', fontWeight: 500 }}>{order.buyer}</TableCell>
                                            <TableCell sx={{ fontWeight: 600, fontSize: '0.87rem' }}>
                                                {order.amount.toLocaleString('vi-VN')} VNĐ
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.87rem', color: '#6B7280' }}>
                                                {order.itemsCount} {order.itemsCount === 1 ? 'item' : 'items'}
                                            </TableCell>
                                            <TableCell sx={{ fontSize: '0.87rem', color: '#6B7280' }}>{fmtDate(order.date)}</TableCell>
                                            <TableCell><StatusChip status={order.status} /></TableCell>

                                            {/* View Detail icon */}
                                            <TableCell sx={{ pr: 0 }}>
                                                <Tooltip title="View Details">
                                                    <IconButton size="small" onClick={() => fetchOrderDetail(order)} sx={{ color: '#6B7280' }}>
                                                        <VisibilityIcon fontSize="small" />
                                                    </IconButton>
                                                </Tooltip>
                                            </TableCell>

                                            {/* Actions */}
                                            <TableCell>
                                                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'nowrap' }}>
                                                    {order.status === 'Good Preparation' && (
                                                        <Button
                                                            size="small"
                                                            variant="contained"
                                                            color="info"
                                                            onClick={() => handleOpenTrackingModal(order)}
                                                            startIcon={<LocalShippingIcon />}
                                                            sx={{
                                                                textTransform: 'none',
                                                                fontWeight: 600,
                                                                fontSize: '0.78rem',
                                                                px: 1.5,
                                                            }}
                                                        >
                                                            Mark Shipped
                                                        </Button>
                                                    )}
                                                    {order.status !== 'Good Preparation' && (
                                                        <>
                                                            <Button
                                                                size="small"
                                                                variant="contained"
                                                                disabled={!actionable}
                                                                onClick={() => handleOpenConfirm(order)}
                                                                startIcon={<CheckCircleOutlineIcon />}
                                                                sx={{
                                                                    bgcolor: actionable ? '#2563EB' : undefined,
                                                                    textTransform: 'none',
                                                                    fontWeight: 600,
                                                                    fontSize: '0.78rem',
                                                                    px: 1.5,
                                                                }}
                                                            >
                                                                Confirm
                                                            </Button>
                                                            <Button
                                                                size="small"
                                                                variant="outlined"
                                                                disabled={!actionable}
                                                                color="error"
                                                                onClick={() => { setDeclineOrder(order); setDeclineReason(''); }}
                                                                startIcon={<CancelOutlinedIcon />}
                                                                sx={{
                                                                    textTransform: 'none',
                                                                    fontWeight: 600,
                                                                    fontSize: '0.78rem',
                                                                    px: 1.5,
                                                                }}
                                                            >
                                                                Decline
                                                            </Button>
                                                        </>
                                                    )}
                                                    {/* Dispute button — visible if a dispute exists */}
                                                    {order.disputeId && (
                                                        <Tooltip title="Xem / xử lý tranh chấp">
                                                            <Button
                                                                size="small"
                                                                variant={order.disputeId ? 'contained' : 'outlined'}
                                                                startIcon={<GavelIcon />}
                                                                onClick={() => setDisputePanel({
                                                                    order: { id: order.id, disputeId: order.disputeId || null },
                                                                })}
                                                                sx={{
                                                                    textTransform: 'none',
                                                                    fontWeight: 600,
                                                                    fontSize: '0.78rem',
                                                                    px: 1.5,
                                                                    bgcolor: '#DC2626',
                                                                    '&:hover': { bgcolor: '#B91C1C' },
                                                                }}
                                                            >
                                                                Dispute!
                                                            </Button>
                                                        </Tooltip>
                                                    )}
                                                </Box>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })
                            )}
                            {loading && (
                                <TableRow>
                                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                                        <Typography variant="body2" color="text.secondary">Loading orders...</Typography>
                                    </TableCell>
                                </TableRow>
                            )}
                            {error && (
                                <TableRow>
                                    <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                                        <Alert severity="error" sx={{ display: 'inline-flex' }}>{error}</Alert>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>



            {/* ══════════════════════════════════════════════════════════════════════
          MODAL: View Order Detail
        ══════════════════════════════════════════════════════════════════════ */}
            <Dialog
                open={!!viewOrder}
                onClose={() => setViewOrder(null)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}
            >
                {viewOrder && (
                    <>
                        <DialogTitle sx={{ pb: 1 }}>
                            <Typography variant="h6" fontWeight={700}>Order Details</Typography>
                            <Typography variant="body2" color="text.secondary" fontSize="0.8rem">
                                Review order information and customer details
                            </Typography>
                        </DialogTitle>
                        <Divider />
                        <DialogContent sx={{ pt: 2 }}>
                            {/* Order Info */}
                            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1, color: '#374151', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: 1 }}>
                                Order Information
                            </Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, mb: 2, position: 'relative' }}>
                                {viewOrder.loading && (
                                    <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, bgcolor: 'rgba(255,255,255,0.7)', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 2 }}>
                                        <Typography variant="body2" fontWeight={600}>Loading details...</Typography>
                                    </Box>
                                )}
                                <InfoRow icon={<AssignmentIcon sx={{ fontSize: 18 }} />} label="Order ID" value={viewOrder.id} bold />
                                <InfoRow icon={<AttachMoneyIcon sx={{ fontSize: 18 }} />} label="Total Amount" value={`${viewOrder.amount.toLocaleString('vi-VN')} VNĐ`} bold />
                                <InfoRow
                                    icon={<ShoppingCartCheckoutIcon sx={{ fontSize: 18 }} />}
                                    label="Items"
                                    value={`${viewOrder.itemsCount} ${viewOrder.itemsCount === 1 ? 'item' : 'items'}`}
                                />
                                <InfoRow
                                    icon={<CalendarTodayIcon sx={{ fontSize: 18 }} />}
                                    label="Order Date"
                                    value={fmtDate(viewOrder.date)}
                                />
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 1 }}>
                                    <Box sx={{ color: 'text.secondary', flexShrink: 0 }}><CheckCircleOutlineIcon sx={{ fontSize: 18 }} /></Box>
                                    <Box>
                                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.78rem' }}>Status</Typography>
                                        <StatusChip status={viewOrder.status} />
                                    </Box>
                                </Box>
                            </Paper>

                            {/* Customer Info */}
                            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1, color: '#374151', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: 1 }}>
                                Customer Information
                            </Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, mb: 2 }}>
                                <InfoRow icon={<PersonIcon sx={{ fontSize: 18 }} />} label="Buyer Name" value={viewOrder.buyer} bold />
                                <InfoRow icon={<PersonIcon sx={{ fontSize: 18 }} />} label="Email" value={viewOrder.buyerEmail} />
                                <InfoRow icon={<PersonIcon sx={{ fontSize: 18 }} />} label="Phone" value={viewOrder.buyerPhone} />
                                <InfoRow icon={<LocationOnIcon sx={{ fontSize: 18 }} />} label="Shipping Address" value={viewOrder.shippingAddress} />
                            </Paper>

                            {/* Order Items */}
                            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1, color: '#374151', textTransform: 'uppercase', fontSize: '0.72rem', letterSpacing: 1 }}>
                                Order Items
                            </Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                                {viewOrder.items.map((item, i) => (
                                    <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2, py: 1.5, borderBottom: i < viewOrder.items.length - 1 ? '1px dashed #E5E7EB' : 'none' }}>
                                        <Box
                                            component="img"
                                            src={
                                                item.image
                                                    ? (item.image.startsWith('http') ? item.image : `/${item.image}`)
                                                    : 'https://via.placeholder.com/60'
                                            }
                                            alt={item.name}
                                            sx={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 1, border: '1px solid #E5E7EB' }}
                                        />
                                        <Box sx={{ flex: 1 }}>
                                            <Typography variant="body2" fontWeight={600} fontSize="0.85rem">
                                                {item.name}
                                            </Typography>
                                            {item.variant && item.variant !== 'Default' && (
                                                <Typography variant="caption" color="text.secondary" display="block">
                                                    Variant: {item.variant}
                                                </Typography>
                                            )}
                                            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5, alignItems: 'center' }}>
                                                <Typography variant="caption" fontWeight={500}>Qty: {item.qty}</Typography>
                                                <Typography variant="body2" fontWeight={600} color="#2563EB">
                                                    {item.price.toLocaleString('vi-VN')} VNĐ
                                                </Typography>
                                            </Box>
                                        </Box>
                                    </Box>
                                ))}
                            </Paper>
                        </DialogContent>
                        <Divider />
                        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                            <Button onClick={() => setViewOrder(null)} variant="outlined" sx={{ textTransform: 'none' }}>Close</Button>
                            {canAct(viewOrder.status) && (
                                <>
                                    <Button
                                        variant="outlined"
                                        color="error"
                                        startIcon={<CancelOutlinedIcon />}
                                        sx={{ textTransform: 'none', fontWeight: 600 }}
                                        onClick={() => { setDeclineOrder(viewOrder); setViewOrder(null); setDeclineReason(''); }}
                                    >
                                        Decline
                                    </Button>
                                    <Button
                                        variant="contained"
                                        startIcon={<CheckCircleOutlineIcon />}
                                        sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#2563EB' }}
                                        onClick={() => { setConfirmOrder(viewOrder); setViewOrder(null); setSellerNote(''); }}
                                    >
                                        Confirm Order
                                    </Button>
                                </>
                            )}
                        </DialogActions>
                    </>
                )}
            </Dialog>

            {/* ══════════════════════════════════════════════════════════════════════
          MODAL: Confirm Order
        ══════════════════════════════════════════════════════════════════════ */}
            <Dialog
                open={!!confirmOrder}
                onClose={() => setConfirmOrder(null)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}
            >
                {confirmOrder && (
                    <>
                        <DialogTitle sx={{ pb: 1 }}>
                            <Typography variant="h6" fontWeight={700}>Confirm Order</Typography>
                            <Typography variant="body2" color="text.secondary" fontSize="0.8rem">
                                Review order details before confirming fulfillment
                            </Typography>
                        </DialogTitle>
                        <Divider />
                        <DialogContent sx={{ pt: 2 }}>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, mb: 2 }}>
                                <InfoRow icon={<AssignmentIcon sx={{ fontSize: 18 }} />} label="Order ID" value={confirmOrder.id} bold />
                                <InfoRow icon={<PersonIcon sx={{ fontSize: 18 }} />} label="Buyer" value={confirmOrder.buyer} bold />
                                <InfoRow icon={<ShoppingCartCheckoutIcon sx={{ fontSize: 18 }} />} label="Items" value={`${confirmOrder.itemsCount} ${confirmOrder.itemsCount === 1 ? 'item' : 'items'}`} />
                                <InfoRow icon={<AttachMoneyIcon sx={{ fontSize: 18 }} />} label="Total Amount" value={`${confirmOrder.amount.toLocaleString('vi-VN')} VNĐ`} bold />
                                <InfoRow icon={<LocationOnIcon sx={{ fontSize: 18 }} />} label="Shipping Address" value={confirmOrder.shippingAddress} />
                            </Paper>

                            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 1, color: '#374151', fontSize: '0.8rem' }}>Order Items</Typography>
                            {confirmOrder.loading ? (
                                <Typography variant="body2" color="text.secondary" sx={{ mb: 2, fontStyle: 'italic' }}>Loading items...</Typography>
                            ) : (
                                <Box sx={{ mb: 2 }}>
                                    {confirmOrder.items && confirmOrder.items.map((item, i) => (
                                        <Box key={i} sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1.5, pb: 1.5, borderBottom: i < confirmOrder.items.length - 1 ? '1px solid #E5E7EB' : 'none' }}>
                                            <Box
                                                component="img"
                                                src={
                                                    item.image
                                                        ? (item.image.startsWith('http') ? item.image : `/${item.image}`)
                                                        : 'https://via.placeholder.com/60'
                                                }
                                                alt={item.name}
                                                sx={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 1, border: '1px solid #E5E7EB' }}
                                            />
                                            <Box sx={{ flex: 1 }}>
                                                <Typography variant="body2" fontWeight={600} fontSize="0.85rem">
                                                    {item.name}
                                                </Typography>
                                                {item.variant && item.variant !== 'Default' && (
                                                    <Typography variant="caption" color="text.secondary" display="block">
                                                        Variant: {item.variant}
                                                    </Typography>
                                                )}
                                                <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5, alignItems: 'center' }}>
                                                    <Typography variant="caption" fontWeight={500}>Qty: {item.qty}</Typography>
                                                    <Typography variant="body2" fontWeight={600} color="#2563EB">
                                                        {item.price.toLocaleString('vi-VN')} VNĐ
                                                    </Typography>
                                                </Box>
                                            </Box>
                                        </Box>
                                    ))}
                                </Box>
                            )}

                            <Alert severity="info" sx={{ mb: 2, fontSize: '0.82rem' }}>
                                <strong>You are committing to fulfill this order</strong>
                                <br />
                                This action will confirm your commitment to process and ship this order to the buyer.
                            </Alert>

                            <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>Seller Note (Optional)</Typography>
                            <TextField
                                multiline
                                rows={3}
                                fullWidth
                                placeholder="Add any notes about this order..."
                                value={sellerNote}
                                onChange={(e) => setSellerNote(e.target.value)}
                                size="small"
                            />
                        </DialogContent>
                        <Divider />
                        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                            <Button onClick={() => setConfirmOrder(null)} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
                            <Button
                                variant="contained"
                                startIcon={<CheckCircleOutlineIcon />}
                                sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#2563EB' }}
                                onClick={handleConfirm}
                                disabled={confirming}
                            >
                                {confirming ? 'Confirming...' : 'Confirm Order'}
                            </Button>
                        </DialogActions>
                        {actionError && (
                            <Alert severity="error" sx={{ mx: 3, mb: 2 }}>
                                {actionError}
                            </Alert>
                        )}
                    </>
                )}
            </Dialog>

            {/* ══════════════════════════════════════════════════════════════════════
          MODAL: Decline Order
        ══════════════════════════════════════════════════════════════════════ */}
            <Dialog
                open={!!declineOrder}
                onClose={() => setDeclineOrder(null)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}
            >
                {declineOrder && (
                    <>
                        <DialogTitle sx={{ pb: 1 }}>
                            <Typography variant="h6" fontWeight={700}>Decline Order</Typography>
                            <Typography variant="body2" color="text.secondary" fontSize="0.8rem">
                                Confirm order decline – buyer will be notified
                            </Typography>
                        </DialogTitle>
                        <Divider />
                        <DialogContent sx={{ pt: 2 }}>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, mb: 2 }}>
                                <InfoRow icon={<AssignmentIcon sx={{ fontSize: 18 }} />} label="Order ID" value={declineOrder.id} bold />
                                <InfoRow icon={<PersonIcon sx={{ fontSize: 18 }} />} label="Buyer" value={declineOrder.buyer} bold />
                                <InfoRow icon={<ShoppingCartCheckoutIcon sx={{ fontSize: 18 }} />} label="Items" value={`${declineOrder.itemsCount} ${declineOrder.itemsCount === 1 ? 'item' : 'items'}`} />
                                <InfoRow icon={<AttachMoneyIcon sx={{ fontSize: 18 }} />} label="Total Amount" value={`${declineOrder.amount.toLocaleString('vi-VN')} VNĐ`} bold />
                                <InfoRow icon={<LocationOnIcon sx={{ fontSize: 18 }} />} label="Shipping Address" value={declineOrder.shippingAddress} />
                            </Paper>

                            <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5, color: '#374151', fontSize: '0.8rem' }}>Order Items</Typography>
                            <Box component="ul" sx={{ m: 0, pl: 2.5, mb: 2 }}>
                                {declineOrder.items.map((item, i) => (
                                    <Box component="li" key={i} sx={{ fontSize: '0.87rem', color: '#374151', mb: 0.3 }}>
                                        {item.name}{item.variant ? ` – ${item.variant}` : ''}
                                    </Box>
                                ))}
                            </Box>

                            <Alert severity="error" sx={{ mb: 2, fontSize: '0.82rem' }}>
                                <strong>Buyer will be notified and order may be cancelled</strong>
                                <br />
                                This cannot be undone. The buyer will receive a notification about the order decline.
                            </Alert>

                            <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>Decline Reason (Optional)</Typography>
                            <TextField
                                multiline
                                rows={3}
                                fullWidth
                                placeholder="Provide a reason for declining this order..."
                                value={declineReason}
                                onChange={(e) => setDeclineReason(e.target.value)}
                                size="small"
                            />
                        </DialogContent>
                        <Divider />
                        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                            <Button onClick={() => { setDeclineOrder(null); setDeclineError(null); }} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
                            <Button
                                variant="contained"
                                color="error"
                                startIcon={<CancelOutlinedIcon />}
                                sx={{ textTransform: 'none', fontWeight: 600 }}
                                onClick={handleDecline}
                                disabled={declining}
                            >
                                {declining ? 'Declining...' : 'Decline Order'}
                            </Button>
                        </DialogActions>
                        {declineError && (
                            <Alert severity="error" sx={{ mx: 3, mb: 2 }}>
                                {declineError}
                            </Alert>
                        )}
                    </>
                )}
            </Dialog>

            {/* ══════════════════════════════════════════════════════════════════════
          MODAL: Add Tracking Number
        ══════════════════════════════════════════════════════════════════════ */}
            <Dialog
                open={!!trackingModalOrder}
                onClose={() => setTrackingModalOrder(null)}
                maxWidth="sm"
                fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}
            >
                {trackingModalOrder && (
                    <>
                        <DialogTitle sx={{ pb: 1 }}>
                            <Typography variant="h6" fontWeight={700}>Mark as Shipped</Typography>
                            <Typography variant="body2" color="text.secondary" fontSize="0.8rem">
                                Provide the tracking number to complete shipping
                            </Typography>
                        </DialogTitle>
                        <Divider />
                        <DialogContent sx={{ pt: 2 }}>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, mb: 2 }}>
                                <InfoRow icon={<AssignmentIcon sx={{ fontSize: 18 }} />} label="Order ID" value={trackingModalOrder.id} bold />
                                <InfoRow icon={<PersonIcon sx={{ fontSize: 18 }} />} label="Buyer" value={trackingModalOrder.buyer} bold />
                            </Paper>

                            <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>Tracking Number <span style={{ color: 'red' }}>*</span></Typography>
                            <TextField
                                fullWidth
                                placeholder="Enter tracking number (e.g., UPAAB...)"
                                value={trackingNumber}
                                onChange={(e) => setTrackingNumber(e.target.value)}
                                size="small"
                                required
                            />
                        </DialogContent>
                        <Divider />
                        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
                            <Button onClick={() => setTrackingModalOrder(null)} variant="outlined" sx={{ textTransform: 'none' }}>Cancel</Button>
                            <Button
                                variant="contained"
                                startIcon={<LocalShippingIcon />}
                                sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#2563EB' }}
                                onClick={handleConfirmShipping}
                                disabled={markingShipped || !trackingNumber.trim()}
                            >
                                {markingShipped ? 'Saving...' : 'Confirm Shipping'}
                            </Button>
                        </DialogActions>
                        {shippingError && (
                            <Alert severity="error" sx={{ mx: 3, mb: 2 }}>
                                {shippingError}
                            </Alert>
                        )}
                    </>
                )}
            </Dialog>

            {/* ── Dispute Chat Panel ── */}
            {disputePanel && (
                <DisputeChatPanel
                    open={!!disputePanel}
                    onClose={() => setDisputePanel(null)}
                    order={disputePanel.order}
                    role="seller"
                    currentUserId={currentUserId}
                />
            )}
        </Box >

    );
}

