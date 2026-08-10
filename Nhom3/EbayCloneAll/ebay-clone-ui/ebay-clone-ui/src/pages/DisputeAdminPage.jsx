import { useState, useEffect, useMemo, useRef } from 'react';
import {
    Box, Typography, Chip, Button, TextField, InputAdornment,
    Select, MenuItem, FormControl, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Paper, Dialog, DialogTitle,
    DialogContent, Divider, IconButton, CircularProgress,
    Tabs, Tab, Tooltip, Alert, Snackbar,
    Radio, RadioGroup, FormControlLabel,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import GavelIcon from '@mui/icons-material/Gavel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import { BASE_SERVER_URL, HUB_DISPUTE } from '../constants/apiEndpoints';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import AssignmentTurnedInIcon from '@mui/icons-material/AssignmentTurnedIn';
import AttachFileIcon from '@mui/icons-material/AttachFile';
import BoltIcon from '@mui/icons-material/Bolt';
import CloseIcon from '@mui/icons-material/Close';
import RefreshIcon from '@mui/icons-material/Refresh';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import MoneyOffIcon from '@mui/icons-material/MoneyOff';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import BlockIcon from '@mui/icons-material/Block';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import LockOpenIcon from '@mui/icons-material/LockOpen';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import HowToRegIcon from '@mui/icons-material/HowToReg';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';

import {
    getAllDisputes, getAdminDisputeDetail, getAdminDisputeLogs,
    takeDispute, requestMoreEvidence, approveDispute, rejectDispute,
    reviewAppeal, approveAppeal, rejectAppeal, handleOrderAction,
} from '../apis/disputeApi';
import Grid from '@mui/material/Grid';
import requestApi from '../apis/apis';
import * as signalR from '@microsoft/signalr';

const MOJIBAKE_PATTERN = /Ã.|Â|Ä.|áº|á»|â€”|â€¢|â€|ï¿½/;

const normalizeText = (value) => {
    if (!value || typeof value !== 'string') return value || '';
    if (!MOJIBAKE_PATTERN.test(value)) return value;

    try {
        return decodeURIComponent(escape(value));
    } catch {
        return value;
    }
};

const normalizeMediaUrl = (value) => {
    if (!value) return '';
    let url = value.startsWith('[IMAGE]') ? value.slice(7) : value;

    if (url.startsWith('/uploads/')) {
        return `${BASE_SERVER_URL}${url}`;
    }

    if (url.startsWith('http://localhost:5246/')) {
        return url.replace('http://localhost:5246', BASE_SERVER_URL);
    }

    if (url.startsWith('uploads/')) {
        return `${BASE_SERVER_URL}/${url}`;
    }

    return url;
};

const isImageMedia = (value, fileType = '') => {
    const url = normalizeMediaUrl(value || '');
    const type = normalizeText(fileType || '').toLowerCase();

    return Boolean(
        url.startsWith('data:image')
        || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(url)
        || type.includes('image')
        || type.includes('png')
        || type.includes('jpg')
        || type.includes('jpeg')
        || type.includes('webp')
    );
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const STATUS_CFG = {
    Pending: { color: '#F59E0B', bg: '#FEF3C7' },
    Processing: { color: '#3B82F6', bg: '#EFF6FF' },
    Resolved: { color: '#10B981', bg: '#D1FAE5' },
    Rejected: { color: '#EF4444', bg: '#FEE2E2' },
    Cancelled: { color: '#6B7280', bg: '#F3F4F6' },
    Appealed: { color: '#8B5CF6', bg: '#EDE9FE' },
    ReviewingAppeal: { color: '#0EA5E9', bg: '#E0F2FE' },
};

const fmtDate = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
};

const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
};

function StatusChip({ status }) {
    const cfg = STATUS_CFG[status] || { color: '#6B7280', bg: '#F3F4F6' };
    return (
        <Chip label={status} size="small"
            sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.72rem', border: `1px solid ${cfg.color}33` }} />
    );
}

const ORDER_ACTIONS = [
    { value: 1, label: 'Từ chối hoàn tiền buyer', icon: <MoneyOffIcon sx={{ fontSize: 16 }} />, color: '#EF4444' },
    { value: 2, label: 'Hoàn tiền buyer', icon: <AttachMoneyIcon sx={{ fontSize: 16 }} />, color: '#DC2626' },
];

// ─── Main Component ────────────────────────────────────────────────────────
export default function DisputeAdminPage() {
    const [disputes, setDisputes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchText, setSearchText] = useState('');
    const [processFilter, setProcessFilter] = useState('All'); // 'All', 'Processed', 'Unprocessed'
    const [dateFilter, setDateFilter] = useState('all');
    const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });
    const [moneyStats, setMoneyStats] = useState({ buyerHoldingMoney: 0, sellerReleaseMoney: 0 });

    // detail modal state
    const [selectedId, setSelectedId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [logs, setLogs] = useState([]);
    const [detailLoading, setDetailLoading] = useState(false);
    const [activeTab, setActiveTab] = useState(0);

    // action modals
    const [decisionModal, setDecisionModal] = useState(null); // { type, label }
    const [decisionText, setDecisionText] = useState('');
    const [noteText, setNoteText] = useState('');
    const [orderActionModal, setOrderActionModal] = useState(false);
    const [selectedOrderAction, setSelectedOrderAction] = useState('');
    const [orderActionNote, setOrderActionNote] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [evidenceTarget, setEvidenceTarget] = useState(3); // 1: Buyer, 2: Seller, 3: Both
    const connectionRef = useRef(null);
    const selectedIdRef = useRef(null);
    const joinedDisputeIdRef = useRef(null);

    const showSnack = (msg, severity = 'success') => setSnack({ open: true, msg, severity });

    useEffect(() => {
        selectedIdRef.current = selectedId;
    }, [selectedId]);

    // ── Load list ──────────────────────────────────────────────────────────────
    const loadAll = async () => {
        setLoading(true);
        try {
            const [res, moneyRes] = await Promise.allSettled([
                getAllDisputes(),
                requestApi('orders/on-hold-money', 'GET')
            ]);

            if (res.status === 'fulfilled') {
                setDisputes(res.value.data?.data || []);
            }
            if (moneyRes.status === 'fulfilled') {
                setMoneyStats(moneyRes.value.data?.data || { buyerHoldingMoney: 0, sellerReleaseMoney: 0 });
            }
        } catch {
            showSnack('Không thể tải danh sách tranh chấp', 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { loadAll(); }, []);

    useEffect(() => {
        const token = localStorage.getItem('accessToken');
        if (!token) return undefined;

        const connection = new signalR.HubConnectionBuilder()
            .withUrl(HUB_DISPUTE, {
                accessTokenFactory: () => localStorage.getItem('accessToken'),
            })
            .withAutomaticReconnect()
            .build();

        connectionRef.current = connection;
        let isDisposed = false;

        const syncSelectedDisputeGroup = async (disputeId) => {
            if (connection.state !== signalR.HubConnectionState.Connected) return;

            const nextId = disputeId ? String(disputeId) : null;
            const currentId = joinedDisputeIdRef.current;

            if (currentId && currentId !== nextId) {
                await connection.invoke('LeaveDisputeGroup', currentId).catch(() => { });
                joinedDisputeIdRef.current = null;
            }

            if (nextId && currentId !== nextId) {
                await connection.invoke('JoinDisputeGroup', nextId).catch(() => { });
                joinedDisputeIdRef.current = nextId;
            }
        };

        connection.on('ReceiveAdminDisputeChanged', (updatedDispute) => {
            if (!updatedDispute?.id) return;

            setDisputes((prev) => {
                const exists = prev.some((item) => Number(item.id) === Number(updatedDispute.id));
                if (exists) {
                    return prev.map((item) => Number(item.id) === Number(updatedDispute.id) ? { ...item, ...updatedDispute } : item);
                }
                return [updatedDispute, ...prev];
            });

            if (Number(selectedIdRef.current) === Number(updatedDispute.id)) {
                setDetail(updatedDispute);
            }
        });

        connection.on('ReceiveDisputeUpdated', (updatedDispute) => {
            if (!updatedDispute?.id) return;

            setDisputes((prev) => prev.map((item) => (
                Number(item.id) === Number(updatedDispute.id) ? { ...item, ...updatedDispute } : item
            )));

            if (Number(selectedIdRef.current) === Number(updatedDispute.id)) {
                setDetail(updatedDispute);
            }
        });

        connection.on('ReceiveDisputeMessage', (message) => {
            if (!message?.disputeId || Number(message.disputeId) !== Number(selectedIdRef.current)) return;
            setLogs((prev) => (prev.some((item) => item.id === message.id) ? prev : [...prev, message]));
        });

        connection.onreconnected(() => connection.invoke('JoinAdminDisputesGroup').then(() => syncSelectedDisputeGroup(selectedIdRef.current)));

        connection.start()
            .then(() => connection.invoke('JoinAdminDisputesGroup'))
            .then(() => syncSelectedDisputeGroup(selectedIdRef.current))
            .catch((err) => {
                if (isDisposed || err?.name === 'AbortError' || err?.message?.includes('stopped during negotiation')) {
                    return;
                }
                console.error('Admin dispute SignalR connection failed:', err);
            });

        return () => {
            isDisposed = true;
            if (connectionRef.current === connection) {
                connectionRef.current = null;
            }

            const leaveSelected = joinedDisputeIdRef.current
                ? connection.invoke('LeaveDisputeGroup', joinedDisputeIdRef.current).catch(() => { })
                : Promise.resolve();

            leaveSelected.finally(() => {
                joinedDisputeIdRef.current = null;
                if (connection.state !== signalR.HubConnectionState.Disconnected) {
                    connection.invoke('LeaveAdminDisputesGroup').catch(() => { }).finally(() => {
                        connection.stop().catch(() => { });
                    });
                }
            });
        };
    }, []);

    useEffect(() => {
        const connection = connectionRef.current;
        if (!connection || connection.state !== signalR.HubConnectionState.Connected) return;

        const nextId = selectedId ? String(selectedId) : null;
        const currentId = joinedDisputeIdRef.current;

        if (currentId && currentId !== nextId) {
            connection.invoke('LeaveDisputeGroup', currentId).catch(() => { });
            joinedDisputeIdRef.current = null;
        }

        if (nextId && currentId !== nextId) {
            connection.invoke('JoinDisputeGroup', nextId).then(() => {
                joinedDisputeIdRef.current = nextId;
            }).catch(() => { });
        }
    }, [selectedId]);

    // ── Load detail + logs ────────────────────────────────────────────────────
    const openDetail = async (id) => {
        setSelectedId(id);
        setDetail(null); setLogs([]); setActiveTab(0); setDetailLoading(true);
        try {
            const [dRes, lRes] = await Promise.all([getAdminDisputeDetail(id), getAdminDisputeLogs(id)]);
            setDetail(dRes.data?.data || null);
            setLogs(lRes.data?.data || []);
        } catch {
            showSnack('Không thể tải chi tiết', 'error');
        } finally {
            setDetailLoading(false);
        }
    };

    const closeDetail = () => { setSelectedId(null); setDetail(null); setLogs([]); };

    // ── Generic admin action ─────────────────────────────────────────────────
    const doAction = async (fn, successMsg) => {
        setActionLoading(true);
        try {
            await fn();
            showSnack(successMsg);
            await loadAll();
            if (selectedId) await openDetail(selectedId);
        } catch (e) {
            showSnack(e?.response?.data?.status || 'Lỗi thực hiện hành động', 'error');
        } finally {
            setActionLoading(false);
        }
    };

    const handleTake = () => doAction(() => takeDispute(selectedId), 'Đã nhận xử lý dispute');

    const handleDecisionSubmit = async () => {
        if (!decisionText.trim()) return;
        const fn = {
            approve: () => approveDispute(selectedId, { decision: decisionText }),
            reject: () => rejectDispute(selectedId, { decision: decisionText }),
            'app-appeal': () => approveAppeal(selectedId, { decision: decisionText }),
            'rej-appeal': () => rejectAppeal(selectedId, { decision: decisionText }),
        }[decisionModal?.type];
        await doAction(fn, `Đã ${decisionModal?.label} thành công`);
        setDecisionModal(null); setDecisionText('');
    };

    const handleReqEvidence = async () => {
        if (!noteText.trim()) return;
        await doAction(() => requestMoreEvidence(selectedId, { decision: noteText, targetUser: evidenceTarget }), 'Đã gửi yêu cầu bổ sung bằng chứng');
        setNoteText('');
    };

    const handleReviewAppeal = () => doAction(() => reviewAppeal(selectedId), 'Bắt đầu review kháng cáo');

    const handleOrderActionSubmit = async () => {
        if (!selectedOrderAction) return;
        const act = ORDER_ACTIONS.find(a => a.value === selectedOrderAction);
        await doAction(
            () => handleOrderAction(selectedId, { action: selectedOrderAction, note: orderActionNote || undefined }),
            `Đã thực hiện: ${act?.label}`
        );
        setOrderActionModal(false); setSelectedOrderAction(''); setOrderActionNote('');
    };

    // ── Filter ────────────────────────────────────────────────────────────────
    const filteredDisputes = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        return disputes.filter(d => {
            const search = searchText.toLowerCase();
            const matchSearch = !search ||
                String(d.id).includes(search) ||
                (d.orderId && String(d.orderId).includes(search)) ||
                (d.raisedByName && d.raisedByName.toLowerCase().includes(search)) ||
                (d.reason && d.reason.toLowerCase().includes(search));

            // Process filter
            let matchProcess = true;
            const isResolved = ['Resolved', 'Rejected', 'Cancelled'].includes(d.status);
            if (processFilter === 'Processed') matchProcess = isResolved;
            else if (processFilter === 'Unprocessed') matchProcess = !isResolved;

            // Date filter
            let matchDate = true;
            if (dateFilter !== 'all') {
                const itemDate = new Date(d.createdAt);
                itemDate.setHours(0, 0, 0, 0);
                const diffDays = Math.round((today - itemDate) / 86400000);

                if (dateFilter === 'today') matchDate = diffDays === 0;
                else if (dateFilter === 'yesterday') matchDate = diffDays === 1;
                else if (dateFilter === 'last7') matchDate = diffDays <= 7;
                else if (dateFilter === 'last30') matchDate = diffDays <= 30;
            }

            return matchSearch && matchProcess && matchDate;
        });
    }, [disputes, searchText, processFilter, dateFilter]);

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#F0F4F8', p: { xs: 2, md: 4 } }}>

            {/* Header */}
            <Box sx={{ mb: 3, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 44, height: 44, bgcolor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <GavelIcon sx={{ color: '#2563EB', fontSize: 24 }} />
                    </Box>
                    <Box>
                        <Typography variant="h5" fontWeight={700}>Quản lý Tranh chấp</Typography>
                        <Typography variant="body2" color="text.secondary">Admin xem xét và xử lý toàn bộ tranh chấp</Typography>
                    </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button variant="outlined" startIcon={<AccountBalanceWalletIcon />}
                        onClick={() => window.location.href = '/admin/disbursements'}
                        sx={{ textTransform: 'none', fontWeight: 600, color: '#16A34A', borderColor: '#BBF7D0', '&:hover': { bgcolor: '#F0FDF4', borderColor: '#16A34A' } }}>
                        Lịch sử Giải ngân
                    </Button>
                    <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadAll}
                        sx={{ textTransform: 'none', fontWeight: 600 }}>
                        Làm mới
                    </Button>
                </Box>
            </Box>

            {/* Money Stats */}
            <Grid container spacing={2} sx={{ mb: 3 }}>
                <Grid xs={12} sm={6}>
                    <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px solid #BBF7D0', bgcolor: '#F0FDF4', display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#DCFCE7', color: '#166534', display: 'flex' }}>
                            <AttachMoneyIcon />
                        </Box>
                        <Box>
                            <Typography variant="body2" color="#166534" fontWeight={600}>Tiền hệ thống đang giữ (Buyer Hold)</Typography>
                            <Typography variant="h5" fontWeight={800} color="#14532D">
                                {formatVND(moneyStats.buyerHoldingMoney || 0)}
                            </Typography>
                        </Box>
                    </Paper>
                </Grid>
                <Grid xs={12} sm={6}>
                    <Paper elevation={0} sx={{ p: 2, borderRadius: 2, border: '1px solid #BFDBFE', bgcolor: '#EFF6FF', display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box sx={{ p: 1.5, borderRadius: 2, bgcolor: '#DBEAFE', color: '#1E3A8A', display: 'flex' }}>
                            <LockOpenIcon />
                        </Box>
                        <Box>
                            <Typography variant="body2" color="#1E3A8A" fontWeight={600}>Tiền đã giải phóng cho Seller</Typography>
                            <Typography variant="h5" fontWeight={800} color="#1E3A8A">
                                {formatVND(moneyStats.sellerReleaseMoney || 0)}
                            </Typography>
                        </Box>
                    </Paper>
                </Grid>
            </Grid>

            {/* Filter */}
            <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 2, border: '1px solid #E5E7EB' }}>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                    <TextField size="small" placeholder="Tìm theo ID, Order, Người tạo, Lý do"
                        value={searchText} onChange={e => setSearchText(e.target.value)}
                        sx={{ flex: '1 1 240px', minWidth: 200 }}
                        InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} /></InputAdornment> }} />
                    {/* Process filter */}
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                        <Select value={processFilter} onChange={e => setProcessFilter(e.target.value)} displayEmpty>
                            <MenuItem value="All">Tất cả trạng thái</MenuItem>
                            <MenuItem value="Unprocessed">Chưa xử lý</MenuItem>
                            <MenuItem value="Processed">Đã xử lý</MenuItem>
                        </Select>
                    </FormControl>
                    {/* Date filter */}
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                        <Select value={dateFilter} onChange={e => setDateFilter(e.target.value)} displayEmpty>
                            <MenuItem value="all">Tất cả thời gian</MenuItem>
                            <MenuItem value="today">Hôm nay</MenuItem>
                            <MenuItem value="yesterday">Hôm qua</MenuItem>
                            <MenuItem value="last7">7 ngày qua</MenuItem>
                            <MenuItem value="last30">30 ngày qua</MenuItem>
                        </Select>
                    </FormControl>
                    <Button variant="text" color="inherit" startIcon={<ClearIcon />}
                        onClick={() => { setSearchText(''); setProcessFilter('All'); setDateFilter('all'); }}
                        sx={{ color: 'text.secondary', textTransform: 'none', fontWeight: 500 }}>
                        Xóa lọc
                    </Button>
                </Box>
            </Paper>

            {/* Table */}
            <Paper elevation={0} sx={{ borderRadius: 2, border: '1px solid #E5E7EB', overflow: 'hidden', mb: 3 }}>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#F9FAFB' }}>
                                {['#', 'Order ID', 'Người tạo', 'Lý do', 'Loại', 'Trạng thái', 'Ngày tạo', 'Hành động'].map(h => (
                                    <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.82rem', color: '#374151', py: 1.5 }}>{h}</TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6 }}><CircularProgress size={32} /></TableCell></TableRow>
                            ) : filteredDisputes.length === 0 ? (
                                <TableRow><TableCell colSpan={8} align="center" sx={{ py: 6, color: 'text.secondary' }}>Không có tranh chấp nào.</TableCell></TableRow>
                            ) : filteredDisputes.map(d => (
                                <TableRow key={d.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                                    <TableCell sx={{ fontWeight: 700, color: '#2563EB', fontSize: '0.83rem' }}>#{d.id}</TableCell>
                                    <TableCell sx={{ fontSize: '0.83rem' }}>{d.orderId}</TableCell>
                                    <TableCell sx={{ fontSize: '0.83rem' }}>{normalizeText(d.raisedByName)}</TableCell>
                                    <TableCell sx={{ fontSize: '0.82rem', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                        <Tooltip title={normalizeText(d.reason)}><span>{normalizeText(d.reason)}</span></Tooltip>
                                    </TableCell>
                                    <TableCell><Chip label={d.disputeType || '—'} size="small" sx={{ fontSize: '0.7rem', bgcolor: '#EFF6FF', color: '#2563EB', fontWeight: 600 }} /></TableCell>
                                    <TableCell><StatusChip status={d.status} /></TableCell>
                                    <TableCell sx={{ fontSize: '0.8rem', color: '#6B7280' }}>{fmtDate(d.createAt)}</TableCell>
                                    <TableCell>
                                        <Button size="small" variant="contained" startIcon={<VisibilityIcon sx={{ fontSize: 14 }} />}
                                            onClick={() => openDetail(d.id)}
                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', bgcolor: '#2563EB', boxShadow: 'none', '&:hover': { bgcolor: '#1D4ED8', boxShadow: 'none' } }}>
                                            Chi tiết
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            </Paper>

            {/* ══ DETAIL MODAL ══ */}
            <Dialog open={!!selectedId} onClose={closeDetail} maxWidth="md" fullWidth
                PaperProps={{ sx: { borderRadius: 3, maxHeight: '92vh' } }}>
                <DialogTitle sx={{ pb: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                        <Typography variant="h6" fontWeight={700}>Chi tiết Tranh chấp #{selectedId}</Typography>
                        <Typography variant="body2" color="text.secondary" fontSize="0.8rem">Xem xét và thực hiện hành động</Typography>
                    </Box>
                    <IconButton size="small" onClick={closeDetail} sx={{ mt: -0.5 }}><CloseIcon fontSize="small" /></IconButton>
                </DialogTitle>
                <Divider sx={{ mt: 1.5 }} />
                <DialogContent sx={{ pt: 2, pb: 3 }}>
                    {detailLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
                    ) : detail ? (
                        <>
                            <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ mb: 2 }}>
                                <Tab label="Thông tin" sx={{ textTransform: 'none', fontWeight: 600 }} />
                                <Tab label={`Logs (${logs.length})`} sx={{ textTransform: 'none', fontWeight: 600 }} />
                                <Tab label="Hành động Admin" sx={{ textTransform: 'none', fontWeight: 600 }} />
                            </Tabs>

                            {/* ── Tab 0: Info ── */}
                            {activeTab === 0 && (
                                <Box>
                                    <Paper sx={{ bgcolor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 2, p: 2, mb: 2 }}>
                                        <Typography variant="subtitle2" fontWeight={700} color="#1E3A5F" mb={1.5}>Thông tin chung</Typography>
                                        <Grid container spacing={1.5}>
                                            {[
                                                ['Dispute ID', `#${detail.id}`],
                                                ['Order ID', detail.orderId],
                                                ['Product ID', detail.productId || '—'],
                                                ['Người tạo', normalizeText(detail.raisedByName)],
                                                ['Loại', detail.disputeType || '—'],
                                                ['Trạng thái', <StatusChip key="s" status={detail.status} />],
                                                ['Ngày tạo', fmtDate(detail.createAt)],
                                                ['Đã giải quyết', fmtDate(detail.resolvedAt)],
                                            ].map(([label, val]) => (
                                                <Grid xs={6} key={label}>
                                                    <Typography variant="body2" color="text.secondary" fontSize="0.75rem">{label}</Typography>
                                                    <Typography variant="body2" fontWeight={500} fontSize="0.88rem">{val}</Typography>
                                                </Grid>
                                            ))}
                                        </Grid>
                                    </Paper>

                                    <Paper sx={{ bgcolor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 2, p: 2, mb: 2 }}>
                                        <Typography variant="subtitle2" fontWeight={700} mb={0.5}>Lý do</Typography>
                                        <Typography fontSize="0.88rem" color="text.secondary">{normalizeText(detail.reason)}</Typography>
                                        <Typography variant="subtitle2" fontWeight={700} mt={1.5} mb={0.5}>Mô tả</Typography>
                                        <Typography fontSize="0.85rem" color="text.secondary">{normalizeText(detail.description) || '—'}</Typography>
                                    </Paper>

                                    {detail.adminDecision && (
                                        <Paper sx={{ bgcolor: '#F0FDF4', border: '1px solid #BBF7D0', borderRadius: 2, p: 2, mb: 2 }}>
                                            <Typography variant="subtitle2" fontWeight={700} mb={0.5} color="#166534">Quyết định Admin</Typography>
                                            <Typography fontSize="0.88rem">{normalizeText(detail.adminDecision)}</Typography>
                                        </Paper>
                                    )}

                                    {/* Evidence */}
                                    {detail.evidences?.length > 0 && (
                                        <Box>
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                                <AttachFileIcon sx={{ fontSize: 18, color: '#374151' }} />
                                                <Typography variant="subtitle2" fontWeight={700}>Bằng chứng ({detail.evidences.length})</Typography>
                                            </Box>
                                            {detail.evidences.map((ev, i) => (
                                                <Paper key={i} variant="outlined" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.2, mb: 1, borderRadius: 2 }}>
                                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                                        {isImageMedia(ev.fileUrl, ev.fileType) && (
                                                            <Box
                                                                component="img"
                                                                src={normalizeMediaUrl(ev.fileUrl)}
                                                                alt="evidence"
                                                                sx={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 1.5, border: '1px solid #E5E7EB', flexShrink: 0 }}
                                                            />
                                                        )}
                                                        <Box>
                                                            <Typography variant="body2" fontWeight={600} fontSize="0.85rem">{normalizeText(ev.fileType || 'File')}</Typography>
                                                            <Typography variant="body2" color="text.secondary" fontSize="0.75rem">
                                                                Bởi: {normalizeText(ev.uploadedByName)} • {fmtDate(ev.uploadedAt)}
                                                            </Typography>
                                                        </Box>
                                                    </Box>
                                                    <Button size="small" variant="outlined" href={normalizeMediaUrl(ev.fileUrl)} target="_blank"
                                                        sx={{ textTransform: 'none', fontSize: '0.78rem', borderColor: '#E5E7EB', color: '#374151' }}>
                                                        Xem
                                                    </Button>
                                                </Paper>
                                            ))}
                                        </Box>
                                    )}
                                </Box>
                            )}

                            {/* Tab 1: Logs */}
                            {activeTab === 1 && (
                                <Box>
                                    {logs.length === 0 ? (
                                        <Typography color="text.secondary" fontSize="0.88rem" sx={{ py: 4, textAlign: 'center' }}>Chưa có log nào.</Typography>
                                    ) : logs.map((log, i) => {
                                        const noteText = normalizeText(log.note);
                                        const isImage = isImageMedia(log.note);
                                        const imageSrc = isImage ? normalizeMediaUrl(log.note) : '';

                                        return (
                                            <Box key={log.id} sx={{ display: 'flex', gap: 1.5, mb: 2 }}>
                                                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                                    <FiberManualRecordIcon sx={{ color: '#2563EB', fontSize: 14, mt: '3px' }} />
                                                    {i < logs.length - 1 && <Box sx={{ width: 2, flex: 1, bgcolor: '#BFDBFE', mt: 0.3, minHeight: 24 }} />}
                                                </Box>
                                                <Box sx={{ pb: 0.5, minWidth: 0 }}>
                                                    <Box sx={{ display: 'flex', gap: 2, alignItems: 'baseline', flexWrap: 'wrap' }}>
                                                        <Typography variant="body2" fontWeight={700} fontSize="0.87rem">{normalizeText(log.action)}</Typography>
                                                        <Typography variant="body2" color="text.secondary" fontSize="0.76rem">{fmtDate(log.createdAt)}</Typography>
                                                    </Box>
                                                    <Typography variant="body2" color="text.secondary" fontSize="0.76rem" mb={0.3}>Bởi {normalizeText(log.performedByName)}</Typography>
                                                    {isImage ? (
                                                        <Box
                                                            component="img"
                                                            src={imageSrc}
                                                            alt={normalizeText(log.action) || 'attachment'}
                                                            sx={{ maxWidth: 260, maxHeight: 260, borderRadius: 2, border: '1px solid #E5E7EB', display: 'block', cursor: 'pointer', objectFit: 'cover' }}
                                                            onClick={() => window.open(imageSrc, '_blank')}
                                                        />
                                                    ) : (
                                                        log.note && <Typography variant="body2" fontSize="0.84rem" color="#374151" sx={{ whiteSpace: 'pre-wrap' }}>{noteText}</Typography>
                                                    )}
                                                </Box>
                                            </Box>
                                        );
                                    })}
                                </Box>
                            )}

                            {/* ── Tab 2: Admin Actions ── */}
                            {activeTab === 2 && (
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                                    {detail.status === 'Resolved' || detail.status === 'Rejected' || detail.status === 'Cancelled' ? (
                                        <Alert severity="success" icon={<DoneAllIcon />} sx={{ borderRadius: 2, '& .MuiAlert-message': { width: '100%' } }}>
                                            <Typography variant="subtitle2" fontWeight={700}>Tranh chấp đã được xử lý</Typography>
                                            <Typography variant="body2" sx={{ mt: 1 }}>
                                                Kết quả cuối cùng: <strong>{normalizeText(detail.adminDecision) || detail.status}</strong>
                                            </Typography>
                                            {detail.resolvedAt && (
                                                <Typography variant="caption" display="block" sx={{ mt: 0.5, opacity: 0.8 }}>
                                                    Thời gian giải quyết: {fmtDate(detail.resolvedAt)}
                                                </Typography>
                                            )}
                                        </Alert>
                                    ) : (
                                        <>
                                            {/* Request evidence */}
                                            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                                <Typography variant="subtitle2" fontWeight={700} mb={1}>Yêu cầu thêm bằng chứng</Typography>
                                                <Box sx={{ mb: 1.5 }}>
                                                    <Typography variant="body2" fontWeight={600} mb={0.5} fontSize="0.75rem" color="text.secondary">Chọn người cần cung cấp bằng chứng:</Typography>
                                                    <RadioGroup row value={evidenceTarget} onChange={e => setEvidenceTarget(Number(e.target.value))}>
                                                        <FormControlLabel value={1} control={<Radio size="small" />} label={<Typography variant="body2" fontSize="0.78rem">Buyer</Typography>} />
                                                        <FormControlLabel value={2} control={<Radio size="small" />} label={<Typography variant="body2" fontSize="0.78rem">Seller</Typography>} />
                                                        <FormControlLabel value={3} control={<Radio size="small" />} label={<Typography variant="body2" fontSize="0.78rem">Cả hai</Typography>} />
                                                    </RadioGroup>
                                                </Box>
                                                <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                                                    <TextField multiline rows={2} fullWidth size="small"
                                                        placeholder="Ghi chú yêu cầu…"
                                                        value={noteText} onChange={e => setNoteText(e.target.value)} />
                                                    <Button variant="contained" disabled={!noteText.trim() || actionLoading}
                                                        onClick={handleReqEvidence}
                                                        sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#F59E0B', boxShadow: 'none', whiteSpace: 'nowrap', '&:hover': { bgcolor: '#D97706', boxShadow: 'none' } }}>
                                                        Gửi yêu cầu
                                                    </Button>
                                                </Box>
                                            </Paper>

                                            {/* Order actions */}
                                            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                                <Typography variant="subtitle2" fontWeight={700} mb={0.5}>Hành động Đơn hàng</Typography>
                                                <Typography variant="body2" color="text.secondary" fontSize="0.78rem" mb={1.5}>
                                                    Thực hiện hành động trực tiếp lên đơn hàng sau quyết định
                                                </Typography>
                                                <Button variant="contained" startIcon={<GavelIcon sx={{ fontSize: 16 }} />}
                                                    onClick={() => { setOrderActionModal(true); setSelectedOrderAction(''); setOrderActionNote(''); }}
                                                    sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#1E293B', boxShadow: 'none', '&:hover': { bgcolor: '#0F172A', boxShadow: 'none' } }}>
                                                    Mở bảng hành động
                                                </Button>
                                            </Paper>
                                        </>
                                    )}
                                </Box>
                            )}
                        </>
                    ) : null}
                </DialogContent>
            </Dialog>

            {/* ══ DECISION MODAL ══ */}
            <Dialog open={!!decisionModal} onClose={() => setDecisionModal(null)} maxWidth="xs" fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, pt: 3, pb: 1 }}>
                    <Typography variant="h6" fontWeight={700} fontSize="1rem">Nhập quyết định</Typography>
                    <IconButton size="small" onClick={() => setDecisionModal(null)}><CloseIcon fontSize="small" /></IconButton>
                </Box>
                <DialogContent sx={{ pt: 1 }}>
                    <Typography variant="body2" color="text.secondary" mb={2} fontSize="0.87rem">
                        Hành động: <strong>{decisionModal?.label}</strong> cho Dispute #{selectedId}
                    </Typography>
                    <TextField fullWidth multiline rows={3} label="Quyết định / Ghi chú"
                        value={decisionText} onChange={e => setDecisionText(e.target.value)} />
                    <Box sx={{ display: 'flex', gap: 1, mt: 2, justifyContent: 'flex-end' }}>
                        <Button variant="outlined" onClick={() => setDecisionModal(null)} sx={{ textTransform: 'none' }}>Huỷ</Button>
                        <Button variant="contained" disabled={!decisionText.trim() || actionLoading}
                            onClick={handleDecisionSubmit}
                            sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#2563EB', boxShadow: 'none', '&:hover': { bgcolor: '#1D4ED8', boxShadow: 'none' } }}>
                            Xác nhận
                        </Button>
                    </Box>
                </DialogContent>
            </Dialog>

            {/* ══ ORDER ACTION MODAL ══ */}
            <Dialog open={orderActionModal} onClose={() => setOrderActionModal(false)} maxWidth="sm" fullWidth
                PaperProps={{ sx: { borderRadius: 3 } }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, pt: 3, pb: 1 }}>
                    <Box>
                        <Typography variant="h6" fontWeight={700} fontSize="1rem">Hành động Đơn hàng</Typography>
                        <Typography variant="body2" color="text.secondary" fontSize="0.78rem">Dispute #{selectedId}</Typography>
                    </Box>
                    <IconButton size="small" onClick={() => setOrderActionModal(false)}><CloseIcon fontSize="small" /></IconButton>
                </Box>
                <DialogContent sx={{ pt: 1 }}>
                    <Paper sx={{ bgcolor: '#FFFBEB', border: '1px solid #FDE68A', borderRadius: 2, p: 1.5, mb: 2, display: 'flex', gap: 1 }}>
                        <WarningAmberIcon sx={{ color: '#D97706', fontSize: 18, mt: '1px' }} />
                        <Typography variant="body2" color="#92400E" fontSize="0.82rem">
                            Hành động này ảnh hưởng trực tiếp đến đơn hàng và thanh toán. Không thể hoàn tác.
                        </Typography>
                    </Paper>

                    <Typography variant="subtitle2" fontWeight={700} mb={1}>Chọn hành động:</Typography>
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                        {ORDER_ACTIONS.map(act => (
                            <Paper key={act.value} variant="outlined"
                                onClick={() => setSelectedOrderAction(act.value)}
                                sx={{
                                    display: 'flex', alignItems: 'center', gap: 1.5, px: 2, py: 1.2, borderRadius: 2,
                                    cursor: 'pointer',
                                    border: selectedOrderAction === act.value ? `2px solid ${act.color}` : undefined,
                                    bgcolor: selectedOrderAction === act.value ? `${act.color}11` : undefined,
                                    transition: 'all 0.15s',
                                    '&:hover': { bgcolor: `${act.color}0D` },
                                }}>
                                <Box sx={{ color: act.color }}>{act.icon}</Box>
                                <Typography variant="body2" fontWeight={600} fontSize="0.87rem">{act.label}</Typography>
                            </Paper>
                        ))}
                    </Box>

                    <TextField fullWidth size="small" label="Ghi chú (tuỳ chọn)"
                        value={orderActionNote} onChange={e => setOrderActionNote(e.target.value)} sx={{ mb: 2 }} />

                    <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
                        <Button variant="outlined" onClick={() => setOrderActionModal(false)} sx={{ textTransform: 'none' }}>Huỷ</Button>
                        <Button variant="contained" disabled={!selectedOrderAction || actionLoading}
                            onClick={handleOrderActionSubmit}
                            sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#1E293B', boxShadow: 'none', '&:hover': { bgcolor: '#0F172A', boxShadow: 'none' } }}>
                            {actionLoading ? <CircularProgress size={18} sx={{ color: '#fff' }} /> : 'Thực hiện'}
                        </Button>
                    </Box>
                </DialogContent>
            </Dialog>

            {/* Snackbar */}
            <Snackbar open={snack.open} autoHideDuration={3500} onClose={() => setSnack(s => ({ ...s, open: false }))}
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
                <Alert severity={snack.severity} onClose={() => setSnack(s => ({ ...s, open: false }))}
                    sx={{ fontWeight: 600, borderRadius: 2 }}>
                    {snack.msg}
                </Alert>
            </Snackbar>
        </Box>
    );
}
