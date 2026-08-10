import {
  Card,
  CardContent,
  CardMedia,
  Typography,
  Box,
  Chip,
  Button,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { AccessTime, Store, Inventory, ShoppingCart } from '@mui/icons-material';
import { toast } from 'sonner';
import requestApi from '../../apis/apis';

export default function ProductCard({ product }) {
  const navigate = useNavigate();

  // Hàm format giá tiền VNĐ
  const formatPrice = (price) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  // Hàm format thời gian đấu giá
  const formatAuctionTime = (time) => {
    if (!time) return '';
    const date = new Date(time);
    return date.toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const handleClick = () => {
    // SỬA: Dùng product.id thay vì product.linkDetail (vì mock data chưa có linkDetail)
    navigate(`/products/${product.id}`);
  };

  const handleAddToCart = async () => {
    try {
      // 1. Lấy chi tiết sản phẩm để lấy variant mặc định
      const result = await requestApi(`products/${product.id}`, 'GET');
      const productDetail = result?.data?.data;

      if (!productDetail || !productDetail.productVariants || productDetail.productVariants.length === 0) {
        toast.error('Sản phẩm này chưa có loại hàng để thêm vào giỏ.');
        return;
      }

      // Lấy variant đầu tiên còn hàng
      const availableVariant = productDetail.productVariants.find(v => v.quantity > 0)
        ?? productDetail.productVariants[0];

      const defaultVariantId = availableVariant.id;

      // 2. Thêm vào giỏ hàng
      await requestApi('items', 'POST', {
        productVariantId: defaultVariantId,
        quantity: 1,
      });

      window.dispatchEvent(new Event('cartUpdated'));
      toast.success('Thêm vào giỏ hàng thành công!');
    } catch (error) {
      console.error('Add to cart error:', error);
      // Backend trả về { status, code, data: { message } }
      const errorMessage =
        error?.response?.data?.data?.message ||
        error?.response?.data?.message ||
        error?.message ||
        'Không thể thêm vào giỏ hàng. Vui lòng thử lại.';
      toast.error(errorMessage);
    }
  };

  return (
    <Card
      sx={{
        height: '100%',
        width: '100%', // Đảm bảo chiếm hết chiều rộng Grid
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1, // Để Card giãn theo Grid row
        transition: 'transform 0.2s, box-shadow 0.2s',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: 6,
        },
        cursor: 'pointer',
      }}
      onClick={handleClick}
    >
      <CardMedia
        component="img"
        image={
          (() => {
            const rawImage = product.thumbnail || product.image;
            if (!rawImage) return 'https://via.placeholder.com/300?text=No+Image';

            // Tách danh sách ảnh (hỗ trợ cả dấu | mới và dấu , cũ)
            const firstImage = rawImage.split(/[|,;]/)[0];
            if (!firstImage) return 'https://via.placeholder.com/300?text=No+Image';

            return firstImage.startsWith('http') ? firstImage : `/${firstImage}`;
          })()
        }
        alt={product.name}
        onError={(e) => {
          if (!e.target.src.includes('via.placeholder.com')) {
            e.target.src = 'https://via.placeholder.com/300?text=No+Image';
          }
        }}
        sx={{
          aspectRatio: '1/1',
          width: '100%',
          objectFit: 'contain',
          objectPosition: 'center',
          backgroundColor: '#fff',
          display: 'block' // Tránh khoảng hở inline
        }}
      />
      <CardContent sx={{ p: '12px', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        {/* 1. KHUNG TIÊU ĐỀ: Cố định tuyệt đối 42px */}
        <Box sx={{ height: '42px', minHeight: '42px', overflow: 'hidden', mb: 1 }}>
          <Typography
            variant="body1"
            sx={{
              fontSize: '0.85rem',
              fontWeight: 500,
              lineHeight: 1.4,
              m: 0,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {product.name || ''}
          </Typography>
        </Box>

        {/* 2. KHUNG NHÃN (TAGS): Cố định tuyệt đối 24px */}
        <Box sx={{ height: '24px', minHeight: '24px', mb: 1, display: 'flex', alignItems: 'center' }}>
          {product.isAuction && (
            <Chip label="Đấu giá" color="error" size="small" sx={{ mr: 0.5, height: '18px', fontSize: '0.65rem' }} />
          )}
          {product.isPreOrder && (
            <Chip label="Đặt trước" color="warning" size="small" sx={{ mr: 0.5, height: '18px', fontSize: '0.65rem' }} />
          )}
        </Box>

        {/* 3. KHUNG GIÁ: Cố định tuyệt đối 28px */}
        <Box sx={{ height: '28px', minHeight: '28px', mb: 1.5, display: 'flex', alignItems: 'center' }}>
          <Typography variant="body1" color="primary" sx={{ fontWeight: 'bold', fontSize: '1.05rem', m: 0 }}>
            {product.displayPrice !== undefined && product.displayPrice !== null ? formatPrice(product.displayPrice) : ''}
          </Typography>
        </Box>

        {/* 4. KHUNG THÔNG TIN PHỤ: Cố định tuyệt đối 60px để chứa được 3 dòng */}
        <Box sx={{ height: '60px', minHeight: '60px', mb: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>
          {/* Thời gian đấu giá (Nếu đấu giá thì hiện dòng này đầu tiên) */}
          {product.isAuction && product.auctionTime && (
            <Box display="flex" alignItems="center" gap={0.5} sx={{ height: '18px' }}>
              <AccessTime sx={{ fontSize: '0.75rem', color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>KT: {formatAuctionTime(product.auctionTime)}</Typography>
            </Box>
          )}

          {/* Tên cửa hàng */}
          <Box display="flex" alignItems="center" gap={0.5} sx={{ height: '18px' }}>
            <Store sx={{ fontSize: '0.75rem', color: 'text.secondary' }} />
            <Typography variant="caption" noWrap sx={{ fontSize: '0.7rem' }}>{product.storeName || product.shopName || "Cửa hàng eBay"}</Typography>
          </Box>

          {/* Kho hàng */}
          {!product.isPreOrder && product.stockQuantity !== undefined && (
            <Box display="flex" alignItems="center" gap={0.5} sx={{ height: '18px' }}>
              <Inventory sx={{ fontSize: '0.75rem', color: 'text.secondary' }} />
              <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>Kho: {product.stockQuantity}</Typography>
            </Box>
          )}
        </Box>

        {/* 5. NÚT CHI TIẾT VÀ THÊM GIỎ HÀNG */}
        <Box sx={{ mt: 'auto', display: 'flex', gap: 1 }}>
          <Button
            variant="contained"
            fullWidth
            size="small"
            sx={{
              fontSize: '0.75rem',
              py: 0.6,
              borderRadius: '4px',
              textTransform: 'none'
            }}
            onClick={(e) => {
              e.stopPropagation();
              handleClick();
            }}
          >
            {product.isAuction ? 'Xem chi tiết' : 'Chi tiết'}
          </Button>

          {!product.isAuction && (
            <Button
              variant="outlined"
              color="primary"
              title="Thêm vào giỏ hàng"
              sx={{
                minWidth: '40px',
                p: 0,
                borderRadius: '4px',
              }}
              onClick={(e) => {
                e.stopPropagation();
                handleAddToCart();
              }}
            >
              <ShoppingCart fontSize="small" />
            </Button>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}