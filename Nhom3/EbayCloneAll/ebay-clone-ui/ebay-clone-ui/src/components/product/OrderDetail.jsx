import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Box, Card, CardContent, Typography, Button, AppBar, Toolbar,
  IconButton, Alert, Divider, Container, Grid, Paper, CircularProgress,
} from '@mui/material';
import Timeline from '@mui/lab/Timeline';
import TimelineItem from '@mui/lab/TimelineItem';
import TimelineSeparator from '@mui/lab/TimelineSeparator';
import TimelineConnector from '@mui/lab/TimelineConnector';
import TimelineContent from '@mui/lab/TimelineContent';
import TimelineDot from '@mui/lab/TimelineDot';
import TimelineOppositeContent from '@mui/lab/TimelineOppositeContent';
import { ArrowBack, LocalShipping, CheckCircle, Place } from '@mui/icons-material';
import { toast } from 'sonner';
import { HUB_DISPUTE } from '../../constants/apiEndpoints';
import * as signalR from '@microsoft/signalr';

import requestApi from '../../apis/apis';
import DisputeChatPanel from '../common/DisputeChatPanel';

export function OrderDetail() { // 🔴 Bỏ { order } ở đây
  const navigate = useNavigate();
  const { id } = useParams(); // 🟢 Tự động lấy ID từ thanh địa chỉ (URL)

  const [order, setOrder] = useState(null);
  const [loadingData, setLoadingData] = useState(true); // State để xoay loading lúc đầu

  const [isConfirmed, setIsConfirmed] = useState(false);
  const [canReturn, setCanReturn] = useState(false);
  const [loading, setLoading] = useState(false);

  // Dispute panel state
  const [disputePanel, setDisputePanel] = useState(null); // { order, disputeId? }
  const disputeConnectionRef = useRef(null);
  const joinedOrderIdRef = useRef(null);
  const currentUserId = (() => {
    try { return JSON.parse(localStorage.getItem('user') || '{}')?.id || null; }
    catch { return null; }
  })();

  // 🟢 TỰ ĐỘNG GỌI API KHI MỞ TRANG
  // 🟢 TỰ ĐỘNG GỌI API KHI MỞ TRANG
  useEffect(() => {
    const fetchOrderData = async () => {
      try {
        console.log("Đang gọi API với ID:", id); // Log để kiểm tra xem ID có đúng là 1 không

        const response = await requestApi(`orders/confirm-detail/${id}`, 'GET');
        console.log("Dữ liệu BE trả về:", response.data); // Log xem dữ liệu có trả về không

        // Kiểm tra an toàn trước khi set dữ liệu
        if (response.data && response.data.data) {
          const data = response.data.data;
          setOrder(data);
          setIsConfirmed(data.canRate || data.statusBannerTitle?.toLowerCase().includes('hoàn thành'));
          setCanReturn(data.canReturn);
        } else {
          toast.error("Không tìm thấy dữ liệu đơn hàng");
        }
      } catch (error) {
        console.error("Lỗi tải chi tiết đơn:", error);
        toast.error("Lỗi khi kết nối đến máy chủ");
      } finally {
        // QUAN TRỌNG: Dù thành công hay thất bại, bắt buộc phải tắt loading
        setLoadingData(false);
      }
    };

    if (id) {
      fetchOrderData();
    } else {
      setLoadingData(false); // Nếu không có ID thì tắt loading luôn
    }
  }, [id]);

  useEffect(() => {
    const token = localStorage.getItem('accessToken');
    if (!token || !id) return undefined;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_DISPUTE, {
        accessTokenFactory: () => localStorage.getItem('accessToken'),
      })
      .withAutomaticReconnect()
      .build();
    disputeConnectionRef.current = connection;
    let isDisposed = false;

    const syncOrderGroup = async (targetOrderId) => {
      if (!targetOrderId || connection.state !== signalR.HubConnectionState.Connected) return;
      const orderId = String(targetOrderId);

      if (joinedOrderIdRef.current && joinedOrderIdRef.current !== orderId) {
        await connection.invoke('LeaveOrderGroup', joinedOrderIdRef.current).catch(() => { });
      }

      if (joinedOrderIdRef.current !== orderId) {
        await connection.invoke('JoinOrderGroup', orderId).catch(() => { });
        joinedOrderIdRef.current = orderId;
      }
    };

    connection.onreconnected(() => syncOrderGroup(id));

    connection.on('ReceiveDisputeListChanged', (payload) => {
      if (!payload?.orderId || Number(payload.orderId) !== Number(id)) return;

      setOrder((prev) => prev ? { ...prev, disputeId: payload.id } : prev);
      setDisputePanel((prev) => {
        if (!prev?.order || Number(prev.order.id) !== Number(payload.orderId)) return prev;
        return {
          ...prev,
          order: {
            ...prev.order,
            disputeId: payload.id,
          },
        };
      });
    });

    connection.start()
      .then(() => syncOrderGroup(id))
      .catch((err) => {
        if (isDisposed || err?.name === 'AbortError' || err?.message?.includes('stopped during negotiation')) {
          return;
        }
        console.error('Dispute SignalR connection failed:', err);
      });

    return () => {
      isDisposed = true;
      if (disputeConnectionRef.current === connection) {
        disputeConnectionRef.current = null;
      }

      if (connection.state !== signalR.HubConnectionState.Disconnected) {
        connection.stop().catch(() => { });
      }
      joinedOrderIdRef.current = null;
    };
  }, [id]);

  // ==================== HÀM GỌI API BACKEND ====================
  const handleConfirmReceipt = async () => {
    setLoading(true);
    try {
      const payload = { OrderId: Number(order.orderId) };
      const response = await requestApi('orders/confirm-receipt', 'POST', payload);

      if (response.status === 200 || response.data?.status?.toUpperCase() === "SUCCESS") {
        if (response.data?.data) {
          setOrder(response.data.data);
        }
        setIsConfirmed(response.data?.data?.canRate || true);
        setCanReturn(false);
        toast.success('Xác nhận đã nhận hàng thành công!');
      }
    } catch (error) {
      console.error('Lỗi xác nhận:', error);
      const errorMsg = error.response?.data?.message || 'Không thể xác nhận đơn hàng lúc này.';
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleReturnRefund = () => {
    setDisputePanel({
      order: {
        id: order.orderId,
        disputeId: order.disputeId || null
      }
    });
  };

  const handleRateProduct = () => {
    toast.info('Tính năng đánh giá đang được phát triển!');
  };

  // 🟢 Màn hình chờ trong lúc gọi API
  if (loadingData || !order) return <Box sx={{ p: 10, textAlign: 'center' }}><CircularProgress /></Box>;

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f4f6f8', pb: 15 }}>
      {/* Header hướng người dùng quay lại */}
      <AppBar position="sticky" color="inherit" elevation={1}>
        <Toolbar>
          <IconButton edge="start" onClick={() => navigate(-1)} sx={{ mr: 2 }}>
            <ArrowBack />
          </IconButton>
          <Typography variant="h6" fontWeight="600">Chi tiết đơn hàng #{order.orderId}</Typography>
        </Toolbar>
      </AppBar>

      {/* Banner Trạng thái động */}
      <Alert
        severity={isConfirmed ? 'success' : 'info'}
        icon={isConfirmed ? <CheckCircle /> : <LocalShipping />}
        sx={{ borderRadius: 0, mb: 2, '& .MuiAlert-message': { width: '100%' } }}
      >
        <Typography variant="subtitle1" fontWeight="bold">
          {isConfirmed ? 'Đơn hàng đã hoàn thành' : 'Đơn hàng đang được giao'}
        </Typography>
        <Typography variant="body2">
          {isConfirmed
            ? 'Cảm ơn bạn đã tin tưởng và mua sắm tại hệ thống!'
            : 'Vui lòng chỉ xác nhận khi bạn đã thực sự nhận được hàng.'}
        </Typography>
      </Alert>

      <Container maxWidth="md">
        {/* Lịch trình giao hàng (Chỉ hiện khi chưa xác nhận) */}
        {!isConfirmed && order.lastStatusDescription && (
          <Card sx={{ mb: 2, borderRadius: 3 }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <LocalShipping color="primary" fontSize="small" /> Theo dõi đơn hàng {order.carrierName ? `(${order.carrierName})` : ''}
              </Typography>

              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Mã vận đơn:</strong> {order.trackingNumber || 'Chưa cập nhật'}
              </Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>
                <strong>Trạng thái mới nhất:</strong> {order.lastStatusDescription}
              </Typography>
              {order.lastStatusTime && (
                <Typography variant="caption" color="text.secondary">
                  Cập nhật lúc: {new Date(order.lastStatusTime).toLocaleString('vi-VN')}
                </Typography>
              )}
            </CardContent>
          </Card>
        )}

        {/* Địa chỉ nhận hàng */}
        <Card sx={{ mb: 2, borderRadius: 3 }}>
          <CardContent>
            <Typography variant="subtitle1" fontWeight="bold" gutterBottom>Địa chỉ nhận hàng</Typography>
            <Typography variant="body2" fontWeight="600">{order.recipientName}</Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{order.recipientPhone}</Typography>
            <Typography variant="body2" color="text.secondary">{order.fullAddress}</Typography>
          </CardContent>
        </Card>

        {/* Danh sách sản phẩm trong đơn */}
        <Card sx={{ mb: 2, borderRadius: 3 }}>
          <CardContent>
            <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2 }}>Sản phẩm</Typography>
            {order.items?.map((item, index) => (
              <Box key={item.productId} sx={{ mb: index !== order.items.length - 1 ? 2 : 0 }}>
                <Box sx={{ display: 'flex', gap: 2 }}>
                  <Box
                    component="img"
                    src={
                      item.productImage
                        ? (item.productImage.startsWith('http') ? item.productImage : `/${item.productImage}`)
                        : 'https://via.placeholder.com/80'
                    }
                    sx={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 2, border: '1px solid #eee' }}
                  />
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" fontWeight="500" noWrap>{item.productName}</Typography>
                    <Typography variant="caption" color="text.secondary">{item.variantName}</Typography>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 1 }}>
                      <Typography variant="body2">x{item.quantity}</Typography>
                      <Typography variant="body2" color="error.main" fontWeight="bold">
                        ${item.unitPrice?.toFixed(2)}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
                {index !== order.items.length - 1 && <Divider sx={{ mt: 2 }} />}
              </Box>
            ))}
          </CardContent>
        </Card>

        {/* Tổng kết tiền thanh toán */}
        <Card sx={{ mb: 2, borderRadius: 3 }}>
          <CardContent>
            <Grid container spacing={1.5}>
              <Grid item xs={6}><Typography variant="body2" color="text.secondary">Tạm tính</Typography></Grid>
              <Grid item xs={6}><Typography variant="body2" textAlign="right">${order.subTotal?.toFixed(2)}</Typography></Grid>
              <Grid item xs={6}><Typography variant="body2" color="text.secondary">Phí vận chuyển</Typography></Grid>
              <Grid item xs={6}><Typography variant="body2" textAlign="right">${order.shippingFee?.toFixed(2)}</Typography></Grid>
              <Grid item xs={12}><Divider /></Grid>
              <Grid item xs={6}><Typography variant="subtitle1" fontWeight="bold">Tổng thanh toán</Typography></Grid>
              <Grid item xs={6}>
                <Typography variant="subtitle1" color="error.main" fontWeight="bold" textAlign="right">
                  ${order.totalPayment?.toFixed(2)}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      </Container>

      {/* Action Bar cố định dưới cùng để người dùng dễ thao tác */}
      <Paper
        elevation={10}
        sx={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          p: 2, borderRadius: '20px 20px 0 0', zIndex: 1000
        }}
      >
        <Container maxWidth="md">
          {isConfirmed ? (
            <Button variant="contained" fullWidth size="large" onClick={handleRateProduct} sx={{ borderRadius: 2, py: 1.5 }}>
              Đánh giá sản phẩm
            </Button>
          ) : (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              {order.status >= 1 && order.status <= 5 && (
                <Button
                  variant="contained"
                  color={order.status >= 4 ? "success" : "primary"}
                  fullWidth size="large"
                  onClick={handleConfirmReceipt}
                  disabled={loading}
                  sx={{ borderRadius: 2, py: 1.5, fontWeight: 'bold' }}
                >
                  {loading ? <CircularProgress size={24} color="inherit" /> :
                    (order.status >= 4 ? 'Đã nhận được hàng' : 'Xác nhận sớm')}
                </Button>
              )}
            </Box>
          )}
        </Container>
      </Paper>

      {/* ── Dispute Chat Panel ── */}
      {disputePanel && (
        <DisputeChatPanel
          open={!!disputePanel}
          onClose={() => setDisputePanel(null)}
          order={disputePanel.order}
          role="buyer"
          currentUserId={currentUserId}
          onDisputeCreated={(createdDispute) => {
            if (!createdDispute?.id) return;
            setOrder((prev) => prev ? { ...prev, disputeId: createdDispute.id } : prev);
            setDisputePanel({
              order: {
                id: createdDispute.orderId,
                disputeId: createdDispute.id,
              },
            });
          }}
        />
      )}
    </Box>
  );
}
