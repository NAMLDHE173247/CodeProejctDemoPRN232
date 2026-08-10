import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TablePagination,
  Button,
  Chip,
  TextField,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  IconButton,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Alert,
  Avatar,
  InputAdornment,
} from '@mui/material';
import {
  CheckCircleOutline,
  BlockOutlined,
  Search,
  FilterList,
  Visibility,
  Refresh,
  InfoOutlined,
  ErrorOutline,
  WarningAmber,
  DeleteOutline,
} from '@mui/icons-material';
import requestApi from '../../apis/apis';
import { toast } from 'sonner';

const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 1, label: 'Đã duyệt (Approved)', color: 'success' },
  { value: 2, label: 'Bị chặn (Banned)', color: 'error' },
  { value: 3, label: 'Có nghi vấn (Flagged)', color: 'warning' },
  { value: 0, label: 'Chờ duyệt (Pending)', color: 'default' },
];

export default function AdminProductManage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Dialog for Banning/Unbanning
  const [actionDialog, setActionDialog] = useState({ open: false, product: null, newStatus: 1 });
  const [reason, setReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [page, rowsPerPage, statusFilter, categoryFilter]);

  const fetchCategories = async () => {
    try {
      const res = await requestApi('categories', 'GET');
      setCategories(res.data.data || []);
    } catch (err) {
      console.error('Failed to fetch categories:', err);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: page + 1,
        size: rowsPerPage,
      });
      if (statusFilter !== '') params.append('status', statusFilter);
      if (categoryFilter !== '') params.append('categoryId', categoryFilter);

      const res = await requestApi(`products/admin/all?${params.toString()}`, 'GET');
      if (res.data?.data) {
        setProducts(res.data.data.items || []);
        if (res.data.data.items?.length > 0) {
          console.log('Sample Product Data:', res.data.data.items[0]);
        }
        setTotalItems(res.data.data.totalItems || 0);
      }
    } catch (err) {
      console.error('Failed to fetch products:', err);
      toast.error('Không thể tải danh sách sản phẩm');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const handleOpenActionDialog = (product, newStatus) => {
    setActionDialog({ open: true, product, newStatus });
    setReason(newStatus === 1 ? 'Hợp lệ sau khi Admin kiểm tra' : (product.rejectReason || 'Vi phạm chính sách cộng đồng'));
  };

  const handleCloseActionDialog = () => {
    setActionDialog({ open: false, product: null });
    setReason('');
  };

  const handleUpdateStatus = async () => {
    if (!reason.trim()) {
      toast.error('Vui lòng nhập lý do');
      return;
    }

    setActionLoading(true);
    try {
      await requestApi(`products/admin/${actionDialog.product.id}/status`, 'PUT', {
        status: actionDialog.newStatus,
        reason: reason,
      });
      toast.success(`Đã ${actionDialog.newStatus === 1 ? 'duyệt' : 'chặn'} sản phẩm thành công`);
      handleCloseActionDialog();
      fetchProducts();
    } catch (err) {
      toast.error('Cập nhật trạng thái thất bại');
      console.error(err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Bạn có chắc chắn muốn XÓA VĨNH VIỄN sản phẩm này không? Hành động này không thể hoàn tác.')) return;
    
    try {
      await requestApi(`products/admin/${productId}`, 'DELETE');
      toast.success('Đã xóa sản phẩm thành công');
      fetchProducts();
    } catch (err) {
      toast.error('Xóa sản phẩm thất bại');
    }
  };

  const getProp = (obj, propName) => {
    return obj[propName] !== undefined ? obj[propName] : obj[propName.charAt(0).toUpperCase() + propName.slice(1)];
  };

  const getStatusChip = (status) => {
    if (status === undefined || status === null) return <Chip label="Missing" color="default" size="small" />;
    
    // Đảm bảo status là số để so sánh
    const s = Number(status);
    const opt = STATUS_OPTIONS.find(o => o.value === s) || { label: `Unknown (${status})`, color: 'default' };
    return <Chip label={opt.label} color={opt.color} size="small" />;
  };

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom fontWeight="bold" color="primary">
        Quản Lý Sản Phẩm
      </Typography>

      <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Tìm kiếm theo tên sản phẩm..."
            size="small"
            sx={{ minWidth: 300 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search />
                </InputAdornment>
              ),
            }}
          />

          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Trạng thái</InputLabel>
            <Select
              value={statusFilter}
              label="Trạng thái"
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map(opt => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <FormControl size="small" sx={{ minWidth: 200 }}>
            <InputLabel>Danh mục</InputLabel>
            <Select
              value={categoryFilter}
              label="Danh mục"
              onChange={(e) => setCategoryFilter(e.target.value)}
            >
              <MenuItem value="">Tất cả danh mục</MenuItem>
              {categories.map(cat => (
                <MenuItem key={cat.id} value={cat.id}>{cat.name}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <Button 
            variant="outlined" 
            startIcon={<Refresh />} 
            onClick={() => { setPage(0); fetchProducts(); }}
          >
            Làm mới
          </Button>
        </Box>
      </Paper>

      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: 3 }}>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
            <CircularProgress />
          </Box>
        ) : (
          <>
            <Table stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell>ID</TableCell>
                  <TableCell>Sản phẩm</TableCell>
                  <TableCell>Người bán</TableCell>
                  <TableCell>Danh mục</TableCell>
                  <TableCell>Giá (VNĐ)</TableCell>
                  <TableCell>Trạng thái</TableCell>
                  <TableCell>Ngày tạo</TableCell>
                  <TableCell align="center">Hành động</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 3 }}>
                      Không tìm thấy sản phẩm nào
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((product) => (
                    <TableRow key={product.id} hover>
                      <TableCell>{product.id}</TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                          <Avatar 
                            src={(getProp(product, 'thumbnail') || '').split('|')[0]} 
                            variant="rounded"
                            sx={{ width: 40, height: 40, border: '1px solid #eee' }}
                          >
                            P
                          </Avatar>
                          <Box sx={{ maxWidth: 200 }}>
                            <Typography variant="body2" fontWeight="bold" noWrap>
                              {getProp(product, 'name')}
                            </Typography>
                          </Box>
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{getProp(product, 'storeName') || 'N/A'}</Typography>
                        <Typography variant="caption" color="text.secondary">ID: {getProp(product, 'storeId')}</Typography>
                      </TableCell>
                      <TableCell>{getProp(product, 'categoryName') || getProp(product, 'categoryId')}</TableCell>
                      <TableCell>{(getProp(product, 'price') || 0).toLocaleString()}</TableCell>
                      <TableCell>{getStatusChip(getProp(product, 'approvalStatus'))}</TableCell>
                      <TableCell>{new Date(getProp(product, 'createdAt')).toLocaleDateString()}</TableCell>
                      <TableCell align="center">
                        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 1 }}>
                          <Tooltip title="Xem chi tiết">
                            <IconButton size="small" onClick={() => window.open(`/products/${product.id}`, '_blank')}>
                              <Visibility fontSize="small" color="primary" />
                            </IconButton>
                          </Tooltip>
                          
                          {product.approvalStatus !== 1 && (
                            <Tooltip title="Duyệt (Unban)">
                              <IconButton 
                                size="small" 
                                color="success" 
                                onClick={() => handleOpenActionDialog(product, 1)}
                              >
                                <CheckCircleOutline fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                          {product.approvalStatus !== 2 && (
                            <Tooltip title="Chặn (Ban)">
                              <IconButton 
                                size="small" 
                                color="error" 
                                onClick={() => handleOpenActionDialog(product, 2)}
                              >
                                <BlockOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}

                          <Tooltip title="Xóa vĩnh viễn">
                            <IconButton 
                              size="small" 
                              sx={{ color: '#d32f2f' }} 
                              onClick={() => handleDeleteProduct(product.id)}
                            >
                              <DeleteOutline fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            <TablePagination
              component="div"
              count={totalItems}
              page={page}
              onPageChange={handleChangePage}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={handleChangeRowsPerPage}
              labelRowsPerPage="Số dòng mỗi trang:"
            />
          </>
        )}
      </TableContainer>

      {/* Action Dialog */}
      <Dialog open={actionDialog.open} onClose={handleCloseActionDialog} fullWidth maxWidth="sm">
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {actionDialog.newStatus === 1 ? <CheckCircleOutline color="success" /> : <BlockOutlined color="error" />}
          {actionDialog.newStatus === 1 ? 'Duyệt sản phẩm' : 'Chặn sản phẩm'}
        </DialogTitle>
        <DialogContent>
          <Box sx={{ mt: 1 }}>
            <Typography variant="body2" gutterBottom>
              Bạn đang thực hiện thay đổi trạng thái cho sản phẩm: <strong>{actionDialog.product?.name}</strong>
            </Typography>
            
            {actionDialog.product?.approvalStatus === 2 && actionDialog.newStatus === 1 && (
              <Alert severity="warning" sx={{ mb: 2 }}>
                Sản phẩm này hiện đang bị hệ thống chặn vì dính từ cấm. Việc Duyệt sẽ ghi đè lên kết quả quét tự động.
              </Alert>
            )}

            <TextField
              fullWidth
              label="Lý do / Ghi chú"
              multiline
              rows={3}
              margin="normal"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập lý do cho hành động này..."
            />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={handleCloseActionDialog} disabled={actionLoading}>Hủy</Button>
          <Button 
            variant="contained" 
            color={actionDialog.newStatus === 1 ? 'success' : 'error'}
            onClick={handleUpdateStatus}
            disabled={actionLoading}
            startIcon={actionLoading && <CircularProgress size={20} color="inherit" />}
          >
            Xác nhận {actionDialog.newStatus === 1 ? 'Duyệt' : 'Chặn'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
