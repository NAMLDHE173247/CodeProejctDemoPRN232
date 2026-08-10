import { useState } from 'react';
import {
    Box,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Button,
    Paper,
    Rating,
    Typography,
    Stack,
    IconButton,
} from '@mui/material';
import { FilterList, Clear, Refresh } from '@mui/icons-material';

const TOPIC_OPTIONS = [
    { value: 1, label: 'Mua sắm' },
    { value: 2, label: 'Bán hàng' },
    { value: 3, label: 'Thanh toán' },
    { value: 4, label: 'Tài khoản' },
    { value: 5, label: 'Khác' },
];

export default function FeedbackFilter({ filters = {}, onFilterChange }) {
    const [rating, setRating] = useState(filters.rating ?? '');
    const [topic, setTopic] = useState(filters.topic ?? '');

    const handleApply = () => {
        onFilterChange({
            rating: rating !== '' ? Number(rating) : undefined,
            topic: topic !== '' ? Number(topic) : undefined,
        });
    };

    const handleReset = () => {
        setRating('');
        setTopic('');
        onFilterChange({ rating: undefined, topic: undefined });
    };

    return (
        <Paper
            elevation={0}
            sx={{
                p: 3,
                mb: 4,
                borderRadius: 3,
                border: '1px solid #f1f5f9',
                boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
            }}
        >
            <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={2}
                alignItems={{ xs: 'stretch', sm: 'center' }}
                flexWrap="wrap"
            >
                {/* Rating filter */}
                <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel sx={{ fontFamily: 'Inter' }}>Lọc theo đánh giá</InputLabel>
                    <Select
                        value={rating}
                        label="Lọc theo đánh giá"
                        onChange={(e) => setRating(e.target.value)}
                        sx={{ fontFamily: 'Inter' }}
                    >
                        <MenuItem value=""><em>Tất cả</em></MenuItem>
                        {[5, 4, 3, 2, 1].map((v) => (
                            <MenuItem key={v} value={v}>
                                <Box display="flex" alignItems="center" gap={1}>
                                    <Rating value={v} readOnly size="small" />
                                    <Typography variant="body2" sx={{ fontFamily: 'Inter' }}>({v} sao)</Typography>
                                </Box>
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>

                {/* Topic filter */}
                <FormControl size="small" sx={{ minWidth: 180 }}>
                    <InputLabel sx={{ fontFamily: 'Inter' }}>Chủ đề</InputLabel>
                    <Select
                        value={topic}
                        label="Chủ đề"
                        onChange={(e) => setTopic(e.target.value)}
                        sx={{ fontFamily: 'Inter' }}
                    >
                        <MenuItem value=""><em>Tất cả</em></MenuItem>
                        {TOPIC_OPTIONS.map((opt) => (
                            <MenuItem key={opt.value} value={opt.value}>
                                <Typography variant="body2" sx={{ fontFamily: 'Inter' }}>{opt.label}</Typography>
                            </MenuItem>
                        ))}
                    </Select>
                </FormControl>

                {/* Actions */}
                <Stack direction="row" spacing={1} alignItems="center">
                    <Button
                        variant="contained"
                        startIcon={<FilterList />}
                        onClick={handleApply}
                        sx={{
                            borderRadius: 2,
                            px: 3,
                            textTransform: 'none',
                            fontFamily: 'Inter',
                            fontWeight: 600,
                            bgcolor: '#3b82f6',
                            '&:hover': { bgcolor: '#2563eb' },
                            boxShadow: '0 4px 12px rgba(59,130,246,0.3)',
                        }}
                    >
                        Lọc
                    </Button>
                    <IconButton
                        onClick={handleReset}
                        size="small"
                        sx={{ bgcolor: '#f1f5f9', '&:hover': { bgcolor: '#e2e8f0' } }}
                        title="Xóa bộ lọc"
                    >
                        <Clear fontSize="small" />
                    </IconButton>
                </Stack>
            </Stack>
        </Paper>
    );
}
