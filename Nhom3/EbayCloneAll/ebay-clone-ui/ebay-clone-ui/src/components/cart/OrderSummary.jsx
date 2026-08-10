import React from "react";
import {
  Paper,
  Box,
  Typography,
  Divider,
  Button,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import VerifiedUserOutlinedIcon from "@mui/icons-material/VerifiedUserOutlined";
import { useNavigate } from "react-router-dom";

const formatVND = (amount = 0) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
  }).format(amount);

const fontStyle = { fontFamily: '"Market Sans", Arial, sans-serif' };

export default function OrderSummary({ selectedItems = [], totalItems = 0, total = 0 }) {
  const navigate = useNavigate();

  const handleCheckout = () => {
    if (totalItems === 0) return;
    navigate("/order");
  };

  // Mock fake shipping & import calculation based on cart total
  const shippingFee = totalItems > 0 ? Math.round(total * 0.1) : 0;
  const importFee = totalItems > 0 ? Math.round(total * 0.15) : 0;
  const grandTotal = total + shippingFee + importFee;

  return (
    <Paper
      elevation={0}
      sx={{
        bgcolor: '#f3f3f3',
        borderRadius: '12px',
        overflow: "hidden",
        position: { md: "sticky" },
        top: { md: 24 },
        p: 3,
      }}
    >
      <Typography sx={{ fontWeight: 700, fontSize: '20px', mb: 3, ...fontStyle, color: '#191919' }}>
        Order summary
      </Typography>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5 }}>
        <Typography sx={{ fontSize: '13px', color: '#191919', ...fontStyle }}>
          Item ({totalItems})
        </Typography>
        <Typography sx={{ fontSize: '13px', color: '#191919', ...fontStyle }}>
          {formatVND(total)}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1.5, alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <Typography sx={{ fontSize: '13px', color: '#191919', ...fontStyle }}>
            Shipping to 01111
          </Typography>
          <InfoOutlinedIcon sx={{ fontSize: 16, color: '#191919' }} />
        </Box>
        <Typography sx={{ fontSize: '13px', color: '#191919', ...fontStyle }}>
          {formatVND(shippingFee)}
        </Typography>
      </Box>

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography sx={{ fontSize: '13px', color: '#191919', ...fontStyle }}>
          Import charges
        </Typography>
        <Typography sx={{ fontSize: '13px', color: '#191919', ...fontStyle }}>
          {formatVND(importFee)}
        </Typography>
      </Box>

      <Divider sx={{ mb: 3, borderColor: '#e0e0e0' }} />

      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 4 }}>
        <Typography sx={{ fontWeight: 700, fontSize: '16px', color: '#191919', ...fontStyle }}>
          Subtotal
        </Typography>
        <Typography sx={{ fontWeight: 700, fontSize: '16px', color: '#191919', ...fontStyle }}>
          {formatVND(grandTotal)}
        </Typography>
      </Box>

      <Button
        variant="contained"
        fullWidth
        disabled={totalItems === 0}
        onClick={handleCheckout}
        sx={{
          bgcolor: '#3665f3',
          color: '#fff',
          borderRadius: '24px',
          textTransform: 'none',
          fontWeight: 700,
          ...fontStyle,
          py: '10px',
          fontSize: '15px',
          boxShadow: 'none',
          '&:hover': {
            bgcolor: '#2850cf',
            boxShadow: 'none',
          },
          '&.Mui-disabled': {
            bgcolor: '#e5e5e5',
            color: '#767676',
          },
        }}
      >
        Go to checkout
      </Button>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mt: 3, gap: 1 }}>
        <VerifiedUserOutlinedIcon sx={{ color: '#3665f3', fontSize: 18 }} />
        <Typography sx={{ fontSize: '12px', ...fontStyle, color: '#191919' }}>
          Purchase protected by <Box component="span" sx={{ color: '#3665f3', textDecoration: 'underline', cursor: 'pointer' }}>eBay Money Back Guarantee</Box>
        </Typography>
      </Box>
    </Paper>
  );
}