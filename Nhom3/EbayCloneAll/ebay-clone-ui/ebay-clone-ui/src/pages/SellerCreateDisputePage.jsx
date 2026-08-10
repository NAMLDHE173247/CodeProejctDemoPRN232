import { useState } from 'react';
import {
    Box, Typography, Paper, TextField, Button, MenuItem, Select,
    FormControl, InputLabel, Alert, Snackbar, CircularProgress,
    Breadcrumbs, Link as MuiLink,
} from '@mui/material';
import GavelIcon from '@mui/icons-material/Gavel';
import SendIcon from '@mui/icons-material/Send';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { useNavigate } from 'react-router-dom';
import { createDispute } from '../apis/disputeApi';

const DISPUTE_TYPES = [
    'ItemNotReceived',
    'ItemNotAsDescribed',
    'RefundRequest',
    'PaymentIssue',
    'DeliveryProblem',
    'SellerFraud',
    'Other',
];

const LABEL = {
    ItemNotReceived: 'Không nhận được hàng',
    ItemNotAsDescribed: 'Hàng không đúng mô tả',
    RefundRequest: 'Yêu cầu hoàn tiền',
    PaymentIssue: 'Vấn đề thanh toán',
    DeliveryProblem: 'Vấn đề giao hàng',
    SellerFraud: 'Gian lận từ seller',
    Other: 'Khác',
};

export default function SellerCreateDisputePage() {
    const navigate = useNavigate();

    const [form, setForm] = useState({
        orderId: '',
        reason: '',
        description: '',
        disputeType: '',
        productId: '',
    });
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const [snack, setSnack] = useState({ open: false, msg: '', severity: 'success' });

    const showSnack = (msg, severity = 'success') => setSnack({ open: true, msg, severity });

    const validate = () => {
        const e = {};
        if (!form.orderId || isNaN(Number(form.orderId))) e.orderId = 'Order ID phải là số';
        if (!form.reason.trim()) e.reason = 'Lý do không được trống';
        if (!form.description.trim()) e.description = 'Mô tả không được trống';
        if (!form.disputeType) e.disputeType = 'Chọn loại tranh chấp';
        return e;
    };

    const handleChange = (field) => (e) => {
        setForm(prev => ({ ...prev, [field]: e.target.value }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errs = validate();
        if (Object.keys(errs).length) { setErrors(errs); return; }

        setLoading(true);
        try {
            const payload = {
                orderId: Number(form.orderId),
                reason: form.reason.trim(),
                description: form.description.trim(),
                disputeType: form.disputeType,
                productId: form.productId ? Number(form.productId) : undefined,
            };
            await createDispute(payload);
            showSnack('Tranh chấp đã được tạo thành công!');
            setTimeout(() => navigate('/seller/disputes'), 1500);
        } catch (err) {
            showSnack(err?.response?.data?.status || 'Không thể tạo tranh chấp', 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ minHeight: '100vh', bgcolor: '#F0F4F8', p: { xs: 2, md: 4 } }}>

            {/* Breadcrumb */}
            <Breadcrumbs sx={{ mb: 2.5, fontSize: '0.85rem' }}>
                <MuiLink underline="hover" color="inherit" sx={{ cursor: 'pointer' }} onClick={() => navigate('/seller/disputes')}>
                    Tranh chấp của tôi
                </MuiLink>
                <Typography color="text.primary" fontSize="0.85rem">Tạo mới</Typography>
            </Breadcrumbs>

            {/* Header */}
            <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box sx={{ width: 44, height: 44, bgcolor: '#FEF3C7', border: '1px solid #FDE68A', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <GavelIcon sx={{ color: '#D97706', fontSize: 24 }} />
                </Box>
                <Box>
                    <Typography variant="h5" fontWeight={700}>Tạo Tranh chấp mới</Typography>
                    <Typography variant="body2" color="text.secondary">Mô tả rõ vấn đề để admin có thể xem xét</Typography>
                </Box>
            </Box>

            <Paper elevation={0} sx={{ maxWidth: 680, borderRadius: 3, border: '1px solid #E5E7EB', p: { xs: 2.5, md: 4 } }}>

                <Alert severity="info" sx={{ mb: 3, borderRadius: 2, fontSize: '0.85rem' }}>
                    Sau khi gửi, tranh chấp sẽ ở trạng thái <strong>Pending</strong> và đợi Admin xem xét.
                    Bạn có thể bổ sung bằng chứng sau khi tạo.
                </Alert>

                <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>

                    {/* Order ID */}
                    <TextField
                        label="Order ID *"
                        type="number"
                        value={form.orderId}
                        onChange={handleChange('orderId')}
                        error={!!errors.orderId}
                        helperText={errors.orderId || 'Nhập ID của đơn hàng liên quan đến tranh chấp'}
                        fullWidth
                        InputProps={{ inputProps: { min: 1 } }}
                    />

                    {/* Dispute Type */}
                    <FormControl fullWidth error={!!errors.disputeType}>
                        <InputLabel>Loại tranh chấp *</InputLabel>
                        <Select value={form.disputeType} label="Loại tranh chấp *" onChange={handleChange('disputeType')}>
                            {DISPUTE_TYPES.map(t => (
                                <MenuItem key={t} value={t}>{LABEL[t]}</MenuItem>
                            ))}
                        </Select>
                        {errors.disputeType && (
                            <Typography variant="caption" color="error" sx={{ mt: 0.5, ml: 1.5 }}>{errors.disputeType}</Typography>
                        )}
                    </FormControl>

                    {/* Reason */}
                    <TextField
                        label="Lý do ngắn gọn *"
                        value={form.reason}
                        onChange={handleChange('reason')}
                        error={!!errors.reason}
                        helperText={errors.reason || 'Tóm tắt vấn đề trong 1-2 câu'}
                        fullWidth
                        inputProps={{ maxLength: 255 }}
                    />

                    {/* Description */}
                    <TextField
                        label="Mô tả chi tiết *"
                        multiline
                        rows={5}
                        value={form.description}
                        onChange={handleChange('description')}
                        error={!!errors.description}
                        helperText={errors.description || 'Mô tả đầy đủ tình huống, thời gian, bằng chứng hiện có…'}
                        fullWidth
                    />

                    {/* Product ID */}
                    <TextField
                        label="Product ID (tuỳ chọn)"
                        type="number"
                        value={form.productId}
                        onChange={handleChange('productId')}
                        helperText="Nếu tranh chấp liên quan đến một sản phẩm cụ thể"
                        fullWidth
                        InputProps={{ inputProps: { min: 1 } }}
                    />

                    {/* Actions */}
                    <Box sx={{ display: 'flex', gap: 1.5, mt: 1, justifyContent: 'flex-end' }}>
                        <Button variant="outlined" startIcon={<ArrowBackIcon />}
                            onClick={() => navigate('/seller/disputes')}
                            sx={{ textTransform: 'none', fontWeight: 600, color: '#374151', borderColor: '#D1D5DB' }}>
                            Quay lại
                        </Button>
                        <Button type="submit" variant="contained" startIcon={loading ? null : <SendIcon />}
                            disabled={loading}
                            sx={{ textTransform: 'none', fontWeight: 700, bgcolor: '#2563EB', boxShadow: 'none', px: 3, '&:hover': { bgcolor: '#1D4ED8', boxShadow: 'none' } }}>
                            {loading ? <CircularProgress size={20} sx={{ color: '#fff' }} /> : 'Gửi tranh chấp'}
                        </Button>
                    </Box>
                </Box>
            </Paper>

            <Snackbar open={snack.open} autoHideDuration={3500}
                onClose={() => setSnack(s => ({ ...s, open: false }))}
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}>
                <Alert severity={snack.severity}
                    onClose={() => setSnack(s => ({ ...s, open: false }))}
                    sx={{ fontWeight: 600, borderRadius: 2 }}>
                    {snack.msg}
                </Alert>
            </Snackbar>
        </Box>
    );
}
