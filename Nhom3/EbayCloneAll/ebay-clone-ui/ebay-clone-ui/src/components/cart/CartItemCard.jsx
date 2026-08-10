import React, { useState } from "react";
import {
  Card,
  Box,
  Typography,
  IconButton,
  TextField,
  Snackbar,
  Alert,
} from "@mui/material";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import RemoveIcon from "@mui/icons-material/Remove";
import AddIcon from "@mui/icons-material/Add";

const F = { fontFamily: '"Market Sans", Arial, sans-serif' };

const fmt = (amount) =>
  new Intl.NumberFormat("vi-VN", { style: "currency", currency: "VND" }).format(amount ?? 0);

export default function CartItemCard({ item, onAdd, onSubtract, onUpdateQuantity, onRemove }) {
  const [inputQty, setInputQty] = useState(item.quantity);
  const [errorMsg, setErrorMsg] = useState("");

  React.useEffect(() => { setInputQty(item.quantity); }, [item.quantity]);

  const handleQtyBlur = async () => {
    const val = parseInt(inputQty, 10);
    if (!isNaN(val) && val >= 1 && val !== item.quantity) {
      try { await onUpdateQuantity(item.productVariantId, val); }
      catch (err) { setErrorMsg(err.message || "Update failed"); setInputQty(item.quantity); }
    } else { setInputQty(item.quantity); }
  };

  const handleQtyKeyDown = (e) => { if (e.key === "Enter") e.target.blur(); };

  // Mock GBP price (1 GBP ≈ 32 000 VND)
  const gbpRate = 32000;
  const gbp = (vnd) => (vnd / gbpRate).toFixed(2);

  const shippingVND = Math.round(item.unitPrice * 0.13);
  const importVND   = Math.round(item.unitPrice * 0.15);
  const origVND     = Math.round(item.unitPrice * 1.4); // fake original price

  return (
    <>
      <Card
        elevation={0}
        sx={{
          mb: 2,
          border: "1px solid #e0e0e0",
          borderRadius: "8px",
          bgcolor: "#fff",
          overflow: "visible",
        }}
      >
        <Box sx={{ p: { xs: 2, sm: "16px 20px" } }}>
          {/* ── Seller row ─────────────────────────── */}
          <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", mb: 1.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              {/* logo circle */}
              <Box sx={{
                width: 28, height: 28, borderRadius: "50%", bgcolor: "#e5f3ed",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                <Typography sx={{ ...F, color: "#00643b", fontSize: "6px", fontWeight: 800, textAlign: "center", lineHeight: 1.1 }}>
                  LOOP<br />MOBILE
                </Typography>
              </Box>
              <Box>
                <Typography sx={{ ...F, fontWeight: 700, fontSize: 14, color: "#191919", textDecoration: "underline", cursor: "pointer", lineHeight: 1.2 }}>
                  Loop_Mobile
                </Typography>
                <Typography sx={{ ...F, fontSize: 12, color: "#767676", lineHeight: 1.2 }}>
                  99.6% positive feedback
                </Typography>
              </Box>
            </Box>
            <Typography sx={{ ...F, fontSize: 13, color: "#191919", textDecoration: "underline", cursor: "pointer", whiteSpace: "nowrap", ml: 2 }}>
              Pay only this seller
            </Typography>
          </Box>

          {/* ── Item body ─────────────────────────── */}
          <Box sx={{ display: "flex", gap: { xs: 2, sm: 3 } }}>
            {/* image */}
            <Box sx={{ flexShrink: 0, width: { xs: 110, sm: 160 }, height: { xs: 110, sm: 160 }, borderRadius: "8px", overflow: "hidden", bgcolor: "#f3f3f3", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <img
                src={item.productImage}
                alt={item.productName}
                style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }}
                onError={(e) => { e.currentTarget.src = "https://via.placeholder.com/160x160?text=No+Image"; }}
              />
            </Box>

            {/* details */}
            <Box sx={{ flexGrow: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
              {/* badge */}
              <Box sx={{ mb: 0.75 }}>
                <Typography component="span" sx={{ ...F, fontSize: 11, fontWeight: 700, border: "1px solid #c7d8f9", color: "#3665f3", borderRadius: "12px", px: 1, py: "2px" }}>
                  614 SOLD
                </Typography>
              </Box>

              {/* product name */}
              <Typography sx={{ ...F, fontSize: 14, fontWeight: 600, color: "#191919", textDecoration: "underline", cursor: "pointer", mb: 0.4, lineHeight: 1.35 }}>
                {item.productName}
              </Typography>
              <Typography sx={{ ...F, fontSize: 12, color: "#767676", mb: 0.25 }}>Good - Refurbished</Typography>
              <Typography sx={{ ...F, fontSize: 12, color: "#767676", mb: 1.4 }}>{item.variantName}</Typography>

              {/* Price block */}
              <Typography sx={{ ...F, fontWeight: 700, fontSize: 17, color: "#191919", mb: 0 }}>
                GBP {gbp(item.unitPrice * item.quantity)}
              </Typography>
              <Typography sx={{ ...F, fontSize: 12, color: "#767676", mb: 0.25 }}>
                ({fmt(item.unitPrice * item.quantity)})
              </Typography>
              <Typography sx={{ ...F, fontSize: 12, color: "#767676", textDecoration: "line-through", mb: 1 }}>
                GBP {gbp(origVND)}
              </Typography>

              <Typography sx={{ ...F, fontWeight: 700, fontSize: 13, color: "#191919" }}>
                + GBP {gbp(shippingVND)}
              </Typography>
              <Typography sx={{ ...F, fontSize: 12, color: "#767676", mb: 0.25 }}>
                ({fmt(shippingVND)})
              </Typography>

              <Typography sx={{ ...F, fontWeight: 700, fontSize: 13, color: "#191919" }}>
                + GBP {gbp(importVND)} import charges
              </Typography>
              <Typography sx={{ ...F, fontSize: 12, color: "#767676", mb: 1 }}>
                ({fmt(importVND)})
              </Typography>

              <Typography sx={{ ...F, fontSize: 13, color: "#767676", mb: 0.25 }}>
                International Priority Shipping
              </Typography>
              <Typography sx={{ ...F, fontSize: 13, color: "#767676", mb: 2 }}>
                Returns accepted
              </Typography>

              {/* ── Qty + actions ── */}
              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1, mt: "auto" }}>
                {/* quantity pill */}
                <Box sx={{ display: "flex", alignItems: "center", border: "1px solid #767676", borderRadius: "24px", height: 36, px: 0.5, bgcolor: "#fff" }}>
                  <IconButton
                    size="small"
                    onClick={() => { if (item.quantity <= 1) onRemove(item.productVariantId); else onSubtract(item.productVariantId); }}
                    sx={{ color: "#191919" }}
                  >
                    {item.quantity <= 1 ? <DeleteOutlineIcon fontSize="small" /> : <RemoveIcon fontSize="small" />}
                  </IconButton>

                  <TextField
                    value={inputQty}
                    onChange={(e) => setInputQty(e.target.value)}
                    onBlur={handleQtyBlur}
                    onKeyDown={handleQtyKeyDown}
                    variant="standard"
                    inputProps={{ min: 1, type: "number", style: { textAlign: "center", width: 28, fontWeight: 700, fontSize: 14, fontFamily: '"Market Sans", Arial, sans-serif', MozAppearance: "textfield" } }}
                    sx={{
                      "& .MuiInput-underline:before": { border: "none" },
                      "& .MuiInput-underline:after":  { border: "none" },
                      "& input[type=number]::-webkit-outer-spin-button": { display: "none" },
                      "& input[type=number]::-webkit-inner-spin-button": { display: "none" },
                    }}
                  />

                  <IconButton size="small" onClick={() => onAdd(item.productVariantId)} sx={{ color: "#191919" }}>
                    <AddIcon fontSize="small" />
                  </IconButton>
                </Box>

                {/* text links */}
                <Box sx={{ display: "flex", gap: 2, alignItems: "center" }}>
                  <Typography sx={{ ...F, fontSize: 13, textDecoration: "underline", cursor: "pointer", color: "#191919" }}>
                    Buy it now
                  </Typography>
                  <Typography sx={{ ...F, fontSize: 13, textDecoration: "underline", cursor: "pointer", color: "#191919" }}>
                    Save for later
                  </Typography>
                  <Typography onClick={() => onRemove(item.productVariantId)} sx={{ ...F, fontSize: 13, textDecoration: "underline", cursor: "pointer", color: "#191919" }}>
                    Remove
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>
      </Card>

      <Snackbar open={!!errorMsg} autoHideDuration={3000} onClose={() => setErrorMsg("")} anchorOrigin={{ vertical: "top", horizontal: "right" }}>
        <Alert severity="error" onClose={() => setErrorMsg("")} variant="filled" sx={{ width: "100%" }}>{errorMsg}</Alert>
      </Snackbar>
    </>
  );
}