import { useState, useEffect, useRef } from 'react';
import {
    Box, Typography, Button, TextField, Dialog, DialogTitle, DialogContent,
    DialogActions, Chip, Divider, IconButton, CircularProgress, MenuItem,
    Select, FormControl, InputLabel, Paper, Tooltip, Tabs, Tab,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import GavelIcon from '@mui/icons-material/Gavel';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import LocalShippingIcon from '@mui/icons-material/LocalShipping';
import RefreshIcon from '@mui/icons-material/Refresh';
import ImageIcon from '@mui/icons-material/Image';
import {
    getDisputeLogs, getDisputeBuyerSellerDetail,
    sellerContactBuyer, sellerProvideTracking,
    buyerRespond, escalateToAdmin,
    cancelDisputeBuyerSeller,
    createDisputeBuyerSeller,
    buyerContactSeller,
    uploadDisputeImage,
    sellerRefundResponse,
    addEvidenceBuyerSeller,
} from '../../apis/disputeBuyerSellerApi';
import { BASE_SERVER_URL, HUB_DISPUTE } from '../../constants/apiEndpoints';
import requestApi from '../../apis/apis';
import { toast } from 'sonner';
import * as signalR from '@microsoft/signalr';

// ─── Status badge ─────────────────────────────────────────────────────────────
const STATUS_COLOR = {
    Pending: { bg: '#FEF3C7', color: '#D97706' },
    AwaitingSellerTracking: { bg: '#DBEAFE', color: '#2563EB' },
    TrackingProvided: { bg: '#D1FAE5', color: '#059669' },
    ReplacementSent: { bg: '#D1FAE5', color: '#059669' },
    RefundRequested: { bg: '#FEE2E2', color: '#DC2626' },
    RefundApproved: { bg: '#D1FAE5', color: '#059669' },
    RefundDenied: { bg: '#FEE2E2', color: '#DC2626' },
    PartialRefundOffered: { bg: '#FEF3C7', color: '#D97706' },
    EscalatedToAdmin: { bg: '#EDE9FE', color: '#7C3AED' },
    AdminDecisionMade: { bg: '#EDE9FE', color: '#7C3AED' },
    Processing: { bg: '#DBEAFE', color: '#2563EB' },
    Resolved: { bg: '#D1FAE5', color: '#059669' },
    Rejected: { bg: '#FEE2E2', color: '#DC2626' },
    Cancelled: { bg: '#F3F4F6', color: '#6B7280' },
    Appealed: { bg: '#FEF3C7', color: '#D97706' },
};

const STATUS_VI = {
    Pending: "Chờ xử lý",
    AwaitingSellerTracking: "Chờ tracking từ người bán",
    TrackingProvided: "Đã có tracking",
    ReplacementSent: "Đã gửi hàng thay thế",
    RefundRequested: "Đã yêu cầu hoàn tiền",
    RefundApproved: "Đã hoàn tiền cho buyer",
    RefundDenied: "Từ chối hoàn tiền",
    PartialRefundOffered: "Đề xuất hoàn một phần",
    EscalatedToAdmin: "Đã nhờ Admin can thiệp",
    AdminDecisionMade: "Admin đã quyết định",
    Processing: "Đang được xử lý",
    Resolved: "Đã giải quyết",
    Rejected: "Bị từ chối",
    Cancelled: "Đã hủy",
    Appealed: "Đang kháng cáo",
};

const ADMIN_ACTIVE_STATUSES = ['EscalatedToAdmin', 'Processing', 'ReviewingAppeal', 'Appealed'];
const ADMIN_DONE_STATUSES = ['Resolved', 'Rejected', 'AdminDecisionMade'];

const normalizeText = (value) => {
    if (value === null || value === undefined) return '';

    const text = String(value);

    try {
        return decodeURIComponent(escape(text));
    } catch {
        return text;
    }
};

const normalizeImageUrl = (value) => {
    const text = String(value || '');

    if (!text) return '';
    if (text.startsWith('/uploads/')) return `${BASE_SERVER_URL}${text}`;
    if (text.startsWith('http://localhost:5246/')) {
        const path = text.replace('http://localhost:5246', '');
        return `${BASE_SERVER_URL}${path}`;
    }

    return text;
};

const pickFirstTruthy = (...values) => values.find((value) => {
    if (typeof value === 'string') return value.trim();
    return Boolean(value);
});

const getAdminDisplayName = (dispute, logs = []) => {
    const directName = pickFirstTruthy(
        dispute?.assignedAdminName,
        dispute?.adminName,
        dispute?.adminFullName,
        dispute?.takenByName,
        dispute?.processingAdminName,
        dispute?.handledByName,
        dispute?.resolvedByName,
        dispute?.reviewedByName,
        dispute?.admin?.fullName,
        dispute?.assignedAdmin?.fullName,
    );

    if (directName) return directName;

    const adminLog = [...logs].reverse().find((log) => {
        const role = String(log?.performedByRole || '').toLowerCase();
        const name = String(log?.performedByName || '').toLowerCase();
        const action = String(log?.action || '').toLowerCase();
        return role.includes('admin') || name.includes('admin') || action.includes('admin');
    });

    return adminLog?.performedByName || '';
};

const getAdminDecisionText = (dispute) => pickFirstTruthy(
    dispute?.adminDecision,
    dispute?.decision,
    dispute?.resolutionResult,
    dispute?.result,
    dispute?.finalResult,
    dispute?.adminResolution,
);

function AdminResolutionBanner({ dispute, logs }) {
    if (!dispute) return null;

    if (dispute.status === 'Cancelled') {
        return (
            <Paper
                sx={{
                    mx: 3,
                    mt: 1.5,
                    mb: 0,
                    p: 1.5,
                    bgcolor: '#F3F4F6',
                    border: '1px solid #D1D5DB',
                    borderRadius: 2,
                }}
            >
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.2 }}>
                    <CheckCircleIcon sx={{ color: '#6B7280', fontSize: 18, mt: '2px' }} />
                    <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle2" fontWeight={700} color="#374151">
                            Tranh chấp đã được hủy
                        </Typography>
                        <Typography variant="body2" fontSize="0.82rem" color="text.secondary" sx={{ mt: 0.3 }}>
                            Người mua đã chủ động rút lại yêu cầu tranh chấp. Quá trình khiếu nại kết thúc.
                        </Typography>
                    </Box>
                </Box>
            </Paper>
        );
    }

    const adminName = normalizeText(getAdminDisplayName(dispute, logs));
    const decisionText = normalizeText(getAdminDecisionText(dispute));
    // Resolved by Admin (exclude Cancelled here since we handled it above)
    const isResolvedByAdmin = Boolean(dispute?.resolvedAt || decisionText || (ADMIN_DONE_STATUSES.includes(dispute.status) && dispute.status !== 'Cancelled'));
    const isUnderAdminReview = Boolean(
        dispute?.escalatedToAdmin
        || ADMIN_ACTIVE_STATUSES.includes(dispute.status)
        || (adminName && !isResolvedByAdmin)
    );

    if (!isResolvedByAdmin && !isUnderAdminReview) return null;

    const cfg = isResolvedByAdmin
        ? {
            bg: '#ECFDF5',
            border: '#86EFAC',
            iconColor: '#059669',
            title: 'Admin đã giải quyết tranh chấp',
            subtitle: adminName
                ? `${adminName} đã hoàn tất xử lý tranh chấp này.`
                : 'Tranh chấp này đã được admin xử lý xong.',
        }
        : {
            bg: '#EFF6FF',
            border: '#93C5FD',
            iconColor: '#2563EB',
            title: 'Admin đang giải quyết tranh chấp',
            subtitle: adminName
                ? `${adminName} đang tiếp nhận và xử lý tranh chấp này.`
                : 'Tranh chấp đã được chuyển lên admin và đang được xử lý.',
        };

    return (
        <Paper
            sx={{
                mx: 3,
                mt: 1.5,
                mb: 0,
                p: 1.5,
                bgcolor: cfg.bg,
                border: `1px solid ${cfg.border}`,
                borderRadius: 2,
            }}
        >
            <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.2 }}>
                <CheckCircleIcon sx={{ color: cfg.iconColor, fontSize: 18, mt: '2px' }} />
                <Box sx={{ minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={700} color="#111827">
                        {normalizeText(cfg.title)}
                    </Typography>
                    <Typography variant="body2" fontSize="0.82rem" color="text.secondary" sx={{ mt: 0.3 }}>
                        {normalizeText(cfg.subtitle)}
                    </Typography>
                    {decisionText && (
                        <Typography variant="body2" fontSize="0.82rem" color="#065F46" sx={{ mt: 0.8, whiteSpace: 'pre-line' }}>
                            <b>Kết quả:</b> {decisionText}
                        </Typography>
                    )}
                </Box>
            </Box>
        </Paper>
    );
}

function StatusBadge({ status }) {
    const cfg = STATUS_COLOR[status] || { bg: '#F3F4F6', color: '#6B7280' };
    const labelText = normalizeText(STATUS_VI[status] || status);
    return (
        <Chip
            size="small"
            label={labelText}
            sx={{ bgcolor: cfg.bg, color: cfg.color, fontWeight: 700, fontSize: '0.72rem', border: `1px solid ${cfg.color}33` }}
        />
    );
}

// ─── Helper to detect active evidence request ───────────────────────────────
const getActiveEvidenceRequest = (logs, role, currentUserId) => {
    if (!logs || logs.length === 0) return null;

    for (let i = logs.length - 1; i >= 0; i--) {
        const log = logs[i];
        const action = normalizeText(log.action || '');

        const isRequestForBuyer = action.includes('Admin yêu cầu') && (action.includes('Buyer') || action.includes('Cả hai bên'));
        const isRequestForSeller = action.includes('Admin yêu cầu') && (action.includes('Seller') || action.includes('Cả hai bên'));

        const isRequestForMe = (role === 'buyer' && isRequestForBuyer) || (role === 'seller' && isRequestForSeller);

        if (isRequestForMe) {
            const hasFulfilled = logs.slice(i + 1).some(l =>
                Number(l.performedById) === Number(currentUserId) &&
                (l.note?.startsWith('data:image') || l.note?.startsWith('[IMAGE]'))
            );

            if (!hasFulfilled) return log;
            return null;
        }
    }
    return null;
};

// ─── Log bubble (used as chat messages) ──────────────────────────────────────
function LogBubble({ log, currentUserId, uploading = false }) {
    // Fix potential type mismatch (string vs number)
    const isMe = Number(log.performedById) === Number(currentUserId);
    const isImage = log.note && (log.note.startsWith('data:image') || log.note.startsWith('[IMAGE]'));
    let imageSrc = null;
    if (isImage) {
        imageSrc = normalizeImageUrl(log.note.startsWith('[IMAGE]') ? log.note.slice(7) : log.note);
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: isMe ? 'row-reverse' : 'row', mb: 1.5, gap: 1, alignItems: 'flex-end' }}>
            <Box sx={{
                maxWidth: '72%',
                bgcolor: isMe ? '#2563EB' : '#F3F4F6',
                color: isMe ? '#fff' : '#111827',
                borderRadius: isMe ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
                px: isImage ? 0.5 : 2, py: isImage ? 0.5 : 1.2,
                overflow: 'hidden',
                opacity: uploading ? 0.8 : 1,
            }}>
                {/* Sender name — only show for the other side */}
                {!isMe && (
                    <Typography variant="body2" sx={{ fontSize: '0.75rem', fontWeight: 600, opacity: 0.65, mb: 0.3, px: isImage ? 1.5 : 0 }}>
                        {normalizeText(log.performedByName || 'User')}
                    </Typography>
                )}

                {/* Message content */}
                {isImage ? (
                    <Box sx={{ position: 'relative', display: 'inline-block' }}>
                        <Box
                            component="img"
                            src={imageSrc}
                            alt="ảnh đính kèm"
                            sx={{
                                maxWidth: 240, maxHeight: 240, borderRadius: 2, display: 'block',
                                cursor: uploading ? 'default' : 'pointer'
                            }}
                            onClick={() => !uploading && window.open(imageSrc, '_blank')}
                        />
                        {uploading && (
                            <CircularProgress
                                size={24}
                                sx={{ position: 'absolute', top: '50%', left: '50%', marginTop: '-12px', marginLeft: '-12px', color: '#fff' }}
                            />
                        )}
                    </Box>
                ) : (
                    <Typography variant="body2" sx={{ fontSize: '0.87rem', whiteSpace: 'pre-line' }}>
                        {normalizeText(log.note || log.action)}
                    </Typography>
                )}

                {/* Timestamp */}
                <Typography variant="body2" sx={{ fontSize: '0.68rem', opacity: 0.55, mt: 0.3, textAlign: 'right', px: isImage ? 1 : 0 }}>
                    {log.createdAt ? new Date(log.createdAt).toLocaleString('vi-VN') : ''}
                </Typography>
            </Box>
        </Box>
    );
}

function CreateDisputeForm({ orderId, onCreated, onClose }) {
    const [form, setForm] = useState({
        orderId: orderId || '',
        reason: '',
        description: '',
        disputeType: 'ItemNotReceived',
        productId: '',
    });
    const [images, setImages] = useState([]);
    const [productName, setProductName] = useState('');
    const [loading, setLoading] = useState(false);
    const [fetchingOrder, setFetchingOrder] = useState(false);

    useEffect(() => {
        if (!orderId) return;
        const fetchOrderItems = async () => {
            setFetchingOrder(true);
            try {
                const result = await requestApi(`orders/confirm-detail/${orderId}`, "GET");
                const items = result?.data?.data?.items || [];
                if (items.length > 0) {
                    const firstItem = items[0];
                    setForm(f => ({ ...f, productId: firstItem.productId || firstItem.id }));
                    setProductName(firstItem.productName || firstItem.name || `Sản phẩm #${firstItem.productId || firstItem.id}`);
                }
            } catch (err) {
                console.error("Failed to fetch order details for dispute:", err);
            } finally {
                setFetchingOrder(false);
            }
        };
        fetchOrderItems();
    }, [orderId]);

    const handleImageUpload = async (e) => {
        const files = e.target.files;
        if (!files) return;

        for (const file of Array.from(files)) {
            if (file.size > 5 * 1024 * 1024) {
                toast.error(`Ảnh ${file.name} vượt quá 5MB`);
                continue;
            }

            const formData = new FormData();
            formData.append('file', file);

            try {
                setLoading(true);
                const res = await uploadDisputeImage(formData);
                const url = res?.data?.data?.Url || res?.data?.data?.url;
                if (url) {
                    setImages((prev) => [...prev, url]);
                }
            } catch (err) {
                toast.error(`Lỗi tải ảnh ${file.name} lên máy chủ`);
            } finally {
                setLoading(false);
            }
        }
    };

    const removeImage = (index) => {
        setImages(images.filter((_, i) => i !== index));
    };

    const handleSubmit = async () => {
        if (!form.reason || !form.description) {
            toast.error('Vui lòng điền đầy đủ thông tin');
            return;
        }
        setLoading(true);
        try {
            const response = await createDisputeBuyerSeller({
                ...form,
                orderId: Number(form.orderId),
                productId: form.productId ? Number(form.productId) : undefined,
                evidenceImages: images, // Send images in initial request
            });
            toast.success('Tranh chấp đã được tạo thành công!');
            const createdDispute = response?.data?.data?.Dispute || response?.data?.data?.dispute || response?.data?.data;

            onCreated?.(createdDispute);
        } catch (e) {
            toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || 'Không thể tạo tranh chấp'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <FormControl fullWidth size="small">
                <InputLabel>Loại tranh chấp</InputLabel>
                <Select
                    value={form.disputeType}
                    label="Loại tranh chấp"
                    onChange={(e) => setForm(f => ({ ...f, disputeType: e.target.value }))}
                >
                    <MenuItem value="ItemNotReceived">Không nhận được hàng (INR)</MenuItem>
                    <MenuItem value="ItemNotAsDescribed">Hàng không như mô tả (INAD)</MenuItem>
                </Select>
            </FormControl>
            <TextField
                label="Lý do ngắn gọn"
                size="small"
                value={form.reason}
                onChange={(e) => setForm(f => ({ ...f, reason: e.target.value }))}
            />
            <TextField
                label="Mô tả chi tiết"
                size="small"
                multiline
                rows={3}
                value={form.description}
                onChange={(e) => setForm(f => ({ ...f, description: e.target.value }))}
            />

            {/* Display Product Name instead of Product ID input */}
            <Box sx={{
                p: 1.5,
                bgcolor: '#F9FAFB',
                border: '1px solid #E5E7EB',
                borderRadius: 1,
                display: 'flex',
                alignItems: 'center',
                gap: 1.5
            }}>
                <Typography variant="body2" color="text.secondary" fontWeight={600}>
                    Sản phẩm:
                </Typography>
                {fetchingOrder ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <CircularProgress size={14} />
                        <Typography variant="caption" color="text.secondary">Đang tải...</Typography>
                    </Box>
                ) : productName ? (
                    <Typography variant="body2" fontWeight={600} color="#111827">
                        {productName}
                    </Typography>
                ) : (
                    <Typography variant="body2" color="#6B7280" fontStyle="italic">
                        Dữ liệu sản phẩm đang trống
                    </Typography>
                )}
            </Box>

            {/* Evidence Images */}
            <Box sx={{ mt: 1 }}>
                <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>Ảnh bằng chứng</Typography>
                <Button component="label" variant="outlined" fullWidth startIcon={<ImageIcon />} sx={{ p: 1, borderStyle: 'dashed' }}>
                    Tải ảnh lên
                    <input type="file" accept="image/*" multiple onChange={handleImageUpload} hidden />
                </Button>
                {images.length > 0 && (
                    <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
                        {images.map((img, index) => (
                            <Box key={index} sx={{ position: 'relative' }}>
                                <img src={normalizeImageUrl(img)} alt="Evidence" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 4 }} />
                                <IconButton
                                    size="small"
                                    onClick={() => removeImage(index)}
                                    sx={{
                                        position: 'absolute', top: -8, right: -8,
                                        bgcolor: 'rgba(0,0,0,0.6)', color: 'white',
                                        '&:hover': { bgcolor: 'rgba(0,0,0,0.8)' }
                                    }}
                                >
                                    <CloseIcon sx={{ fontSize: 14 }} />
                                </IconButton>
                            </Box>
                        ))}
                    </Box>
                )}
            </Box>

            <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 1 }}>
                <Button onClick={onClose} variant="outlined" size="small" sx={{ textTransform: 'none' }}>Hủy</Button>
                <Button
                    onClick={handleSubmit}
                    variant="contained"
                    size="small"
                    disabled={loading || fetchingOrder}
                    startIcon={loading ? <CircularProgress size={14} /> : <GavelIcon />}
                    sx={{ textTransform: 'none', bgcolor: '#DC2626', '&:hover': { bgcolor: '#B91C1C' } }}
                >
                    Tạo tranh chấp
                </Button>
            </Box>
        </Box>
    );
}

// ─── MAIN PANEL ───────────────────────────────────────────────────────────────
/**
 * @param {object} props
            * @param {boolean} props.open
            * @param {function} props.onClose
            * @param {object} props.order     - {id, status, ... }
            * @param {'buyer' | 'seller'} props.role
            * @param {number} props.currentUserId
            * @param {function} [props.onDisputeCreated]
            */
export default function DisputeChatPanel({ open, onClose, order, role, currentUserId, onDisputeCreated }) {
    // Ensure we ALWAYS have a correct currentUserId to fix chat bubble alignment (my messages right, others left)
    const safeUserId = (() => {
        if (currentUserId) return currentUserId;
        try { return JSON.parse(localStorage.getItem('user') || '{}')?.id || null; }
        catch { return null; }
    })();
    const [tab, setTab] = useState(0);            // 0=Chat, 1=Actions, 2=Create
    const [dispute, setDispute] = useState(null);
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [sending, setSending] = useState(false);
    const [uploadingImage, setUploadingImage] = useState(null);
    const [immediateFulfilled, setImmediateFulfilled] = useState(false); // Track if user just uploaded
    const [connection, setConnection] = useState(null);
    // Seller actions
    const [trackingInfo, setTrackingInfo] = useState('');
    const [trackingNote, setTrackingNote] = useState('');
    // Buyer actions
    const [buyerChoice, setBuyerChoice] = useState(1); // 1=ContinueWaiting, 2=RequestRefund
    const chatEndRef = useRef(null);
    const isDisputeClosed = dispute && ['Resolved', 'Cancelled', 'Rejected', 'RefundApproved'].includes(dispute.status);
    const isChatDisabled = dispute?.escalatedToAdmin || isDisputeClosed;

    const loadDispute = async (silent = false) => {
        if (!order?.disputeId) return;
        if (!silent) setLoading(true);
        try {
            const [detailRes, logsRes] = await Promise.all([
                getDisputeBuyerSellerDetail(order.disputeId),
                getDisputeLogs(order.disputeId),
            ]);
            setDispute(detailRes?.data?.data || null);
            setLogs(logsRes?.data?.data || []);
        } catch (e) {
            if (!silent) toast.error('Không thể tải thông tin tranh chấp');
        } finally {
            if (!silent) setLoading(false);
        }
    };

    useEffect(() => {
        if (open && order?.disputeId) {
            loadDispute();
            setTab(0);
        } else if (open && !order?.disputeId && role === 'buyer') {
            setTab(2); // Go straight to create form
        } else if (open && !order?.disputeId) {
            setTab(0);
        }
    }, [open, order?.disputeId, role]);

    useEffect(() => {
        if (chatEndRef.current) chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }, [logs, uploadingImage]);

    // ── SignalR Effect ───────────────────────────────────────────────────────
    useEffect(() => {
        let newConnection = null;
        let isDisposed = false;
        let startPromise = null;
        if (open && order?.disputeId) {
            newConnection = new signalR.HubConnectionBuilder()
                .withUrl(HUB_DISPUTE, {
                    accessTokenFactory: () => localStorage.getItem("accessToken")
                })
                .withAutomaticReconnect()
                .build();

            newConnection.on("ReceiveDisputeMessage", (newMsg) => {
                // If this is a new evidence request from admin, reset the immediate fulfillment flag
                // so the action panel can reappear if previously hidden.
                const actionText = normalizeText(newMsg.action || '');
                if (actionText.includes('Admin yêu cầu') && actionText.includes('bằng chứng')) {
                    setImmediateFulfilled(false);
                }

                setLogs(prev => {
                    if (prev.some(l => l.id === newMsg.id)) return prev;
                    return [...prev, newMsg];
                });
            });
            newConnection.on("ReceiveDisputeUpdated", (updatedDispute) => {
                if (!updatedDispute || Number(updatedDispute.id) !== Number(order.disputeId)) return;
                setDispute(updatedDispute);
            });

            startPromise = newConnection.start()
                .then(() => {
                    if (isDisposed) {
                        return newConnection.stop().catch(() => { });
                    }
                    return newConnection.invoke("JoinDisputeGroup", String(order.disputeId));
                })
                .catch(err => {
                    if (isDisposed || err?.name === 'AbortError' || err?.message?.includes('stopped during negotiation')) return;
                    console.error("SignalR Connection Error: ", err);
                });

            setConnection(newConnection);
        }

        return () => {
            isDisposed = true;
            if (newConnection) {
                Promise.resolve(startPromise)
                    .catch(() => { })
                    .finally(() => {
                        const leaveGroup = newConnection.state === signalR.HubConnectionState.Connected
                            ? newConnection.invoke("LeaveDisputeGroup", String(order?.disputeId)).catch(() => { })
                            : Promise.resolve();

                        leaveGroup.finally(() => {
                            if (newConnection.state !== signalR.HubConnectionState.Disconnected) {
                                newConnection.stop().catch(() => { });
                            }
                        });
                    });
            }
        };
    }, [open, order?.disputeId]);

    // ── Send contact message (both buyer & seller can log a message)
    const handleSendMessage = async () => {
        if (!message.trim() || !order?.disputeId) return;
        setSending(true);
        const textToSend = message.trim();
        setMessage('');
        try {
            if (role === 'seller') {
                await sellerContactBuyer(order.disputeId, { message: textToSend });
            } else {
                await buyerContactSeller(order.disputeId, { message: textToSend });
            }
        } catch (e) {
            toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || 'Gửi thất bại'));
            setMessage(textToSend); // recover message
        } finally {
            setSending(false);
        }
    };

    // ── Send image (send as base64 message, backend saves to wwwroot)
    const handleSendImage = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !order?.disputeId) return;
        // Reset the input value so the same file can be reselected
        e.target.value = '';
        setSending(true);
        try {
            // Local preview
            const base64 = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
            setUploadingImage(base64);

            // Send base64 as message directly
            if (role === 'seller') {
                await sellerContactBuyer(order.disputeId, { message: base64 });
            } else {
                await buyerContactSeller(order.disputeId, { message: base64 });
            }
            setUploadingImage(null);
        } catch (e) {
            toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || e.message || 'Gửi ảnh thất bại'));
            setUploadingImage(null);
        } finally {
            setSending(false);
        }
    };

    // ── Upload evidence specifically for Admin request (bypass chat restrictions)
    const handleUploadEvidence = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !order?.disputeId) return;
        e.target.value = '';
        setSending(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await uploadDisputeImage(formData);
            const url = res?.data?.data?.Url || res?.data?.data?.url;
            if (url) {
                await addEvidenceBuyerSeller(order.disputeId, { fileUrl: url, fileType: 'image' });
                setImmediateFulfilled(true);
                toast.success('Đã tải lên bằng chứng thành công');
            }
        } catch (e) {
            toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || 'Tải bằng chứng thất bại'));
        } finally {
            setSending(false);
        }
    };

    // ── Seller: accept refund
    const handleAcceptRefund = async () => {
        try {
            await sellerRefundResponse(order.disputeId, { acceptRefund: true });
            toast.success('Đã hoàn tiền cho buyer');
            await loadDispute();
        } catch (e) { toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || 'Lỗi xử lý hoàn tiền')); }
    };

    // ── Seller: provide tracking
    const handleProvideTracking = async () => {
        if (!trackingInfo.trim()) { toast.error('Nhập tracking info'); return; }
        try {
            await sellerProvideTracking(order.disputeId, { trackingInfo: trackingInfo.trim(), note: trackingNote });
            toast.success('Tracking đã được gửi!');
            setTrackingInfo(''); setTrackingNote('');
            await loadDispute();
        } catch (e) { toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || 'Lỗi gửi tracking')); }
    };

    // ── Buyer: respond (ContinueWaiting / RequestRefund)
    const handleBuyerRespond = async () => {
        try {
            await buyerRespond(order.disputeId, { choice: buyerChoice });
            toast.success(buyerChoice === 1 ? 'Chọn tiếp tục đợi - Seller có 3 ngày gửi tracking' : 'Yêu cầu hoàn tiền đã gửi');
            await loadDispute();
        } catch (e) { toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || 'Lỗi')); }
    };

    // ── Buyer: escalate
    const handleEscalate = async () => {
        try {
            await escalateToAdmin(order.disputeId);
            toast.success('Đã nhờ Admin can thiệp');
            await loadDispute();
        } catch (e) { toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || 'Không thể leo thang')); }
    };

    // ── Cancel dispute
    const handleCancel = async () => {
        if (!dispute || Number(dispute.raisedById) !== Number(currentUserId) || dispute.escalatedToAdmin) {
            toast.error('Chi nguoi tao dispute moi co the huy truoc khi leo thang len Admin');
            return;
        }
        try {
            await cancelDisputeBuyerSeller(order.disputeId);
            toast.success('Tranh chấp đã hủy');
            await loadDispute();
        } catch (e) { toast.error(normalizeText(e?.response?.data?.message || e?.response?.data?.status || 'Lỗi')); }
    };

    const canCancel = dispute
        && Number(dispute.raisedById) === Number(currentUserId)
        && !dispute.escalatedToAdmin
        && !['Resolved', 'Cancelled', 'Rejected', 'RefundApproved'].includes(dispute.status);
    const canEscalate = role === 'buyer' && dispute && !dispute.escalatedToAdmin && !['Resolved', 'Cancelled', 'Rejected', 'RefundApproved'].includes(dispute.status);
    
    // Calculate escalation countdown
    const getEscalationWaitTime = () => {
        if (!dispute?.sellerResponseDeadline) return null;
        const deadline = new Date(dispute.sellerResponseDeadline).getTime();
        const now = new Date().getTime();
        const diffDocs = deadline - now;
        if (diffDocs <= 0) return null; // Time is up, can escalate

        const days = Math.floor(diffDocs / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diffDocs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        
        if (days > 0) return `còn ${days} ngày ${hours} giờ`;
        if (hours > 0) return `còn ${hours} giờ`;
        return `chưa tới hạn`; // Less than 1 hour but > 0
    };
    const waitTime = getEscalationWaitTime();
    const isEscalateLocked = waitTime !== null;
    const canBuyerRespond = role === 'buyer' && dispute && ['Pending'].includes(dispute.status) && !dispute.escalatedToAdmin;
    const canProvideTracking = role === 'seller' && dispute && ['AwaitingSellerTracking', 'RefundRequested', 'Processing'].includes(dispute.status) && !dispute.escalatedToAdmin;
    const canAcceptRefund = role === 'seller' && dispute && ['Pending', 'Processing', 'AwaitingSellerTracking', 'RefundRequested'].includes(dispute.status) && !dispute.escalatedToAdmin;

    return (
        <Dialog
            open={open}
            onClose={onClose}
            maxWidth="sm"
            fullWidth
            PaperProps={{ sx: { borderRadius: 4, maxHeight: '85vh', display: 'flex', flexDirection: 'column' } }}
        >
            {/* ── Header ── */}
            <DialogTitle sx={{ pb: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box sx={{ width: 38, height: 38, bgcolor: '#FEE2E2', borderRadius: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <GavelIcon sx={{ color: '#DC2626', fontSize: 20 }} />
                    </Box>
                    <Box>
                        <Typography variant="subtitle1" fontWeight={700}>
                            Tranh chấp — Đơn #{order?.id}
                        </Typography>
                        {dispute && (
                            <Box sx={{ display: 'flex', gap: 0.8, alignItems: 'center', mt: 0.3 }}>
                                <StatusBadge status={dispute.status} />
                                <Typography variant="caption" color="text.secondary">{normalizeText(dispute.disputeType)}</Typography>
                            </Box>
                        )}
                    </Box>
                </Box>
                <Box sx={{ display: 'flex', gap: 0.5 }}>
                    {order?.disputeId && (
                        <Tooltip title="Làm mới">
                            <IconButton size="small" onClick={loadDispute}><RefreshIcon fontSize="small" /></IconButton>
                        </Tooltip>
                    )}
                    <IconButton size="small" onClick={onClose}><CloseIcon fontSize="small" /></IconButton>
                </Box>
            </DialogTitle>

            {/* ── Dispute Summary Banner ── */}
            {dispute && (
                <Box sx={{ mx: 3, mt: 1.5, mb: 0, p: 1.5, bgcolor: '#FFF7ED', border: '1px solid #FDBA74', borderRadius: 2 }}>
                    <Typography variant="body2" fontSize="0.82rem" color="#92400E">
                        <b>Lý do:</b> {normalizeText(dispute.reason)} · <b>Mô tả:</b> {normalizeText(dispute.description)}
                    </Typography>
                    {dispute.sellerResponseDeadline && (
                        <Typography variant="body2" fontSize="0.78rem" color="#92400E" mt={0.3}>
                            ⏰ Deadline Seller: {new Date(dispute.sellerResponseDeadline).toLocaleString('vi-VN')}
                        </Typography>
                    )}
                </Box>
            )}

            <AdminResolutionBanner dispute={dispute} logs={logs} />

            {/* ── Tabs ── */}
            {order?.disputeId ? (
                <Tabs value={tab > 1 ? 0 : tab} onChange={(_, v) => setTab(v)} sx={{ px: 3, borderBottom: '1px solid #E5E7EB', minHeight: 42 }}>
                    <Tab label="Chat / Nhật ký" sx={{ textTransform: 'none', fontWeight: 600, minHeight: 42, fontSize: '0.84rem' }} />
                    <Tab label="Hành động" sx={{ textTransform: 'none', fontWeight: 600, minHeight: 42, fontSize: '0.84rem' }} />
                </Tabs>
            ) : null}

            <DialogContent sx={{ flex: 1, p: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

                {/* ── TAB 0: CHAT ── */}
                {(tab === 0 && order?.disputeId) && (
                    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                        {/* Messages area */}
                        <Box sx={{ flex: 1, overflowY: 'auto', px: 3, py: 2 }}>
                            {loading ? (
                                <Box sx={{ textAlign: 'center', pt: 6 }}><CircularProgress size={28} /></Box>
                            ) : logs.length === 0 ? (
                                <Box sx={{ textAlign: 'center', pt: 6 }}>
                                    <FiberManualRecordIcon sx={{ color: '#D1D5DB', fontSize: 40, mb: 1 }} />
                                    <Typography color="text.secondary" fontSize="0.87rem">Chưa có nhật ký nào</Typography>
                                </Box>
                            ) : (
                                logs.map((log, i) => (
                                    <LogBubble key={i} log={log} currentUserId={currentUserId} />
                                ))
                            )}

                            {uploadingImage && (
                                <LogBubble
                                    log={{ performedById: currentUserId, note: uploadingImage, createdAt: new Date().toISOString() }}
                                    currentUserId={currentUserId}
                                    uploading={true}
                                />
                            )}

                            <div ref={chatEndRef} />
                        </Box>
                        {/* Input */}
                        <Divider />
                        <Box sx={{ px: 2, py: 1.5, display: 'flex', gap: 1, alignItems: 'flex-end' }}>
                            {/* Image upload button */}
                            <input
                                type="file"
                                accept="image/*"
                                id="dispute-img-upload"
                                style={{ display: 'none' }}
                                onChange={handleSendImage}
                                disabled={isChatDisabled}
                            />
                            <Tooltip title={isDisputeClosed ? "Tranh chấp đã đóng, không thể gửi ảnh" : (dispute?.escalatedToAdmin ? "Tranh chấp đã leo thang lên Admin, bạn không thể gửi ảnh" : "Gửi ảnh")}>
                                <span>
                                    <IconButton
                                        component="label"
                                        htmlFor="dispute-img-upload"
                                        disabled={sending || isChatDisabled}
                                        sx={{ color: '#6B7280', '&:hover': { color: '#2563EB' }, flexShrink: 0 }}
                                    >
                                        <ImageIcon fontSize="small" />
                                    </IconButton>
                                </span>
                            </Tooltip>

                            <TextField
                                fullWidth
                                size="small"
                                placeholder={isDisputeClosed ? "Tranh chấp đã đóng." : (dispute?.escalatedToAdmin ? "Tranh chấp đang được Admin xử lý..." : "Gửi tin nhắn tới bên kia...")}
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                                multiline
                                maxRows={3}
                                disabled={isChatDisabled}
                            />
                            <Button
                                variant="contained"
                                onClick={handleSendMessage}
                                disabled={sending || !message.trim() || isChatDisabled}
                                sx={{ minWidth: 48, px: 2, bgcolor: '#2563EB', '&:hover': { bgcolor: '#1D4ED8' }, boxShadow: 'none', flexShrink: 0 }}
                            >
                                {sending ? <CircularProgress size={18} color="inherit" /> : <SendIcon sx={{ fontSize: 18 }} />}
                            </Button>
                        </Box>
                    </Box>
                )}

                {/* ── TAB 1: ACTIONS ── */}
                {(tab === 1 && order?.disputeId) && (
                    <Box sx={{ overflowY: 'auto', px: 3, py: 2.5, display: 'flex', flexDirection: 'column', gap: 2 }}>

                        {/* Evidence Request from Admin */}
                        {(() => {
                            const isDisputeClosed = dispute && ['Resolved', 'Cancelled', 'Rejected', 'RefundApproved'].includes(dispute.status);
                            if (isDisputeClosed || immediateFulfilled) return null;

                            const activeRequest = getActiveEvidenceRequest(logs, role, safeUserId);
                            if (!activeRequest) return null;
                            return (
                                <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: '#F87171', bgcolor: '#FEF2F2', mb: 1 }}>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                        <WarningAmberIcon sx={{ color: '#DC2626', fontSize: 18 }} />
                                        <Typography variant="subtitle2" fontWeight={700} color="#991B1B">
                                            Yêu cầu từ Admin
                                        </Typography>
                                    </Box>
                                    <Typography variant="body2" color="#B91C1C" fontSize="0.82rem" mb={1.5}>
                                        Admin yêu cầu bạn bổ sung bằng chứng: <b>{normalizeText(activeRequest.note)}</b>
                                    </Typography>
                                    <Button
                                        component="label"
                                        fullWidth variant="contained"
                                        startIcon={sending ? <CircularProgress size={20} color="inherit" /> : <ImageIcon />}
                                        disabled={sending}
                                        sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#DC2626', '&:hover': { bgcolor: '#B91C1C' }, boxShadow: 'none' }}
                                    >
                                        {sending ? 'Đang tải lên...' : 'Tải lên bằng chứng'}
                                        <input type="file" accept="image/*" onChange={handleUploadEvidence} hidden />
                                    </Button>
                                </Paper>
                            );
                        })()}

                        {/* BUYER actions */}
                        {role === 'buyer' && (
                            <>
                                {canBuyerRespond && (
                                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                        <Typography variant="subtitle2" fontWeight={700} mb={1.5}>
                                            {dispute?.disputeType === 'ItemNotReceived' ? 'Phản hồi tranh chấp — Chưa nhận hàng (INR)' : 'Phản hồi tranh chấp — Hàng không như mô tả (INAD)'}
                                        </Typography>
                                        <FormControl fullWidth size="small" sx={{ mb: 1.5 }}>
                                            <Select value={buyerChoice} onChange={(e) => setBuyerChoice(e.target.value)}>
                                                {dispute?.disputeType === 'ItemNotReceived' ? (
                                                    <MenuItem value={1}>Tiếp tục đợi (Seller có 3 ngày gửi tracking)</MenuItem>
                                                ) : (
                                                    <MenuItem value={1}>Tiếp tục chờ seller phản hồi</MenuItem>
                                                )}
                                                <MenuItem value={2}>Yêu cầu hoàn tiền đầy đủ</MenuItem>
                                            </Select>
                                        </FormControl>
                                        <Button
                                            fullWidth variant="contained" onClick={handleBuyerRespond}
                                            sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#2563EB', boxShadow: 'none' }}
                                        >
                                            Xác nhận lựa chọn
                                        </Button>
                                    </Paper>
                                )}
                                {canEscalate && (
                                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: '#FDE68A', bgcolor: '#FFFBEB' }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                                            <WarningAmberIcon sx={{ color: '#D97706', fontSize: 18 }} />
                                            <Typography variant="subtitle2" fontWeight={700}>Nhờ Admin can thiệp</Typography>
                                        </Box>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.82rem" mb={1.5}>
                                            {isEscalateLocked ? (
                                                <>Vui lòng đợi seller giải quyết. Bạn có thể yêu cầu Admin can thiệp sau <b>{waitTime}</b>.</>
                                            ) : (
                                                'Seller không giải quyết thoả đáng? Yêu cầu Admin can thiệp.'
                                            )}
                                        </Typography>
                                        <Button
                                            fullWidth variant="contained" onClick={handleEscalate}
                                            disabled={isEscalateLocked}
                                            sx={{ 
                                                textTransform: 'none', fontWeight: 600, 
                                                bgcolor: isEscalateLocked ? '#E5E7EB' : '#D97706', 
                                                color: isEscalateLocked ? '#9CA3AF' : '#FFF',
                                                '&:hover': { bgcolor: isEscalateLocked ? '#E5E7EB' : '#B45309' }, 
                                                boxShadow: 'none' 
                                            }}
                                        >
                                            {isEscalateLocked ? `Chờ hết hạn (${waitTime})` : 'Leo thang lên Admin'}
                                        </Button>
                                    </Paper>
                                )}
                            </>
                        )}

                        {/* SELLER actions */}
                        {role === 'seller' && (
                            <>
                                {canProvideTracking && (
                                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, mb: 2 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                            <LocalShippingIcon sx={{ color: '#2563EB', fontSize: 18 }} />
                                            <Typography variant="subtitle2" fontWeight={700}>Gửi thông tin tracking</Typography>
                                        </Box>
                                        <TextField
                                            fullWidth size="small" label="Tracking number / link" value={trackingInfo}
                                            onChange={(e) => setTrackingInfo(e.target.value)} sx={{ mb: 1 }}
                                        />
                                        <TextField
                                            fullWidth size="small" label="Ghi chú thêm (tuỳ chọn)" value={trackingNote}
                                            onChange={(e) => setTrackingNote(e.target.value)} sx={{ mb: 1.5 }}
                                        />
                                        <Button
                                            fullWidth variant="contained" onClick={handleProvideTracking}
                                            sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#2563EB', boxShadow: 'none' }}
                                        >
                                            Gửi tracking
                                        </Button>
                                    </Paper>
                                )}
                                {canAcceptRefund && (
                                    <Paper variant="outlined" sx={{ p: 2, borderRadius: 2 }}>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
                                            <CheckCircleIcon sx={{ color: '#059669', fontSize: 18 }} />
                                            <Typography variant="subtitle2" fontWeight={700}>Chấp nhận hoàn tiền</Typography>
                                        </Box>
                                        <Typography variant="body2" color="text.secondary" fontSize="0.82rem" mb={1.5}>
                                            Đồng ý hoàn tiền lại cho người mua. Tranh chấp sẽ được đóng lại thành công.
                                        </Typography>
                                        <Button
                                            fullWidth variant="contained" onClick={handleAcceptRefund}
                                            sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#059669', '&:hover': { bgcolor: '#047857' }, boxShadow: 'none' }}
                                        >
                                            Chấp nhận hoàn tiền
                                        </Button>
                                    </Paper>
                                )}
                            </>
                        )}

                        {/* COMMON: Cancel dispute */}
                        {canCancel && (
                            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, borderColor: '#E5E7EB' }}>
                                <Typography variant="subtitle2" fontWeight={700} mb={1}>Hủy tranh chấp</Typography>
                                <Typography variant="body2" color="text.secondary" fontSize="0.82rem" mb={1.5}>
                                    Chỉ có thể hủy khi tranh chấp chưa được giải quyết.
                                </Typography>
                                <Button
                                    fullWidth variant="outlined" color="error" onClick={handleCancel}
                                    sx={{ textTransform: 'none', fontWeight: 600 }}
                                >
                                    Hủy tranh chấp
                                </Button>
                            </Paper>
                        )}

                        {/* Status info when no actions available */}
                        {!canBuyerRespond && !canProvideTracking && !canEscalate && !canCancel && (
                            <Box sx={{ textAlign: 'center', pt: 4 }}>
                                <CheckCircleIcon sx={{ fontSize: 40, color: '#10B981', mb: 1 }} />
                                <Typography color="text.secondary" fontSize="0.87rem">
                                    Không có hành động nào khả dụng ở trạng thái hiện tại.
                                </Typography>
                                <StatusBadge status={dispute?.status || ''} />
                            </Box>
                        )}
                    </Box>
                )}

                {/* ── TAB 2: CREATE (no existing dispute) ── */}
                {!order?.disputeId && role === 'buyer' && (
                    <Box sx={{ px: 3, py: 2.5, flex: 1, overflowY: 'auto' }}>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                            <GavelIcon sx={{ color: '#DC2626', fontSize: 18 }} />
                            <Typography variant="subtitle2" fontWeight={700}>Tạo tranh chấp mới</Typography>
                        </Box>
                        <CreateDisputeForm
                            orderId={order?.id}
                            onCreated={(createdDispute) => {
                                onDisputeCreated?.(createdDispute);
                                // The paren component will update the prop `order.disputeId`
                                // However, we manually force the tab and prepare to load because the prop update might be slightly delayed
                                setTab(0);
                            }}
                            onClose={onClose}
                        />
                    </Box>
                )}
                {!order?.disputeId && role === 'seller' && (
                    <Box sx={{ px: 3, py: 3, flex: 1, overflowY: 'auto' }}>
                        <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 2, bgcolor: '#F9FAFB', borderColor: '#E5E7EB' }}>
                            <Typography variant="subtitle2" fontWeight={700} mb={1}>
                                Seller không thể tạo dispute mới
                            </Typography>
                            <Typography variant="body2" color="text.secondary" fontSize="0.86rem">
                                Buyer sẽ là người mở dispute trước. Khi đơn hàng đã có dispute, seller chỉ xử lý bằng chat và cập nhật tracking tại đây.
                            </Typography>
                        </Paper>
                    </Box>
                )}
            </DialogContent>
        </Dialog>
    );
}
