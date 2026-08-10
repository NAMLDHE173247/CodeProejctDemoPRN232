import { Box, Paper, Typography, TextField, Button, Alert, Stack } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BASE_URL } from '../constants/apiEndpoints';

// const API_BASE = 'http://localhost:5001/api/auth';
const API_BASE = `${BASE_URL}/auth`;

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOTP = async () => {
    setError('');
    setSuccess('');

    if (!email.trim()) {
      setError('Vui lòng nhập email');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API_BASE}/forgot-password`, { email });

      // Lưu email và thời gian bắt đầu để dùng ở trang VerifyOTP
      localStorage.setItem('otpEmail', email);
      localStorage.setItem('otpStartTime', Date.now().toString());

      setSuccess('Mã OTP đã được gửi đến email của bạn!');
      setTimeout(() => navigate('/verifyotp'), 1200);
    } catch (err) {
      const msg = err?.response?.data?.data?.message
        || err?.response?.data?.message
        || 'Email không tồn tại trong hệ thống';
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
            Quên mật khẩu
          </Typography>

          <Typography color="text.secondary">
            Nhập email để nhận mã xác nhận OTP
          </Typography>

          {error && <Alert severity="error">{error}</Alert>}
          {success && <Alert severity="success">{success}</Alert>}

          <TextField
            label="Email"
            placeholder="example@email.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSendOTP()}
            fullWidth
            type="email"
          />

          <Button
            variant="contained"
            size="large"
            onClick={handleSendOTP}
            disabled={loading}
          >
            {loading ? 'Đang gửi...' : 'Gửi mã OTP'}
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
