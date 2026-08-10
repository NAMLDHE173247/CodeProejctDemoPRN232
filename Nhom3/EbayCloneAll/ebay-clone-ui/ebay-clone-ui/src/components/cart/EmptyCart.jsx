import React from "react";
import { Box, Typography, Button } from "@mui/material";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import RemoveShoppingCartIcon from "@mui/icons-material/RemoveShoppingCart";
import { useNavigate } from "react-router-dom";

const O = {
  main: "#F57C00",
  dark: "#E65100",
  shadow: "rgba(245,124,0,0.35)",
};

export default function EmptyCart() {
  const navigate = useNavigate();

  const handleShopping = () => {
    navigate("/"); // chỉnh lại route nếu cần
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        py: 10,
        gap: 3,
        textAlign: "center",
      }}
    >
      <Box
        sx={{
          width: 120,
          height: 120,
          borderRadius: "50%",
          bgcolor: "grey.100",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <RemoveShoppingCartIcon sx={{ fontSize: 56, color: "grey.400" }} />
      </Box>

      <Box>
        <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
          Giỏ hàng của bạn đang trống
        </Typography>

        <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 340 }}>
          Bạn chưa thêm sản phẩm nào vào giỏ. Hãy tiếp tục mua sắm!
        </Typography>
      </Box>

      <Button
        variant="contained"
        size="large"
        startIcon={<ShoppingCartOutlinedIcon />}
        onClick={handleShopping}
        sx={{
          borderRadius: 2.5,
          px: 4,
          py: 1.5,
          textTransform: "none",
          fontWeight: 700,
          bgcolor: O.main,
          "&:hover": { bgcolor: O.dark },
          boxShadow: `0 4px 14px ${O.shadow}`,
        }}
      >
        Mua sắm ngay
      </Button>
    </Box>
  );
}