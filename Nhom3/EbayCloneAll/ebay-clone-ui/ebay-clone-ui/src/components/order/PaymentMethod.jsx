import { Box, Typography, Paper } from '@mui/material';
import PaymentIcon from '@mui/icons-material/Payment';
import LocalAtmOutlinedIcon from '@mui/icons-material/LocalAtmOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import AccountBalanceOutlinedIcon from '@mui/icons-material/AccountBalanceOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const paymentOptions = [
  {
    id: 'cod',
    label: 'Thanh toán khi nhận hàng',
    sublabel: 'COD - Trả tiền mặt khi nhận',
    icon: <LocalAtmOutlinedIcon />,
    color: '#16a34a',
    bgColor: '#f0fdf4',
    borderColor: '#86efac',
    badge: 'Phổ biến',
  },
  {
    id: 'ewallet',
    label: 'Ví điện tử',
    sublabel: 'Momo, ZaloPay, ShopeePay...',
    icon: <AccountBalanceWalletOutlinedIcon />,
    color: '#7c3aed',
    bgColor: '#faf5ff',
    borderColor: '#c4b5fd',
  },
  {
    id: 'bank',
    label: 'Chuyển khoản ngân hàng',
    sublabel: 'Internet Banking / ATM',
    icon: <AccountBalanceOutlinedIcon />,
    color: '#1976d2',
    bgColor: '#eff6ff',
    borderColor: '#93c5fd',
  },
];

export default function PaymentMethod({ paymentMethod, onPaymentMethodChange }) {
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
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          background: 'linear-gradient(90deg, #fafafa 0%, #fff 100%)',
          borderBottom: '2px solid #bbb',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}
      >
        <PaymentIcon sx={{ color: '#555', fontSize: '1.2rem' }} />
        <Typography sx={{ fontWeight: 600, color: '#333', fontSize: '1rem' }}>
          Phương Thức Thanh Toán
        </Typography>
      </Box>

      <Box sx={{ px: 2.5, py: 2, display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
        {paymentOptions.map((option) => {
          const isSelected = paymentMethod === option.id;
          return (
            <Box
              key={option.id}
              onClick={() => onPaymentMethodChange(option.id)}
              sx={{
                flex: '1 1 160px',
                p: 1.5,
                borderRadius: 2,
                border: isSelected ? `2px solid ${option.color}` : '2px solid #f0f0f0',
                bgcolor: isSelected ? option.bgColor : 'white',
                cursor: 'pointer',
                transition: 'all 0.2s',
                position: 'relative',
                '&:hover': {
                  border: `2px solid ${option.color}88`,
                  bgcolor: option.bgColor,
                  transform: 'translateY(-1px)',
                  boxShadow: `0 4px 12px ${option.color}20`,
                },
              }}
            >
              {isSelected && (
                <CheckCircleIcon
                  sx={{ position: 'absolute', top: 8, right: 8, color: option.color, fontSize: '1rem' }}
                />
              )}

              {option.badge && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: -1,
                    left: 12,
                    px: 0.8,
                    py: 0.1,
                    bgcolor: option.color,
                    color: 'white',
                    fontSize: '0.65rem',
                    fontWeight: 700,
                    borderRadius: '0 0 6px 6px',
                  }}
                >
                  {option.badge}
                </Box>
              )}

              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: 1.5,
                  bgcolor: isSelected ? 'white' : '#f5f5f5',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: option.color,
                  fontSize: '1.3rem',
                  mb: 1,
                  boxShadow: isSelected ? `0 2px 8px ${option.color}30` : 'none',
                  transition: 'all 0.2s',
                }}
              >
                {option.icon}
              </Box>

              <Typography
                sx={{
                  fontWeight: isSelected ? 700 : 500,
                  fontSize: '0.85rem',
                  color: isSelected ? option.color : '#333',
                  mb: 0.3,
                  lineHeight: 1.3,
                }}
              >
                {option.label}
              </Typography>
              <Typography variant="caption" sx={{ color: '#999', fontSize: '0.75rem' }}>
                {option.sublabel}
              </Typography>
            </Box>
          );
        })}
      </Box>

      {paymentMethod && (
        <Box
          sx={{
            mx: 2.5,
            mb: 1.5,
            p: 1,
            bgcolor: '#f9f9f9',
            borderRadius: 1,
            border: '1px solid #e8e8e8',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <CheckCircleIcon sx={{ color: '#16a34a', fontSize: '0.9rem' }} />
          <Typography variant="caption" sx={{ color: '#555' }}>
            Đã chọn:{' '}
            <strong>{paymentOptions.find((o) => o.id === paymentMethod)?.label}</strong>
          </Typography>
        </Box>
      )}
    </Paper>
  );
}
