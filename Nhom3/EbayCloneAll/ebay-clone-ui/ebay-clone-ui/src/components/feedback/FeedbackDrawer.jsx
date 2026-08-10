import { useState } from 'react';
import {
    Drawer,
    Box,
    Typography,
    IconButton,
    Rating,
    RadioGroup,
    FormControlLabel,
    Radio,
    TextField,
    Button,
    Divider,
    Alert
} from '@mui/material';
import { Close, ArrowBackIosNew } from '@mui/icons-material';
import { createFeedback } from '../../apis/feedbackApi';

export default function FeedbackDrawer({ open, onClose, onSuccess }) {
    const [rating, setRating] = useState(0);
    const [topic, setTopic] = useState('');
    const [comment, setComment] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);

    const handleSubmit = async () => {
        if (!rating) {
            setError('Please rate your experience first.');
            return;
        }

        setLoading(true);
        setError('');

        try {
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            const userId = user.id || null;

            await createFeedback({
                userId,
                rating,
                topic: topic ? Number(topic) : null,
                comment: comment.trim() || null
            });

            setSuccess(true);
            setTimeout(() => {
                handleClose();
                if (onSuccess) onSuccess();
            }, 2000);
        } catch (err) {
            setError(err.response?.data?.message || 'Something went wrong. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const handleClose = () => {
        setRating(0);
        setTopic('');
        setComment('');
        setError('');
        setSuccess(false);
        onClose();
    };

    return (
        <Drawer
            anchor="right"
            open={open}
            onClose={handleClose}
            PaperProps={{
                sx: { width: { xs: '100%', sm: 400 }, p: 0, overflowX: 'hidden' }
            }}
            zIndex={1300}
        >
            {/* Header */}
            <Box display="flex" alignItems="center" justifyContent="space-between" p={2}>
                <Box display="flex" alignItems="center" gap={1}>
                    <IconButton size="small" onClick={handleClose}>
                        <ArrowBackIosNew fontSize="small" />
                    </IconButton>
                    <Typography variant="h6" fontWeight="bold">
                        Send feedback
                    </Typography>
                </Box>
                <IconButton size="small" onClick={handleClose}>
                    <Close />
                </IconButton>
            </Box>
            
            <Divider />

            {/* Content */}
            <Box p={3}>
                {success ? (
                    <Alert severity="success">Thank you for your feedback!</Alert>
                ) : (
                    <>
                        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
                        
                        <Typography variant="body1" fontWeight="bold" mb={1} sx={{ fontSize: '15px' }}>
                            Please rate your experience with the eBay page or feature you are currently using.
                        </Typography>
                        <Rating
                            value={rating}
                            onChange={(e, newValue) => {
                                setRating(newValue);
                                setError('');
                            }}
                            size="large"
                            sx={{ mb: 4, display: 'flex', gap: 0.5 }}
                        />

                        <Typography variant="body1" fontWeight="bold" mb={1} sx={{ fontSize: '15px' }}>
                            What best describes your feedback topic? <Typography component="span" color="text.secondary" variant="body2">(Optional)</Typography>
                        </Typography>
                        <RadioGroup
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            sx={{ mb: 4 }}
                        >
                            <FormControlLabel value="1" control={<Radio size="small" />} label="Shopping" />
                            <FormControlLabel value="2" control={<Radio size="small" />} label="Selling" />
                            <FormControlLabel value="3" control={<Radio size="small" />} label="Payment" />
                            <FormControlLabel value="4" control={<Radio size="small" />} label="Account" />
                            <FormControlLabel value="5" control={<Radio size="small" />} label="Other" />
                        </RadioGroup>

                        <Typography variant="body1" fontWeight="bold" mb={1} sx={{ fontSize: '15px' }}>
                            Why did you leave this rating? <Typography component="span" color="text.secondary" variant="body2">(Optional)</Typography>
                        </Typography>
                        <TextField
                            fullWidth
                            multiline
                            rows={4}
                            placeholder="For your own safety, please avoid including any personal information"
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            inputProps={{ maxLength: 1000 }}
                            helperText={`${comment.length}/1000`}
                            FormHelperTextProps={{ sx: { textAlign: 'right', m: 0, mt: 0.5 } }}
                            sx={{ mb: 2 }}
                        />

                        <Typography variant="caption" color="text.secondary" display="block" mb={3} sx={{ fontSize: '12px' }}>
                            Don't include personal information like your name, address, or phone number.<br/><br/>
                            By selecting Send, you give eBay the right to use your feedback, including your user ID and a record of your session, to improve its services. To learn how we process your data, see the Privacy Notice and User Agreement.
                        </Typography>

                        <Button
                            fullWidth
                            variant="contained"
                            color="primary"
                            size="large"
                            onClick={handleSubmit}
                            disabled={loading}
                            sx={{ borderRadius: '20px', textTransform: 'none', py: 1.2, fontWeight: 'bold', fontSize: '16px' }}
                        >
                            {loading ? 'Sending...' : 'Send'}
                        </Button>
                    </>
                )}
            </Box>
        </Drawer>
    );
}
