import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Box, Typography, Paper, Table, TableBody, TableCell,
    TableContainer, TableHead, TableRow, Chip, CircularProgress,
    TextField, InputAdornment, Button, Grid, IconButton,
    FormControl, InputLabel, Select, MenuItem, Pagination
} from '@mui/material';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import SearchIcon from '@mui/icons-material/Search';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import requestApi from '../../apis/apis';

const DisbursementList = () => {
    const navigate = useNavigate();
    const [disbursements, setDisbursements] = useState([]);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalItems, setTotalItems] = useState(0);

    // Filter states
    const [search, setSearch] = useState('');
    const [minAmount, setMinAmount] = useState('');
    const [maxAmount, setMaxAmount] = useState('');
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');

    const fetchDisbursements = useCallback(async () => {
        setLoading(true);
        try {
            const response = await requestApi(`orders/admin/disbursements?page=${page}&pageSize=${pageSize}`, 'GET');
            const data = response.data;
            if (data.status === "Success") {
                setDisbursements(data.data.items || []);
                setTotalPages(data.data.totalPages || 1);
                setTotalItems(data.data.totalItems || 0);
            } else {
                toast.error(data.message || 'Không thể tải danh sách giải ngân');
            }
        } catch (error) {
            console.error('Fetch disbursements error:', error);
            toast.error('Lỗi hệ thống khi tải danh sách giải ngân');
        } finally {
            setLoading(false);
        }
    }, [page, pageSize]);

    useEffect(() => {
        fetchDisbursements();
    }, [fetchDisbursements]);

    const handlePageSizeChange = (event) => {
        setPageSize(event.target.value);
        setPage(1); // Quay lại trang 1 khi đổi số bản ghi
    };

    // JS-side filtering (cho các bản ghi đã fetch về)
    const filteredItems = useMemo(() => {
        return disbursements.filter(item => {
            const matchesSearch = item.sellerName.toLowerCase().includes(search.toLowerCase()) ||
                item.orderId.toString().includes(search);

            const amount = item.releasedAmount;
            const matchesMinAmount = !minAmount || amount >= parseFloat(minAmount);
            const matchesMaxAmount = !maxAmount || amount <= parseFloat(maxAmount);

            const date = item.releasedDate ? new Date(item.releasedDate) : null;
            const matchesFromDate = !fromDate || (date && date >= new Date(fromDate));
            const matchesToDate = !toDate || (date && date <= new Date(toDate).setHours(23, 59, 59, 999));

            return matchesSearch && matchesMinAmount && matchesMaxAmount && matchesFromDate && matchesToDate;
        });
    }, [disbursements, search, minAmount, maxAmount, fromDate, toDate]);

    const formatVND = (amount) =>
        new Intl.NumberFormat("vi-VN", {
            style: "currency",
            currency: "VND",
        }).format(amount);

    return (
        <Box sx={{ p: { xs: 2, md: 4 }, bgcolor: '#F8FAFC', minHeight: '100vh' }}>
            {/* Header */}
            <Box sx={{ mb: 4, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <IconButton onClick={() => navigate('/admin/dispute-admin')} sx={{ mr: 1 }}>
                        <ArrowBackIcon />
                    </IconButton>
                    <Box sx={{
                        width: 44, height: 44, bgcolor: '#F0FDF4',
                        border: '1px solid #BBF7D0', borderRadius: 2,
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <AccountBalanceWalletIcon sx={{ color: '#16A34A', fontSize: 24 }} />
                    </Box>
                    <Box>
                        <Typography variant="h5" fontWeight={700} color="#1E293B">Lịch Sử Giải Ngân</Typography>
                        <Typography variant="body2" color="text.secondary">Quản lý và tra cứu các đơn hàng đã thanh toán cho người bán</Typography>
                    </Box>
                </Box>
                <Button variant="outlined" onClick={() => {
                    setSearch(''); setMinAmount(''); setMaxAmount(''); setFromDate(''); setToDate('');
                }}>
                    Xoá bộ lọc
                </Button>
            </Box>

            {/* Filters Section */}
            <Paper elevation={0} sx={{ p: 3, mb: 3, borderRadius: 3, border: '1px solid #E5E7EB' }}>
                <Grid container spacing={2.5} alignItems="center">
                    <Grid item xs={12} md={8}>
                        <TextField
                            fullWidth size="small"
                            placeholder="Tìm theo Mã đơn, Tên người bán..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
                                    </InputAdornment>
                                ),
                                sx: { borderRadius: 2 }
                            }}
                        />
                    </Grid>
                    <Grid item xs={12} sm={6} md={4}>
                        <FormControl fullWidth size="small">
                            <InputLabel id="page-size-label">Số bản ghi mỗi trang</InputLabel>
                            <Select
                                labelId="page-size-label"
                                value={pageSize}
                                label="Số bản ghi mỗi trang"
                                onChange={handlePageSizeChange}
                                sx={{ borderRadius: 2 }}
                            >
                                <MenuItem value={5}>5</MenuItem>
                                <MenuItem value={10}>10</MenuItem>
                                <MenuItem value={20}>20</MenuItem>
                                <MenuItem value={50}>50</MenuItem>
                            </Select>
                        </FormControl>
                    </Grid>

                    <Grid item xs={12} sm={6} md={3}>
                        <TextField
                            fullWidth size="small" type="number"
                            placeholder="Từ..."
                            value={minAmount}
                            onChange={(e) => setMinAmount(e.target.value)}
                            label="Số tiền từ (VND)"
                            InputProps={{ sx: { borderRadius: 2 } }}
                        />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <TextField
                            fullWidth size="small" type="number"
                            placeholder="Đến..."
                            value={maxAmount}
                            onChange={(e) => setMaxAmount(e.target.value)}
                            label="Số tiền đến (VND)"
                            InputProps={{ sx: { borderRadius: 2 } }}
                        />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <TextField
                            fullWidth size="small" type="date"
                            label="Giải ngân từ ngày"
                            value={fromDate}
                            onChange={(e) => setFromDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            InputProps={{ sx: { borderRadius: 2 } }}
                        />
                    </Grid>
                    <Grid item xs={12} sm={6} md={3}>
                        <TextField
                            fullWidth size="small" type="date"
                            label="đến ngày"
                            value={toDate}
                            onChange={(e) => setToDate(e.target.value)}
                            InputLabelProps={{ shrink: true }}
                            InputProps={{ sx: { borderRadius: 2 } }}
                        />
                    </Grid>
                </Grid>
            </Paper>

            <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
                <TableContainer>
                    <Table sx={{ minWidth: 650 }}>
                        <TableHead sx={{ bgcolor: '#F8FAFC' }}>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 700 }}>Mã Đơn</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Người Bán</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Tổng Tiền</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Phí Sàn</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Thực Nhận</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Ngày Giải Ngân</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Trạng Thái</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                                        <CircularProgress size={40} />
                                    </TableCell>
                                </TableRow>
                            ) : filteredItems.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} align="center" sx={{ py: 8 }}>
                                        <Typography color="text.secondary">
                                            {disbursements.length > 0 ? 'Không tìm thấy kết quả phù hợp với bộ lọc.' : 'Chưa có dữ liệu giải ngân nào.'}
                                        </Typography>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredItems.map((item) => (
                                    <TableRow key={item.orderId} hover>
                                        <TableCell sx={{ fontWeight: 700 }}>#{item.orderId}</TableCell>
                                        <TableCell>{item.sellerName}</TableCell>
                                        <TableCell>{formatVND(item.totalAmount)}</TableCell>
                                        <TableCell>
                                            <Typography variant="body2" color="error.main" fontWeight={600}>
                                                -{(item.commissionFee * 100).toFixed(0)}%
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            <Typography variant="body2" color="success.main" fontWeight={700}>
                                                {formatVND(item.releasedAmount)}
                                            </Typography>
                                        </TableCell>
                                        <TableCell>
                                            {item.releasedDate ? new Date(item.releasedDate).toLocaleString('vi-VN') : '---'}
                                        </TableCell>
                                        <TableCell>
                                            <Chip
                                                label="Đã giải ngân"
                                                size="small"
                                                sx={{
                                                    bgcolor: '#DCFCE7',
                                                    color: '#166534',
                                                    fontWeight: 700,
                                                    fontSize: '0.75rem'
                                                }}
                                            />
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </TableContainer>

                <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #E5E7EB', flexWrap: 'wrap', gap: 2 }}>
                    <Typography variant="body2" color="text.secondary">
                        Hiển thị {filteredItems.length} trên tổng số {totalItems} bản ghi (Trang {page})
                    </Typography>
                    <Pagination
                        count={totalPages}
                        page={page}
                        onChange={(e, p) => setPage(p)}
                        color="primary"
                        size="medium"
                        showFirstButton
                        showLastButton
                    />
                </Box>
            </Paper>

            <Typography variant="caption" color="text.secondary" sx={{ mt: 2, display: 'block', textAlign: 'center' }}>
                * Lưu ý: Các bộ lọc tìm kiếm và ngày tháng hiện đang áp dụng trên dữ liệu của trang hiện tại.
            </Typography>
        </Box>
    );
};

export default DisbursementList;
