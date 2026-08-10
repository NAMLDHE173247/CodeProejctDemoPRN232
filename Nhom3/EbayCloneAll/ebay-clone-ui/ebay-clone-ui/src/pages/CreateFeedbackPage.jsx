import React, { useState } from 'react';
import {
    Container,
    Box,
    Typography,
    AppBar,
    Toolbar,
    Button,
    Alert,
    Paper,
} from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { ArrowBack, CheckCircle } from '@mui/icons-material';

// Import components
import FeedbackForm from '../components/feedback/FeedbackForm';

// Import API
import { createFeedback } from '../apis/feedbackApi';

export default function CreateFeedbackPage() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async (data) => {
        setLoading(true);
        setError('');
        setSuccess(false);

        try {
            // Get user ID from localStorage (if available)
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            const userId = user.id || null; // Use null if not logged in (backend accepts nullable int)

            const feedbackData = {
                userId: userId,
                rating: data.rating,
                topic: data.topic,
                comment: data.comment,
            };

            await createFeedback(feedbackData);

            setSuccess(true);

            // Redirect to feedback list after 2 seconds
            setTimeout(() => {
                navigate('/feedback');
            }, 2000);
        } catch (err) {
            console.error('Error creating feedback:', err);
            setError(
                err.response?.data?.message ||
                'Không thể gửi đánh giá. Vui lòng thử lại sau.'
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ flexGrow: 1, backgroundColor: '#f5f5f5', minHeight: '100vh' }}>
            <AppBar position="static" sx={{ backgroundColor: '#fff', color: '#333', boxShadow: 1 }}>
                <Toolbar>
                    <Typography variant="h6" component="div" sx={{ flexGrow: 1, fontWeight: 'bold', color: '#e53238' }}>
                        eBay Clone - Viết đánh giá
                    </Typography>
                    <Button
                        color="inherit"
                        startIcon={<ArrowBack />}
                        onClick={() => navigate('/feedback')}
                    >
                        Quay lại
                    </Button>
                </Toolbar>
            </AppBar>

            <Container maxWidth="md" sx={{ mt: 4, mb: 4 }}>
                {success ? (
                    <Paper elevation={2} sx={{ p: 4, textAlign: 'center' }}>
                        <CheckCircle sx={{ fontSize: 80, color: 'success.main', mb: 2 }} />
                        <Typography variant="h5" gutterBottom fontWeight="bold" color="success.main">
                            Cảm ơn bạn đã đánh giá!
                        </Typography>
                        <Typography variant="body1" color="text.secondary" mb={2}>
                            Đánh giá của bạn đã được gửi thành công.
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Đang chuyển hướng...
                        </Typography>
                    </Paper>
                ) : (
                    <>
                        {error && (
                            <Alert severity="error" sx={{ mb: 3 }}>
                                {error}
                            </Alert>
                        )}

                        <FeedbackForm onSubmit={handleSubmit} loading={loading} />
                    </>
                )}
            </Container>
        </Box>
    );
}
