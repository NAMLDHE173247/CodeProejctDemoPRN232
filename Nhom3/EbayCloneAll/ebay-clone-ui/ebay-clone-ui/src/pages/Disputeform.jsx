import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Button, TextField, MenuItem,
  AppBar, Toolbar, IconButton, Container, Grid,
  ImageList, ImageListItem, ImageListItemBar, CircularProgress,
} from '@mui/material';
import { ArrowBack, CloudUpload, Close } from '@mui/icons-material';
import { toast } from 'sonner';
import requestApi from '../apis/apis';

export function DisputeForm() { // 🔴 Bỏ { order } ở đây
  const navigate = useNavigate();
  const { id } = useParams(); // 🟢 Lấy ID từ URL

  const [order, setOrder] = useState(null);
  const [loadingData, setLoadingData] = useState(true);

  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const [images, setImages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  // 🟢 TỰ ĐỘNG GỌI API LẤY THÔNG TIN ĐƠN HÀNG CẦN KHIẾU NẠI
  useEffect(() => {
    const fetchOrderData = async () => {
      try {
        const response = await requestApi(`orders/confirm-detail/${id}`, 'GET');
        setOrder(response.data.data);
      } catch (error) {
        toast.error("Không tìm thấy đơn hàng để khiếu nại");
      } finally {
        setLoadingData(false);
      }
    };
    if (id) fetchOrderData();
  }, [id]);

  const reasons = [
    'Damaged during shipping', 'Wrong item received', 'Item not as described',
    'Defective product', 'Missing parts or accessories', 'Changed my mind', 'Other',
  ];

  const handleImageUpload = (e) => {
    const files = e.target.files;
    if (files) {
      Array.from(files).forEach((file) => {
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`Ảnh ${file.name} vượt quá 5MB`);
          return;
        }
        const reader = new FileReader();
        reader.onloadend = () => {
          setImages((prev) => [...prev, reader.result]);
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const removeImage = (index) => {
    setImages(images.filter((_, i) => i !== index));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!reason) newErrors.reason = 'Vui lòng chọn lý do khiếu nại';
    if (!description.trim()) {
      newErrors.description = 'Mô tả không được để trống';
    } else if (description.trim().length < 10) {
      newErrors.description = 'Mô tả chi tiết phải ít nhất 10 ký tự';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    setIsSubmitting(true);

    try {
      const payload = {
        orderId: Number(order.orderId),
        reason: reason,
        description: description,
        evidenceImages: images,
      };

      const response = await requestApi('disputes/create', 'POST', payload);

      if (response.status === 200 || response.data?.status?.toUpperCase() === "SUCCESS") {
        toast.success('Gửi yêu cầu thành công!');
        navigate('/orders', { replace: true });
      }
    } catch (error) {
      console.error('API Error:', error);
      const msg = error.response?.data?.message || 'Không thể gửi yêu cầu.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingData || !order) return <Box sx={{ p: 10, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f8f9fa', pb: 4 }}>
      <AppBar position="sticky" color="inherit" elevation={1}>
        <Toolbar>
          <IconButton edge="start" onClick={() => navigate(-1)} sx={{ mr: 2 }}>
            <ArrowBack />
          </IconButton>
          <Typography variant="h6" sx={{ fontWeight: 600 }}>Hoàn tiền & Khiếu nại</Typography>
        </Toolbar>
      </AppBar>

      <Container maxWidth="sm" sx={{ pt: 3 }}>
        <Card sx={{ mb: 2, borderRadius: 3 }}>
          <CardContent>
            <Typography variant="subtitle2" color="text.secondary" gutterBottom>CHI TIẾT ĐƠN HÀNG</Typography>
            <Grid container spacing={1}>
              <Grid item xs={6}><Typography variant="body2">Mã đơn hàng:</Typography></Grid>
              <Grid item xs={6}><Typography variant="body2" fontWeight="bold" textAlign="right">{order?.orderId}</Typography></Grid>
              <Grid item xs={6}><Typography variant="body2">Số tiền hoàn trả:</Typography></Grid>
              <Grid item xs={6}>
                <Typography variant="body2" fontWeight="bold" color="error.main" textAlign="right">
                  ${order?.totalPayment?.toFixed(2)}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>

        <Box component="form" onSubmit={handleSubmit} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <TextField
                select fullWidth label="Lý do hoàn trả" value={reason}
                onChange={(e) => { setReason(e.target.value); setErrors({ ...errors, reason: undefined }); }}
                error={!!errors.reason} helperText={errors.reason} required
              >
                {reasons.map((r) => <MenuItem key={r} value={r}>{r}</MenuItem>)}
              </TextField>
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <TextField
                fullWidth multiline rows={4} label="Mô tả chi tiết lỗi"
                value={description}
                onChange={(e) => { if (e.target.value.length <= 500) setDescription(e.target.value); }}
                error={!!errors.description} helperText={errors.description || `${description.length}/500`}
                required
              />
            </CardContent>
          </Card>

          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Ảnh bằng chứng</Typography>
              <Button component="label" variant="outlined" fullWidth startIcon={<CloudUpload />} sx={{ py: 3, borderStyle: 'dashed' }}>
                Tải ảnh lên
                <input type="file" accept="image/*" multiple onChange={handleImageUpload} hidden />
              </Button>
              {images.length > 0 && (
                <ImageList cols={3} gap={8} sx={{ mt: 2 }}>
                  {images.map((img, index) => (
                    <ImageListItem key={index}>
                      <img src={img} alt="Evidence" style={{ height: 100, objectFit: 'cover', borderRadius: 8 }} />
                      <ImageListItemBar
                        actionIcon={
                          <IconButton onClick={() => removeImage(index)} sx={{ color: 'white', bgcolor: 'rgba(0,0,0,0.4)', m: 0.5, p: 0.5 }}>
                            <Close fontSize="small" />
                          </IconButton>
                        }
                      />
                    </ImageListItem>
                  ))}
                </ImageList>
              )}
            </CardContent>
          </Card>

          <Button
            type="submit" variant="contained" color="error" size="large" fullWidth
            disabled={isSubmitting} sx={{ py: 1.5, borderRadius: 3, fontWeight: 'bold' }}
          >
            {isSubmitting ? <CircularProgress size={24} color="inherit" /> : 'Gửi yêu cầu'}
          </Button>
        </Box>
      </Container>
    </Box>
  );
}