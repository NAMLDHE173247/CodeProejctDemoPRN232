import React, { useState } from 'react';
import {
  TextField,
  Button,
  Box,
  Alert,
  CircularProgress,
  InputAdornment,
  Paper,
  Typography,
  Divider,
} from '@mui/material';
import {
  AddCircleOutline,
  Inventory2Outlined,
  ArrowBack,
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import requestApi from '../../apis/apis';
import { toast } from 'sonner';

export function AddVariantForm() {
  const { id: productId } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    price: '',
    quantity: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [variants, setVariants] = useState([]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
    setSuccess(null);
  };

  const validateForm = () => {
    if (!formData.name.trim()) return 'Tên biến thể là bắt buộc';
    if (!formData.price || Number(formData.price) <= 0) return 'Giá phải lớn hơn 0';
    if (!formData.quantity || Number(formData.quantity) < 0) return 'Số lượng không được âm';

    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const payload = {
        name: formData.name,
        price: Number(formData.price),
        quantity: Number(formData.quantity),
      };

      const response = await requestApi(`products/${productId}/variants`, 'POST', payload);

      const newVariant = response.data?.data || {
        ...payload,
        id: Date.now(),
      };

      setVariants(prev => [...prev, newVariant]);
      setSuccess(`Biến thể "${formData.name}" đã được thêm thành công!`);
      toast.success(`Đã thêm biến thể: ${formData.name}`);

      setFormData({
        name: '',
        price: '',
        quantity: '',
      });
    } catch (err) {
      setError(err.response?.data?.data || 'Có lỗi xảy ra khi thêm biến thể');
      toast.error('Thêm biến thể thất bại');
    } finally {
      setLoading(false);
    }
  };

  const removeVariant = (id) => {
    setVariants(prev => prev.filter(v => v.id !== id));
  };

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 2 }}>
      <Button startIcon={<ArrowBack />} onClick={() => navigate(-1)} sx={{ mb: 2 }}>Quay lại</Button>
      <Typography variant="h6" gutterBottom color="primary" sx={{ fontWeight: 'bold' }}>
        Thêm Biến Thể Mới cho Sản Phẩm #{productId}
      </Typography>

      <Box component="form" onSubmit={handleSubmit} sx={{ mb: 4 }}>
        <TextField
          fullWidth
          required
          label="Tên Biến Thể"
          value={formData.name}
          onChange={(e) => handleInputChange('name', e.target.value)}
          margin="normal"
          placeholder="Ví dụ: Màu Đỏ đô - Size 42"
          helperText="Mô tả biến thể (màu sắc, kích thước, v.v.)"
        />

        <Box sx={{ display: 'flex', gap: 2 }}>
          <TextField
            fullWidth
            required
            label="Giá"
            value={formData.price}
            onChange={(e) => handleInputChange('price', e.target.value)}
            margin="normal"
            type="number"
            InputProps={{
              endAdornment: <InputAdornment position="end">VNĐ</InputAdornment>,
            }}
          />

          <TextField
            fullWidth
            required
            label="Số Lượng"
            value={formData.quantity}
            onChange={(e) => handleInputChange('quantity', e.target.value)}
            margin="normal"
            type="number"
          />
        </Box>

        {error && (
          <Alert severity="error" sx={{ mt: 2 }}>
            {error}
          </Alert>
        )}

        {success && (
          <Alert severity="success" sx={{ mt: 2 }}>
            {success}
          </Alert>
        )}

        <Button
          type="submit"
          variant="contained"
          size="large"
          fullWidth
          disabled={loading}
          startIcon={loading ? <CircularProgress size={20} /> : <AddCircleOutline />}
          sx={{ mt: 3 }}
        >
          {loading ? 'Đang thêm...' : 'Thêm Biến Thể'}
        </Button>
      </Box>

      {variants.length > 0 && (
        <Box sx={{ mt: 4 }}>
          <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Inventory2Outlined />
            Danh Sách Biến Thể Đã Thêm ({variants.length})
          </Typography>
          <Divider sx={{ mb: 2 }} />

          {variants.map((variant) => (
            <Paper
              key={variant.id}
              elevation={1}
              sx={{
                p: 2,
                mb: 2,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: '0.2s',
                '&:hover': {
                  bgcolor: 'action.hover',
                  boxShadow: 2
                },
              }}
            >
              <Box>
                <Typography variant="subtitle1" fontWeight="bold">
                  {variant.name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Giá: <strong>{Number(variant.price).toLocaleString('vi-VN')}</strong> VNĐ •
                  Số lượng: <strong>{variant.quantity}</strong>
                </Typography>
              </Box>
              <Button
                size="small"
                color="error"
                variant="outlined"
                onClick={() => removeVariant(variant.id)}
              >
                Xóa
              </Button>
            </Paper>
          ))}
        </Box>
      )}
    </Box>
  );
}