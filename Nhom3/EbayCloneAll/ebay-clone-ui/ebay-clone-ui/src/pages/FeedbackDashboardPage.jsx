import React, { useState, useEffect, useMemo } from 'react';
import {
    Grid,
    Box,
    Typography,
    CircularProgress,
    Alert,
    Paper,
    Rating,
    Stack,
    Divider,
    LinearProgress,
    Chip,
    IconButton,
} from '@mui/material';
import {
    Star as StarIcon,
    TrendingUp as TrendingUpIcon,
    ThumbUp as ThumbUpIcon,
    ThumbDown as ThumbDownIcon,
    Refresh as RefreshIcon,
} from '@mui/icons-material';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    LineChart,
    Line,
    PieChart,
    Pie,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Cell,
    Legend
} from 'recharts';

import FeedbackCard from '../components/feedback/FeedbackCard';
import FeedbackFilter from '../components/feedback/FeedbackFilter';
import PaginationControl from '../components/common/Pagination';
import { getFeedbackList, getFeedbackStats } from '../apis/feedbackApi';

const STAR_COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6'];

export default function FeedbackDashboardPage() {
    const [feedbacks, setFeedbacks] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [totalPages, setTotalPages] = useState(1);

    const [filters, setFilters] = useState({
        page: 1,
        pageSize: 6,
        rating: undefined,
        topic: undefined,
    });

    useEffect(() => {
        loadData();
    }, [filters]);

    const loadData = async () => {
        setLoading(true);
        setError('');

        try {
            const [feedbackResponse, statsResponse] = await Promise.all([
                getFeedbackList(filters),
                getFeedbackStats(),
            ]);

            if (feedbackResponse.data?.data) {
                setFeedbacks(feedbackResponse.data.data.items || []);
                setTotalPages(feedbackResponse.data.data.totalPages || 1);
            }

            if (statsResponse.data?.data) {
                setStats(statsResponse.data.data);
            }
        } catch (err) {
            setError('Không thể tải dữ liệu. Vui lòng thử lại sau.');
        } finally {
            setLoading(false);
        }
    };

    const percent = (value) => {
        if (!stats || stats.totalReviews === 0) return 0;
        return ((value / stats.totalReviews) * 100).toFixed(1);
    };

    const chartData = useMemo(() => {
        if (!stats) return [];
        return [
            { star: '1★', value: stats.star1 ?? 0, color: STAR_COLORS[0] },
            { star: '2★', value: stats.star2 ?? 0, color: STAR_COLORS[1] },
            { star: '3★', value: stats.star3 ?? 0, color: STAR_COLORS[2] },
            { star: '4★', value: stats.star4 ?? 0, color: STAR_COLORS[3] },
            { star: '5★', value: stats.star5 ?? 0, color: STAR_COLORS[4] },
        ];
    }, [stats]);

    return (
        <Box sx={{ bgcolor: '#f8fafc', minHeight: '100vh', p: { xs: 2, md: 4 } }}>
            {/* PAGE HEADER */}
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                spacing={2}
                mb={5}
            >
                <Box>
                    <Typography
                        variant="h3"
                        fontWeight={800}
                        sx={{ color: '#1e293b', mb: 0.5, letterSpacing: '-0.02em', fontFamily: 'Inter, sans-serif' }}
                    >
                        Feedback Dashboard
                    </Typography>
                    <Typography variant="body1" sx={{ color: '#64748b', fontFamily: 'Inter, sans-serif' }}>
                        Phân tích và theo dõi đánh giá từ người dùng
                    </Typography>
                </Box>
                <IconButton
                    onClick={loadData}
                    disabled={loading}
                    sx={{ bgcolor: '#fff', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}
                    title="Làm mới"
                >
                    <RefreshIcon fontSize="small" />
                </IconButton>
            </Stack>

            <Divider sx={{ mb: 5 }} />

            {error && <Alert severity="error" sx={{ mb: 3, borderRadius: 2 }}>{error}</Alert>}

            {loading && !stats ? (
                <Box textAlign="center" py={12}>
                    <CircularProgress />
                </Box>
            ) : (
                <>
                    {/* KPI CARDS */}
                    <Grid container spacing={3} mb={5}>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <KpiCard
                                title="Tổng đánh giá"
                                value={stats?.totalReviews?.toLocaleString('vi-VN') ?? 0}
                                icon={<TrendingUpIcon />}
                                iconColor="#3b82f6"
                                iconBg="#eff6ff"
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <KpiCard
                                title="Điểm trung bình"
                                value={stats?.averageRating ?? 0}
                                icon={<StarIcon />}
                                iconColor="#f59e0b"
                                iconBg="#fffbeb"
                                extra={<Rating value={stats?.averageRating || 0} precision={0.1} readOnly size="small" />}
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <KpiCard
                                title="5★ Tỷ lệ"
                                value={`${percent(stats?.star5)}%`}
                                icon={<ThumbUpIcon />}
                                iconColor="#10b981"
                                iconBg="#ecfdf5"
                            />
                        </Grid>
                        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                            <KpiCard
                                title="1★ Tỷ lệ"
                                value={`${percent(stats?.star1)}%`}
                                icon={<ThumbDownIcon />}
                                iconColor="#ef4444"
                                iconBg="#fef2f2"
                            />
                        </Grid>
                    </Grid>

                    {/* CHART + STAR BREAKDOWN */}
                    <Grid container spacing={3} mb={5}>
                        {/* Line Chart */}
                        <Grid size={{ xs: 12 }}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 3,
                                    borderRadius: 4,
                                    border: '1px solid #f1f5f9',
                                    boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                                    height: '100%',
                                }}
                            >
                                <Typography
                                    variant="h6"
                                    fontWeight={700}
                                    mb={3}
                                    sx={{ fontFamily: 'Inter', color: '#1e293b' }}
                                >
                                    Phân bố đánh giá
                                </Typography>
                                <ResponsiveContainer width="100%" height={280}>
                                    <LineChart
                                        data={chartData}
                                        margin={{ top: 10, right: 30, left: 0, bottom: 10 }}
                                    >
                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                                        <XAxis
                                            dataKey="star"
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fontSize: 13, fill: '#64748b', fontFamily: 'Inter' }}
                                            dy={10}
                                        />
                                        <YAxis
                                            axisLine={false}
                                            tickLine={false}
                                            tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                borderRadius: 10,
                                                border: 'none',
                                                boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                                                fontFamily: 'Inter',
                                            }}
                                            formatter={(v) => [v, 'Lượt đánh giá']}
                                        />
                                        <Line
                                            type="monotone"
                                            dataKey="value"
                                            stroke="#38bdf8"
                                            strokeWidth={3}
                                            dot={{ r: 4, strokeWidth: 2, fill: '#fff', stroke: '#38bdf8' }}
                                            activeDot={{ r: 6 }}
                                            animationDuration={1000}
                                        />
                                    </LineChart>
                                </ResponsiveContainer>
                            </Paper>
                        </Grid>

                        {/* Star breakdown with Pie chart */}
                        <Grid size={{ xs: 12, md: 6 }}>
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 4,
                                    borderRadius: 4,
                                    border: '1px solid #f1f5f9',
                                    boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column'
                                }}
                            >
                                <Typography
                                    variant="h6"
                                    fontWeight={700}
                                    mb={1}
                                    sx={{ fontFamily: 'Inter', color: '#1e293b' }}
                                >
                                    Chi tiết sao
                                </Typography>

                                <Box sx={{ flexGrow: 1, position: 'relative', minHeight: 300 }}>
                                    <ResponsiveContainer width="100%" height="100%">
                                        <PieChart>
                                            <Tooltip
                                                contentStyle={{
                                                    borderRadius: 10,
                                                    border: 'none',
                                                    boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                                                    fontFamily: 'Inter',
                                                }}
                                                formatter={(val) => [`${val} lượt`, 'Số lượng']}
                                            />
                                            <Legend
                                                layout="vertical"
                                                verticalAlign="middle"
                                                align="right"
                                                iconType="circle"
                                                wrapperStyle={{ fontFamily: 'Inter', fontSize: 14 }}
                                            />
                                            <Pie
                                                data={chartData}
                                                cx="50%"
                                                cy="50%"
                                                innerRadius={0}
                                                outerRadius="80%"
                                                dataKey="value"
                                                nameKey="star"
                                                paddingAngle={2}
                                            >
                                                {chartData.map((entry, index) => (
                                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                                ))}
                                            </Pie>
                                        </PieChart>
                                    </ResponsiveContainer>

                                    {/* Center text for Pie chart */}
                                    <Box
                                        sx={{
                                            position: 'absolute',
                                            top: '50%',
                                            left: '50%',
                                            transform: 'translate(-50%, -50%)',
                                            textAlign: 'center',
                                            pointerEvents: 'none', // so it doesn't block tooltip
                                            mt: -2.5
                                        }}
                                    >
                                        <Typography variant="h4" fontWeight={800} sx={{ color: '#1e293b', fontFamily: 'Inter', lineHeight: 1 }}>
                                            {stats?.averageRating ?? 0}
                                        </Typography>
                                        <Typography variant="caption" sx={{ color: '#64748b', fontFamily: 'Inter' }}>
                                            Trung bình
                                        </Typography>
                                    </Box>
                                </Box>
                            </Paper>
                        </Grid>
                    </Grid>

                    <Divider sx={{ mb: 4 }} />

                    {/* FILTER */}
                    <FeedbackFilter
                        filters={filters}
                        onFilterChange={(newFilters) =>
                            setFilters(prev => ({ ...prev, ...newFilters, page: 1 }))
                        }
                    />

                    {/* FEEDBACK LIST */}
                    {loading ? (
                        <Box display="flex" justifyContent="center" py={6}>
                            <CircularProgress />
                        </Box>
                    ) : feedbacks.length === 0 ? (
                        <Box
                            display="flex"
                            flexDirection="column"
                            alignItems="center"
                            justifyContent="center"
                            py={10}
                            gap={1}
                        >
                            <Typography variant="h6" color="text.disabled" sx={{ fontFamily: 'Inter' }}>
                                Không có đánh giá nào
                            </Typography>
                            <Typography variant="body2" color="text.disabled" sx={{ fontFamily: 'Inter' }}>
                                Hãy thử thay đổi bộ lọc
                            </Typography>
                        </Box>
                    ) : (
                        <Grid container spacing={3} mt={0}>
                            {feedbacks.map((feedback, index) => (
                                <Grid
                                    size={{ xs: 12, sm: 6, md: 4 }}
                                    key={feedback.id || index}
                                >
                                    <FeedbackCard feedback={feedback} />
                                </Grid>
                            ))}
                        </Grid>
                    )}

                    {feedbacks.length > 0 && totalPages > 1 && (
                        <Box mt={6} display="flex" justifyContent="center">
                            <PaginationControl
                                currentPage={filters.page}
                                totalPages={totalPages}
                                onPageChange={(page) =>
                                    setFilters(prev => ({ ...prev, page }))
                                }
                            />
                        </Box>
                    )}
                </>
            )}
        </Box>
    );
}

function KpiCard({ title, value, icon, iconColor, iconBg, extra }) {
    return (
        <Paper
            elevation={0}
            sx={{
                p: 3,
                borderRadius: 4,
                border: '1px solid #f1f5f9',
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
                transition: 'all 0.25s ease',
                '&:hover': {
                    transform: 'translateY(-4px)',
                    boxShadow: '0 12px 32px rgba(0,0,0,0.09)',
                },
            }}
        >
            <Stack direction="row" alignItems="flex-start" justifyContent="space-between" mb={2}>
                <Typography
                    variant="body2"
                    fontWeight={600}
                    sx={{ fontFamily: 'Inter', color: '#64748b', textTransform: 'uppercase', fontSize: '0.7rem', letterSpacing: '0.08em' }}
                >
                    {title}
                </Typography>
                <Box
                    sx={{
                        width: 38,
                        height: 38,
                        borderRadius: 2.5,
                        bgcolor: iconBg,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: iconColor,
                        flexShrink: 0,
                        '& svg': { fontSize: 20 },
                    }}
                >
                    {icon}
                </Box>
            </Stack>

            <Typography
                variant="h4"
                fontWeight={800}
                sx={{ fontFamily: 'Inter', color: '#1e293b', lineHeight: 1, mb: extra ? 1 : 0 }}
            >
                {value}
            </Typography>

            {extra && <Box mt={1}>{extra}</Box>}
        </Paper>
    );
}