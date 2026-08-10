import { useState } from 'react';
import {
    Box,
    Container,
    Typography,
    Paper,
    TextField,
    Rating,
    Button,
    Alert,
    Divider,
    AppBar,
    Toolbar,
    Stack,
    Select,
    MenuItem,
    FormControl,
    InputLabel
} from '@mui/material';
import { ArrowBack, Send } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

export default function FeedbackCreatePage({ onSubmit, loading = false }) {
    const navigate = useNavigate();

    const [rating, setRating] = useState(5);
    const [topic, setTopic] = useState('');
    const [comment, setComment] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();

        if (!rating) {
            setError('Vui lòng chọn đánh giá');
            return;
        }

        if (!topic) {
            setError('Vui lòng chọn chủ đề');
            return;
        }

        if (!comment.trim() || comment.trim().length < 10) {
            setError('Nhận xét phải có ít nhất 10 ký tự');
            return;
        }

        setError('');
        onSubmit({ rating, topic, comment: comment.trim() });
    };

    return (
        <Box sx={{ backgroundColor: '#f3f6fa', minHeight: '100vh' }}>

          

            <Container maxWidth="xl" sx={{ mt: 5, pb: 8 }}>

                <Typography
                    variant="h4"
                    fontWeight="bold"
                    mb={4}
                    color="#1e293b"
                >
                    Chia sẻ trải nghiệm của bạn
                </Typography>

                <Box
                    sx={{
                        maxWidth: 800,
                        mx: 'auto'
                    }}
                >
                    <Paper
                        elevation={0}
                        sx={{
                            p: 5,
                            borderRadius: 4,
                            backgroundColor: '#ffffff',
                            boxShadow: '0 8px 30px rgba(0,0,0,0.05)'
                        }}
                    >
                        <Typography
                            variant="h6"
                            fontWeight="bold"
                            mb={2}
                        >
                            Đánh giá nền tảng
                        </Typography>

                        <Divider sx={{ mb: 4 }} />

                        <form onSubmit={handleSubmit}>
                            {error && (
                                <Alert severity="error" sx={{ mb: 3 }}>
                                    {error}
                                </Alert>
                            )}

                            {/* Rating */}
                            <Box mb={4}>
                                <Typography fontWeight={600} mb={1}>
                                    Đánh giá của bạn *
                                </Typography>

                                <Rating
                                    value={rating}
                                    onChange={(e, newValue) => {
                                        setRating(newValue);
                                        setError('');
                                    }}
                                    size="large"
                                    sx={{ fontSize: '2.5rem' }}
                                />

                                <Typography
                                    variant="body2"
                                    color="text.secondary"
                                    mt={1}
                                >
                                    {rating === 1 && 'Rất tệ'}
                                    {rating === 2 && 'Tệ'}
                                    {rating === 3 && 'Bình thường'}
                                    {rating === 4 && 'Tốt'}
                                    {rating === 5 && 'Rất tốt'}
                                </Typography>
                            </Box>

                            {/* Topic */}
                            <Box mb={4}>
                                <FormControl fullWidth>
                                    <InputLabel id="topic-label">Chủ đề *</InputLabel>
                                    <Select
                                        labelId="topic-label"
                                        label="Chủ đề *"
                                        value={topic}
                                        onChange={(e) => {
                                            setTopic(e.target.value);
                                            setError('');
                                        }}
                                    >
                                        <MenuItem value={1}>Mua hàng (Shopping)</MenuItem>
                                        <MenuItem value={2}>Bán hàng (Selling)</MenuItem>
                                        <MenuItem value={3}>Thanh toán (Payment)</MenuItem>
                                        <MenuItem value={4}>Tài khoản (Account)</MenuItem>
                                        <MenuItem value={5}>Khác (Other)</MenuItem>
                                    </Select>
                                </FormControl>
                            </Box>

                            {/* Comment */}
                            <Box mb={4}>
                                <TextField
                                    fullWidth
                                    multiline
                                    rows={4}
                                    label="Nhận xét của bạn"
                                    value={comment}
                                    onChange={(e) => {
                                        setComment(e.target.value);
                                        setError('');
                                    }}
                                    helperText={`${comment.length} ký tự (tối thiểu 10 ký tự)`}
                                />
                            </Box>

                            {/* Buttons */}
                            <Stack direction="row" spacing={2}>
                                <Button
                                    type="submit"
                                    variant="contained"
                                    size="large"
                                    startIcon={<Send />}
                                    disabled={loading}
                                    sx={{
                                        minWidth: 180,
                                        borderRadius: 3,
                                        textTransform: 'none',
                                        fontWeight: 600
                                    }}
                                >
                                    {loading ? 'Đang gửi...' : 'Gửi đánh giá'}
                                </Button>

                                <Button
                                    variant="outlined"
                                    size="large"
                                    onClick={() => {
                                        setRating(5);
                                        setTopic('');
                                        setComment('');
                                        setError('');
                                    }}
                                    disabled={loading}
                                    sx={{
                                        borderRadius: 3,
                                        textTransform: 'none'
                                    }}
                                >
                                    Đặt lại
                                </Button>
                            </Stack>
                        </form>
                    </Paper>
                </Box>

            </Container>
        </Box>
    );
}