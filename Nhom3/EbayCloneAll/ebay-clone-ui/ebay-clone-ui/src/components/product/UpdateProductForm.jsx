import React, { useState } from 'react';
import {
  TextField,
  Button,
  Box,
  Typography,
  FormControlLabel,
  Switch,
  Alert,
  CircularProgress,
  InputAdornment,
} from '@mui/material';
import {
  SaveOutlined,
  WarningAmberOutlined,
  ArrowBack,
  Edit,
  Delete,
  Add,
  Update,
} from '@mui/icons-material';
import { useParams, useNavigate } from 'react-router-dom';
import requestApi from '../../apis/apis';
import { toast } from 'sonner';
import { Paper, Divider, IconButton, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';

const FORBIDDEN_KEYWORDS = ['fake', 'replica', 'counterfeit', 'copy', 'illegal', 'weapon', 'drug', 'dmm', 'scam', 'lừa đảo', 'hack', 'crack', 'xxx', 'sex', 'blood', 'cam'];

export function UpdateProductForm() {
  const { id: productId } = useParams();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    tags: '',
    categoryId: '',
    images: '',
    price: '',
    stockQuantity: '',
    weight: '',
    isAuction: false,
    auctionTime: '',
  });

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [warningKeywords, setWarningKeywords] = useState([]);

  // Variants management
  const [variants, setVariants] = useState([]);
  const [variantDialogOpen, setVariantDialogOpen] = useState(false);
  const [editingVariant, setEditingVariant] = useState(null);
  const [variantFormData, setVariantFormData] = useState({ name: '', price: '', quantity: '' });
  const [variantLoading, setVariantLoading] = useState(false);

  // Load existing product data
  React.useEffect(() => {
    const fetchProduct = async () => {
      if (!productId) return;
      setFetching(true);
      try {
        const response = await requestApi(`products/${productId}`, 'GET');
        if (response.data?.data) {
          const p = response.data.data;
          setFormData({
            name: p.name || '',
            description: p.description || '',
            tags: p.tags || '',
            categoryId: p.categoryId || '',
            images: p.images || '',
            price: p.price || '',
            stockQuantity: p.stockQuantity || '',
            weight: p.weight || '',
            isAuction: p.isAuction || false,
            auctionTime: p.auctionTime ? p.auctionTime.substring(0, 16) : '',
          });
          setVariants(p.productVariants || []);
        }
      } catch (err) {
        console.error('Failed to fetch product:', err);
        setError('Không thể tải thông tin sản phẩm');
      } finally {
        setFetching(false);
      }
    };
    fetchProduct();
  }, [productId]);

  // Variant Action Handlers
  const openAddVariant = () => {
    setEditingVariant(null);
    setVariantFormData({ name: '', price: '', quantity: '' });
    setVariantDialogOpen(true);
  };

  const openEditVariant = (variant) => {
    setEditingVariant(variant);
    setVariantFormData({
      name: variant.name,
      price: variant.price,
      quantity: variant.quantity
    });
    setVariantDialogOpen(true);
  };

  const handleVariantSubmit = async () => {
    if (!variantFormData.name || !variantFormData.price) {
      toast.error('Vui lòng điền đủ tên và giá biến thể');
      return;
    }
    setVariantLoading(true);
    try {
      if (editingVariant) {
        // UPDATE
        const res = await requestApi(`products/variants/${editingVariant.id}`, 'PUT', variantFormData);
        setVariants(prev => prev.map(v => v.id === editingVariant.id ? res.data.data : v));
        toast.success(`Đã cập nhật biến thể "${variantFormData.name}"`);
      } else {
        // ADD NEW
        const res = await requestApi(`products/${productId}/variants`, 'POST', variantFormData);
        setVariants(prev => [...prev, res.data.data]);
        toast.success(`Đã thêm biến thể mới: ${variantFormData.name}`);
      }
      setVariantDialogOpen(false);
    } catch (err) {
      toast.error('Thao tác biến thể thất bại');
    } finally {
      setVariantLoading(false);
    }
  };

  const handleDeleteVariant = async (id) => {
    if (!window.confirm('Bạn có chắc muốn xóa biến thể này? Tồn kho tổng của sản phẩm sẽ bị giảm tương ứng.')) return;
    try {
      await requestApi(`products/variants/${id}`, 'DELETE');
      setVariants(prev => prev.filter(v => v.id !== id));
      toast.success('Đã xóa biến thể');
    } catch (err) {
      toast.error('Xóa biến thể thất bại');
    }
  };

  const checkForbiddenKeywords = (text) => {
    if (!text) return [];
    const lowerText = text.toLowerCase();
    return FORBIDDEN_KEYWORDS.filter(keyword => lowerText.includes(keyword));
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    setError(null);
    setSuccess(null);

    // Kiểm tra từ khóa cấm cho các trường văn bản
    if (field === 'name' || field === 'description' || field === 'tags') {
      const forbidden = checkForbiddenKeywords(value);
      setWarningKeywords(forbidden);
    }
  };

  const validateForm = () => {
    if (!formData.name.trim()) return 'Tên sản phẩm là bắt buộc';
    if (!formData.description.trim()) return 'Mô tả là bắt buộc';
    if (!formData.categoryId) return 'ID danh mục là bắt buộc';
    if (!formData.price || Number(formData.price) <= 0) return 'Giá phải lớn hơn 0';
    if (!formData.stockQuantity || Number(formData.stockQuantity) < 0) return 'Số lượng không được âm';
    if (!formData.weight || Number(formData.weight) <= 0) return 'Trọng lượng phải lớn hơn 0';

    // Kiểm tra từ khóa cấm (Chỉ cảnh báo, không chặn)
    const allText = `${formData.name} ${formData.description} ${formData.tags}`;
    const forbidden = checkForbiddenKeywords(allText);
    if (forbidden.length > 0) {
      toast.warning(`Sản phẩm chứa từ khóa nhạy cảm: ${forbidden.join(', ')}. Sản phẩm sẽ bị tạm ẩn chờ Admin duyệt.`);
    }

    if (formData.isAuction && !formData.auctionTime) {
      return 'Thời gian đấu giá là bắt buộc khi bật chế độ đấu giá';
    }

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
        description: formData.description,
        tags: formData.tags,
        categoryId: Number(formData.categoryId),
        images: formData.images,
        price: Number(formData.price),
        stockQuantity: Number(formData.stockQuantity),
        weight: Number(formData.weight),
        isAuction: formData.isAuction,
        auctionTime: formData.isAuction ? formData.auctionTime : null,
      };

      await requestApi(`products/${productId}`, 'PUT', payload);

      setSuccess(`Sản phẩm đã được cập nhật thành công!`);
      toast.success('Cập nhật sản phẩm thành công. Hệ thống đang quét lại nội dung.');
    } catch (err) {
      setError(err.response?.data?.data || 'Có lỗi xảy ra khi cập nhật sản phẩm');
      toast.error('Cập nhật thất bại');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 2 }}>
      <Button startIcon={<ArrowBack />} onClick={() => navigate(-1)} sx={{ mb: 2 }}>Quay lại</Button>
      <Typography variant="h5" gutterBottom sx={{ fontWeight: 'bold' }}>Cập Nhật Sản Phẩm #{productId}</Typography>

      <Box component="form" onSubmit={handleSubmit}>
        <TextField
          fullWidth
          required
          label="Tên Sản Phẩm"
          value={formData.name}
          onChange={(e) => handleInputChange('name', e.target.value)}
          margin="normal"
          error={warningKeywords.length > 0}
        />

        <TextField
          fullWidth
          required
          label="Mô Tả"
          value={formData.description}
          onChange={(e) => handleInputChange('description', e.target.value)}
          margin="normal"
          multiline
          rows={4}
          error={warningKeywords.length > 0}
        />

        <TextField
          fullWidth
          label="Tags"
          value={formData.tags}
          onChange={(e) => handleInputChange('tags', e.target.value)}
          margin="normal"
          helperText="Các tag phân cách bằng dấu phẩy"
          error={warningKeywords.length > 0}
        />

        {warningKeywords.length > 0 && (
          <Alert severity="error" icon={<WarningAmberOutlined />} sx={{ mt: 2 }}>
            <Typography variant="body2" fontWeight="bold">
              ⚠️ Cảnh báo: Phát hiện từ khóa cấm
            </Typography>
            <Typography variant="body2">
              Từ khóa: <strong>{warningKeywords.join(', ')}</strong>
            </Typography>
            <Typography variant="body2" sx={{ mt: 1 }}>
              Sản phẩm này có thể bị từ chối và tài khoản có thể bị khóa tự động!
            </Typography>
          </Alert>
        )}

        <TextField
          fullWidth
          required
          label="ID Danh Mục"
          value={formData.categoryId}
          onChange={(e) => handleInputChange('categoryId', e.target.value)}
          margin="normal"
          type="number"
        />

        <TextField
          fullWidth
          label="URLs Hình Ảnh"
          value={formData.images}
          onChange={(e) => handleInputChange('images', e.target.value)}
          margin="normal"
          helperText="Nhiều URL phân cách bằng dấu phẩy"
          multiline
          rows={2}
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
            label="Số Lượng Tồn Kho"
            value={formData.stockQuantity}
            onChange={(e) => handleInputChange('stockQuantity', e.target.value)}
            margin="normal"
            type="number"
          />
        </Box>

        <TextField
          fullWidth
          required
          label="Trọng Lượng"
          value={formData.weight}
          onChange={(e) => handleInputChange('weight', e.target.value)}
          margin="normal"
          type="number"
          InputProps={{
            endAdornment: <InputAdornment position="end">kg</InputAdornment>,
          }}
        />

        <FormControlLabel
          control={
            <Switch
              checked={formData.isAuction}
              onChange={(e) => handleInputChange('isAuction', e.target.checked)}
            />
          }
          label="Bật chế độ đấu giá"
          sx={{ mt: 2 }}
        />

        {formData.isAuction && (
          <TextField
            fullWidth
            required
            label="Thời Gian Đấu Giá"
            value={formData.auctionTime}
            onChange={(e) => handleInputChange('auctionTime', e.target.value)}
            margin="normal"
            type="datetime-local"
            InputLabelProps={{ shrink: true }}
          />
        )}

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
          startIcon={loading ? <CircularProgress size={20} /> : <SaveOutlined />}
          sx={{ mt: 3, mb: 5 }}
        >
          {loading ? 'Đang cập nhật...' : 'Cập Nhật Thông Tin Chung'}
        </Button>
      </Box>

      {/* QUẢN LÝ BIẾN THỂ */}
      <Paper elevation={3} sx={{ p: 4, mt: 4, mb: 10, borderRadius: 3, border: '1px solid', borderColor: 'divider' }}>
        <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
          <Typography variant="h6" fontWeight="bold" color="primary">Quản Lý Biến Thể ({variants.length})</Typography>
          <Button startIcon={<Add />} variant="contained" color="primary" onClick={openAddVariant} sx={{ borderRadius: 2 }}>Thêm Biến Thể</Button>
        </Box>
        <Divider sx={{ mb: 3 }} />

        {variants.length === 0 ? (
          <Box sx={{ py: 6, textAlign: 'center', bgcolor: 'action.hover', borderRadius: 2 }}>
            <Typography color="text.secondary">Sản phẩm này hiện chưa có biến thể nào.</Typography>
          </Box>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
            {variants.map((v) => (
              <Paper
                key={v.id}
                elevation={0}
                sx={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  p: 2,
                  bgcolor: 'background.paper',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 2,
                  transition: '0.3s',
                  '&:hover': {
                    boxShadow: 2,
                    borderColor: 'primary.main'
                  }
                }}
              >
                <Box>
                  <Typography fontWeight="bold" variant="subtitle1">{v.name}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    Giá: <span style={{ color: '#d32f2f', fontWeight: 'bold' }}>{Number(v.price).toLocaleString()} VNĐ</span>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Số lượng trong kho: <strong>{v.quantity}</strong>
                  </Typography>
                </Box>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                  <IconButton color="primary" onClick={() => openEditVariant(v)} size="small" sx={{ bgcolor: 'primary.light', color: 'primary.main', '&:hover': { bgcolor: 'primary.main', color: 'white' } }}>
                    <Edit fontSize="small" />
                  </IconButton>
                  <IconButton color="error" onClick={() => handleDeleteVariant(v.id)} size="small" sx={{ bgcolor: 'error.light', color: 'error.main', '&:hover': { bgcolor: 'error.main', color: 'white' } }}>
                    <Delete fontSize="small" />
                  </IconButton>
                </Box>
              </Paper>
            ))}
          </Box>
        )}
      </Paper>

      {/* DIALOG THÊM/SỬA BIẾN THỂ */}
      <Dialog
        open={variantDialogOpen}
        onClose={() => setVariantDialogOpen(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 'bold' }}>
          {editingVariant ? 'Cập Nhật Biến Thể' : 'Thêm Biến Thể Mới'}
        </DialogTitle>
        <DialogContent dividers sx={{ borderBottom: 'none' }}>
          <TextField
            fullWidth label="Tên Biến Thể" margin="normal"
            placeholder="Ví dụ: Màu Xanh - Size XL"
            value={variantFormData.name}
            onChange={(e) => setVariantFormData({ ...variantFormData, name: e.target.value })}
            variant="outlined"
          />
          <TextField
            fullWidth label="Giá" margin="normal" type="number"
            value={variantFormData.price}
            onChange={(e) => setVariantFormData({ ...variantFormData, price: e.target.value })}
            InputProps={{ endAdornment: <InputAdornment position="end">VNĐ</InputAdornment> }}
          />
          <TextField
            fullWidth label="Số Lượng" margin="normal" type="number"
            value={variantFormData.quantity}
            onChange={(e) => setVariantFormData({ ...variantFormData, quantity: e.target.value })}
          />
        </DialogContent>
        <DialogActions sx={{ p: 3 }}>
          <Button onClick={() => setVariantDialogOpen(false)} sx={{ color: 'text.secondary' }}>Hủy Bỏ</Button>
          <Button
            variant="contained"
            onClick={handleVariantSubmit}
            disabled={variantLoading}
            startIcon={variantLoading ? <CircularProgress size={16} /> : (editingVariant ? <Update /> : <Add />)}
            sx={{ borderRadius: 2, px: 3 }}
          >
            {editingVariant ? 'Cập Nhật' : 'Thêm Mới'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}