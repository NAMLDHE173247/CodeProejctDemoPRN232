import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  TextField,
  Typography,
  Chip,
} from "@mui/material";
import { DataGrid } from "@mui/x-data-grid";
import { useNavigate, useParams } from "react-router-dom";
import GavelIcon from "@mui/icons-material/Gavel";
import PersonIcon from "@mui/icons-material/Person";
import ShoppingBagIcon from "@mui/icons-material/ShoppingBag";
import BlockIcon from "@mui/icons-material/Block";
import ReplayIcon from "@mui/icons-material/Replay";
import CancelIcon from "@mui/icons-material/Cancel";

import {
  adminCancelAuction,
  adminGetAuctionDetail,
  adminSuspendAuction,
  adminUnsuspendAuction,
} from "../../apis/adminAuctionApi";

const safe = (v, fallback = "-") => (v === null || v === undefined ? fallback : v);
const toLower = (v) => String(v ?? "").toLowerCase();

const formatCurrency = (v) =>
  v ? Number(v).toLocaleString("vi-VN") + " đ" : "-";

const formatDate = (v) =>
  v ? new Date(v).toLocaleString("vi-VN") : "-";

function StatusChip({ value }) {
  const s = toLower(value);
  const color =
    s.includes("active")
      ? "success"
      : s.includes("suspend")
      ? "warning"
      : s.includes("cancel")
      ? "error"
      : "default";

  return (
    <Chip
      label={safe(value, "Unknown")}
      color={color}
      size="small"
      sx={{ fontWeight: 600 }}
    />
  );
}

export default function AdminAuctionDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [err, setErr] = useState("");
  const [detail, setDetail] = useState(null);

  const [openSuspend, setOpenSuspend] = useState(false);
  const [reason, setReason] = useState("");

  const load = async () => {
    setLoading(true);
    setErr("");
    try {
      const { data } = await adminGetAuctionDetail(id);
      setDetail(data || null);
    } catch (e) {
      setErr(e?.response?.data?.status || e?.message || "Load failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const product = detail?.product;
  const auction = detail?.auction;
  const seller = detail?.seller;
  const bids = detail?.bids ?? [];
  const winner = detail?.winner;

  const bidRows = useMemo(() => {
    return bids.map((b, idx) => ({
      id: b.bidId ?? idx + 1,
      ...b,
    }));
  }, [bids]);

  const bidColumns = [
  
    { field: "bidderName", headerName: "Bidder", flex: 1 },
    {
      field: "bidAmount",
      headerName: "Bid",
      width: 140,
      renderCell: (p) => formatCurrency(p.value),
    },
    {
      field: "maxBidAmount",
      headerName: "MaxBid",
      width: 140,
      renderCell: (p) => formatCurrency(p.value),
    },
    {
      field: "bidTime",
      headerName: "Time",
      width: 200,
      renderCell: (p) => formatDate(p.value),
    },
    {
      field: "isWinningBid",
      headerName: "Winning",
      width: 120,
      renderCell: (p) =>
        p.value ? (
          <Chip label="WINNER" color="success" size="small" />
        ) : (
          <Chip label="-" size="small" />
        ),
    },
  ];

  const doSuspend = async () => {
    if (!reason.trim()) return;
    setActing(true);
    try {
      await adminSuspendAuction(id, reason.trim());
      setOpenSuspend(false);
      setReason("");
      load();
    } finally {
      setActing(false);
    }
  };

  const doUnsuspend = async () => {
    setActing(true);
    await adminUnsuspendAuction(id);
    load();
    setActing(false);
  };

  const doCancel = async () => {
    setActing(true);
    await adminCancelAuction(id);
    load();
    setActing(false);
  };

  return (
    <Box p={3} sx={{ backgroundColor: "#f4f6f8", minHeight: "100vh" }}>
      {/* HEADER */}
      <Stack direction="row" justifyContent="space-between" mb={3}>
        <Stack>
          <Typography variant="h4" fontWeight={800}>
            Auction Detail
          </Typography>
          <Stack direction="row" gap={1} mt={1}>
            <Chip icon={<GavelIcon />} label={`#${id}`} />
            <StatusChip value={auction?.status} />
          </Stack>
        </Stack>

        <Stack direction="row" gap={1}>
          <Button variant="outlined" onClick={() => navigate(-1)}>
            Back
          </Button>
          <Button variant="contained" startIcon={<ReplayIcon />} onClick={load}>
            Reload
          </Button>
        </Stack>
      </Stack>

      {loading ? (
        <Stack alignItems="center" mt={10}>
          <CircularProgress />
        </Stack>
      ) : (
        <Stack spacing={3}>
          {/* INFO CARDS */}
          <Stack direction={{ xs: "column", md: "row" }} spacing={3}>
            <Paper sx={{ p: 3, flex: 1, borderRadius: 3 }}>
              <Stack direction="row" spacing={1} mb={2}>
                <ShoppingBagIcon color="primary" />
                <Typography fontWeight={700}>Product</Typography>
              </Stack>
              <Typography><b>Name:</b> {safe(product?.name)}</Typography>
              <Typography><b>Category:</b> {safe(product?.categoryName)}</Typography>
              <Typography mt={1} color="text.secondary">
                {safe(product?.description)}
              </Typography>
            </Paper>

            <Paper sx={{ p: 3, flex: 1, borderRadius: 3 }}>
              <Stack direction="row" spacing={1} mb={2}>
                <GavelIcon color="primary" />
                <Typography fontWeight={700}>Auction</Typography>
              </Stack>
              <Typography><b>Start Price:</b> {formatCurrency(auction?.startPrice)}</Typography>
              <Typography><b>Current Price:</b> {formatCurrency(auction?.currentPrice)}</Typography>
              <Typography><b>Total Bids:</b> {safe(auction?.totalBids)}</Typography>
              <Divider sx={{ my: 1 }} />
              <Typography variant="body2"><b>Start:</b> {formatDate(auction?.startTime)}</Typography>
              <Typography variant="body2"><b>End:</b> {formatDate(auction?.endTime)}</Typography>
            </Paper>

            <Paper sx={{ p: 3, flex: 1, borderRadius: 3 }}>
              <Stack direction="row" spacing={1} mb={2}>
                <PersonIcon color="primary" />
                <Typography fontWeight={700}>Seller</Typography>
              </Stack>
              <Typography><b>Username:</b> {safe(seller?.sellerUsername)}</Typography>
              <Typography><b>Email:</b> {safe(seller?.email)}</Typography>

              <Divider sx={{ my: 2 }} />

              <Typography fontWeight={700}>Winner</Typography>
              {winner ? (
                <>
                  <Typography>{safe(winner?.winnerName)}</Typography>
                  <Typography color="success.main" fontWeight={700}>
                    {formatCurrency(winner?.winningAmount)}
                  </Typography>
                </>
              ) : (
                <Typography color="text.secondary">No winner yet</Typography>
              )}
            </Paper>
          </Stack>

          {/* ACTIONS */}
          <Paper sx={{ p: 3, borderRadius: 3 }}>
            <Typography fontWeight={700} mb={2}>Admin Actions</Typography>
            <Stack direction="row" spacing={2}>
              <Button variant="contained" color="warning" startIcon={<BlockIcon />} onClick={() => setOpenSuspend(true)}>
                Suspend
              </Button>
              <Button variant="contained" color="info" onClick={doUnsuspend}>
                Unsuspend
              </Button>
              <Button variant="contained" color="error" startIcon={<CancelIcon />} onClick={doCancel}>
                Cancel
              </Button>
            </Stack>
          </Paper>

          {/* BIDS */}
          <Paper sx={{ p: 2, borderRadius: 3 }}>
            <Typography fontWeight={700} mb={2}>Bid History</Typography>
            <Box sx={{ height: 500 }}>
              <DataGrid
                rows={bidRows}
                columns={bidColumns}
                pageSizeOptions={[10, 20, 50]}
                initialState={{
                  pagination: { paginationModel: { pageSize: 10, page: 0 } },
                }}
              />
            </Box>
          </Paper>
        </Stack>
      )}

      {/* Suspend Dialog */}
      <Dialog open={openSuspend} onClose={() => setOpenSuspend(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Suspend Auction</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Reason"
            fullWidth
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenSuspend(false)}>Cancel</Button>
          <Button variant="contained" color="warning" onClick={doSuspend}>
            Confirm
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}