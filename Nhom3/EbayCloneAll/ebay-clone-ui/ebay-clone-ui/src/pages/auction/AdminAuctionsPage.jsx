import { useEffect, useMemo, useState } from "react";
import {
  Box, Typography, Paper, Stack, TextField, Chip, Alert, CircularProgress, Button,
  Grid, Card, CardContent, Divider, IconButton, Tooltip, InputAdornment
} from "@mui/material";
import { DataGrid, GridToolbarContainer, GridToolbarExport, GridToolbarFilterButton } from "@mui/x-data-grid";
import { useNavigate } from "react-router-dom";
import { adminGetAllAuctions } from "../../apis/adminAuctionApi";
import {
  GavelOutlined,
  Search,
  Refresh,
  Visibility,
  TrendingUp,
  Schedule,
  CheckCircleOutline,
  DoNotDisturb
} from "@mui/icons-material";

const safe = (v, fallback = "") => (v === null || v === undefined ? fallback : v);
const normalizeStatus = (st) => String(st ?? "").toLowerCase();

function StatusChip({ value }) {
  const s = normalizeStatus(value);
  let color = "default";
  let label = safe(value, "Unknown");
  
  if (s.includes("active")) { color = "success"; label = "Đang diễn ra"; }
  else if (s.includes("suspend")) { color = "warning"; label = "Tạm dừng"; }
  else if (s.includes("cancel")) { color = "error"; label = "Đã hủy"; }
  else if (s.includes("finished") || s.includes("end")) { color = "info"; label = "Kết thúc"; }
  
  return (
    <Chip 
      size="small" 
      label={label} 
      color={color} 
      variant="soft" 
      sx={{ 
        fontWeight: 600, 
        borderRadius: "6px",
        minWidth: '100px',
        textTransform: 'uppercase',
        fontSize: '0.7rem'
      }} 
    />
  );
}

function StatCard({ title, value, icon, color }) {
  return (
    <Card sx={{ height: '100%', borderRadius: 3, boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)' }}>
      <CardContent>
        <Stack direction="row" spacing={2} alignItems="center">
          <Box sx={{ 
            p: 1.5, 
            borderRadius: 2, 
            bgcolor: `${color}15`, 
            color: color,
            display: 'flex'
          }}>
            {icon}
          </Box>
          <Box>
            <Typography variant="body2" color="text.secondary" fontWeight={500}>
              {title}
            </Typography>
            <Typography variant="h5" fontWeight={700}>
              {value}
            </Typography>
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

function CustomToolbar() {
  return (
    <GridToolbarContainer sx={{ p: 1, borderBottom: '1px solid #e2e8f0' }}>
      <GridToolbarFilterButton sx={{ color: '#64748b' }} />
      <GridToolbarExport sx={{ color: '#64748b' }} />
    </GridToolbarContainer>
  );
}

export default function AdminAuctionsPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const load = async () => {
    setLoading(true);
    setErr("");
    try {
      const { data } = await adminGetAllAuctions();
      const list = Array.isArray(data) ? data : [];
      const mapped = list.map((x, idx) => {
        const idVal = x.auctionId ?? x.AuctionId ?? x.id;
        return {
          id: idVal ?? `temp-${idx}`,
          auctionId: idVal,
          productName: x.productName ?? x.ProductName ?? x.product?.name ?? x.product?.Name ?? "Sản phẩm không tên",
          productId: x.productId ?? x.ProductId ?? x.product?.productId ?? x.product?.Id ?? "N/A",
          sellerUsername: x.sellerUsername ?? x.SellerUsername ?? x.seller?.sellerUsername ?? x.seller?.username ?? "N/A",
          currentPrice: x.currentPrice ?? x.CurrentPrice ?? x.auction?.currentPrice ?? 0,
          status: x.status ?? x.Status ?? x.auction?.status ?? "Unknown",
          ...x,
        };
      });
      setRows(mapped);
    } catch (e) {
      setErr(e?.response?.data?.status || e?.message || "Không thể tải danh sách đấu giá");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const stats = useMemo(() => {
    return {
      total: rows.length,
      active: rows.filter(r => normalizeStatus(r.status).includes("active")).length,
      ended: rows.filter(r => {
        const s = normalizeStatus(r.status);
        return s.includes("end") || s.includes("finish");
      }).length,
      suspended: rows.filter(r => normalizeStatus(r.status).includes("suspend")).length
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return rows.filter((r) => {
      const st = normalizeStatus(r.status);
      const okStatus = statusFilter === "all" ? true : st.includes(statusFilter);
      const blob = `${safe(r.auctionId)} ${safe(r.productName)} ${safe(r.sellerUsername)} ${safe(r.status)}`.toLowerCase();
      return okStatus && (!qq ? true : blob.includes(qq));
    });
  }, [rows, q, statusFilter]);

  const columns = [
    { 
      field: "auctionId", 
      headerName: "ID", 
      width: 80,
      renderCell: (p) => <Typography variant="body2" fontWeight={600} color="primary">#{p.value}</Typography>
    },
    { 
      field: "productName", 
      headerName: "Sản phẩm", 
      flex: 1,
      renderCell: (p) => (
        <Box>
          <Typography variant="body2" fontWeight={500}>{p.value}</Typography>
          <Typography variant="caption" color="text.secondary">Item ID: {p.row.productId || 'N/A'}</Typography>
        </Box>
      )
    },
    { 
      field: "currentPrice", 
      headerName: "Giá hiện tại", 
      width: 150,
      renderCell: (p) => (
        <Typography variant="body2" fontWeight={700} color="secondary.main">
          {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p.value || 0)}
        </Typography>
      )
    },
    { 
      field: "status", 
      headerName: "Trạng thái", 
      width: 150, 
      renderCell: (params) => <StatusChip value={params.value} /> 
    },
    {
      field: "actions",
      headerName: "Thao tác",
      width: 100,
      sortable: false,
      renderCell: (params) => (
        <Tooltip title="Xem chi tiết">
          <IconButton 
            size="small" 
            color="primary" 
            onClick={() => navigate(`/admin/auctions/${params.id}`)}
          >
            <Visibility fontSize="small" />
          </IconButton>
        </Tooltip>
      ),
    },
  ];

  return (
    <Box p={4} bgcolor="#f8fafc" minHeight="100vh">
      {/* Header section */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={4}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="#1e293b" gutterBottom>
            Quản lý đấu giá
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Theo dõi, giám sát và quản lý các phiên đấu giá trên hệ thống
          </Typography>
        </Box>
        <Button 
          startIcon={<Refresh />} 
          onClick={load} 
          variant="contained" 
          disabled={loading}
          sx={{ borderRadius: 2, textTransform: 'none', px: 3, bgcolor: '#0f172a' }}
        >
          Làm mới
        </Button>
      </Stack>

      {/* Stats row */}
      <Grid container spacing={3} mb={4}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Tổng số đấu giá" value={stats.total} icon={<GavelOutlined />} color="#3b82f6" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Đang diễn ra" value={stats.active} icon={<TrendingUp />} color="#10b981" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Đã kết thúc" value={stats.ended} icon={<CheckCircleOutline />} color="#64748b" />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard title="Đã tạm dừng" value={stats.suspended} icon={<DoNotDisturb />} color="#f59e0b" />
        </Grid>
      </Grid>

      {/* Main content table */}
      <Paper sx={{ 
        width: '100%', 
        overflow: 'hidden', 
        borderRadius: 3, 
        border: '1px solid #e2e8f0', 
        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' 
      }}>
        {/* Filters bar */}
        <Box p={3} borderBottom="1px solid #e2e8f0">
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            <TextField 
              placeholder="Tìm kiếm theo ID, tên sản phẩm, người bán..." 
              value={q} 
              onChange={(e) => setQ(e.target.value)}
              fullWidth
              size="small"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search sx={{ color: 'text.secondary', fontSize: 20 }} />
                  </InputAdornment>
                ),
              }}
              sx={{ bgcolor: '#fff' }}
            />
            <TextField 
              select 
              SelectProps={{ native: true }} 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)} 
              sx={{ minWidth: 200, bgcolor: '#fff' }}
              size="small"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang diễn ra</option>
              <option value="suspend">Tạm dừng</option>
              <option value="finished">Đã kết thúc</option>
            </TextField>
          </Stack>
        </Box>

        {/* DataGrid */}
        <Box sx={{ height: 600, width: '100%' }}>
          {err ? (
            <Box p={4} textAlign="center">
              <Alert severity="error" variant="outlined" sx={{ borderRadius: 2 }}>{err}</Alert>
              <Button onClick={load} sx={{ mt: 2 }}>Thử lại</Button>
            </Box>
          ) : (
            <DataGrid 
              rows={filteredRows} 
              columns={columns} 
              loading={loading}
              pageSizeOptions={[10, 20, 50]}
              initialState={{
                pagination: { paginationModel: { pageSize: 10 } },
              }}
              disableRowSelectionOnClick
              slots={{ toolbar: CustomToolbar }}
              sx={{
                border: 'none',
                '& .MuiDataGrid-columnHeaders': {
                  bgcolor: '#f8fafc',
                  color: '#475569',
                  fontWeight: 600,
                  fontSize: '0.85rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.025em'
                },
                '& .MuiDataGrid-cell:focus': { outline: 'none' },
                '& .MuiDataGrid-row:hover': { bgcolor: '#f1f5f9' },
                '& .MuiDataGrid-footerContainer': { borderTop: '1px solid #e2e8f0' }
              }}
            />
          )}
        </Box>
      </Paper>
    </Box>
  );
}