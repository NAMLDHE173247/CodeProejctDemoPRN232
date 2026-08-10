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
  TextField,
  Chip,
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import AddIcon from '@mui/icons-material/Add';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

export default function ShippingAddress({ addresses, selectedAddressId, onAddressChange, onAddAddress }) {
  const [openDialog, setOpenDialog] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [tempSelected, setTempSelected] = useState(selectedAddressId);
  const [newAddress, setNewAddress] = useState({ name: '', phone: '', address: '' });

  const selectedAddress = addresses.find((addr) => addr.id === selectedAddressId);

  const handleOpenDialog = () => {
    setTempSelected(selectedAddressId);
    setIsAddingNew(false);
    setOpenDialog(true);
  };
  const handleCloseDialog = () => {
    setOpenDialog(false);
    setIsAddingNew(false);
    setNewAddress({ name: '', phone: '', address: '' });
  };
  const handleApply = () => {
    onAddressChange(tempSelected);
    handleCloseDialog();
  };
  const handleAddNewAddress = () => {
    if (newAddress.name && newAddress.phone && newAddress.address) {
      onAddAddress(newAddress);
      handleCloseDialog();
    }
  };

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
            background: 'linear-gradient(90deg, #fff5f3 0%, #fff 100%)',
            borderBottom: '2px solid #ee4d2d',
            display: 'flex',
            alignItems: 'center',
            gap: 1,
          }}
        >
          <LocationOnIcon sx={{ color: '#ee4d2d', fontSize: '1.3rem' }} />
          <Typography sx={{ fontWeight: 600, color: '#ee4d2d', fontSize: '1rem' }}>
            Địa Chỉ Nhận Hàng
          </Typography>
        </Box>

        {selectedAddress && (
          <Box
            sx={{
              px: 2.5,
              py: 2,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  bgcolor: '#fff0ee',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  mt: 0.3,
                }}
              >
                <HomeOutlinedIcon sx={{ color: '#ee4d2d', fontSize: '1.1rem' }} />
              </Box>
              <Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.4 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: '0.95rem' }}>
                    {selectedAddress.name}
                  </Typography>
                  <Typography sx={{ color: '#ccc' }}>|</Typography>
                  <Typography sx={{ color: '#555', fontSize: '0.9rem' }}>
                    {selectedAddress.phone}
                  </Typography>
                  {selectedAddress.isDefault && (
                    <Chip
                      label="Mặc định"
                      size="small"
                      sx={{
                        bgcolor: '#fff0ee',
                        color: '#ee4d2d',
                        border: '1px solid #ee4d2d',
                        height: 20,
                        fontSize: '0.7rem',
                        fontWeight: 600,
                      }}
                    />
                  )}
                </Box>
                <Typography variant="body2" sx={{ color: '#757575', maxWidth: 500 }}>
                  {selectedAddress.address}
                </Typography>
              </Box>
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
                minWidth: 'auto',
                px: 1.5,
                py: 0.5,
                borderRadius: 1.5,
                '&:hover': { bgcolor: '#e6f4ff' },
              }}
            >
              Thay Đổi
            </Button>
          </Box>
        )}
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
            background: 'linear-gradient(90deg, #fff5f3 0%, #fff 100%)',
            borderBottom: '2px solid #ee4d2d',
            py: 1.5,
            fontSize: '1rem',
            fontWeight: 600,
            color: '#333',
          }}
        >
          {isAddingNew ? 'Thêm Địa Chỉ Mới' : 'Địa Chỉ Của Tôi'}
        </DialogTitle>

        <DialogContent sx={{ p: 2.5 }}>
          {!isAddingNew ? (
            <>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
                {addresses.map((addr) => {
                  const isSelected = tempSelected === addr.id;
                  return (
                    <Box
                      key={addr.id}
                      onClick={() => setTempSelected(addr.id)}
                      sx={{
                        p: 1.5,
                        borderRadius: 1.5,
                        border: isSelected ? '2px solid #ee4d2d' : '2px solid #f0f0f0',
                        bgcolor: isSelected ? '#fff9f8' : 'white',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        display: 'flex',
                        alignItems: 'flex-start',
                        justifyContent: 'space-between',
                        gap: 1,
                        '&:hover': { border: '2px solid #ee4d2d88', bgcolor: '#fff5f3' },
                      }}
                    >
                      <Box>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.4 }}>
                          <Typography sx={{ fontWeight: 700, fontSize: '0.9rem' }}>{addr.name}</Typography>
                          <Typography sx={{ color: '#ccc' }}>|</Typography>
                          <Typography sx={{ color: '#666', fontSize: '0.88rem' }}>{addr.phone}</Typography>
                          {addr.isDefault && (
                            <Chip
                              label="Mặc định"
                              size="small"
                              sx={{ bgcolor: '#fff0ee', color: '#ee4d2d', border: '1px solid #ee4d2d', height: 20, fontSize: '0.7rem' }}
                            />
                          )}
                        </Box>
                        <Typography variant="body2" sx={{ color: '#757575', fontSize: '0.83rem' }}>
                          {addr.address}
                        </Typography>
                      </Box>
                      {isSelected && (
                        <CheckCircleIcon sx={{ color: '#ee4d2d', fontSize: '1.2rem', flexShrink: 0, mt: 0.2 }} />
                      )}
                    </Box>
                  );
                })}
              </Box>

              <Button
                startIcon={<AddIcon />}
                onClick={() => setIsAddingNew(true)}
                sx={{
                  mt: 2,
                  color: '#ee4d2d',
                  textTransform: 'none',
                  border: '1px dashed #ee4d2d',
                  borderRadius: 1.5,
                  px: 2,
                  width: '100%',
                  '&:hover': { bgcolor: '#fff5f3' },
                }}
              >
                Thêm Địa Chỉ Mới
              </Button>
            </>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label="Họ và tên"
                fullWidth
                value={newAddress.name}
                onChange={(e) => setNewAddress({ ...newAddress, name: e.target.value })}
                required
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
              />
              <TextField
                label="Số điện thoại"
                fullWidth
                value={newAddress.phone}
                onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                required
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
              />
              <TextField
                label="Địa chỉ cụ thể"
                fullWidth
                multiline
                rows={3}
                value={newAddress.address}
                onChange={(e) => setNewAddress({ ...newAddress, address: e.target.value })}
                placeholder="Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/thành phố"
                required
                sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1.5 } }}
              />
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 2, gap: 1 }}>
          {isAddingNew ? (
            <>
              <Button
                onClick={() => setIsAddingNew(false)}
                sx={{ textTransform: 'none', color: '#666', borderRadius: 1.5, px: 2 }}
              >
                Quay Lại
              </Button>
              <Button
                variant="contained"
                onClick={handleAddNewAddress}
                sx={{
                  background: 'linear-gradient(135deg, #ee4d2d 0%, #ff7337 100%)',
                  textTransform: 'none',
                  borderRadius: 1.5,
                  px: 3,
                  boxShadow: '0 2px 8px rgba(238,77,45,0.3)',
                  '&:hover': { background: 'linear-gradient(135deg, #d73211 0%, #ee4d2d 100%)' },
                }}
              >
                Hoàn Thành
              </Button>
            </>
          ) : (
            <>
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
                  background: 'linear-gradient(135deg, #ee4d2d 0%, #ff7337 100%)',
                  textTransform: 'none',
                  borderRadius: 1.5,
                  px: 3,
                  boxShadow: '0 2px 8px rgba(238,77,45,0.3)',
                  '&:hover': { background: 'linear-gradient(135deg, #d73211 0%, #ee4d2d 100%)' },
                  '&.Mui-disabled': { background: '#e0e0e0' },
                }}
              >
                Xác Nhận
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </>
  );
}
