import {
    Card,
    CardContent,
    Typography,
    Box,
    Rating,
    Avatar,
    Chip,
} from '@mui/material';
import { Person, AccessTime } from '@mui/icons-material';

const TOPIC_LABELS = {
    1: { label: 'Mua sắm', color: '#3b82f6' },
    2: { label: 'Bán hàng', color: '#10b981' },
    3: { label: 'Thanh toán', color: '#f59e0b' },
    4: { label: 'Tài khoản', color: '#8b5cf6' },
    5: { label: 'Khác', color: '#64748b' },
};

export default function FeedbackCard({ feedback }) {
    const formatDate = (dateString) => {
        if (!dateString) return '';
        const date = new Date(dateString);
        return date.toLocaleString('vi-VN', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const topicInfo = feedback.topic ? TOPIC_LABELS[feedback.topic] : null;

    return (
        <Card
            elevation={0}
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 3,
                border: '1px solid #f1f5f9',
                boxShadow: '0 2px 12px rgba(0,0,0,0.05)',
                transition: 'all 0.25s ease',
                '&:hover': {
                    boxShadow: '0 8px 28px rgba(0,0,0,0.10)',
                    transform: 'translateY(-3px)',
                },
            }}
        >
            <CardContent sx={{ p: 3, '&:last-child': { pb: 3 } }}>
                {/* Header: Avatar + info */}
                <Box display="flex" alignItems="flex-start" gap={1.5} mb={1.5}>
                    <Avatar
                        sx={{
                            background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                            width: 40,
                            height: 40,
                            flexShrink: 0,
                        }}
                    >
                        <Person fontSize="small" />
                    </Avatar>
                    <Box flexGrow={1} minWidth={0}>
                        <Typography
                            variant="subtitle2"
                            fontWeight={700}
                            sx={{ fontFamily: 'Inter', color: '#1e293b', mb: 0.25 }}
                            noWrap
                        >
                            {feedback.userName || `User #${feedback.userId || '?'}`}
                        </Typography>
                        <Box display="flex" alignItems="center" gap={0.5}>
                            <AccessTime sx={{ fontSize: 12, color: '#94a3b8' }} />
                            <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'Inter' }}>
                                {formatDate(feedback.createdAtUtc)}
                            </Typography>
                        </Box>
                    </Box>
                </Box>

                {/* Rating row */}
                <Box display="flex" alignItems="center" justifyContent="space-between" mb={1.5}>
                    <Rating value={feedback.rating} readOnly size="small" />
                    {topicInfo && (
                        <Chip
                            label={topicInfo.label}
                            size="small"
                            sx={{
                                bgcolor: `${topicInfo.color}18`,
                                color: topicInfo.color,
                                fontFamily: 'Inter',
                                fontWeight: 600,
                                fontSize: '0.7rem',
                                height: 22,
                                border: `1px solid ${topicInfo.color}30`,
                            }}
                        />
                    )}
                </Box>

                {/* Comment */}
                <Typography
                    variant="body2"
                    sx={{
                        fontFamily: 'Inter',
                        color: '#475569',
                        lineHeight: 1.6,
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                    }}
                >
                    {feedback.comment || 'Không có nhận xét.'}
                </Typography>
            </CardContent>
        </Card>
    );
}
