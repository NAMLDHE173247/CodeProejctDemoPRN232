import {
  Box,
  Typography,
  Paper,
  Chip,
  Avatar,
} from '@mui/material';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import StarIcon from '@mui/icons-material/Star';

const formatPrice = (price) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price || 0);

export default function ProductList({ 
  storeName = "Shop", 
  items = [], 
  subtotal = 0, 
  shippingFee = 0, 
  discount = 0, 
  total = 0 
}) {

  const totalQuantity = items.reduce((s, p) => s + (p.quantity || 0), 0);

  return (
    <Paper
      elevation={0}
      sx={{
        mb: 1.5,
        overflow: 'hidden',
        border: '1px solid #f0f0f0',
        borderRadius: 2,
        boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
      }}
    >

      {/* Shop Header */}
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          background: 'linear-gradient(90deg, #fff5f3 0%, #fff 100%)',
          borderBottom: '1px solid #f5e8e6',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Avatar sx={{ width: 30, height: 30, bgcolor: '#ee4d2d', fontSize: '0.85rem', fontWeight: 700 }}>
            {storeName.charAt(0)}
          </Avatar>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <StorefrontOutlinedIcon sx={{ color: '#ee4d2d', fontSize: '1.1rem' }} />
            <Typography sx={{ fontWeight: 600, color: '#333', fontSize: '0.95rem' }}>
              {storeName}
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.3 }}>
            <StarIcon sx={{ color: '#f7a400', fontSize: '0.85rem' }} />
            <Typography sx={{ color: '#f7a400', fontSize: '0.8rem', fontWeight: 600 }}>
              4.9
            </Typography>
          </Box>
        </Box>

        <Chip
          label="Mall"
          size="small"
          sx={{
            bgcolor: '#ee4d2d',
            color: 'white',
            height: 20,
            fontSize: '0.7rem',
            fontWeight: 700,
            borderRadius: 0.8
          }}
        />
      </Box>

      {/* Column Headers */}
      <Box
        sx={{
          px: 2.5,
          py: 1,
          bgcolor: '#fafafa',
          borderBottom: '1px solid #f0f0f0',
          display: { xs: 'none', sm: 'flex' },
          alignItems: 'center',
        }}
      >
        <Typography sx={{ color: '#aaa', fontSize: '0.8rem', flex: 4 }}>Sản Phẩm</Typography>
        <Typography sx={{ color: '#aaa', fontSize: '0.8rem', flex: 1.5, textAlign: 'center' }}>Đơn Giá</Typography>
        <Typography sx={{ color: '#aaa', fontSize: '0.8rem', flex: 1, textAlign: 'center' }}>Số Lượng</Typography>
        <Typography sx={{ color: '#aaa', fontSize: '0.8rem', flex: 1.5, textAlign: 'right' }}>Thành Tiền</Typography>
      </Box>

      {/* Product Rows */}
      {items.length === 0 ? (
        <Box sx={{ py: 4, textAlign: 'center' }}>
          <Typography sx={{ color: '#888' }}>
            Giỏ hàng đang trống
          </Typography>
        </Box>
      ) : (
        items.map((item, idx) => (
          <Box key={item.productVariantId || idx}>
            <Box
              sx={{
                px: 2.5,
                py: 2,
                display: 'flex',
                alignItems: 'center',
                gap: 2,
                transition: 'background 0.15s',
                '&:hover': { bgcolor: '#fafafa' },
              }}
            >

              {/* Product Info */}
              <Box sx={{ flex: 4, display: 'flex', alignItems: 'center', gap: 1.5 }}>
                <Box
                  component="img"
                  src={item.image || "/no-image.png"}
                  alt={item.productName}
                  onError={(e) => { e.target.src = "/no-image.png"; }}
                  sx={{
                    width: 80,
                    height: 80,
                    objectFit: 'cover',
                    borderRadius: 1.5,
                    border: '1px solid #f0f0f0',
                    flexShrink: 0,
                  }}
                />

                <Box>
                  <Typography
                    sx={{
                      fontSize: '0.9rem',
                      mb: 0.5,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                      lineHeight: 1.4,
                    }}
                  >
                    {item.productName}
                  </Typography>

                  <Chip
                    label={`Phân loại: ${item.variantName}`}
                    size="small"
                    variant="outlined"
                    sx={{
                      height: 20,
                      fontSize: '0.72rem',
                      color: '#888',
                      borderColor: '#e0e0e0',
                      bgcolor: '#fafafa'
                    }}
                  />
                </Box>
              </Box>

              {/* Price */}
              <Box sx={{ flex: 1.5, textAlign: 'center' }}>
                <Typography sx={{ fontSize: '0.9rem', color: '#666' }}>
                  {formatPrice(item.unitPrice)}
                </Typography>
              </Box>

              {/* Quantity */}
              <Box sx={{ flex: 1, textAlign: 'center' }}>
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 32,
                    height: 32,
                    borderRadius: 1,
                    bgcolor: '#f5f5f5',
                    border: '1px solid #e8e8e8',
                  }}
                >
                  <Typography sx={{ fontSize: '0.9rem', fontWeight: 600 }}>
                    {item.quantity}
                  </Typography>
                </Box>
              </Box>

              {/* Subtotal */}
              <Box sx={{ flex: 1.5, textAlign: 'right' }}>
                <Typography sx={{ fontSize: '0.95rem', color: '#ee4d2d', fontWeight: 600 }}>
                  {formatPrice(item.subtotal)}
                </Typography>
              </Box>
            </Box>

            {idx < items.length - 1 && (
              <Box sx={{ mx: 2.5, borderBottom: '1px dashed #f0f0f0' }} />
            )}
          </Box>
        ))
      )}

      {/* Footer Total */}
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          bgcolor: '#fafafa',
          borderTop: '1px solid #f0f0f0',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          flexDirection: 'column',
          gap: 0.5,
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1, width: '100%' }}>
          <Typography variant="body2" sx={{ color: '#888' }}>
            Tổng số tiền ({totalQuantity} sản phẩm):
          </Typography>
          <Typography sx={{ fontWeight: 700, color: '#ee4d2d', fontSize: '1.05rem' }}>
            {formatPrice(total)}
          </Typography>
        </Box>
        {(shippingFee > 0 || discount > 0) && (
          <Typography variant="caption" sx={{ color: '#888' }}>
            (Phí ship: {formatPrice(shippingFee)}{discount > 0 ? `, Giảm giá: ${formatPrice(discount)}` : ''})
          </Typography>
        )}
      </Box>

    </Paper>
  );
}