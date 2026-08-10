import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
} from '@mui/material';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import RocketLaunchOutlinedIcon from '@mui/icons-material/RocketLaunchOutlined';
import DirectionsBikeOutlinedIcon from '@mui/icons-material/DirectionsBikeOutlined';
import SavingsOutlinedIcon from '@mui/icons-material/SavingsOutlined';
import SpeedOutlinedIcon from '@mui/icons-material/SpeedOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const shippingOptions = [
  { id: 'standard', name: 'Tiêu Chuẩn', estimatedTime: 'Nhận hàng: 25 - 28 Tháng 1', fee: 20000, description: 'Giao hàng tiêu chuẩn, tiết kiệm chi phí' },
  { id: 'fast', name: 'Nhanh', estimatedTime: 'Nhận hàng: 20 - 22 Tháng 1', fee: 30000, description: 'Giao hàng nhanh trong 3-5 ngày', badge: 'Phổ biến' },
  { id: 'express', name: 'Hỏa Tốc', estimatedTime: 'Nhận hàng: 18 - 19 Tháng 1', fee: 50000, description: 'Giao hàng trong 1-2 ngày', badge: 'Nhanh nhất' },
  { id: 'economy', name: 'Tiết Kiệm', estimatedTime: 'Nhận hàng: 28 - 31 Tháng 1', fee: 15000, description: 'Giao hàng tiết kiệm, thời gian chậm hơn' },
];

const iconMap = {
  standard: { icon: <DirectionsBikeOutlinedIcon />, color: '#1976d2', bgColor: '#e3f2fd' },
  fast:     { icon: <SpeedOutlinedIcon />,          color: '#7c3aed', bgColor: '#ede9fe' },
  express:  { icon: <RocketLaunchOutlinedIcon />,   color: '#ee4d2d', bgColor: '#fff0ee' },
  economy:  { icon: <SavingsOutlinedIcon />,         color: '#16a34a', bgColor: '#f0fdf4' },
};

const formatPrice = (price) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

export default function ShippingMethod({ selectedShippingMethod, onMethodChange }) {
  const [openDialog, setOpenDialog] = useState(false);
  const [tempSelected, setTempSelected] = useState(selectedShippingMethod || '');

  const handleOpenDialog = () => {
    setTempSelected(selectedShippingMethod || '');
    setOpenDialog(true);
  };
  const handleCloseDialog = () => setOpenDialog(false);
  const handleApply = () => {
    onMethodChange(tempSelected);
    handleCloseDialog();
  };

  const selectedDetail = shippingOptions.find((opt) => opt.id === selectedShippingMethod);

  return (
    <>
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
            background: 'linear-gradient(90deg, #f0f5ff 0%, #fff 100%)',
            borderBottom: '2px solid #1976d2',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LocalShippingIcon sx={{ color: '#1976d2', fontSize: '1.2rem' }} />
            <Typography sx={{ fontWeight: 600, color: '#1976d2', fontSize: '1rem' }}>
              Phương Thức Vận Chuyển
            </Typography>
          </Box>
          <Button
            startIcon={<EditOutlinedIcon sx={{ fontSize: '0.9rem !important' }} />}
            size="small"
            onClick={handleOpenDialog}
            sx={{
              color: '#1677ff',
              textTransform: 'none',
              fontSize: '0.85rem',
              fontWeight: 500,
              px: 1.5,
              borderRadius: 1.5,
              '&:hover': { bgcolor: '#e6f4ff' },
            }}
          >
            Thay Đổi
          </Button>
        </Box>

        <Box sx={{ px: 2.5, py: 1.5 }}>
          {selectedDetail ? (() => {
            const meta = iconMap[selectedDetail.id];
            return (
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.5,
                  p: 1.2,
                  bgcolor: meta.bgColor,
                  borderRadius: 1.5,
                  border: `1px solid ${meta.color}22`,
                }}
              >
                <Box
                  sx={{
                    width: 36, height: 36, borderRadius: '50%',
                    bgcolor: 'white', display: 'flex', alignItems: 'center',
                    justifyContent: 'center', color: meta.color,
                    boxShadow: '0 1px 4px rgba(0,0,0,0.08)', flexShrink: 0,
                  }}
                >
                  {meta.icon}
                </Box>
                <Box sx={{ flex: 1 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.2 }}>
                    <Typography sx={{ fontWeight: 700, fontSize: '0.9rem', color: meta.color }}>
                      {selectedDetail.name}
                    </Typography>
                    {selectedDetail.badge && (
                      <Chip label={selectedDetail.badge} size="small" sx={{ height: 18, fontSize: '0.68rem', bgcolor: meta.color, color: 'white', fontWeight: 700 }} />
                    )}
                  </Box>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <AccessTimeOutlinedIcon sx={{ fontSize: '0.75rem', color: '#888' }} />
                    <Typography variant="caption" sx={{ color: '#888' }}>
                      {selectedDetail.estimatedTime}
                    </Typography>
                  </Box>
                </Box>
                <Typography sx={{ fontWeight: 700, color: '#ee4d2d', fontSize: '0.9rem' }}>
                  {formatPrice(selectedDetail.fee)}
                </Typography>
              </Box>
            );
          })() : (
            <Typography variant="body2" sx={{ color: '#bbb' }}>
              Chưa chọn phương thức vận chuyển
            </Typography>
          )}
        </Box>
      </Paper>

      <Dialog
        open={openDialog}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 2, overflow: 'hidden' } }}
      >
        <DialogTitle
          sx={{
            background: 'linear-gradient(90deg, #f0f5ff 0%, #fff 100%)',
            borderBottom: '2px solid #1976d2',
            py: 1.5,
            fontSize: '1rem',
            fontWeight: 600,
            color: '#1976d2',
          }}
        >
          🚚 Chọn Phương Thức Vận Chuyển
        </DialogTitle>

        <DialogContent dividers sx={{ p: 2.5 }}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
            {shippingOptions.map((option) => {
              const meta = iconMap[option.id];
              const isSelected = tempSelected === option.id;
              return (
                <Box
                  key={option.id}
                  onClick={() => setTempSelected(option.id)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    p: 1.5,
                    borderRadius: 1.5,
                    border: isSelected ? `2px solid ${meta.color}` : '2px solid #f0f0f0',
                    bgcolor: isSelected ? meta.bgColor : 'white',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    position: 'relative',
                    '&:hover': { border: `2px solid ${meta.color}88`, bgcolor: meta.bgColor },
                  }}
                >
                  <Box
                    sx={{
                      width: 40, height: 40, borderRadius: '50%',
                      bgcolor: isSelected ? 'white' : '#f5f5f5',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: meta.color,
                      boxShadow: isSelected ? '0 2px 6px rgba(0,0,0,0.1)' : 'none',
                      flexShrink: 0,
                      transition: 'all 0.2s',
                    }}
                  >
                    {meta.icon}
                  </Box>

                  <Box sx={{ flex: 1 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.2 }}>
                      <Typography sx={{ fontWeight: 700, color: meta.color, fontSize: '0.9rem' }}>
                        {option.name}
                      </Typography>
                      {option.badge && (
                        <Chip
                          label={option.badge}
                          size="small"
                          sx={{ height: 18, fontSize: '0.68rem', bgcolor: meta.color, color: 'white', fontWeight: 700 }}
                        />
                      )}
                    </Box>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      <AccessTimeOutlinedIcon sx={{ fontSize: '0.75rem', color: '#888' }} />
                      <Typography variant="caption" sx={{ color: '#888', fontSize: '0.78rem' }}>
                        {option.estimatedTime}
                      </Typography>
                    </Box>
                    {option.description && (
                      <Typography variant="caption" sx={{ color: '#aaa', fontSize: '0.75rem' }}>
                        {option.description}
                      </Typography>
                    )}
                  </Box>

                  <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0.5, flexShrink: 0 }}>
                    <Typography sx={{ fontWeight: 700, color: '#ee4d2d', fontSize: '0.9rem' }}>
                      {formatPrice(option.fee)}
                    </Typography>
                    {isSelected && (
                      <CheckCircleIcon sx={{ color: meta.color, fontSize: '1.1rem' }} />
                    )}
                  </Box>
                </Box>
              );
            })}
          </Box>
        </DialogContent>

        <DialogActions sx={{ p: 2, gap: 1 }}>
          <Button
            onClick={handleCloseDialog}
            sx={{ textTransform: 'none', color: '#666', borderRadius: 1.5, px: 3, border: '1px solid #e0e0e0' }}
          >
            Hủy
          </Button>
          <Button
            variant="contained"
            onClick={handleApply}
            disabled={!tempSelected}
            sx={{
              background: 'linear-gradient(135deg, #1976d2 0%, #42a5f5 100%)',
              textTransform: 'none',
              borderRadius: 1.5,
              px: 3,
              boxShadow: '0 2px 8px rgba(25,118,210,0.3)',
              '&:hover': { background: 'linear-gradient(135deg, #1565c0 0%, #1976d2 100%)' },
              '&.Mui-disabled': { background: '#e0e0e0' },
            }}
          >
            Xác Nhận
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
