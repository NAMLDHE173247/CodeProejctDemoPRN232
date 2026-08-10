import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { mockProducts } from '../../data/product/mockProducts';
import {
  Box,
  Container,
  Paper,
  Typography,
  Grid,
  Chip,
  Divider,
  Card,
  CardMedia,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Alert,
  Button,
  ImageList,
  ImageListItem,
} from '@mui/material';
import {
  CheckCircle as CheckCircleIcon,
  Info as InfoIcon,
  LocalOffer as LocalOfferIcon,
  Category as CategoryIcon,
  Image as ImageIcon,
  Inventory as InventoryIcon,
  Description as DescriptionIcon,
  CalendarToday as CalendarIcon,
  Edit as EditIcon,
} from '@mui/icons-material';

export function ProductDisplay() {
  const [products, setProducts] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = () => {
    const savedProducts = localStorage.getItem('shopee_products');

    if (savedProducts) {
      setProducts(JSON.parse(savedProducts));
    } else {
      localStorage.setItem('shopee_products', JSON.stringify(mockProducts));
      setProducts(mockProducts);
    }
  };

  if (products.length === 0) {
    return (
      <Container maxWidth="lg" sx={{ py: 6 }}>
        <Alert severity="info" sx={{ textAlign: 'center', py: 4 }}>
          <InfoIcon sx={{ fontSize: 60, mb: 2 }} />
          <Typography variant="h5" gutterBottom>
            Chưa có sản phẩm nào
          </Typography>
          <Typography variant="body1">
            Hãy đăng tải sản phẩm đầu tiên của bạn để xem thông tin hiển thị ở đây
          </Typography>
        </Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth={false} sx={{ py: 4, px: 4 }}>
      <Grid container spacing={3}>
        {products.map((product, index) => (
          <Grid item xs={12} sm={6} md={4} key={product.id}>
            <Paper
              elevation={3}
              sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <Box
                sx={{
                  bgcolor: '#ee4d2d',
                  color: 'white',
                  p: 3,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Box>
                  <Typography variant="h5" fontWeight="600" gutterBottom>
                    {product.productName}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <CheckCircleIcon fontSize="small" />
                    <Typography variant="body2">
                      Đăng tải thành công lúc{' '}
                      {new Date(product.createdAt).toLocaleString('vi-VN')}
                    </Typography>
                  </Box>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<EditIcon />}
                    onClick={() => navigate(`/products/edit/${product.id}`)}
                    sx={{
                      bgcolor: 'white',
                      color: '#ee4d2d',
                      '&:hover': {
                        bgcolor: '#f5f5f5',
                      },
                      fontWeight: 'bold',
                      borderRadius: '8px',
                      px: 2,
                    }}
                  >
                    Chỉnh sửa
                  </Button>
                  <Chip
                    label={`#${index + 1}`}
                    sx={{
                      bgcolor: 'rgba(255, 255, 255, 0.2)',
                      color: 'white',
                      fontSize: '1.2rem',
                      fontWeight: 600,
                      height: 40,
                      borderRadius: '20px',
                    }}
                  />
                </Box>
              </Box>

              <Box sx={{ p: 4 }}>
                {/* Basic Information Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <InfoIcon color="primary" />
                    <Typography variant="h6" fontWeight="600">
                      Thông tin cơ bản
                    </Typography>
                  </Box>
                  <Grid container spacing={3}>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Tên sản phẩm
                        </Typography>
                        <Typography variant="body1" fontWeight="600">
                          {product.productName}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Box sx={{ mb: 2 }}>
                        <Typography variant="body2" color="text.secondary" gutterBottom>
                          Danh mục
                        </Typography>
                        <Chip
                          icon={<CategoryIcon />}
                          label={product.category || 'Chưa có'}
                          color="primary"
                          variant="outlined"
                        />
                      </Box>
                    </Grid>
                    {product.brand && (
                      <Grid item xs={12} md={6}>
                        <Box sx={{ mb: 2 }}>
                          <Typography variant="body2" color="text.secondary" gutterBottom>
                            Thương hiệu
                          </Typography>
                          <Chip
                            icon={<LocalOfferIcon />}
                            label={product.brand}
                            color="secondary"
                            variant="outlined"
                          />
                        </Box>
                      </Grid>
                    )}
                  </Grid>
                </Box>

                <Divider sx={{ my: 4 }} />

                {/* Images Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <ImageIcon color="primary" />
                    <Typography variant="h6" fontWeight="600">
                      Hình ảnh sản phẩm ({product.images.length} ảnh)
                    </Typography>
                  </Box>
                  <ImageList
                    sx={{ width: '100%', maxHeight: 450 }}
                    cols={product.images.length >= 4 ? 4 : product.images.length}
                    rowHeight={200}
                    gap={16}
                  >
                    {product.images.map((img, idx) => (
                      <ImageListItem key={idx}>
                        <Card elevation={2}>
                          <CardMedia
                            component="img"
                            height="200"
                            image={img}
                            alt={`Ảnh ${idx + 1}`}
                            sx={{ objectFit: 'cover' }}
                          />
                        </Card>
                      </ImageListItem>
                    ))}
                  </ImageList>
                </Box>

                {product.videoUrl && (
                  <>
                    <Divider sx={{ my: 4 }} />
                    <Box sx={{ mb: 4 }}>
                      <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                        Video sản phẩm
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          bgcolor: '#f5f5f5',
                          p: 2,
                          borderRadius: 1,
                          wordBreak: 'break-all',
                        }}
                      >
                        {product.videoUrl}
                      </Typography>
                    </Box>
                  </>
                )}

                <Divider sx={{ my: 4 }} />

                {/* Description Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <DescriptionIcon color="primary" />
                    <Typography variant="h6" fontWeight="600">
                      Mô tả sản phẩm
                    </Typography>
                  </Box>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 3,
                      bgcolor: '#fafafa',
                      borderRadius: 2,
                    }}
                  >
                    <Typography
                      variant="body1"
                      sx={{
                        whiteSpace: 'pre-line',
                        lineHeight: 1.8,
                      }}
                    >
                      {product.description || 'Chưa có mô tả'}
                    </Typography>
                  </Paper>
                </Box>

                <Divider sx={{ my: 4 }} />

                {/* Detailed Information Section */}
                <Box sx={{ mb: 4 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <InfoIcon color="primary" />
                    <Typography variant="h6" fontWeight="600">
                      Thông tin chi tiết
                    </Typography>
                  </Box>
                  <Grid container spacing={3}>
                    {product.material && (
                      <Grid item xs={12} md={6}>
                        <Card variant="outlined" sx={{ p: 2, height: '100%' }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            gutterBottom
                            display="block"
                          >
                            Chất liệu
                          </Typography>
                          <Typography variant="body1" fontWeight="600">
                            {product.material}
                          </Typography>
                        </Card>
                      </Grid>
                    )}
                    {product.dimensions && (
                      <Grid item xs={12} md={6}>
                        <Card variant="outlined" sx={{ p: 2, height: '100%' }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            gutterBottom
                            display="block"
                          >
                            Kích thước / Trọng lượng
                          </Typography>
                          <Typography variant="body1" fontWeight="600">
                            {product.dimensions}
                          </Typography>
                        </Card>
                      </Grid>
                    )}
                    {product.warranty && (
                      <Grid item xs={12} md={6}>
                        <Card variant="outlined" sx={{ p: 2, height: '100%' }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            gutterBottom
                            display="block"
                          >
                            Bảo hành
                          </Typography>
                          <Typography variant="body1" fontWeight="600">
                            {product.warranty}
                          </Typography>
                        </Card>
                      </Grid>
                    )}
                    {product.expiryDate && (
                      <Grid item xs={12} md={6}>
                        <Card variant="outlined" sx={{ p: 2, height: '100%' }}>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            gutterBottom
                            display="block"
                          >
                            Hạn sử dụng
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <CalendarIcon fontSize="small" color="primary" />
                            <Typography variant="body1" fontWeight="600">
                              {new Date(product.expiryDate).toLocaleDateString('vi-VN')}
                            </Typography>
                          </Box>
                        </Card>
                      </Grid>
                    )}
                  </Grid>
                </Box>

                {/* Product Variants Section */}
                {product.variants && product.variants.length > 0 && (
                  <>
                    <Divider sx={{ my: 4 }} />
                    <Box sx={{ mb: 4 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <InventoryIcon color="primary" />
                        <Typography variant="h6" fontWeight="600">
                          Phân loại hàng ({product.variants.length} loại)
                        </Typography>
                      </Box>
                      <TableContainer component={Paper} variant="outlined">
                        <Table>
                          <TableHead>
                            <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                              <TableCell>
                                <Typography variant="subtitle2" fontWeight="600">
                                  STT
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="subtitle2" fontWeight="600">
                                  Tên phân loại
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="subtitle2" fontWeight="600">
                                  Giá (₫)
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="subtitle2" fontWeight="600">
                                  Số lượng kho
                                </Typography>
                              </TableCell>
                              <TableCell align="right">
                                <Typography variant="subtitle2" fontWeight="600">
                                  SKU
                                </Typography>
                              </TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {product.variants.map((variant, idx) => (
                              <TableRow
                                key={idx}
                                sx={{
                                  '&:nth-of-type(odd)': { bgcolor: '#fafafa' },
                                  '&:hover': { bgcolor: '#f0f0f0' },
                                }}
                              >
                                <TableCell>{idx + 1}</TableCell>
                                <TableCell>
                                  <Typography variant="body2" fontWeight="600">
                                    {variant.name || '-'}
                                  </Typography>
                                </TableCell>
                                <TableCell align="right">
                                  <Chip
                                    label={`${parseInt(variant.price || 0).toLocaleString('vi-VN')} ₫`}
                                    size="small"
                                    color="primary"
                                    sx={{ fontWeight: 600 }}
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  <Chip
                                    label={variant.stock || 0}
                                    size="small"
                                    color={variant.stock > 0 ? 'success' : 'error'}
                                    sx={{ fontWeight: 600, minWidth: 60 }}
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  <Typography variant="body2" color="text.secondary">
                                    {variant.sku || '-'}
                                  </Typography>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </TableContainer>

                      {/* Summary */}
                      <Box sx={{ mt: 2 }}>
                        <Grid container spacing={2}>
                          <Grid item xs={12} sm={4}>
                            <Card sx={{ bgcolor: '#fff3e0', p: 2 }}>
                              <Typography variant="caption" color="text.secondary">
                                Tổng số phân loại
                              </Typography>
                              <Typography variant="h5" fontWeight="600" color="primary">
                                {product.variants.length}
                              </Typography>
                            </Card>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <Card sx={{ bgcolor: '#e8f5e9', p: 2 }}>
                              <Typography variant="caption" color="text.secondary">
                                Tổng kho hàng
                              </Typography>
                              <Typography variant="h5" fontWeight="600" color="success.main">
                                {product.variants.reduce(
                                  (sum, v) => sum + (parseInt(v.stock) || 0),
                                  0
                                )}
                              </Typography>
                            </Card>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <Card sx={{ bgcolor: '#e3f2fd', p: 2 }}>
                              <Typography variant="caption" color="text.secondary">
                                Giá trung bình
                              </Typography>
                              <Typography variant="h5" fontWeight="600" color="info.main">
                                {(
                                  product.variants.reduce(
                                    (sum, v) => sum + (parseInt(v.price) || 0),
                                    0
                                  ) / product.variants.length
                                ).toLocaleString('vi-VN')}{' '}
                                ₫
                              </Typography>
                            </Card>
                          </Grid>
                        </Grid>
                      </Box>
                    </Box>
                  </>
                )}

                {/* Footer */}
                <Box sx={{ mt: 4, pt: 3, borderTop: 1, borderColor: 'divider' }}>
                  <Alert severity="success" icon={<CheckCircleIcon />}>
                    <Typography variant="subtitle2" fontWeight="600">
                      Sản phẩm đã được lưu thành công!
                    </Typography>
                    <Typography variant="body2">
                      ID sản phẩm: {product.id} • Ngày tạo:{' '}
                      {new Date(product.createdAt).toLocaleString('vi-VN')}
                    </Typography>
                  </Alert>
                </Box>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

    </Container>
  );
}
