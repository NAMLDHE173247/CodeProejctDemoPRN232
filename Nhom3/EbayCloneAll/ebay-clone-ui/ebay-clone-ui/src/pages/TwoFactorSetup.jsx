import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Paper, Typography, TextField, Button, CircularProgress, Alert, Stack } from '@mui/material';
import { ShieldOutlined } from '@mui/icons-material';
import { QRCodeSVG } from 'qrcode.react';
import requestApi from '../apis/apis';

export default function TwoFactorSetup() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [verifying, setVerifying] = useState(false);
    const [setupData, setSetupData] = useState(null);
    const [code, setCode] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        // Guard: nếu không có token thì về trang login
        const token = localStorage.getItem('accessToken');
        if (!token) {
            navigate('/login', { replace: true });
            return;
        }
        fetchSetupData();
    }, []);

    const fetchSetupData = async () => {
        try {
            const response = await requestApi('2fa/setup', 'GET');
            if (response.data?.data) {
                if (response.data.data.isEnabled) {
                    // 2FA đã được bật, không cần setup lại → chuyển đúng trang
                    const user = JSON.parse(localStorage.getItem('user') || '{}');
                    const role = user.role?.toLowerCase() || '';
                    const adminLandingPages = {
                        'support': '/admin/dispute-admin',
                        'monitor': '/admin/safety',
                        'compliance': '/admin/audit-logs'
                    };
                    const landingPage = adminLandingPages[role] || '/admin/dashboard';
                    navigate(landingPage, { replace: true });
                    return;
                }
                setSetupData(response.data.data);
            }
        } catch (err) {
            setError('Lỗi kết nối khi lấy thông tin 2FA.');
        } finally {
            setLoading(false);
        }
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        if (code.length < 6) {
            setError('Vui lòng nhập đủ 6 số.');
            return;
        }

        setError('');
        setVerifying(true);

        try {
            const response = await requestApi('2fa/verify-setup', 'POST', { code });
            setSuccess('Cài đặt 2FA thành công! Chuyển hướng tới trang quản trị...');

            // Chuyển hướng vào trang tương ứng đúng với role
            setTimeout(() => {
                const user = JSON.parse(localStorage.getItem('user') || '{}');
                const role = user.role?.toLowerCase() || '';
                const adminLandingPages = {
                    'support': '/admin/dispute-admin',
                    'monitor': '/admin/safety',
                    'compliance': '/admin/audit-logs'
                };
                const landingPage = adminLandingPages[role] || '/admin/dashboard';
                navigate(landingPage, { replace: true });
            }, 2000);

        } catch (err) {
            setError(err.response?.data?.data || 'Mã xác thực không hợp lệ. Vui lòng thử lại.');
        } finally {
            setVerifying(false);
        }
    };

    if (loading) {
        return (
            <Box minHeight="100vh" display="flex" alignItems="center" justifyContent="center">
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Box minHeight="100vh" display="flex" alignItems="center" justifyContent="center" bgcolor="#f8fafc" px={2}>
            <Paper elevation={6} sx={{ width: '100%', maxWidth: 450, p: 4, borderRadius: 3 }}>
                <Stack alignItems="center" spacing={2} mb={4}>
                    <Box sx={{ width: 64, height: 64, borderRadius: 2, bgcolor: 'primary.main', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <ShieldOutlined sx={{ color: '#fff', fontSize: 32 }} />
                    </Box>
                    <Typography variant="h5" fontWeight={700} textAlign="center">
                        Cài đặt bảo vệ tài khoản (2FA)
                    </Typography>
                    <Typography variant="body2" color="text.secondary" textAlign="center">
                        Mở ứng dụng Google Authenticator và quét mã QR bên dưới, sau đó nhập mã gồm 6 chữ số để hoàn tất.
                    </Typography>
                </Stack>

                {setupData && (
                    <Stack alignItems="center" spacing={3}>
                        <Box sx={{ p: 2, bgcolor: '#fff', border: '1px solid #e2e8f0', borderRadius: 2 }}>
                            <QRCodeSVG value={setupData.authenticatorUri} size={200} />
                        </Box>

                        <Typography variant="caption" color="text.secondary" sx={{ userSelect: 'all', wordBreak: 'break-all' }}>
                            Mã bí mật (Secret Key): {setupData.secretKey}
                        </Typography>

                        <Box component="form" onSubmit={handleVerify} sx={{ width: '100%' }}>
                            <Stack spacing={2}>
                                <TextField
                                    label="Nhập mã 6 số từ ứng dụng"
                                    fullWidth
                                    value={code}
                                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    placeholder="123456"
                                    inputProps={{ maxLength: 6, style: { textAlign: 'center', letterSpacing: '0.5em', fontSize: '1.2rem', fontWeight: 600 } }}
                                />

                                {error && <Alert severity="error">{error}</Alert>}
                                {success && <Alert severity="success">{success}</Alert>}

                                <Button
                                    type="submit"
                                    variant="contained"
                                    size="large"
                                    disabled={verifying || code.length < 6 || !!success}
                                    sx={{ height: 48 }}
                                >
                                    {verifying ? <CircularProgress size={24} /> : 'Xác nhận & Bật 2FA'}
                                </Button>
                            </Stack>
                        </Box>
                    </Stack>
                )}
            </Paper>
        </Box>
    );
}
