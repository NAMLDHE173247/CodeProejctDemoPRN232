import React, { useState, useEffect } from 'react';
import {
    Container,
    Grid,
    Box,
    Typography,
    AppBar,
    Toolbar,
    CircularProgress,
    Button,
    Alert,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { RateReview, ArrowBack } from '@mui/icons-material';

import FeedbackCard from '../components/feedback/FeedbackCard';
import FeedbackFilter from '../components/feedback/FeedbackFilter';
import PaginationControl from '../components/common/Pagination';
import FeedbackDrawer from '../components/feedback/FeedbackDrawer';
import { getFeedbackList } from '../apis/feedbackApi';

export default function FeedbackListPage() {
    const navigate = useNavigate();
    const [feedbacks, setFeedbacks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [totalPages, setTotalPages] = useState(1);
    const [drawerOpen, setDrawerOpen] = useState(false);

    const [filters, setFilters] = useState({
        page: 1,
        pageSize: 8,
        rating: undefined,
    });

    useEffect(() => {
        loadFeedbacks();
    }, [filters]);

    const loadFeedbacks = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await getFeedbackList(filters);

            if (response.data?.data) {
                const items = response.data.data.items || response.data.data.Items || [];
                const pages = response.data.data.totalPages || response.data.data.TotalPages || 1;
                setFeedbacks(items);
                setTotalPages(pages);
            } else {
                setFeedbacks([]);
            }
        } catch (err) {
            setError('Không thể tải danh sách đánh giá. Vui lòng thử lại sau.');
            setFeedbacks([]);
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (newFilters) => {
        setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
    };

    const handlePageChange = (page) => {
        setFilters(prev => ({ ...prev, page }));
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleDrawerSuccess = () => {
        setFilters(prev => ({ ...prev, page: 1 }));
        loadFeedbacks();
    };

    return (
        <Box sx={{ backgroundColor: '#f3f6fa', minHeight: '100vh' }}>

            {/* HEADER */}
            <AppBar
                position="static"
                elevation={0}
                sx={{
                    backgroundColor: '#ffffff',
                    borderBottom: '1px solid #eaeaea'
                }}
            >
                <Toolbar>
                    <Typography
                        sx={{
                            flexGrow: 1,
                            fontWeight: 700,
                            fontSize: 20,
                            color: '#1e293b'
                        }}
                    >
                        📋 Danh sách đánh giá nền tảng
                    </Typography>

                    <Button
                        variant="contained"
                        startIcon={<RateReview />}
                        onClick={() => setDrawerOpen(true)}
                        sx={{ mr: 2 }}
                    >
                        Viết đánh giá
                    </Button>

                    <Button
                        startIcon={<ArrowBack />}
                        onClick={() => navigate('/')}
                    >
                        Trang chủ
                    </Button>
                </Toolbar>
            </AppBar>

            <Container maxWidth="xl" sx={{ mt: 5, pb: 8 }}>

                <Typography
                    variant="h4"
                    fontWeight="bold"
                    mb={4}
                    color="#1e293b"
                >
                    Đánh giá từ người dùng
                </Typography>

                <FeedbackFilter
                    filters={filters}
                    onFilterChange={handleFilterChange}
                />

                {error && (
                    <Alert severity="error" sx={{ mt: 3 }}>
                        {error}
                    </Alert>
                )}

                {loading ? (
                    <Box display="flex" justifyContent="center" py={10}>
                        <CircularProgress />
                    </Box>
                ) : (
                    <>
                        {/* GRID CARD CENTERED */}
                        <Box
                            sx={{
                                maxWidth: 1500,
                                mx: "auto",
                                px: 12,
                                mt: 3
                            }}
                        >
                            <Grid container spacing={3}>
                                {feedbacks.map((feedback, index) => (
                                    <Grid
                                        item
                                        xs={12}
                                        sm={6}
                                        md={3}
                                        key={feedback.id || index}
                                    >
                                        <FeedbackCard feedback={feedback} />
                                    </Grid>
                                ))}
                            </Grid>
                        </Box>

                        {feedbacks.length === 0 && (
                            <Box textAlign="center" py={10}>
                                <Typography variant="h6" color="text.secondary">
                                    Chưa có đánh giá nào
                                </Typography>
                                <Button
                                    variant="contained"
                                    startIcon={<RateReview />}
                                    onClick={() => setDrawerOpen(true)}
                                    sx={{ mt: 3 }}
                                >
                                    Viết đánh giá đầu tiên
                                </Button>
                            </Box>
                        )}

                        {feedbacks.length > 0 && totalPages > 1 && (
                            <Box mt={6} display="flex" justifyContent="center">
                                <PaginationControl
                                    currentPage={filters.page}
                                    totalPages={totalPages}
                                    onPageChange={handlePageChange}
                                />
                            </Box>
                        )}
                    </>
                )}
            </Container>

            <FeedbackDrawer 
                open={drawerOpen} 
                onClose={() => setDrawerOpen(false)} 
                onSuccess={handleDrawerSuccess}
            />
        </Box>
    );
}