import { useState, useEffect } from 'react';
import {
  Box,
  Container,
  Paper,
  Typography,
  Grid,
  Card,
  CardMedia,
  CardContent,
  CardActions,
  Button,
  Chip,
  TextField,
  InputAdornment,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Divider,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  ImageList,
  ImageListItem,
} from '@mui/material';
import {
  Search as SearchIcon,
  Visibility as VisibilityIcon,
  Store as StoreIcon,
  Inventory as InventoryIcon,
  AttachMoney as MoneyIcon,
  Close as CloseIcon,
  Category as CategoryIcon,
  LocalOffer as LocalOfferIcon,
  Image as ImageIcon,
  Description as DescriptionIcon,
  Info as InfoIcon,
  CalendarToday as CalendarIcon,
} from '@mui/icons-material';

// Mock data
const mockProducts = [
  {
    id: '1',
    productName: 'Áo thun nam cotton basic form rộng unisex tay lỡ',
    category: 'Thời trang nam > Áo > Áo thun',
    brand: 'ZARA',
    description: 'Áo thun nam chất liệu cotton 100% cao cấp, form rộng thoải mái.\n\n✅ Đặc điểm:\n- Chất liệu cotton 100% thoáng mát, thấm hút mồ hôi tốt\n- Form rộng unisex phù hợp cả nam và nữ\n- Đường may tỉ mỉ, chắc chắn\n- Màu sắc không phai sau nhiều lần giặt\n\n📏 Hướng dẫn chọn size:\n- Size M: 50-60kg\n- Size L: 60-70kg\n- Size XL: 70-80kg',
    material: 'Cotton 100%',
    dimensions: 'Dài 70cm x Rộng 50cm',
    warranty: '30 ngày đổi trả',
    expiryDate: '',
    images: [
      'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500',
      'https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?w=500',
      'https://images.unsplash.com/photo-1576566588028-4147f3842f27?w=500',
      'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=500',
    ],
    videoUrl: 'https://youtube.com/example-video-1',
    variants: [
      { name: 'Trắng - M', price: '150000', stock: '100', sku: 'AO-TRANG-M' },
      { name: 'Trắng - L', price: '150000', stock: '80', sku: 'AO-TRANG-L' },
      { name: 'Trắng - XL', price: '150000', stock: '60', sku: 'AO-TRANG-XL' },
      { name: 'Đen - M', price: '150000', stock: '120', sku: 'AO-DEN-M' },
      { name: 'Đen - L', price: '150000', stock: '90', sku: 'AO-DEN-L' },
      { name: 'Đen - XL', price: '150000', stock: '70', sku: 'AO-DEN-XL' },
    ],
    legalDocs: [],
    createdAt: '2024-01-20T10:30:00',
  },
  {
    id: '2',
    productName: 'Giày thể thao nam sneaker running đế êm chống trơn',
    category: 'Giày dép nam > Giày thể thao',
    brand: 'Nike',
    description: 'Giày thể thao nam cao cấp, thiết kế hiện đại, phù hợp chạy bộ và tập gym.\n\n✨ Ưu điểm:\n- Đế cao su non chống trơn, êm ái\n- Chất liệu lưới thoáng khí\n- Thiết kế năng động, trẻ trung\n- Phù hợp nhiều hoạt động thể thao\n\n🎯 Cam kết:\n- Hàng chính hãng 100%\n- Bảo hành 12 tháng\n- Đổi size miễn phí trong 7 ngày',
    material: 'Da tổng hợp + Lưới cao cấp',
    dimensions: 'Size 39-44',
    warranty: '12 tháng',
    expiryDate: '',
    images: [
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500',
      'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=500',
      'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=500',
    ],
    videoUrl: '',
    variants: [
      { name: 'Đen - 39', price: '850000', stock: '30', sku: 'GIAY-DEN-39' },
      { name: 'Đen - 40', price: '850000', stock: '40', sku: 'GIAY-DEN-40' },
      { name: 'Đen - 41', price: '850000', stock: '50', sku: 'GIAY-DEN-41' },
      { name: 'Đen - 42', price: '850000', stock: '45', sku: 'GIAY-DEN-42' },
      { name: 'Trắng - 39', price: '850000', stock: '25', sku: 'GIAY-TRANG-39' },
      { name: 'Trắng - 40', price: '850000', stock: '35', sku: 'GIAY-TRANG-40' },
    ],
    legalDocs: [],
    createdAt: '2024-01-21T14:20:00',
  },
  {
    id: '3',
    productName: 'Kem chống nắng dưỡng da SPF50+ PA++++ chống UVA UVB',
    category: 'Làm đẹp > Chăm sóc da mặt > Kem chống nắng',
    brand: 'Anessa',
    description: 'Kem chống nắng bảo vệ da toàn diện, phù hợp mọi loại da.\n\n☀️ Công dụng:\n- Chống nắng SPF50+ PA++++\n- Chống UVA, UVB hiệu quả\n- Dưỡng ẩm, không gây nhờn rít\n- Không gây bít lỗ chân lông\n\n💧 Thành phần:\n- Hyaluronic Acid: Dưỡng ẩm\n- Vitamin E: Chống oxy hóa\n- Chiết xuất trà xanh: Làm dịu da',
    material: 'Kem dạng gel',
    dimensions: '60ml',
    warranty: '',
    expiryDate: '2025-12-31',
    images: [
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500',
      'https://images.unsplash.com/photo-1571875257727-256c39da42af?w=500',
      'https://images.unsplash.com/photo-1611080626919-7cf5a9dbab5b?w=500',
    ],
    videoUrl: 'https://youtube.com/example-video-3',
    variants: [
      { name: '60ml', price: '320000', stock: '200', sku: 'KCN-60ML' },
      { name: '90ml', price: '450000', stock: '150', sku: 'KCN-90ML' },
    ],
    legalDocs: ['Giấy chứng nhận an toàn mỹ phẩm'],
    createdAt: '2024-01-22T09:15:00',
  },
  {
    id: '4',
    productName: 'Tai nghe Bluetooth True Wireless chống ồn ANC pin 30h',
    category: 'Điện tử > Phụ kiện điện tử > Tai nghe',
    brand: 'Sony',
    description: 'Tai nghe Bluetooth cao cấp với công nghệ chống ồn chủ động ANC.\n\n🎧 Tính năng:\n- Bluetooth 5.3 kết nối ổn định\n- Chống ồn ANC chủ động\n- Pin 30 giờ (kèm hộp sạc)\n- Âm thanh Hi-Res Audio\n- Chống nước IPX5\n\n📦 Bộ sản phẩm gồm:\n- 2 tai nghe\n- Hộp sạc\n- Cáp sạc USB-C\n- 3 cặp nút tai (S, M, L)\n- Sách hướng dẫn',
    material: 'Nhựa ABS + Kim loại',
    dimensions: 'Tai nghe: 2.5 x 2 x 1.5 cm',
    warranty: '24 tháng',
    expiryDate: '',
    images: [
      'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=500',
      'https://images.unsplash.com/photo-1606220588913-b3aacb4d2f46?w=500',
      'https://images.unsplash.com/photo-1613040809024-b4ef7ba99bc3?w=500',
      'https://images.unsplash.com/photo-1572536147248-ac59a8abfa4b?w=500',
    ],
    videoUrl: '',
    variants: [
      { name: 'Đen', price: '1200000', stock: '80', sku: 'TN-DEN' },
      { name: 'Trắng', price: '1200000', stock: '60', sku: 'TN-TRANG' },
      { name: 'Xanh Navy', price: '1250000', stock: '40', sku: 'TN-XANH' },
    ],
    legalDocs: [],
    createdAt: '2024-01-23T16:45:00',
  },
  {
    id: '5',
    productName: 'Balo laptop 15.6 inch chống nước chống sốc USB charging',
    category: 'Phụ kiện thời trang > Ba lô',
    brand: 'Targus',
    description: 'Balo laptop cao cấp, thiết kế hiện đại, nhiều ngăn tiện lợi.\n\n💼 Đặc điểm:\n- Ngăn laptop 15.6 inch có đệm chống sốc\n- Chống nước 100%\n- Cổng USB charging tiện dụng\n- Đệm lưng thoáng khí\n- Quai đeo có đệm êm\n\n📐 Kích thước:\n- Cao: 45cm\n- Rộng: 32cm\n- Dày: 18cm\n- Dung tích: 25L',
    material: 'Vải Oxford 900D chống nước',
    dimensions: '45 x 32 x 18 cm',
    warranty: '12 tháng',
    expiryDate: '',
    images: [
      'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500',
      'https://images.unsplash.com/photo-1622260614153-03223fb72052?w=500',
      'https://images.unsplash.com/photo-1577733966973-d680bffd2e80?w=500',
    ],
    videoUrl: 'https://youtube.com/example-video-5',
    variants: [
      { name: 'Đen', price: '550000', stock: '100', sku: 'BALO-DEN' },
      { name: 'Xám', price: '550000', stock: '80', sku: 'BALO-XAM' },
      { name: 'Xanh Navy', price: '580000', stock: '60', sku: 'BALO-XANH' },
    ],
    legalDocs: [],
    createdAt: '2024-01-24T11:00:00',
  },
];

export function ProductList() {
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);

  useEffect(() => {
  const existing = localStorage.getItem('shopee_products');

  if (!existing) {
    localStorage.setItem('shopee_products', JSON.stringify(mockProducts));
    setProducts(mockProducts);
  } else {
    setProducts(JSON.parse(existing));
  }
}, []);

  const openDetail = (product) => {
    setSelectedProduct(product);
    setDetailDialogOpen(true);
  };

  const filteredProducts = products.filter((product) => {
    const matchesSearch =
      product.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.brand.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesSearch;
  });

  // Calculate statistics
  const totalProducts = products.length;
  const totalVariants = products.reduce(
    (sum, product) => sum + (product.variants?.length || 0),
    0
  );
  const totalStock = products.reduce((sum, product) => {
    return (
      sum +
      (product.variants?.reduce(
        (variantSum, variant) => variantSum + (parseInt(variant.stock) || 0),
        0
      ) || 0)
    );
  }, 0);

  return (
    <Box sx={{ bgcolor: '#f5f5f5', minHeight: '100vh', py: 4 }}>
      <Container maxWidth="lg">
        <Paper elevation={0} sx={{ p: 4 }}>
          {/* Header */}
          <Box sx={{ mb: 4 }}>
            <Typography variant="h4" fontWeight="600" gutterBottom>
              Danh sách sản phẩm Shopee
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Quản lý các sản phẩm đã đăng tải trên sàn thương mại điện tử
            </Typography>
          </Box>

          {/* Statistics */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} sm={4}>
              <Card sx={{ bgcolor: '#fff3e0', border: '1px solid #ffcc80' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <StoreIcon sx={{ fontSize: 40, color: '#ee4d2d' }} />
                    <Box>
                      <Typography variant="h4" fontWeight="600">
                        {totalProducts}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Tổng sản phẩm
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Card sx={{ bgcolor: '#e8f5e9', border: '1px solid #a5d6a7' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <InventoryIcon sx={{ fontSize: 40, color: '#26aa99' }} />
                    <Box>
                      <Typography variant="h4" fontWeight="600">
                        {totalVariants}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Phân loại hàng
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Card sx={{ bgcolor: '#e3f2fd', border: '1px solid #90caf9' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <MoneyIcon sx={{ fontSize: 40, color: '#1976d2' }} />
                    <Box>
                      <Typography variant="h4" fontWeight="600">
                        {totalStock}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Tổng kho hàng
                      </Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Search */}
          <Box sx={{ mb: 3 }}>
            <TextField
              fullWidth
              placeholder="Tìm kiếm sản phẩm theo tên, danh mục, thương hiệu..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Box>

          {/* Product Grid */}
          <Grid container spacing={3}>
            {filteredProducts.map((product) => (
              <Grid item xs={12} sm={6} md={4} key={product.id}>
                <Card
                  sx={{
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.2s, box-shadow 0.2s',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: 4,
                    },
                  }}
                >
                  <CardMedia
                    component="img"
                    height="200"
                    image={product.images[0]}
                    alt={product.productName}
                    sx={{ objectFit: 'cover' }}
                  />
                  <CardContent sx={{ flexGrow: 1 }}>
                    <Typography
                      variant="h6"
                      fontWeight="600"
                      gutterBottom
                      sx={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        minHeight: '3.5em',
                      }}
                    >
                      {product.productName}
                    </Typography>
                    <Box sx={{ mb: 2 }}>
                      <Chip
                        label={product.category.split(' > ').pop()}
                        size="small"
                        sx={{ mr: 1, mb: 1 }}
                      />
                      {product.brand && (
                        <Chip
                          label={product.brand}
                          size="small"
                          color="primary"
                          variant="outlined"
                          sx={{ mb: 1 }}
                        />
                      )}
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Hình ảnh:
                      </Typography>
                      <Typography variant="body2" fontWeight="600">
                        {product.images.length} ảnh
                      </Typography>
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      <Typography variant="body2" color="text.secondary">
                        Phân loại:
                      </Typography>
                      <Typography variant="body2" fontWeight="600">
                        {product.variants.length} loại
                      </Typography>
                    </Box>
                    <Typography variant="caption" color="text.secondary">
                      Ngày tạo:{' '}
                      {new Date(product.createdAt).toLocaleDateString('vi-VN')}
                    </Typography>
                  </CardContent>
                  <Divider />
                  <CardActions sx={{ p: 2 }}>
                    <Button
                      fullWidth
                      variant="contained"
                      startIcon={<VisibilityIcon />}
                      onClick={() => openDetail(product)}
                    >
                      Xem chi tiết
                    </Button>
                  </CardActions>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Paper>

        {/* Product Detail Dialog */}
        <Dialog
          open={detailDialogOpen}
          onClose={() => setDetailDialogOpen(false)}
          maxWidth="md"
          fullWidth
        >
          {selectedProduct && (
            <>
              <DialogTitle>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <Typography variant="h6" fontWeight="600">
                    Chi tiết sản phẩm
                  </Typography>
                  <IconButton onClick={() => setDetailDialogOpen(false)}>
                    <CloseIcon />
                  </IconButton>
                </Box>
              </DialogTitle>
              <DialogContent dividers>
                {/* Images Gallery */}
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <ImageIcon color="primary" />
                    <Typography variant="subtitle2" fontWeight="600">
                      Hình ảnh sản phẩm ({selectedProduct.images.length} ảnh)
                    </Typography>
                  </Box>
                  <ImageList
                    sx={{ width: '100%', maxHeight: 300 }}
                    cols={selectedProduct.images.length >= 4 ? 4 : selectedProduct.images.length}
                    rowHeight={150}
                    gap={8}
                  >
                    {selectedProduct.images.map((img, index) => (
                      <ImageListItem key={index}>
                        <img
                          src={img}
                          alt={`Ảnh ${index + 1}`}
                          loading="lazy"
                          style={{ objectFit: 'cover', height: '100%' }}
                        />
                      </ImageListItem>
                    ))}
                  </ImageList>
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* Basic Information */}
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <InfoIcon color="primary" />
                    <Typography variant="subtitle2" fontWeight="600">
                      Thông tin cơ bản
                    </Typography>
                  </Box>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <Typography variant="body2" color="text.secondary">
                        Tên sản phẩm:
                      </Typography>
                      <Typography variant="body1" fontWeight="600">
                        {selectedProduct.productName}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" color="text.secondary">
                        Danh mục:
                      </Typography>
                      <Chip
                        icon={<CategoryIcon />}
                        label={selectedProduct.category}
                        size="small"
                        sx={{ mt: 0.5 }}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="body2" color="text.secondary">
                        Thương hiệu:
                      </Typography>
                      <Chip
                        icon={<LocalOfferIcon />}
                        label={selectedProduct.brand}
                        color="primary"
                        size="small"
                        sx={{ mt: 0.5 }}
                      />
                    </Grid>
                  </Grid>
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* Description */}
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                    <DescriptionIcon color="primary" />
                    <Typography variant="subtitle2" fontWeight="600">
                      Mô tả sản phẩm
                    </Typography>
                  </Box>
                  <Paper
                    variant="outlined"
                    sx={{ p: 2, bgcolor: '#fafafa', borderRadius: 2 }}
                  >
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-line' }}>
                      {selectedProduct.description}
                    </Typography>
                  </Paper>
                </Box>

                <Divider sx={{ my: 3 }} />

                {/* Detailed Information */}
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle2" fontWeight="600" gutterBottom>
                    Thông tin chi tiết
                  </Typography>
                  <Grid container spacing={2}>
                    {selectedProduct.material && (
                      <Grid item xs={12} sm={6}>
                        <Card variant="outlined" sx={{ p: 2 }}>
                          <Typography variant="caption" color="text.secondary">
                            Chất liệu
                          </Typography>
                          <Typography variant="body2" fontWeight="600">
                            {selectedProduct.material}
                          </Typography>
                        </Card>
                      </Grid>
                    )}
                    {selectedProduct.dimensions && (
                      <Grid item xs={12} sm={6}>
                        <Card variant="outlined" sx={{ p: 2 }}>
                          <Typography variant="caption" color="text.secondary">
                            Kích thước/Trọng lượng
                          </Typography>
                          <Typography variant="body2" fontWeight="600">
                            {selectedProduct.dimensions}
                          </Typography>
                        </Card>
                      </Grid>
                    )}
                    {selectedProduct.warranty && (
                      <Grid item xs={12} sm={6}>
                        <Card variant="outlined" sx={{ p: 2 }}>
                          <Typography variant="caption" color="text.secondary">
                            Bảo hành
                          </Typography>
                          <Typography variant="body2" fontWeight="600">
                            {selectedProduct.warranty}
                          </Typography>
                        </Card>
                      </Grid>
                    )}
                    {selectedProduct.expiryDate && (
                      <Grid item xs={12} sm={6}>
                        <Card variant="outlined" sx={{ p: 2 }}>
                          <Typography variant="caption" color="text.secondary">
                            Hạn sử dụng
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <CalendarIcon fontSize="small" color="primary" />
                            <Typography variant="body2" fontWeight="600">
                              {new Date(selectedProduct.expiryDate).toLocaleDateString('vi-VN')}
                            </Typography>
                          </Box>
                        </Card>
                      </Grid>
                    )}
                    {selectedProduct.videoUrl && (
                      <Grid item xs={12}>
                        <Card variant="outlined" sx={{ p: 2 }}>
                          <Typography variant="caption" color="text.secondary">
                            Video sản phẩm
                          </Typography>
                          <Typography variant="body2" fontWeight="600">
                            {selectedProduct.videoUrl}
                          </Typography>
                        </Card>
                      </Grid>
                    )}
                  </Grid>
                </Box>

                {/* Product Variants */}
                {selectedProduct.variants.length > 0 && (
                  <>
                    <Divider sx={{ my: 3 }} />
                    <Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                        <InventoryIcon color="primary" />
                        <Typography variant="subtitle2" fontWeight="600">
                          Phân loại hàng ({selectedProduct.variants.length} loại)
                        </Typography>
                      </Box>
                      <TableContainer component={Paper} variant="outlined">
                        <Table size="small">
                          <TableHead>
                            <TableRow sx={{ bgcolor: '#f5f5f5' }}>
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
                                  Số lượng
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
                            {selectedProduct.variants.map((variant, index) => (
                              <TableRow
                                key={index}
                                sx={{
                                  '&:nth-of-type(odd)': { bgcolor: '#fafafa' },
                                  '&:hover': { bgcolor: '#f0f0f0' },
                                }}
                              >
                                <TableCell>{variant.name || '-'}</TableCell>
                                <TableCell align="right">
                                  <Chip
                                    label={`${parseInt(variant.price || 0).toLocaleString('vi-VN')} ₫`}
                                    size="small"
                                    color="primary"
                                  />
                                </TableCell>
                                <TableCell align="right">
                                  <Chip
                                    label={variant.stock || 0}
                                    size="small"
                                    color={parseInt(variant.stock) > 50 ? 'success' : 'warning'}
                                  />
                                </TableCell>
                                <TableCell align="right">{variant.sku || '-'}</TableCell>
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
                                {selectedProduct.variants.length}
                              </Typography>
                            </Card>
                          </Grid>
                          <Grid item xs={12} sm={4}>
                            <Card sx={{ bgcolor: '#e8f5e9', p: 2 }}>
                              <Typography variant="caption" color="text.secondary">
                                Tổng kho hàng
                              </Typography>
                              <Typography variant="h5" fontWeight="600" color="success.main">
                                {selectedProduct.variants.reduce(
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
                                  selectedProduct.variants.reduce(
                                    (sum, v) => sum + (parseInt(v.price) || 0),
                                    0
                                  ) / selectedProduct.variants.length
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
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setDetailDialogOpen(false)}>Đóng</Button>
              </DialogActions>
            </>
          )}
        </Dialog>
      </Container>
    </Box>
  );
}
