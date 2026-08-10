import React, { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";

const formatDisplay = (val) => {
  if (val === "" || val === undefined || val === null) return "";
  const parts = val.toString().split(".");
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return parts.join(".");
};

const stripFormat = (val) => val.toString().replace(/,/g, "");

const formatUSD = (n) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

export default function BidDialog({
  open,
  onClose,
  currentPrice,
  minBid,
  stepPrice,
  isOwnerBidder,
  onSubmitBid,
  submitting,
}) {
  const [bidAmount, setBidAmount] = useState("");
  const [displayValue, setDisplayValue] = useState("");

  const quickBidOptions = useMemo(() => {
    const base = Number(currentPrice || 0);
    const step = Number(stepPrice || 1);
    return [base + step, base + step * 2, base + step * 3];
  }, [currentPrice, stepPrice]);

  const resetBidInput = () => {
    const initial = minBid.toFixed(2);
    setBidAmount(initial);
    setDisplayValue(formatDisplay(initial));
  };

  const handleChange = (e) => {
    const rawValue = stripFormat(e.target.value);

    if (/^\d*\.?\d{0,2}$/.test(rawValue)) {
      setBidAmount(rawValue);
      setDisplayValue(rawValue);
    }
  };

  const handleBlur = () => {
    let num = parseFloat(bidAmount);

    if (Number.isNaN(num) || num < minBid) {
      num = minBid;
    }

    const fixedNum = num.toFixed(2);
    setBidAmount(fixedNum);
    setDisplayValue(formatDisplay(fixedNum));
  };

  const handleFocus = () => {
    setDisplayValue(bidAmount);
  };

  const handleConfirm = () => {
    const amount = parseFloat(bidAmount);
    if (Number.isNaN(amount) || amount < minBid) return;
    onSubmitBid({ bidAmount: amount });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      slotProps={{ transition: { onEnter: resetBidInput } }}
      sx={{ "& .MuiPaper-root": { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", pb: 1 }}>
        <Box component="span" sx={{ fontSize: "1.25rem", fontWeight: 700, lineHeight: 1.6 }}>
          Place your bid
        </Box>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3, pt: 1 }}>
        <Box mb={3} textAlign="center" py={1} bgcolor="grey.50" borderRadius={2}>
          <Typography variant="h4" color="primary.main" fontWeight={900}>
            {formatUSD(currentPrice)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Current Bid
          </Typography>
        </Box>

        {isOwnerBidder ? (
          <Alert severity="warning" sx={{ mt: 1 }}>
            Ban la nguoi tao auction nay nen khong duoc phep dat bid.
          </Alert>
        ) : (
          <>
            <Typography variant="body2" fontWeight="bold" gutterBottom>
              Quick Bid
            </Typography>

            <Stack direction="row" spacing={1} mb={3}>
              {quickBidOptions.map((val, index) => (
                <Button
                  key={index}
                  variant="contained"
                  fullWidth
                  onClick={() => {
                    const nextValue = val.toFixed(2);
                    setBidAmount(nextValue);
                    setDisplayValue(formatDisplay(nextValue));
                  }}
                  sx={{
                    textTransform: "none",
                    fontWeight: "bold",
                    bgcolor: "#0052cc",
                    borderRadius: 2,
                    "&:hover": { bgcolor: "#003d99" },
                  }}
                >
                  {formatUSD(val)}
                </Button>
              ))}
            </Stack>

            <Divider sx={{ my: 2 }}>
              <Typography variant="caption" color="text.secondary">
                OR ENTER AMOUNT
              </Typography>
            </Divider>

            <Box display="flex" gap={1} alignItems="flex-start" sx={{ mt: 2 }}>
              <TextField
                fullWidth
                size="small"
                label="Your max bid"
                type="text"
                value={displayValue}
                onChange={handleChange}
                onBlur={handleBlur}
                onFocus={handleFocus}
                InputProps={{
                  startAdornment: (
                    <Typography variant="body2" sx={{ mr: 0.5, color: "text.secondary" }}>
                      $
                    </Typography>
                  ),
                }}
                helperText={`Minimum: ${formatUSD(minBid)}`}
              />
              <Button
                variant="contained"
                disabled={submitting || !bidAmount || parseFloat(bidAmount) < minBid}
                onClick={handleConfirm}
                sx={{
                  height: 40,
                  px: 3,
                  fontWeight: "bold",
                  bgcolor: "#0052cc",
                  textTransform: "none",
                  borderRadius: 1.5,
                }}
              >
                {submitting ? "..." : "Bid"}
              </Button>
            </Box>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
