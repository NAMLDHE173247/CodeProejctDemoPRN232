import { Box, Paper, Typography, TextField, Button, Alert, Stack } from '@mui/material';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BASE_URL } from '../constants/apiEndpoints';

// const API_BASE = 'http://localhost:5001/api/auth';
const API_BASE = `${BASE_URL}/auth`;

export default function ResetPasswordPage() {
    const navigate = useNavigate();
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const resetToken = localStorage.getItem('resetToken');

    useEffect(() => {
        // Nếu không có resetToken thì chuyển về trang forgot
        if (!resetToken) {
            navigate('/forgotpassword');
        }
    }, [resetToken, navigate]);

    const handleReset = async () => {
        setError('');
        setSuccess('');

        if (!newPassword.trim()) {
            setError('Vui lòng nhập mật khẩu mới');
            return;
        }
        if (newPassword.length < 6) {
            setError('Mật khẩu phải có ít nhất 6 ký tự');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('Xác nhận mật khẩu không khớp');
            return;
        }

        setLoading(true);
        try {
            await axios.post(`${API_BASE}/reset-password`, {
                resetToken,
                newPassword,
            });

            localStorage.removeItem('resetToken');
            setSuccess('Đổi mật khẩu thành công!');
            navigate('/login');            
        } catch (err) {
            const msg = err?.response?.data?.data?.message
                || err?.response?.data?.message
                || 'Có lỗi xảy ra, vui lòng thử lại';
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box
            minHeight="100vh"
            display="flex"
            alignItems="center"
            justifyContent="center"
            bgcolor="#f8fafc"
        >
            <Paper sx={{ width: 420, p: 4, borderRadius: 3 }}>
                <Stack spacing={3}>
                    <Typography variant="h6" fontWeight={700}>
                        Đặt lại mật khẩu
                    </Typography>

                    <Typography color="text.secondary">
                        Nhập mật khẩu mới cho tài khoản của bạn
                    </Typography>

                    {error && <Alert severity="error">{error}</Alert>}
                    {success && <Alert severity="success">{success}</Alert>}

                    <TextField
                        label="Mật khẩu mới"
                        type="password"
                        value={newPassword}
                        onChange={e => setNewPassword(e.target.value)}
                        fullWidth
                    />

                    <TextField
                        label="Xác nhận mật khẩu"
                        type="password"
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleReset()}
                        fullWidth
                    />

                    <Button
                        variant="contained"
                        size="large"
                        onClick={handleReset}
                        disabled={loading}
                    >
                        {loading ? 'Đang xử lý...' : 'Đặt lại mật khẩu'}
                    </Button>

                    <Button
                        variant="text"
                        onClick={() => navigate('/login')}
                    >
                        ← Quay lại đăng nhập
                    </Button>
                </Stack>
            </Paper>
        </Box>
    );
}
