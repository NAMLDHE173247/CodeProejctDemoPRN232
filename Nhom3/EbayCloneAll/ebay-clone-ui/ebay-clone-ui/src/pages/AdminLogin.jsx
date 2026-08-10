import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box, Paper, Typography, TextField, Button,
  IconButton, InputAdornment, Alert, CircularProgress, Stack, Divider
} from '@mui/material';
import {
  Visibility, VisibilityOff, LockOutlined,
  MailOutline, ShieldOutlined, Google, Facebook, Apple, InfoOutlined
} from '@mui/icons-material';
import requestApi from '../apis/apis';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [staySignedIn, setStaySignedIn] = useState(true);
  const [loginError, setLoginError] = useState('');

  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [require2FA, setRequire2FA] = useState(false);

  const handleRoleRedirect = async (role) => {
    // Chuẩn hóa role về chữ thường để so khớp không lỗi
    const normalizedRole = role.trim().toLowerCase();

    const adminRoles = ['admin', 'superadmin', 'support', 'monitor', 'compliance'];

    if (adminRoles.includes(normalizedRole)) {
      try {
        const response = await requestApi('2fa/setup', 'GET');
        // isEnabled = false => chưa setup 2FA → chuyển sang trang setup (ngoài app)
        if (response.data && response.data.data && !response.data.data.isEnabled) {
          navigate('/setup-2fa');
          return;
        }
      } catch (err) {
        console.error("Lỗi khi kiểm tra 2FA", err);
      }
      // Đã bật 2FA và đã xác thực OTP → chuyển hướng vào đúng trang khởi đầu
      const adminLandingPages = {
        'support': '/admin/dispute-admin',
        'monitor': '/admin/safety',
        'compliance': '/admin/audit-logs'
      };

      const landingPage = adminLandingPages[normalizedRole] || '/admin/dashboard';
      navigate(landingPage);
      return;
    }

    // Seller và Buyer đăng nhập bình thường, không cần 2FA
    const rolePaths = {
      'seller': '/seller/orders',
      'buyer': '/'
    };

    const path = rolePaths[normalizedRole] || '/unauthorized';
    navigate(path);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);

    try {
      const payloadBody = { Username: email, Password: password };
      if (require2FA) {
        payloadBody.TwoFactorCode = twoFactorCode;
      }

      const response = await requestApi('auth/login', 'POST', payloadBody);

      if (response.data.status === 'RequiresTwoFactor') {
        setRequire2FA(true);
        setIsLoading(false);
        return;
      }

      const accessToken = response.data?.data?.accessToken;
      if (!accessToken) {
        throw new Error('Đăng nhập thành công nhưng không nhận được mã truy cập.');
      }

      let user;
      try {
        const payload = JSON.parse(atob(accessToken.split('.')[1]));
        const rawRole = payload["http://schemas.microsoft.com/ws/2008/06/identity/claims/role"];
        const rawName = payload["http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"];

        user = {
          id: payload.sub,
          role: rawRole ? rawRole.toString().trim() : '',
          fullName: rawName ? rawName.toString().trim() : 'Người dùng'
        };
      } catch (err) {
        console.error('Token parsing error:', err);
        throw new Error('Mã truy cập không hợp lệ. Vui lòng thử lại.');
      }

      localStorage.setItem('accessToken', accessToken);
      localStorage.setItem('user', JSON.stringify(user));

      await handleRoleRedirect(user.role);
    } catch (error) {
      console.error('Login error:', error);
      const errorData = error.response?.data;
      const errorMessage = 
        (typeof errorData?.data === 'string' ? errorData.data : null) ||
        errorData?.message || 
        (typeof errorData?.data?.message === 'string' ? errorData.data.message : null) ||
        'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.';
      
      setLoginError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box disableGutters sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#fff', fontFamily: '"Market Sans", Arial, sans-serif' }}>
      {/* Header with Logo */}
      <Box sx={{ p: 2, display: 'flex', justifyContent: 'flex-start' }}>
        <Box component="a" href="/" sx={{ display: 'inline-block' }}>
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/1/1b/EBay_logo.svg"
            alt="eBay"
            style={{ height: '50px', width: 'auto' }}
          />
        </Box>
      </Box>

      {/* Main Content */}
      <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', pt: 4, pb: 8, px: 2 }}>
        <Box sx={{ width: '100%', maxWidth: 400 }}>
          <Typography variant="h4" sx={{ fontWeight: 700, mb: 1.5, textAlign: 'center', fontSize: '1.75rem', color: '#191919' }}>
            Sign in to your account
          </Typography>

          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 3, bgcolor: '#f5f5f5', p: 1.5, px: 2, borderRadius: '8px' }}>
            <Typography sx={{ color: '#191919', fontSize: '14px' }}>New to eBay?</Typography>
            <Button
              variant="outlined"
              onClick={() => navigate('/register')}
              sx={{
                borderRadius: '20px',
                textTransform: 'none',
                borderColor: '#191919',
                color: '#191919',
                fontSize: '14px',
                fontWeight: 600,
                px: 2,
                py: 0.5,
                '&:hover': { bgcolor: 'rgba(0,0,0,0.04)', borderColor: '#191919' }
              }}
            >
              Create account
            </Button>
          </Box>

          <Box component="form" onSubmit={handleSubmit} sx={{ mt: 2 }}>
            <TextField
              fullWidth
              placeholder="Email or username"
              value={email}
              disabled={require2FA}
              onChange={(e) => setEmail(e.target.value)}
              sx={{
                mb: 2.5,
                '& .MuiOutlinedInput-root': {
                  bgcolor: '#fff',
                  borderRadius: '8px',
                  '& fieldset': { borderColor: '#b0b0b0' },
                  '&:hover fieldset': { borderColor: '#191919' },
                  '&.Mui-focused fieldset': { borderColor: '#3665f3', borderWidth: '2px' }
                },
                '& input': { py: 1.5 }
              }}
            />

            {require2FA ? (
              <TextField
                label="Mã xác thực 2FA"
                fullWidth
                autoFocus
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                inputProps={{ maxLength: 6, style: { letterSpacing: '0.2em', fontSize: '1.2rem', fontWeight: 600, textAlign: 'center' } }}
                sx={{ mb: 2.5 }}
              />
            ) : (
              <TextField
                fullWidth
                type={showPassword ? 'text' : 'password'}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton onClick={() => setShowPassword(!showPassword)} edge="end" size="small">
                        {showPassword ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  )
                }}
                sx={{
                  mb: 2.5,
                  '& .MuiOutlinedInput-root': {
                    bgcolor: '#fff',
                    borderRadius: '8px',
                    '& fieldset': { borderColor: '#b0b0b0' },
                    '&:hover fieldset': { borderColor: '#191919' },
                    '&.Mui-focused fieldset': { borderColor: '#3665f3', borderWidth: '2px' }
                  },
                  '& input': { py: 1.5 }
                }}
              />
            )}

            {loginError && <Alert severity="error" sx={{ mb: 2.5, borderRadius: '8px' }}>{loginError}</Alert>}
            {require2FA && !loginError && <Alert severity="info" sx={{ mb: 2.5, borderRadius: '8px' }}>Tài khoản này yêu cầu xác thực 2 lớp.</Alert>}

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disabled={isLoading || (require2FA && twoFactorCode.length < 6)}
              sx={{
                bgcolor: '#3665f3',
                color: '#fff',
                borderRadius: '30px',
                py: 1.5,
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '16px',
                boxShadow: 'none',
                '&:hover': { bgcolor: '#2b50c5', boxShadow: 'none' },
                mb: 4
              }}
            >
              {isLoading ? <CircularProgress size={24} color="inherit" /> : 'Continue'}
            </Button>

            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Divider sx={{ flex: 1, borderColor: '#e5e5e5' }} />
              <Typography sx={{ px: 2, fontSize: '12px', color: '#707070' }}>or</Typography>
              <Divider sx={{ flex: 1, borderColor: '#e5e5e5' }} />
            </Box>

            <Stack spacing={2}>
              <Button
                fullWidth
                variant="outlined"
                sx={{
                  borderRadius: '30px',
                  py: 1.5,
                  textTransform: 'none',
                  color: '#191919',
                  borderColor: '#000',
                  fontWeight: 600,
                  fontSize: '16px',
                  position: 'relative',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.04)', borderColor: '#000' }
                }}
              >
                <Box sx={{ position: 'absolute', left: 24, display: 'flex', alignItems: 'center' }}>
                  <Google sx={{ color: '#ea4335' }} />
                </Box>
                Continue with Google
              </Button>
              <Button
                fullWidth
                variant="outlined"
                sx={{
                  borderRadius: '30px',
                  py: 1.5,
                  textTransform: 'none',
                  color: '#191919',
                  borderColor: '#000',
                  fontWeight: 600,
                  fontSize: '16px',
                  position: 'relative',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.04)', borderColor: '#000' }
                }}
              >
                <Box sx={{ position: 'absolute', left: 24, display: 'flex', alignItems: 'center' }}>
                  <Facebook sx={{ color: '#000' }} />
                </Box>
                Continue with Facebook
              </Button>
              <Button
                fullWidth
                variant="outlined"
                sx={{
                  borderRadius: '30px',
                  py: 1.5,
                  textTransform: 'none',
                  color: '#191919',
                  borderColor: '#000',
                  fontWeight: 600,
                  fontSize: '16px',
                  position: 'relative',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.04)', borderColor: '#000' }
                }}
              >
                <Box sx={{ position: 'absolute', left: 24, display: 'flex', alignItems: 'center' }}>
                  <Apple sx={{ color: '#000' }} />
                </Box>
                Continue with Apple
              </Button>
            </Stack>

            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', mt: 4 }}>
              <Box
                component="input"
                type="checkbox"
                checked={staySignedIn}
                onChange={(e) => setStaySignedIn(e.target.checked)}
                sx={{ accentColor: '#3665f3', width: 18, height: 18, mr: 1, cursor: 'pointer', borderRadius: '4px' }}
              />
              <Typography sx={{ fontSize: '14px', color: '#191919' }}>Stay signed in</Typography>
              <IconButton size="small" sx={{ ml: 0.5, p: 0 }}>
                <InfoOutlined sx={{ fontSize: 18, color: '#191919' }} />
              </IconButton>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* Footer */}
      <Box sx={{ py: 4, px: 2, borderTop: '1px solid #e5e5e5', bgcolor: '#fff' }}>
        <Typography variant="caption" sx={{ color: '#707070', textAlign: 'center', display: 'block', lineHeight: 1.8, fontSize: '12px' }}>
          Copyright © 1995-2026 eBay Inc. All Rights Reserved.{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Accessibility</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>User Agreement</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Privacy</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Consumer Health Data</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Payments Terms of Use</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Cookies</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>CA Privacy Notice</Box>,{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>Your Privacy Choices</Box> and{' '}
          <Box component="span" sx={{ textDecoration: 'underline', color: '#3665f3', cursor: 'pointer', mx: 0.5 }}>AdChoice</Box>
        </Typography>
      </Box>
    </Box>
  );
}
