// FILE: src/pages/Unauthorized.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

// ===== MUI =====
import {
  Box,
  Paper,
  Typography,
  Button,
  Stack,
  CircularProgress
} from '@mui/material';

import { ShieldAlert } from 'lucide-react';

export default function Unauthorized() {
  const navigate = useNavigate();
  const [countdown, setCountdown] = useState(5);

  const goHome = () => {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        const role = user?.role?.toLowerCase();
        const adminLandingPages = {
            'support': '/admin/dispute-admin',
            'monitor': '/admin/safety',
            'compliance': '/admin/audit-logs'
        };
        const landingPage = adminLandingPages[role] || (['admin', 'superadmin'].includes(role) ? '/admin/dashboard' : '/');
        navigate(landingPage, { replace: true });
        return;
      } catch (e) {}
    }
    navigate('/', { replace: true });
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    const redirect = setTimeout(() => {
      goHome();
    }, 5000);

    return () => {
      clearInterval(timer);
      clearTimeout(redirect);
    };
  }, [navigate]);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: '#f5f7fb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2
      }}
    >
      <Paper
        elevation={4}
        sx={{
          maxWidth: 420,
          width: '100%',
          p: 4,
          borderRadius: 3,
          textAlign: 'center'
        }}
      >
        {/* ICON */}
        <Box
          sx={{
            width: 80,
            height: 80,
            mx: 'auto',
            mb: 3,
            borderRadius: '50%',
            bgcolor: 'error.light',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <ShieldAlert size={42} color="#d32f2f" />
        </Box>

        {/* TITLE */}
        <Typography variant="h4" fontWeight={700} gutterBottom>
          403 - Access Denied
        </Typography>

        <Typography color="text.secondary" mb={3}>
          Bạn không có quyền truy cập vào khu vực này.
        </Typography>

        {/* COUNTDOWN */}
        <Box
          sx={{
            bgcolor: '#f9fafb',
            border: '1px solid #e5e7eb',
            borderRadius: 2,
            p: 2,
            mb: 3
          }}
        >
          <Typography variant="body2" color="text.secondary">
            Tự động chuyển về trang an toàn sau:
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent="center"
            mt={1}
          >
            <CircularProgress
              size={22}
              thickness={5}
              value={(countdown / 5) * 100}
              variant="determinate"
            />
            <Typography variant="h5" fontWeight={700} color="primary">
              {countdown} giây
            </Typography>
          </Stack>
        </Box>

        {/* BUTTON */}
        <Button
          fullWidth
          size="large"
          variant="contained"
          color="primary"
          onClick={goHome}
          sx={{
            py: 1.4,
            fontWeight: 600,
            borderRadius: 2
          }}
        >
          Quay lại trang an toàn
        </Button>
      </Paper>
    </Box>
  );
}
