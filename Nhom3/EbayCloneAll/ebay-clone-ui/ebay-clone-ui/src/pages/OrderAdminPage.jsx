import { useState, useEffect, useMemo } from 'react';
import {
    Box, Typography, Chip, Button, TextField, InputAdornment,
    Select, MenuItem, FormControl, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Paper, Dialog, DialogTitle,
    DialogContent, Divider, IconButton, CircularProgress,
    Tooltip, Pagination
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CloseIcon from '@mui/icons-material/Close';
import RefreshIcon from '@mui/icons-material/Refresh';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import DownloadIcon from '@mui/icons-material/Download';
import Grid from '@mui/material/Grid';
import requestApi from '../apis/apis';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';

// ─── Helpers ─────────────────────────────────────────────────────────────────
const STATUS_CFG = {
    0: { label: 'Pending Payment', color: '#F59E0B', bg: '#FEF3C7' },
    1: { label: 'Awaiting Confirm', color: '#3B82F6', bg: '#EFF6FF' },
    2: { label: 'Good Preparation', color: '#8B5CF6', bg: '#EDE9FE' },
    3: { label: 'Shipped', color: '#0EA5E9', bg: '#E0F2FE' },
    4: { label: 'Completed', color: '#10B981', bg: '#D1FAE5' },
    5: { label: 'Canceled', color: '#EF4444', bg: '#FEE2E2' },
    6: { label: 'Refunded', color: '#6B7280', bg: '#F3F4F6' },
};

const fmtDate = (iso) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
};

const formatVND = (price) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
};

function StatusChip({ status }) {
    const cfg = STATUS_CFG[status] || { label: 'Unknown', color: '#6B7280', bg: '#F3F4F6' };
    return (
        <Chip label={cfg.label} size="small"
            sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.72rem', border: `1px solid ${cfg.color}33` }} />
    );
}

// ─── Main Component ────────────────────────────────────────────────────────
export default function OrderAdminPage() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchText, setSearchText] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [pageSize] = useState(10);

    // detail modal state
    const [selectedId, setSelectedId] = useState(null);
    const [detail, setDetail] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);

    // ── Load list ──────────────────────────────────────────────────────────────
    const loadOrders = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page,
                pageSize,
                Keyword: searchText,
            });
            if (statusFilter !== 'all') params.append('status', statusFilter);
            if (startDate) params.append('fromDate', startDate);
            if (endDate) params.append('toDate', endDate);

            const res = await requestApi(`orders/admin/all?${params.toString()}`, 'GET');
            if (res.data?.data) {
                setOrders(res.data.data.items || []);
                setTotalPages(res.data.data.totalPages || 1);
            }
        } catch (error) {
            console.error('Failed to load orders:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOrders();
    }, [page, statusFilter, startDate, endDate]);

    const handleSearch = (e) => {
        if (e.key === 'Enter') {
            setPage(1);
            loadOrders();
        }
    };

    // ── Load detail ────────────────────────────────────────────────────
    const openDetail = async (id) => {
        setSelectedId(id);
        setDetail(null);
        setDetailLoading(true);
        try {
            const res = await requestApi(`orders/confirm-detail/${id}`, 'GET');
            setDetail(res.data?.data || null);
        } catch (error) {
            console.error('Failed to load order detail:', error);
        } finally {
            setDetailLoading(false);
        }
    };

    const closeDetail = () => { setSelectedId(null); setDetail(null); };

    const handleExport = async () => {
        try {
            toast.info('Đang chuẩn bị dữ liệu xuất...');
            const params = new URLSearchParams({
                page: 1,
                pageSize: 1000,
                Keyword: searchText,
            });
            if (statusFilter !== 'all') params.append('status', statusFilter);
            if (startDate) params.append('fromDate', startDate);
            if (endDate) params.append('toDate', endDate);

            const res = await requestApi(`orders/admin/all?${params.toString()}`, 'GET');
            const allOrders = res.data?.data?.items || [];

            if (allOrders.length === 0) {
                toast.warning('Không có dữ liệu để xuất');
                return;
            }

            const exportData = allOrders.map(o => ({
                'ID': o.id,
                'Ngày đặt': fmtDate(o.orderDate || o.createAt),
                'Người mua': o.buyerName,
                'Người bán': o.sellerName,
                'Tổng tiền': o.total,
                'Phí ship': o.shipPrice,
                'Giảm giá': o.discount,
                'Trạng thái': STATUS_CFG[o.status]?.label || 'Unknown',
            }));

            const ws = XLSX.utils.json_to_sheet(exportData);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, "Orders");
            XLSX.writeFile(wb, `Danh_sach_don_hang_${new Date().getTime()}.xlsx`);
            toast.success('Xuất file Excel thành công');
        } catch (error) {
            console.error('Export failed:', error);
            toast.error('Lỗi khi xuất dữ liệu');
        }
    };

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#F0F4F8', p: { xs: 2, md: 4 } }}>
            {/* Header */}
            <Box sx={{ mb: 3, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 44, height: 44, bgcolor: '#FFF7ED', border: '1px solid #FFEDD5', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ShoppingCartIcon sx={{ color: '#EA580C', fontSize: 24 }} />
                    </Box>
                    <Box>
                        <Typography variant="h5" fontWeight={700}>Quản lý Đơn hàng</Typography>
                        <Typography variant="body2" color="text.secondary">Admin theo dõi và quản lý toàn bộ đơn hàng trong hệ thống</Typography>
                    </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button variant="outlined" startIcon={<DownloadIcon />} onClick={handleExport}
                        sx={{ textTransform: 'none', fontWeight: 600, color: '#10B981', borderColor: '#10B981', '&:hover': { bgcolor: '#F0FDF4', borderColor: '#059669' } }}>
                        Xuất Excel
                    </Button>
                    <Button variant="outlined" startIcon={<RefreshIcon />} onClick={loadOrders}
                        sx={{ textTransform: 'none', fontWeight: 600 }}>
                        Làm mới
                    </Button>
                </Box>
            </Box>

            {/* Filter */}
            <Paper elevation={0} sx={{ p: 2, mb: 3, borderRadius: 2, border: '1px solid #E5E7EB' }}>
                <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap', alignItems: 'center' }}>
                    <TextField size="small" placeholder="Tìm theo ID, Người mua, Người bán"
                        value={searchText}
                        onChange={e => setSearchText(e.target.value)}
                        onKeyDown={handleSearch}
                        sx={{ flex: '1 1 240px', minWidth: 200 }}
                        InputProps={{
                            startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: 'text.secondary', fontSize: 18 }} /></InputAdornment>,
                            endAdornment: searchText && (
                                <InputAdornment position="end">
                                    <IconButton size="small" onClick={() => { setSearchText(''); setPage(1); loadOrders(); }}>
                                        <ClearIcon fontSize="small" />
                                    </IconButton>
                                </InputAdornment>
                            )
                        }} />
                    <TextField size="small" type="date" label="Từ ngày" InputLabelProps={{ shrink: true }}
                        value={startDate}
                        onChange={e => { setStartDate(e.target.value); setPage(1); }}
                        sx={{ minWidth: 150 }} />
                    <TextField size="small" type="date" label="Đến ngày" InputLabelProps={{ shrink: true }}
                        value={endDate}
                        onChange={e => { setEndDate(e.target.value); setPage(1); }}
                        sx={{ minWidth: 150 }} />
                    <FormControl size="small" sx={{ minWidth: 160 }}>
                        <Select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }} displayEmpty>
                            <MenuItem value="all">Tất cả trạng thái</MenuItem>
                            {Object.entries(STATUS_CFG).map(([val, cfg]) => (
                                <MenuItem key={val} value={val}>{cfg.label}</MenuItem>
                            ))}
                        </Select>
                    </FormControl>
                    <Button variant="contained" onClick={() => { setPage(1); loadOrders(); }}
                        sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#2563EB', boxShadow: 'none' }}>
                        Tìm kiếm
                    </Button>
                </Box>
            </Paper>

            {/* Table */}
            <Paper elevation={0} sx={{ borderRadius: 2, border: '1px solid #E5E7EB', overflow: 'hidden', mb: 3 }}>
                <TableContainer>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ bgcolor: '#F9FAFB' }}>
                                {['#', 'Ngày đặt', 'Người mua', 'Người bán', 'Tổng tiền', 'Trạng thái', 'Hành động'].map(h => (
                                    <TableCell key={h} sx={{ fontWeight: 700, fontSize: '0.82rem', color: '#374151', py: 1.5 }}>{h}</TableCell>
                                ))}
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6 }}><CircularProgress size={32} /></TableCell></TableRow>
                            ) : orders.length === 0 ? (
                                <TableRow><TableCell colSpan={7} align="center" sx={{ py: 6, color: 'text.secondary' }}>Không tìm thấy đơn hàng nào.</TableCell></TableRow>
                            ) : orders.map(o => (
                                <TableRow key={o.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                                    <TableCell sx={{ fontWeight: 700, color: '#2563EB', fontSize: '0.83rem' }}>#{o.id}</TableCell>
                                    <TableCell sx={{ fontSize: '0.83rem' }}>{fmtDate(o.orderDate || o.createAt)}</TableCell>
                                    <TableCell sx={{ fontSize: '0.83rem' }}>{o.buyerName}</TableCell>
                                    <TableCell sx={{ fontSize: '0.83rem' }}>{o.sellerName}</TableCell>
                                    <TableCell sx={{ fontSize: '0.83rem', fontWeight: 600 }}>{formatVND(o.total)}</TableCell>
                                    <TableCell><StatusChip status={o.status} /></TableCell>
                                    <TableCell>
                                        <Button size="small" variant="contained" startIcon={<VisibilityIcon sx={{ fontSize: 14 }} />}
                                            onClick={() => openDetail(o.id)}
                                            sx={{ textTransform: 'none', fontWeight: 600, fontSize: '0.75rem', bgcolor: '#2563EB', boxShadow: 'none', '&:hover': { bgcolor: '#1D4ED8', boxShadow: 'none' } }}>
                                            Chi tiết
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
                {totalPages > 1 && (
                    <Box sx={{ p: 2, display: 'flex', justifyContent: 'center', borderTop: '1px solid #E5E7EB' }}>
                        <Pagination count={totalPages} page={page} onChange={(_, v) => setPage(v)} color="primary" />
                    </Box>
                )}
            </Paper>

            {/* ══ DETAIL MODAL ══ */}
            <Dialog open={!!selectedId} onClose={closeDetail} maxWidth="md" fullWidth
                PaperProps={{ sx: { borderRadius: 3, maxHeight: '92vh' } }}>
                <DialogTitle sx={{ pb: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Box>
                        <Typography variant="h6" fontWeight={700}>Chi tiết Đơn hàng #{selectedId}</Typography>
                        <Typography variant="body2" color="text.secondary" fontSize="0.8rem">Thông tin đầy đủ về đơn hàng</Typography>
                    </Box>
                    <IconButton size="small" onClick={closeDetail} sx={{ mt: -0.5 }}><CloseIcon fontSize="small" /></IconButton>
                </DialogTitle>
                <Divider sx={{ mt: 1.5 }} />
                <DialogContent sx={{ pt: 2, pb: 4 }}>
                    {detailLoading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
                    ) : detail ? (
                        <Grid container spacing={3}>
                            <Grid item xs={12} md={6}>
                                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%', bgcolor: '#F8FAFC' }}>
                                    <Typography variant="subtitle2" fontWeight={700} color="#1E293B" mb={2}>Thông tin chung</Typography>
                                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                                        {[
                                            ['Trạng thái', <StatusChip key="s" status={detail.status} />],
                                            ['Ngày đặt', fmtDate(detail.orderDate)],
                                            ['Phương thức thanh toán', detail.paymentMethod || 'COD'],
                                            ['Tổng tiền hàng', formatVND(detail.subTotal || detail.totalPayment)],
                                            ['Phí vận chuyển', formatVND(detail.shippingFee || 0)],
                                            ['Giảm giá', formatVND(detail.discountAmount || 0)],
                                            ['Tổng cộng', <strong>{formatVND(detail.totalPayment)}</strong>],
                                        ].map(([label, val]) => (
                                            <Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                                <Typography variant="body2" color="text.secondary">{label}</Typography>
                                                <Typography component="div" variant="body2" fontWeight={500}>{val}</Typography>
                                            </Box>
                                        ))}
                                    </Box>
                                </Paper>
                            </Grid>
                            <Grid item xs={12} md={6}>
                                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, height: '100%', bgcolor: '#F8FAFC' }}>
                                    <Typography variant="subtitle2" fontWeight={700} color="#1E293B" mb={2}>Người mua & Người bán</Typography>
                                    <Box sx={{ mb: 2 }}>
                                        <Typography variant="caption" color="text.secondary" fontWeight={600}>NGƯỜI MUA</Typography>
                                        <Typography variant="body2" fontWeight={700}>{detail.buyerName}</Typography>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.8rem">{detail.buyerEmail}</Typography>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.8rem">{detail.shippingAddress || 'N/A'}</Typography>
                                    </Box>
                                    <Divider sx={{ my: 1.5 }} />
                                    <Box>
                                        <Typography variant="caption" color="text.secondary" fontWeight={600}>NGƯỜI BÁN</Typography>
                                        <Typography variant="body2" fontWeight={700}>{detail.storeName}</Typography>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.8rem">Store: {detail.storeName}</Typography>
                                    </Box>
                                </Paper>
                            </Grid>
                            <Grid item xs={12}>
                                <Typography variant="subtitle2" fontWeight={700} color="#1E293B" mb={2}>Sản phẩm đã đặt</Typography>
                                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                                    {detail.items?.map((item, idx) => {
                                        const imageUrl = item.productImage ? (item.productImage.startsWith('http') ? item.productImage : `/${item.productImage.split(',')[0].replace(/^\/+/, '')}`) : 'https://via.placeholder.com/80';
                                        return (
                                            <Paper key={idx} variant="outlined" sx={{ p: 1.5, borderRadius: 2, display: 'flex', gap: 2, alignItems: 'center' }}>
                                                <Box sx={{ width: 80, height: 80, borderRadius: 1.5, overflow: 'hidden', border: '1px solid #E2E8F0', flexShrink: 0 }}>
                                                    <Box component="img" src={imageUrl} sx={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                                </Box>
                                                <Box sx={{ flex: 1 }}>
                                                    <Typography variant="body2" fontWeight={700}>{item.productName}</Typography>
                                                    <Typography variant="caption" color="text.secondary" display="block">Biến thể: {item.variantName} | SL: {item.quantity}</Typography>
                                                </Box>
                                                <Box sx={{ textAlign: 'right' }}>
                                                    <Typography variant="body2" fontWeight={700}>{formatVND(item.unitPrice)}</Typography>
                                                    <Typography variant="caption" color="text.secondary">Thành tiền: {formatVND(item.quantity * item.unitPrice)}</Typography>
                                                </Box>
                                            </Paper>
                                        );
                                    })}
                                </Box>
                            </Grid>
                        </Grid>
                    ) : (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6, color: 'text.secondary' }}>Không tải được thông tin chi tiết.</Box>
                    )}
                </DialogContent>
            </Dialog>
        </Box>
    );
}
