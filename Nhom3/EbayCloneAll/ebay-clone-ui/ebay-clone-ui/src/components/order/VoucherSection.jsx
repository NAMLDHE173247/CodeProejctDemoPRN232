import { useState } from 'react';
import {
  Box,
  Typography,
  Button,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

const mockVouchers = [
  { id: 'shop1', name: 'Giảm 50.000đ', discount: 50000, description: 'Giảm 50.000đ cho đơn từ 300.000đ', minOrder: 300000, type: 'shop' },
  { id: 'shop2', name: 'Giảm 30.000đ', discount: 30000, description: 'Giảm 30.000đ cho đơn từ 200.000đ', minOrder: 200000, type: 'shop' },
  { id: 'shop3', name: 'Giảm 20.000đ', discount: 20000, description: 'Giảm 20.000đ cho đơn từ 100.000đ', minOrder: 100000, type: 'shop' },
  { id: 'ebay1', name: 'Giảm 100.000đ', discount: 100000, description: 'Giảm 100.000đ cho đơn từ 500.000đ', minOrder: 500000, type: 'ebay' },
  { id: 'ebay2', name: 'Giảm 60.000đ', discount: 60000, description: 'Giảm 60.000đ cho đơn từ 300.000đ', minOrder: 300000, type: 'ebay' },
  { id: 'ebay3', name: 'Freeship 15.000đ', discount: 15000, description: 'Giảm 15.000đ phí vận chuyển', minOrder: 0, type: 'ebay' },
];

const formatPrice = (price) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);

function VoucherCard({ voucher, isSelected, accentColor, bgColor, onClick }) {
  return (
    <Box
      onClick={onClick}
      sx={{
        display: 'flex',
        borderRadius: 1.5,
        overflow: 'hidden',
        border: isSelected ? `2px solid ${accentColor}` : '2px solid #f0f0f0',
        bgcolor: isSelected ? bgColor : 'white',
        cursor: 'pointer',
        transition: 'all 0.2s',
        '&:hover': { border: `2px solid ${accentColor}88`, bgcolor: bgColor },
      }}
    >
      <Box sx={{ width: 8, bgcolor: accentColor, flexShrink: 0 }} />
      <Box sx={{ px: 1.5, py: 1, flex: 1 }}>
        <Typography sx={{ fontWeight: 700, color: accentColor, fontSize: '0.9rem', mb: 0.2 }}>
          {voucher.name}
        </Typography>
        <Typography variant="body2" sx={{ color: '#757575', fontSize: '0.82rem' }}>
          {voucher.description}
        </Typography>
        {voucher.minOrder > 0 && (
          <Typography variant="caption" sx={{ color: '#aaa', fontSize: '0.75rem' }}>
            Đơn tối thiểu: {formatPrice(voucher.minOrder)}
          </Typography>
        )}
      </Box>
      <Box
        sx={{
          width: 40,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          borderLeft: `2px dashed ${isSelected ? accentColor : '#e0e0e0'}`,
        }}
      >
        {isSelected && <CheckCircleIcon sx={{ color: accentColor, fontSize: '1.2rem' }} />}
      </Box>
    </Box>
  );
}

function DeselectedRow({ label, accentColor, isSelected, onClick }) {
  return (
    <Box
      onClick={onClick}
      sx={{
        px: 1.5,
        py: 0.8,
        mb: 1,
        borderRadius: 1.5,
        border: isSelected ? `2px solid ${accentColor}` : '2px solid #f0f0f0',
        bgcolor: isSelected ? (accentColor === '#ee4d2d' ? '#fff9f8' : '#f0fdf4') : 'white',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        transition: 'all 0.2s',
        '&:hover': { border: `2px solid ${accentColor}55`, bgcolor: accentColor === '#ee4d2d' ? '#fff5f3' : '#f0fdf4' },
      }}
    >
      <Typography variant="body2" sx={{ color: '#aaa' }}>{label}</Typography>
      {isSelected && <CheckCircleIcon sx={{ color: accentColor, fontSize: '1rem' }} />}
    </Box>
  );
}

export default function VoucherSection({ selectedShopVoucher, selectedEbayVoucher, onSelectShopVoucher, onSelectEbayVoucher }) {
  const [openDialog, setOpenDialog] = useState(false);
  const [tempShopVoucher, setTempShopVoucher] = useState(selectedShopVoucher);
  const [tempEbayVoucher, setTempEbayVoucher] = useState(selectedEbayVoucher);

  const shopVouchers = mockVouchers.filter((v) => v.type === 'shop');
  const ebayVouchers = mockVouchers.filter((v) => v.type === 'ebay');

  const handleOpenDialog = () => {
    setTempShopVoucher(selectedShopVoucher);
    setTempEbayVoucher(selectedEbayVoucher);
    setOpenDialog(true);
  };
  const handleCloseDialog = () => setOpenDialog(false);
  const handleApplyVouchers = () => {
    onSelectShopVoucher(tempShopVoucher);
    onSelectEbayVoucher(tempEbayVoucher);
    handleCloseDialog();
  };

  const selectedShopDetail = mockVouchers.find((v) => v.id === selectedShopVoucher);
  const selectedEbayDetail = mockVouchers.find((v) => v.id === selectedEbayVoucher);
  const totalDiscount = (selectedShopDetail?.discount || 0) + (selectedEbayDetail?.discount || 0);
  const hasVoucher = selectedShopDetail || selectedEbayDetail;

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
            justifyContent: 'space-between',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LocalOfferIcon sx={{ color: '#ee4d2d', fontSize: '1.2rem' }} />
            <Typography sx={{ fontWeight: 600, color: '#ee4d2d', fontSize: '1rem' }}>
              Voucher & Mã giảm giá
            </Typography>
          </Box>
          <Button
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
            Chọn hoặc nhập mã
          </Button>
        </Box>

        <Box sx={{ px: 2.5, py: 1.5 }}>
          {hasVoucher ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {selectedShopDetail && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography variant="body2" sx={{ color: '#888', minWidth: 130 }}>
                    🏪 Voucher của Shop:
                  </Typography>
                  <Chip
                    label={selectedShopDetail.name}
                    size="small"
                    onDelete={() => onSelectShopVoucher(null)}
                    sx={{
                      bgcolor: '#fff0ee',
                      color: '#ee4d2d',
                      border: '1px solid #ffccc7',
                      fontWeight: 600,
                      '& .MuiChip-deleteIcon': { color: '#ee4d2d', fontSize: '0.9rem' },
                    }}
                  />
                  <Typography variant="caption" sx={{ color: '#ee4d2d' }}>
                    -{formatPrice(selectedShopDetail.discount)}
                  </Typography>
                </Box>
              )}
              {selectedEbayDetail && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                  <Typography variant="body2" sx={{ color: '#888', minWidth: 130 }}>
                    🎫 Voucher Ebay:
                  </Typography>
                  <Chip
                    label={selectedEbayDetail.name}
                    size="small"
                    onDelete={() => onSelectEbayVoucher(null)}
                    sx={{
                      bgcolor: '#f0fdf4',
                      color: '#16a34a',
                      border: '1px solid #bbf7d0',
                      fontWeight: 600,
                      '& .MuiChip-deleteIcon': { color: '#16a34a', fontSize: '0.9rem' },
                    }}
                  />
                  <Typography variant="caption" sx={{ color: '#16a34a' }}>
                    -{formatPrice(selectedEbayDetail.discount)}
                  </Typography>
                </Box>
              )}
              {totalDiscount > 0 && (
                <Box
                  sx={{
                    mt: 0.5,
                    p: 1,
                    bgcolor: '#fff9f0',
                    borderRadius: 1,
                    border: '1px dashed #fbbf24',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  <Typography variant="body2" sx={{ color: '#92400e', fontWeight: 500 }}>
                    🎉 Tiết kiệm được:
                  </Typography>
                  <Typography variant="body2" sx={{ color: '#ee4d2d', fontWeight: 700 }}>
                    {formatPrice(totalDiscount)}
                  </Typography>
                </Box>
              )}
            </Box>
          ) : (
            <Typography variant="body2" sx={{ color: '#bbb' }}>
              Chưa áp dụng voucher nào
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
            background: 'linear-gradient(90deg, #fff5f3 0%, #fff 100%)',
            borderBottom: '2px solid #ee4d2d',
            py: 1.5,
            fontSize: '1rem',
            fontWeight: 600,
          }}
        >
          Chọn Voucher Giảm Giá
        </DialogTitle>

        <DialogContent sx={{ p: 2.5 }}>
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Box sx={{ px: 1, py: 0.3, bgcolor: '#fff0ee', borderRadius: 1, border: '1px solid #ffccc7' }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#ee4d2d' }}>
                  🏪 SHOP VOUCHER
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: '#aaa' }}>(chọn tối đa 1)</Typography>
            </Box>

            <DeselectedRow
              label="Không sử dụng voucher shop"
              accentColor="#ee4d2d"
              isSelected={tempShopVoucher === null}
              onClick={() => setTempShopVoucher(null)}
            />

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {shopVouchers.map((voucher) => (
                <VoucherCard
                  key={voucher.id}
                  voucher={voucher}
                  isSelected={tempShopVoucher === voucher.id}
                  accentColor="#ee4d2d"
                  bgColor="#fff9f8"
                  onClick={() => setTempShopVoucher(tempShopVoucher === voucher.id ? null : voucher.id)}
                />
              ))}
            </Box>
          </Box>

          <Box sx={{ height: 1, bgcolor: '#f0f0f0', mx: -2.5, mb: 3 }} />

          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <Box sx={{ px: 1, py: 0.3, bgcolor: '#f0fdf4', borderRadius: 1, border: '1px solid #bbf7d0' }}>
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 700, color: '#16a34a' }}>
                  🎫 EBAY VOUCHER
                </Typography>
              </Box>
              <Typography variant="caption" sx={{ color: '#aaa' }}>(chọn tối đa 1)</Typography>
            </Box>

            <DeselectedRow
              label="Không sử dụng voucher Ebay"
              accentColor="#16a34a"
              isSelected={tempEbayVoucher === null}
              onClick={() => setTempEbayVoucher(null)}
            />

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {ebayVouchers.map((voucher) => (
                <VoucherCard
                  key={voucher.id}
                  voucher={voucher}
                  isSelected={tempEbayVoucher === voucher.id}
                  accentColor="#16a34a"
                  bgColor="#f0fdf4"
                  onClick={() => setTempEbayVoucher(tempEbayVoucher === voucher.id ? null : voucher.id)}
                />
              ))}
            </Box>
          </Box>

          {(tempShopVoucher || tempEbayVoucher) && (
            <Box sx={{ mt: 2.5, p: 1.5, bgcolor: '#fff9f0', borderRadius: 1.5, border: '1px dashed #fbbf24' }}>
              <Typography variant="body2" sx={{ color: '#92400e', mb: 0.3 }}>
                Đã chọn {[tempShopVoucher, tempEbayVoucher].filter(Boolean).length} voucher
              </Typography>
              <Typography variant="body2" sx={{ color: '#ee4d2d', fontWeight: 700 }}>
                🎉 Tổng tiết kiệm:{' '}
                {formatPrice(
                  mockVouchers
                    .filter((v) => v.id === tempShopVoucher || v.id === tempEbayVoucher)
                    .reduce((sum, v) => sum + v.discount, 0)
                )}
              </Typography>
            </Box>
          )}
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
            onClick={handleApplyVouchers}
            sx={{
              background: 'linear-gradient(135deg, #ee4d2d 0%, #ff7337 100%)',
              textTransform: 'none',
              borderRadius: 1.5,
              px: 3,
              boxShadow: '0 2px 8px rgba(238,77,45,0.3)',
              '&:hover': { background: 'linear-gradient(135deg, #d73211 0%, #ee4d2d 100%)' },
            }}
          >
            Áp Dụng Voucher
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
