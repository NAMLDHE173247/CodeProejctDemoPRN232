import {
    Box,
    Paper,
    Typography,
    Grid,
    LinearProgress,
    Rating,
} from '@mui/material';
import { Star, RateReview, TrendingUp } from '@mui/icons-material';

export default function FeedbackStats({ stats }) {
    if (!stats) {
        return (
            <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
                <Typography color="text.secondary">Không có dữ liệu thống kê</Typography>
            </Paper>
        );
    }

    const {
        totalReviews = 0,
        averageRating = 0,
        star1 = 0,
        star2 = 0,
        star3 = 0,
        star4 = 0,
        star5 = 0,
    } = stats;

    // Map backend response to rating distribution
    const ratingDistribution = {
        1: star1,
        2: star2,
        3: star3,
        4: star4,
        5: star5,
    };

    const totalFeedbacks = totalReviews;

    // Calculate percentage for each rating
    const getRatingPercentage = (count) => {
        if (totalFeedbacks === 0) return 0;
        return (count / totalFeedbacks) * 100;
    };

    return (
        <Paper elevation={2} sx={{ p: 4, mb: 3 }}>
            <Typography variant="h5" gutterBottom fontWeight="bold" mb={3}>
                Thống kê đánh giá
            </Typography>

            {/* Summary Cards */}
            <Grid container spacing={3} mb={4}>
                {/* Total Feedbacks */}
                <Grid item xs={12} md={4}>
                    <Box
                        sx={{
                            p: 3,
                            bgcolor: 'primary.light',
                            color: 'primary.contrastText',
                            borderRadius: 2,
                            textAlign: 'center',
                        }}
                    >
                        <RateReview sx={{ fontSize: 40, mb: 1 }} />
                        <Typography variant="h4" fontWeight="bold">
                            {totalFeedbacks}
                        </Typography>
                        <Typography variant="body2">Tổng đánh giá</Typography>
                    </Box>
                </Grid>

                {/* Average Rating */}
                <Grid item xs={12} md={4}>
                    <Box
                        sx={{
                            p: 3,
                            bgcolor: 'warning.light',
                            color: 'warning.contrastText',
                            borderRadius: 2,
                            textAlign: 'center',
                        }}
                    >
                        <Star sx={{ fontSize: 40, mb: 1 }} />
                        <Typography variant="h4" fontWeight="bold">
                            {averageRating.toFixed(1)}
                        </Typography>
                        <Rating value={averageRating} readOnly precision={0.1} />
                    </Box>
                </Grid>

                {/* Satisfaction Rate */}
                <Grid item xs={12} md={4}>
                    <Box
                        sx={{
                            p: 3,
                            bgcolor: 'success.light',
                            color: 'success.contrastText',
                            borderRadius: 2,
                            textAlign: 'center',
                        }}
                    >
                        <TrendingUp sx={{ fontSize: 40, mb: 1 }} />
                        <Typography variant="h4" fontWeight="bold">
                            {totalFeedbacks > 0
                                ? (
                                    ((ratingDistribution[4] || 0) + (ratingDistribution[5] || 0)) /
                                    totalFeedbacks *
                                    100
                                ).toFixed(0)
                                : 0}
                            %
                        </Typography>
                        <Typography variant="body2">Hài lòng (4-5 sao)</Typography>
                    </Box>
                </Grid>
            </Grid>

            {/* Rating Distribution */}
            <Typography variant="h6" gutterBottom fontWeight="medium" mb={2}>
                Phân bố đánh giá
            </Typography>
            <Box>
                {[5, 4, 3, 2, 1].map((rating) => {
                    const count = ratingDistribution[rating] || 0;
                    const percentage = getRatingPercentage(count);

                    return (
                        <Box key={rating} mb={2}>
                            <Box display="flex" alignItems="center" justifyContent="space-between" mb={0.5}>
                                <Box display="flex" alignItems="center" gap={1}>
                                    <Typography variant="body2" sx={{ minWidth: 60 }}>
                                        {rating} sao
                                    </Typography>
                                    <Rating value={rating} readOnly size="small" />
                                </Box>
                                <Typography variant="body2" color="text.secondary">
                                    {count} ({percentage.toFixed(0)}%)
                                </Typography>
                            </Box>
                            <LinearProgress
                                variant="determinate"
                                value={percentage}
                                sx={{
                                    height: 8,
                                    borderRadius: 1,
                                    bgcolor: 'grey.200',
                                }}
                            />
                        </Box>
                    );
                })}
            </Box>
        </Paper>
    );
}
