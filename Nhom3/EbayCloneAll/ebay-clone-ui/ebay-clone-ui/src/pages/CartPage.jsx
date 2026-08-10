import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  Typography,
  IconButton,
  Grid,
  CircularProgress,
} from "@mui/material";
import {
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
  Info as InfoIcon,
  VerifiedUserOutlined as ShieldIcon,
} from "@mui/icons-material";
import { useNavigate } from "react-router-dom";

import requestApi from "../apis/apis";
import UserNavbar from "../components/UserNavbar";
import UserFooter from "../components/UserFooter";
import EmptyCart from "../components/cart/EmptyCart";
import CartItemCard from "../components/cart/CartItemCard";
import OrderSummary from "../components/cart/OrderSummary";

const F = { fontFamily: '"Market Sans", Arial, sans-serif' };

const fmt = (price) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(price ?? 0);

// ─── fetchProducts same as HomePage ──────────────────────────────────────────
const fetchProducts = async (params = {}) => {
  const q = new URLSearchParams();
  q.append("page", params.page || 1);
  q.append("size", params.size || 20);
  const res = await requestApi(`products/home?${q.toString()}`, "GET");
  return res.data;
};

// ─── "Consider these items" card ─────────────────────────────────────────────
function ConsiderCard({ product }) {
  const navigate = useNavigate();
  const rawImg = product.thumbnail || product.image || "";
  const imgSrc = rawImg
    ? rawImg.startsWith("http") ? rawImg : `/${rawImg}`
    : "https://via.placeholder.com/200x200?text=No+Image";

  const price = product.displayPrice ?? product.price ?? 0;
  const origPrice = product.originalPrice ?? product.price ?? 0;
  const pctOff = origPrice > price ? Math.round(((origPrice - price) / origPrice) * 100) : null;
  const deliveryFee = Math.round(price * 0.25);

  return (
    <Box
      onClick={() => navigate(`/products/${product.id}`)}
      sx={{
        flexShrink: 0,
        width: 185,
        cursor: "pointer",
        "&:hover .consider-card-img": { opacity: 0.9 },
      }}
    >
      <Box
        className="consider-card-img"
        sx={{
          width: "100%",
          height: 185,
          bgcolor: "#f3f3f3",
          borderRadius: "4px",
          overflow: "hidden",
          mb: 1,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transition: "opacity 0.2s",
        }}
      >
        <img
          src={imgSrc}
          alt={product.name}
          onError={(e) => { e.target.src = "https://via.placeholder.com/200x200?text=No+Image"; }}
          style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
        />
      </Box>

      <Typography
        sx={{
          ...F, fontSize: "14px", lineHeight: 1.35, color: "#191919",
          mb: 1, display: "-webkit-box", WebkitLineClamp: 3,
          WebkitBoxOrient: "vertical", overflow: "hidden", minHeight: 56,
        }}
      >
        {product.name}
      </Typography>

      <Typography sx={{ ...F, fontWeight: 700, fontSize: "15px", color: "#191919", mb: 0.3 }}>
        {fmt(price)}
      </Typography>

      {pctOff && (
        <Typography sx={{ ...F, fontSize: "12px", color: "#707070", mb: 0.3 }}>
          {pctOff}% off
        </Typography>
      )}

      <Typography sx={{ ...F, fontSize: "12px", color: "#707070", mb: 0.3 }}>
        + {fmt(deliveryFee)} delivery
      </Typography>

      <Typography sx={{ ...F, fontSize: "12px", color: "#707070", mb: 0.3 }}>
        Seller 99.8% positive
      </Typography>

      <Typography sx={{ ...F, fontWeight: 700, fontSize: "13px", color: "#191919" }}>
        Last one
      </Typography>
    </Box>
  );
}

// ─── Main CartPage ────────────────────────────────────────────────────────────
export default function CartPage() {
  const [cart, setCart] = useState({ cartId: null, buyerId: null, totalItems: 0, items: [], total: 0 });
  const [loading, setLoading] = useState(true);
  const [considerItems, setConsiderItems] = useState([]);
  const [hasUpdated, setHasUpdated] = useState(false);
  const considerRef = useRef(null);

  /* ── data loading ─────────────────────────────── */
  const refreshCart = async () => {
    try {
      if (!localStorage.getItem('accessToken')) {
        setCart({ cartId: null, buyerId: null, items: [], totalItems: 0, total: 0 });
        return;
      }
      const result = await requestApi("cart?page=1&pageSize=100", "GET");
      const d = result?.data?.data || {};
      const items = d.items || [];
      setCart({ cartId: d.cartId ?? null, buyerId: d.buyerId ?? null, items, totalItems: d.totalItems ?? items.length, total: d.total ?? 0 });
    } catch {
      setCart((p) => ({ ...p, items: [], totalItems: 0 }));
    }
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await refreshCart();
      try {
        const data = await fetchProducts({ page: 1, size: 20 });
        setConsiderItems(data?.items || data?.data?.items || []);
      } catch { /* silent */ }
      setLoading(false);
    })();
  }, []);

  /* ── handlers ─────────────────────────────────── */
  const bump = () => { setHasUpdated(true); setTimeout(() => setHasUpdated(false), 3500); };

  const handleAdd = async (variantId) => {
    await requestApi("items", "POST", { productVariantId: variantId });
    await refreshCart(); bump();
    window.dispatchEvent(new Event("cartUpdated"));
  };

  const handleSubtract = async (variantId) => {
    await requestApi(`items/subtract?variantId=${variantId}`, "PATCH");
    await refreshCart(); bump();
    window.dispatchEvent(new Event("cartUpdated"));
  };

  const handleUpdateQuantity = async (variantId, qty) => {
    if (!qty || qty < 1) return;
    try {
      await requestApi(`items?variantId=${variantId}`, "PUT", { quanity: qty });
      await refreshCart(); bump();
      window.dispatchEvent(new Event("cartUpdated"));
    } catch { throw new Error("Update failed"); }
  };

  const handleRemove = async (variantId) => {
    await requestApi(`items?variantId=${variantId}`, "DELETE");
    await refreshCart(); bump();
    window.dispatchEvent(new Event("cartUpdated"));
  };

  const scrollConsider = (dir) =>
    considerRef.current?.scrollBy({ left: dir * 600, behavior: "smooth" });

  const isEmpty = cart.totalItems === 0;

  /* ── render ───────────────────────────────────── */
  return (
    <Box sx={{ bgcolor: "#fff", minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <UserNavbar />

      {/* ── page content – full width, no horizontal padding on outer box ── */}
      <Box sx={{ flexGrow: 1, width: "100%", boxSizing: "border-box", pt: 4, pb: 6 }}>

        {/* ── title row – padded ── */}
        <Box sx={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", mb: 2, px: { xs: 2, sm: 3, md: 4, lg: 5 } }}>
          <Typography sx={{ ...F, fontWeight: 700, fontSize: { xs: 26, md: 32 }, color: "#191919" }}>
            Cart
          </Typography>
          <Typography
            sx={{ ...F, fontSize: 14, color: "#191919", textDecoration: "underline", cursor: "pointer" }}
          >
            Send Us Your Comments
          </Typography>
        </Box>

        {/* ── multi-currency info banner (full-width, no extra px) ── */}
        <Box sx={{ bgcolor: "#3665f3", color: "#fff", px: { xs: 2, sm: 3, md: 4, lg: 5 }, py: 1.5, mb: 3, display: "flex", alignItems: "center", gap: 1.5 }}>
          <InfoIcon sx={{ fontSize: 20 }} />
          <Typography sx={{ ...F, fontSize: 14 }}>
            You have more than one currency in your cart, so you'll complete checkout for each currency separately.
          </Typography>
        </Box>

        {/* ── updated banner ── */}
        {hasUpdated && (
          <Box sx={{ bgcolor: "#318b37", color: "#fff", px: { xs: 2, sm: 3, md: 4, lg: 5 }, py: 1.2, mb: 3, display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box sx={{ width: 18, height: 18, borderRadius: "50%", bgcolor: "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <Typography sx={{ color: "#318b37", fontWeight: 900, fontSize: 12, lineHeight: 1 }}>✓</Typography>
            </Box>
            <Typography sx={{ ...F, fontSize: 14, fontWeight: 700 }}>
              You've updated your cart.
            </Typography>
          </Box>
        )}

        {/* ── main content ── */}
        {loading ? (
          <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
            <CircularProgress />
          </Box>
        ) : isEmpty ? (
          <EmptyCart />
        ) : (
          <Box sx={{ display: "flex", flexDirection: { xs: "column", lg: "row" }, width: "100%", gap: 0, alignItems: "flex-start" }}>
            {/* ── LEFT – cart items (65% width) ── */}
            <Box sx={{ flex: { xs: "1 1 100%", lg: "0 0 65%" }, minWidth: 0, px: { xs: 2, sm: 3, md: 4, lg: 5 } }}>
              {cart.items.map((item) => (
                <CartItemCard
                  key={item.cartItemId}
                  item={item}
                  onAdd={handleAdd}
                  onSubtract={handleSubtract}
                  onUpdateQuantity={handleUpdateQuantity}
                  onRemove={handleRemove}
                />
              ))}
            </Box>

            {/* ── RIGHT – order summary (35% width) ── */}
            <Box sx={{ flex: { xs: "1 1 100%", lg: "0 0 35%" }, px: { xs: 2, sm: 3, md: 3, lg: 4 }, position: { lg: "sticky" }, top: { lg: 90 }, alignSelf: "flex-start" }}>
              <OrderSummary
                selectedItems={cart.items}
                totalItems={cart.totalItems}
                total={cart.total}
              />
            </Box>
          </Box>
        )}

        {/* ── Consider these items ── */}
        {considerItems.length > 0 && (
          <Box sx={{ mt: 7, px: { xs: 2, sm: 3, md: 4, lg: 5 } }}>
            <Typography sx={{ ...F, fontWeight: 700, fontSize: { xs: 20, md: 24 }, color: "#191919", mb: 0.5, letterSpacing: "-0.3px" }}>
              Consider these items
            </Typography>
            <Typography sx={{ ...F, fontSize: 13, color: "#767676", mb: 2.5 }}>
              Sponsored
            </Typography>

            <Box sx={{ position: "relative" }}>
              {/* left arrow */}
              <IconButton
                onClick={() => scrollConsider(-1)}
                sx={{
                  position: "absolute", left: -18, top: "50%", transform: "translateY(-50%)",
                  zIndex: 2, bgcolor: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                  width: 36, height: 36, "&:hover": { bgcolor: "#f5f5f5" },
                }}
              >
                <ChevronLeftIcon sx={{ fontSize: 22 }} />
              </IconButton>

              {/* scrollable row */}
              <Box
                ref={considerRef}
                sx={{
                  display: "flex",
                  gap: "20px",
                  overflowX: "auto",
                  pb: 2,
                  scrollbarWidth: "none",
                  "&::-webkit-scrollbar": { display: "none" },
                }}
              >
                {considerItems.map((p) => (
                  <ConsiderCard key={p.id} product={p} />
                ))}
              </Box>

              {/* right arrow */}
              <IconButton
                onClick={() => scrollConsider(1)}
                sx={{
                  position: "absolute", right: -18, top: "50%", transform: "translateY(-50%)",
                  zIndex: 2, bgcolor: "#fff", boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
                  width: 36, height: 36, "&:hover": { bgcolor: "#f5f5f5" },
                }}
              >
                <ChevronRightIcon sx={{ fontSize: 22 }} />
              </IconButton>
            </Box>
          </Box>
        )}

      </Box>

      <UserFooter />
    </Box>
  );
}
