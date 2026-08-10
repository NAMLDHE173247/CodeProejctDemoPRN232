import { Box, Typography, Button, Paper, Divider } from '@mui/material';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import LocalOfferOutlinedIcon from '@mui/icons-material/LocalOfferOutlined';
import LocalShippingOutlinedIcon from '@mui/icons-material/LocalShippingOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';

const formatPrice = (price) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

function SummaryRow({ icon, label, value, valueColor, bold }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', py: 0.8 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
        {icon && (
          <Box sx={{ color: '#aaa', display: 'flex', alignItems: 'center', fontSize: '1rem' }}>
            {icon}
          </Box>
        )}
        <Typography variant="body2" sx={{ color: '#666' }}>
          {label}
        </Typography>
      </Box>
      <Typography variant="body2" sx={{ color: valueColor || '#333', fontWeight: bold ? 700 : 400 }}>
        {value}
      </Typography>
    </Box>
  );
}

export default function OrderSummary({ totalProductPrice, shippingFee, voucherDiscount, finalTotal, onOrder }) {
  return (
    <Paper
      elevation={0}
      sx={{
        overflow: 'hidden',
        border: '1px solid #f0f0f0',
        borderRadius: 2,
        boxShadow: '0 1px 6px rgba(0,0,0,0.06)',
      }}
    >
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          background: 'linear-gradient(135deg, #fff5f3 0%, #fff 100%)',
          borderBottom: '1px solid #f5e8e6',
        }}
      >
        <Typography sx={{ fontWeight: 600, color: '#333', fontSize: '1rem' }}>
          Chi Tiết Đơn Hàng
        </Typography>
      </Box>

      <Box sx={{ px: 2.5, py: 1.5 }}>
        <SummaryRow
          icon={<ShoppingBagOutlinedIcon fontSize="small" />}
          label="Tổng tiền hàng"
          value={formatPrice(totalProductPrice)}
        />
        <SummaryRow
          icon={<LocalShippingOutlinedIcon fontSize="small" />}
          label="Phí vận chuyển"
          value={formatPrice(shippingFee)}
        />
        {voucherDiscount > 0 && (
          <SummaryRow
            icon={<LocalOfferOutlinedIcon fontSize="small" />}
            label="Voucher giảm giá"
            value={`-${formatPrice(voucherDiscount)}`}
            valueColor="#16a34a"
          />
        )}
      </Box>

      <Divider />

      <Box
        sx={{
          px: 2.5,
          py: 2,
          background: 'linear-gradient(135deg, #fff9f8 0%, #fff 100%)',
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box>
            <Typography sx={{ fontWeight: 600, color: '#333', fontSize: '1rem', mb: 0.2 }}>
              Tổng Thanh Toán
            </Typography>
            <Typography variant="caption" sx={{ color: '#aaa' }}>
              (Đã bao gồm VAT nếu có)
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography sx={{ fontSize: '1.8rem', fontWeight: 800, color: '#ee4d2d', lineHeight: 1 }}>
              {formatPrice(finalTotal)}
            </Typography>
            {voucherDiscount > 0 && (
              <Typography variant="caption" sx={{ color: '#16a34a', fontWeight: 600 }}>
                Tiết kiệm {formatPrice(voucherDiscount)}
              </Typography>
            )}
          </Box>
        </Box>

        <Box
          sx={{
            display: 'flex',
            gap: 2,
            mb: 2,
            p: 1.2,
            bgcolor: '#f9f9f9',
            borderRadius: 1.5,
            border: '1px solid #f0f0f0',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ShieldOutlinedIcon sx={{ color: '#16a34a', fontSize: '1rem' }} />
            <Typography variant="caption" sx={{ color: '#555', fontSize: '0.75rem' }}>
              Thanh toán bảo mật
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <VerifiedOutlinedIcon sx={{ color: '#1976d2', fontSize: '1rem' }} />
            <Typography variant="caption" sx={{ color: '#555', fontSize: '0.75rem' }}>
              Được bảo vệ bởi Shopee
            </Typography>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 2 }}>
          <Box>
            <Typography variant="caption" sx={{ color: '#aaa', display: 'block', fontSize: '0.72rem' }}>
              Nhấn "Đặt hàng" đồng nghĩa với việc bạn đồng ý tuân theo
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: '#1677ff', cursor: 'pointer', fontSize: '0.72rem', '&:hover': { textDecoration: 'underline' } }}
            >
              Điều khoản Shopee
            </Typography>
          </Box>

          <Button
            variant="contained"
            size="large"
            onClick={onOrder}
            sx={{
              background: 'linear-gradient(135deg, #ee4d2d 0%, #ff7337 100%)',
              textTransform: 'none',
              fontSize: '1rem',
              fontWeight: 700,
              px: 5,
              py: 1.3,
              borderRadius: 2,
              boxShadow: '0 4px 15px rgba(238,77,45,0.4)',
              flexShrink: 0,
              '&:hover': {
                background: 'linear-gradient(135deg, #d73211 0%, #ee4d2d 100%)',
                boxShadow: '0 6px 20px rgba(238,77,45,0.5)',
                transform: 'translateY(-1px)',
              },
              transition: 'all 0.2s ease',
            }}
          >
            🛒 Đặt Hàng
          </Button>
        </Box>
      </Box>
    </Paper>
  );
}
