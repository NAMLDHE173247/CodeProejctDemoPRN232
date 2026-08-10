import {
  Box, Paper, Typography, Button, Stack, Alert, TextField
} from '@mui/material';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { BASE_URL } from '../constants/apiEndpoints';

// const API_BASE = 'http://localhost:5001/api/auth';
const API_BASE = `${BASE_URL}/auth`;

export default function VerifyOTP() {
  const navigate = useNavigate();
  const email = localStorage.getItem('otpEmail') || '';
  const startTime = Number(localStorage.getItem('otpStartTime') || Date.now());

  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300); // 5 phút

  // Countdown 5 phút (khớp với TTL cache backend)
  useEffect(() => {
    const timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const remaining = 300 - elapsed;
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        clearInterval(timer);
        localStorage.removeItem('otpEmail');
        localStorage.removeItem('otpStartTime');
        navigate('/forgotpassword');
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [navigate, startTime]);

  const formatTime = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleVerify = async () => {
    setError('');
    if (otp.length !== 6) {
      setError('Mã OTP phải có 6 chữ số');
      return;
    }

    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/verify-otp`, { email, otp });
      const { resetToken } = res.data.data;

      // Lưu resetToken để dùng ở trang đặt lại mật khẩu
      localStorage.setItem('resetToken', resetToken);
      localStorage.removeItem('otpEmail');
      localStorage.removeItem('otpStartTime');

      navigate('/resetpassword');
    } catch (err) {
      const msg = err?.response?.data?.data?.message
        || err?.response?.data?.message
        || 'Mã OTP không đúng hoặc đã hết hạn';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box minHeight="100vh" display="flex" alignItems="center" justifyContent="center" bgcolor="#f8fafc">
      <Paper sx={{ width: 420, p: 4, borderRadius: 3 }}>
        <Stack spacing={3} alignItems="center">
          <Typography variant="h6" fontWeight={700}>
            Nhập mã OTP
          </Typography>

          <Typography color="text.secondary" textAlign="center">
            Mã 6 chữ số đã được gửi đến <strong>{email}</strong>
          </Typography>

          {error && <Alert severity="error" sx={{ width: '100%' }}>{error}</Alert>}

          <TextField
            value={otp}
            onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="______"
            inputProps={{ style: { textAlign: 'center', fontSize: 28, letterSpacing: 12 } }}
            onKeyDown={e => e.key === 'Enter' && handleVerify()}
            fullWidth
          />

          <Typography color={secondsLeft <= 60 ? 'error' : 'text.secondary'}>
            Mã hết hạn sau: <strong>{formatTime(Math.max(0, secondsLeft))}</strong>
          </Typography>

          <Button variant="contained" fullWidth onClick={handleVerify} disabled={loading}>
            {loading ? 'Đang xác nhận...' : 'Xác nhận OTP'}
          </Button>

          <Button
            variant="text"
            color="inherit"
            onClick={() => navigate('/forgotpassword')}
          >
            ← Gửi lại mã OTP
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}
