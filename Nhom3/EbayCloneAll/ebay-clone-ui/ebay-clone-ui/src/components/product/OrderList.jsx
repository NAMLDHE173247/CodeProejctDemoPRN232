import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Box,
  TextField,
  InputAdornment,
  Typography,
  Chip,
  Button,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Select,
  MenuItem,
  InputBase,
  IconButton,
  TablePagination,
} from '@mui/material';
import { Package } from 'lucide-react';
import { toast } from 'sonner';
import GavelIcon from '@mui/icons-material/Gavel';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import ShoppingCartCheckoutIcon from '@mui/icons-material/ShoppingCartCheckout';
import VisibilityIcon from '@mui/icons-material/Visibility';
import HistoryIcon from '@mui/icons-material/History';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import ShoppingBagIcon from '@mui/icons-material/ShoppingBag';
import RssFeedIcon from '@mui/icons-material/RssFeed';
import PeopleIcon from '@mui/icons-material/People';
import SellIcon from '@mui/icons-material/Sell';
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar';
import CollectionsIcon from '@mui/icons-material/Collections';
import SettingsIcon from '@mui/icons-material/Settings';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import * as signalR from '@microsoft/signalr';
import { HUB_DISPUTE } from '../../constants/apiEndpoints';

import requestApi from '../../apis/apis';
import DisputeChatPanel from '../common/DisputeChatPanel';
import UserNavbar from '../UserNavbar';
import UserFooter from '../UserFooter';

const F = { fontFamily: '"Market Sans", Arial, sans-serif' };

const ORDER_STATUS_TEXT = {
  1: 'Chờ thanh toán',
  2: 'Chờ xác nhận',
  3: 'Đang chuẩn bị',
  4: 'Đang giao hàng',
  5: 'Đã giao đến',
  6: 'Hoàn thành',
  7: 'Đã hoàn tiền',
  8: 'Đã hủy (Buyer)',
  9: 'Đã hủy (Seller)',
  10: 'Đã hủy (Admin)',
  11: 'Chờ trả hàng',
  12: 'Từ chối trả hàng',
  13: 'Đang trả hàng',
  14: 'Đã trả hàng',
  15: 'Đang tranh chấp',
};

const ORDER_STATUS_STYLE = {
  1: { color: '#B45309', bg: '#FEF3C7' },
  2: { color: '#1D4ED8', bg: '#DBEAFE' },
  3: { color: '#0369A1', bg: '#E0F2FE' },
  4: { color: '#7C3AED', bg: '#EDE9FE' },
  5: { color: '#1D4ED8', bg: '#DBEAFE' },
  6: { color: '#15803D', bg: '#DCFCE7' },
  7: { color: '#DC2626', bg: '#FEE2E2' },
  8: { color: '#DC2626', bg: '#FEE2E2' },
  9: { color: '#DC2626', bg: '#FEE2E2' },
  10: { color: '#DC2626', bg: '#FEE2E2' },
  11: { color: '#B45309', bg: '#FEF3C7' },
  12: { color: '#DC2626', bg: '#FEE2E2' },
  13: { color: '#B45309', bg: '#FEF3C7' },
  14: { color: '#4B5563', bg: '#F3F4F6' },
  15: { color: '#DC2626', bg: '#FEE2E2' },
};

export function OrderList() {
  const location = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [tabValue, setTabValue] = useState(location.state?.defaultTab || 1); // 0: Chờ xác nhận, 1: Tất cả đơn hàng, 2: Tranh chấp
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);
  const [disputePanel, setDisputePanel] = useState(null);

  // Pagination state
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(5);

  const disputeConnectionRef = useRef(null);
  const joinedOrderIdsRef = useRef(new Set());
  const ordersRef = useRef([]);

  const currentUserId = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}')?.id || null; }
    catch { return null; }
  })();

  const fetchOrders = async () => {
    setLoading(true);
    try {
      // 0: Awaiting, 1 & 2: History (Disputes are filtered from history)
      const endpoint = tabValue === 0 ? 'orders/awaiting-confirmation' : 'orders/history';
      const response = await requestApi(endpoint, 'GET');
      setOrders(response.data?.data || []);
      setPage(0); // Reset to first page on tab change
    } catch (error) {
      console.error('Fetch orders error:', error);
      toast.error('Không thể tải danh sách đơn hàng');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [tabValue]);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  const syncOrderGroups = async (connection, nextOrderIds) => {
    if (!connection || connection.state !== signalR.HubConnectionState.Connected) return;
    const nextIds = new Set(nextOrderIds.map((id) => String(id)).filter(Boolean));
    const joinedIds = joinedOrderIdsRef.current;

    for (const orderId of joinedIds) {
      if (!nextIds.has(orderId)) {
        await connection.invoke('LeaveOrderGroup', orderId).catch(() => { });
        joinedIds.delete(orderId);
      }
    }
    for (const orderId of nextIds) {
      if (!joinedIds.has(orderId)) {
        await connection.invoke('JoinOrderGroup', orderId).catch(() => { });
        joinedIds.add(orderId);
      }
    }
  };

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token) return undefined;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_DISPUTE, {
        accessTokenFactory: () => localStorage.getItem('accessToken'),
      })
      .withAutomaticReconnect()
      .build();

    disputeConnectionRef.current = connection;
    let isDisposed = false;

    connection.onreconnected(() => syncOrderGroups(connection, ordersRef.current.map((item) => item.id)));

    connection.on('ReceiveDisputeListChanged', (payload) => {
      if (!payload?.orderId || !payload?.id) return;
      setOrders((prev) => prev.map((item) => (
        Number(item.id) === Number(payload.orderId)
          ? { ...item, disputeId: payload.id, status: 15 }
          : item
      )));
      setDisputePanel((prev) => {
        if (!prev?.order || Number(prev.order.id) !== Number(payload.orderId)) return prev;
        return { ...prev, order: { ...prev.order, disputeId: payload.id } };
      });
    });

    connection.start()
      .then(() => syncOrderGroups(connection, ordersRef.current.map((item) => item.id)))
      .catch((err) => {
        if (isDisposed || err?.name === 'AbortError' || err?.message?.includes('stopped during negotiation')) return;
        console.error('Dispute SignalR connection failed:', err);
      });

    return () => {
      isDisposed = true;
      if (disputeConnectionRef.current === connection) disputeConnectionRef.current = null;
      if (connection.state !== signalR.HubConnectionState.Disconnected) connection.stop().catch(() => { });
      joinedOrderIdsRef.current.clear();
    };
  }, []);

  useEffect(() => {
    syncOrderGroups(disputeConnectionRef.current, orders.map((item) => item.id));
  }, [orders]);

  const filteredOrders = orders.filter((order) => {
    const matchSearch = order.id?.toString().toLowerCase().includes(searchQuery.toLowerCase());
    const matchDisputeTab = tabValue !== 2 || Boolean(order.disputeId || Number(order.status) === 15);
    return matchSearch && matchDisputeTab;
  });

  // Calculate paginated orders
  const paginatedOrders = filteredOrders.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const sidebarItems = [
    { text: 'Recently viewed', icon: <HistoryIcon fontSize="small" /> },
    { text: 'Bids & offers', icon: <GavelIcon fontSize="small" /> },
    { text: 'Watchlist', icon: <FavoriteBorderIcon fontSize="small" /> },
    { text: 'Purchases', icon: <ShoppingBagIcon fontSize="small" />, active: true },
    { text: 'Saved feed', icon: <RssFeedIcon fontSize="small" /> },
    { text: 'Saved searches', icon: <SearchIcon fontSize="small" /> },
    { text: 'Saved sellers', icon: <PeopleIcon fontSize="small" /> },
    { text: 'Selling', icon: <SellIcon fontSize="small" />, hasExpand: true },
    { text: 'My Garage', icon: <DirectionsCarIcon fontSize="small" /> },
    { text: 'My Collection', icon: <CollectionsIcon fontSize="small" /> },
    { text: 'Preferences', icon: <SettingsIcon fontSize="small" /> },
    { text: 'PSA Vault', icon: <VerifiedUserIcon fontSize="small" /> },
  ];

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  return (
    <Box sx={{ bgcolor: '#fff', minHeight: '100vh', ...F }}>
      <UserNavbar />

      <Box sx={{ maxWidth: 1400, mx: 'auto', px: { xs: 2, md: 4 }, py: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 700, mb: 4, color: '#191919', ...F, fontSize: '2rem' }}>
          My eBay
        </Typography>

        <Box sx={{ display: 'flex', gap: 4 }}>
          {/* SIDEBAR */}
          <Box sx={{ width: 220, flexShrink: 0, display: { xs: 'none', lg: 'block' } }}>
            <List disablePadding>
              {sidebarItems.map((item) => (
                <ListItem key={item.text} disablePadding sx={{ mb: 0.5 }}>
                  <ListItemButton
                    sx={{
                      py: 0.75,
                      px: 1.5,
                      borderRadius: '4px',
                      bgcolor: item.active ? '#e5e5e5' : 'transparent',
                      '&:hover': { bgcolor: '#f5f5f5' },
                    }}
                  >
                    <ListItemText
                      primary={item.text}
                      primaryTypographyProps={{ fontSize: '14px', fontWeight: item.active ? 700 : 400, color: '#191919', ...F }}
                    />
                    {item.hasExpand && <ExpandMoreIcon sx={{ fontSize: 18, color: '#767676' }} />}
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          </Box>

          {/* MAIN CONTENT */}
          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
            {/* Header Area */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h5" sx={{ fontWeight: 700, color: '#191919', ...F, fontSize: '1.5rem' }}>
                Purchases
              </Typography>
              <Box sx={{ display: 'flex', border: '1px solid #767676', borderRadius: '4px', overflow: 'hidden', width: 400, bgcolor: '#fff' }}>
                <InputBase
                  placeholder="Search your orders"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  sx={{ flexGrow: 1, px: 1.5, py: 0.5, fontSize: '14px', ...F }}
                />
                <Button
                  variant="contained"
                  sx={{
                    bgcolor: '#3665f3', color: '#fff', borderRadius: 0, textTransform: 'none', fontWeight: 700,
                    fontSize: '14px', px: 3, boxShadow: 'none', '&:hover': { bgcolor: '#2952d9', boxShadow: 'none' }, ...F,
                  }}
                  onClick={() => setPage(0)}
                >
                  Search
                </Button>
              </Box>
            </Box>

            {/* Filters (Simplified to 3) */}
            <Box sx={{ display: 'flex', gap: 1, mb: 3, flexWrap: 'wrap' }}>
              {[
                { label: 'Tất cả đơn hàng', value: 1 },
                { label: 'Chờ xác nhận', value: 0 },
                { label: 'Tranh chấp', value: 2 },
              ].map((filter) => (
                <Button
                  key={filter.label}
                  onClick={() => setTabValue(filter.value)}
                  sx={{
                    borderRadius: '20px', px: 2, py: 1, fontSize: '13px', textTransform: 'none', border: '1px solid',
                    borderColor: tabValue === filter.value ? '#191919' : '#e5e5e5',
                    bgcolor: tabValue === filter.value ? '#191919' : 'transparent',
                    color: tabValue === filter.value ? '#fff' : '#191919',
                    fontWeight: tabValue === filter.value ? 700 : 400,
                    whiteSpace: 'nowrap',
                    '&:hover': { bgcolor: tabValue === filter.value ? '#333' : '#f5f5f5', borderColor: tabValue === filter.value ? '#333' : '#d5d5d5' },
                    ...F,
                  }}
                >
                  {filter.label}
                </Button>
              ))}
            </Box>

            {/* Orders Section */}
            <Box sx={{ mb: 6 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2, borderBottom: '1px solid #e5e5e5', pb: 1 }}>
                <Typography sx={{ fontWeight: 700, fontSize: '18px', color: '#191919', ...F }}>Orders</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Typography sx={{ fontSize: '12px', color: '#767676', ...F }}>See orders:</Typography>
                  <Select
                    value="all" size="small"
                    sx={{ fontSize: '12px', height: 30, '& .MuiOutlinedInput-notchedOutline': { border: 'none' }, fontWeight: 700, ...F }}
                  >
                    <MenuItem value="all" sx={{ fontSize: '12px', ...F }}>All</MenuItem>
                  </Select>
                </Box>
              </Box>

              {loading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}><CircularProgress size={32} /></Box>
              ) : filteredOrders.length === 0 ? (
                <Box sx={{ py: 10, textAlign: 'center' }}>
                  <Typography sx={{ color: '#767676', fontSize: '16px', ...F }}>No orders were found</Typography>
                </Box>
              ) : (
                <Paper elevation={0} sx={{ border: '1px solid #e5e5e5', borderRadius: '8px', overflow: 'hidden' }}>
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow sx={{ bgcolor: '#f9f9f9' }}>
                          {['Order #', 'Seller', 'Date', 'Items', 'Total', 'Status', 'Actions'].map((h) => (
                            <TableCell key={h} sx={{ fontWeight: 700, fontSize: '13px', color: '#191919', borderBottom: '1px solid #e5e5e5', ...F }}>{h}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {paginatedOrders.map((order) => {
                          const statusStyle = ORDER_STATUS_STYLE[order.status] || { color: '#6B7280', bg: '#F3F4F6' };
                          const statusText = ORDER_STATUS_TEXT[order.status] || 'Processing';
                          const hasDispute = Boolean(order.disputeId || Number(order.status) === 15);
                          const canDispute = Number(order.status) === 5 || hasDispute;

                          return (
                            <TableRow key={order.id} hover sx={{ '&:last-child td': { border: 0 } }}>
                              <TableCell sx={{ fontWeight: 700, color: '#3665f3', ...F }}>#{order.id}</TableCell>
                              <TableCell sx={{ fontSize: '14px', ...F }}>{order.sellerName || 'eBay Store'}</TableCell>
                              <TableCell sx={{ fontSize: '14px', color: '#767676', ...F }}>
                                {order.orderDate ? new Date(order.orderDate).toLocaleDateString('vi-VN') : 'N/A'}
                              </TableCell>
                              <TableCell sx={{ fontSize: '14px', ...F }}>{order.totalItems || 0} items</TableCell>
                              <TableCell sx={{ fontSize: '14px', fontWeight: 700, color: '#191919', ...F }}>
                                ${order.total?.toFixed(2) || '0.00'}
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={statusText} size="small"
                                  sx={{ bgcolor: hasDispute ? '#FEE2E2' : statusStyle.bg, color: hasDispute ? '#B91C1C' : statusStyle.color, fontWeight: 700, fontSize: '11px', ...F }}
                                />
                              </TableCell>
                              <TableCell>
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                  <IconButton component={Link} to={`/order/${order.id}`} size="small" sx={{ color: '#3665f3' }}>
                                    <VisibilityIcon fontSize="small" />
                                  </IconButton>
                                  {canDispute && (
                                    <IconButton
                                      size="small"
                                      onClick={() => setDisputePanel({ order: { id: order.id, disputeId: order.disputeId || null } })}
                                      sx={{ color: '#dc2626' }}
                                    ><GavelIcon fontSize="small" /></IconButton>
                                  )}
                                </Box>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <TablePagination
                    rowsPerPageOptions={[5, 10, 25]}
                    component="div"
                    count={filteredOrders.length}
                    rowsPerPage={rowsPerPage}
                    page={page}
                    onPageChange={handleChangePage}
                    onRowsPerPageChange={handleChangeRowsPerPage}
                    sx={{ borderTop: '1px solid #e5e5e5', ...F }}
                  />
                </Paper>
              )}
            </Box>
          </Box>
        </Box>
      </Box>

      {disputePanel && (
        <DisputeChatPanel
          open={!!disputePanel}
          onClose={() => setDisputePanel(null)}
          order={disputePanel.order}
          role="buyer"
          currentUserId={currentUserId}
          onDisputeCreated={(createdDispute) => {
            if (!createdDispute?.id) { fetchOrders(); return; }
            setOrders((prev) => prev.map((item) => (
              Number(item.id) === Number(createdDispute.orderId)
                ? { ...item, disputeId: createdDispute.id, status: 15 }
                : item
            )));
            setDisputePanel({ order: { id: createdDispute.orderId, disputeId: createdDispute.id } });
          }}
        />
      )}

      <UserFooter />
    </Box>
  );
}
