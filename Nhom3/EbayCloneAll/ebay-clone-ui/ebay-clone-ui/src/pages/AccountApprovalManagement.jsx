import React, { useState, useEffect, useMemo } from 'react';
import {
    Box,
    Typography,
    Grid,
    Card,
    CardContent,
    TextField,
    InputAdornment,
    MenuItem,
    Select,
    Button,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    Paper,
    Avatar,
    Chip,
    IconButton,
    FormControl,
    Stack,
    Tabs,
    Tab,
    Checkbox,
    Tooltip,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import PersonSearchIcon from '@mui/icons-material/PersonSearch';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import BlockIcon from '@mui/icons-material/Block';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import ReplayIcon from '@mui/icons-material/Replay';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { toast } from 'sonner';
import axios from 'axios';
import { BASE_URL } from '../constants/apiEndpoints';

// const API_BASE_URL = 'http://localhost:5001/api/admin/accounts';
const API_BASE_URL = `${BASE_URL}/admin/accounts`;

const StatCard = ({ title, value, icon, color, bgColor }) => (
    <Card variant="outlined" sx={{ borderRadius: '16px', border: '1px solid #e2e8f0' }}>
        <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: '24px !important' }}>
            <Box>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 0.5, fontWeight: 500 }}>{title}</Typography>
                <Typography variant="h4" fontWeight="bold">{value}</Typography>
            </Box>
            <Box sx={{ bgcolor: bgColor, p: 1.5, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {React.cloneElement(icon, { sx: { color, fontSize: '1.75rem' } })}
            </Box>
        </CardContent>
    </Card>
);

const AccountApprovalManagement = () => {
    const [tabValue, setTabValue] = useState(0); // 0: All, 1: Pending, 2: Approved, 3: Rejected, 4: NeedMoreInfo
    const [accounts, setAccounts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedIds, setSelectedIds] = useState([]);
    const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
    const [rejectReason, setRejectReason] = useState('');
    const [currentActionId, setCurrentActionId] = useState(null); // For single reject

    const statusMap = {
        0: { label: 'All', value: null },
        1: { label: 'Pending', value: 10 },
        2: { label: 'Approved', value: 11 },
        3: { label: 'Rejected', value: 12 },
        4: { label: 'Need Info', value: 13 }
    };

    const fetchAccounts = async () => {
        setLoading(true);
        try {
            const statusValue = statusMap[tabValue].value;
            const response = await axios.get(API_BASE_URL, {
                params: { status: statusValue },
                headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
            });
            if (response.data.success) {
                setAccounts(response.data.data);
            }
        } catch (error) {
            console.error('Error fetching accounts:', error);
            toast.error('Failed to fetch accounts');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAccounts();
    }, [tabValue]);

    const stats = useMemo(() => {
        return {
            total: accounts.length,
            pending: accounts.filter(a => a.status === 10).length,
            approved: accounts.filter(a => a.status === 11).length,
            rejected: accounts.filter(a => a.status === 12).length,
            needInfo: accounts.filter(a => a.status === 13).length,
        };
    }, [accounts]);

    const filteredAccounts = useMemo(() => {
        return accounts.filter(a =>
            a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            a.email.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [accounts, searchTerm]);

    const handleApprove = async (ids) => {
        try {
            await axios.post(`${API_BASE_URL}/approve-bulk`, { userIds: ids }, {
                headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
            });
            toast.success('Accounts approved successfully');
            setSelectedIds([]);
            fetchAccounts();
        } catch (error) {
            toast.error('Approval failed');
        }
    };

    const handleOpenRejectDialog = (id) => {
        setCurrentActionId(id);
        setRejectDialogOpen(true);
    };

    const handleReject = async () => {
        const ids = currentActionId ? [currentActionId] : selectedIds;
        try {
            await axios.post(`${API_BASE_URL}/reject-bulk`, { userIds: ids, rejectReason }, {
                headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
            });
            toast.success('Accounts rejected successfully');
            setRejectDialogOpen(false);
            setRejectReason('');
            setCurrentActionId(null);
            setSelectedIds([]);
            fetchAccounts();
        } catch (error) {
            toast.error('Rejection failed');
        }
    };

    const handleUnreject = async (id) => {
        try {
            await axios.put(`${API_BASE_URL}/${id}/unreject`, {}, {
                headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
            });
            toast.success('Account unrejected');
            fetchAccounts();
        } catch (error) {
            toast.error('Unrejection failed');
        }
    };

    const handleNeedMoreInfo = async (id) => {
        try {
            await axios.put(`${API_BASE_URL}/${id}/need-more-info`, {}, {
                headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` }
            });
            toast.success('Marked as Need More Info');
            fetchAccounts();
        } catch (error) {
            toast.error('Operation failed');
        }
    };

    const toggleSelect = (id) => {
        setSelectedIds(prev => prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]);
    };

    const getRiskColor = (score) => {
        if (score < 30) return '#10b981'; // Green
        if (score < 70) return '#f59e0b'; // Orange
        return '#ef4444'; // Red
    };

    return (
        <Box sx={{ p: 4, bgcolor: '#f8fafc', minHeight: '100vh' }}>
            <Typography variant="h4" fontWeight="bold" sx={{ color: '#1e293b', mb: 0.5 }}>Account Approval Management</Typography>
            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>Review and manage new seller account applications</Typography>

            {/* Stats Cards */}
            <Grid container spacing={3} sx={{ mb: 4 }}>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard title="Pending Review" value={stats.pending} icon={<PersonSearchIcon />} color="#3b82f6" bgColor="#eff6ff" />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard title="Approved" value={stats.approved} icon={<VerifiedUserIcon />} color="#10b981" bgColor="#ecfdf5" />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard title="Rejected" value={stats.rejected} icon={<BlockIcon />} color="#ef4444" bgColor="#fef2f2" />
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                    <StatCard title="Need Info" value={stats.needInfo} icon={<HelpOutlineIcon />} color="#8b5cf6" bgColor="#f5f3ff" />
                </Grid>
            </Grid>

            {/* Filter Bar */}
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 3 }} alignItems={{ md: 'center' }}>
                <TextField
                    placeholder="Search by name or email..."
                    size="small"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    sx={{ flexGrow: 1, bgcolor: 'white', '& .MuiOutlinedInput-root': { borderRadius: '8px' } }}
                    InputProps={{
                        startAdornment: (
                            <InputAdornment position="start">
                                <SearchIcon fontSize="small" color="disabled" />
                            </InputAdornment>
                        ),
                    }}
                />

                {selectedIds.length > 0 && (
                    <Stack direction="row" spacing={1}>
                        <Button
                            variant="contained"
                            color="success"
                            startIcon={<CheckCircleOutlineIcon />}
                            onClick={() => handleApprove(selectedIds)}
                            sx={{ borderRadius: '8px', textTransform: 'none' }}
                        >
                            Approve Selected ({selectedIds.length})
                        </Button>
                        <Button
                            variant="contained"
                            color="error"
                            startIcon={<HighlightOffIcon />}
                            onClick={() => setRejectDialogOpen(true)}
                            sx={{ borderRadius: '8px', textTransform: 'none' }}
                        >
                            Reject Selected
                        </Button>
                    </Stack>
                )}
            </Stack>

            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
                <Tabs value={tabValue} onChange={(e, v) => setTabValue(v)} textColor="primary" indicatorColor="primary">
                    <Tab label="All" />
                    <Tab label={`Pending (${stats.pending})`} />
                    <Tab label={`Approved (${stats.approved})`} />
                    <Tab label={`Rejected (${stats.rejected})`} />
                    <Tab label={`Need Info (${stats.needInfo})`} />
                </Tabs>
            </Box>

            {/* Accounts Table */}
            <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
                <Table sx={{ minWidth: 650 }}>
                    <TableHead sx={{ bgcolor: '#f8fafc' }}>
                        <TableRow>
                            <TableCell padding="checkbox">
                                <Checkbox
                                    indeterminate={selectedIds.length > 0 && selectedIds.length < filteredAccounts.length}
                                    checked={filteredAccounts.length > 0 && selectedIds.length === filteredAccounts.length}
                                    onChange={(e) => {
                                        if (e.target.checked) setSelectedIds(filteredAccounts.map(a => a.id));
                                        else setSelectedIds([]);
                                    }}
                                />
                            </TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem' }}>USER</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem' }}>ROLE</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem' }}>RISK SCORE</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem' }}>STATUS</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem' }}>DOCS/BANK</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem' }}>CREATED AT</TableCell>
                            <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem' }}>ACTIONS</TableCell>
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={8} align="center">Loading...</TableCell></TableRow>
                        ) : filteredAccounts.map((account) => (
                            <TableRow key={account.id} hover>
                                <TableCell padding="checkbox">
                                    <Checkbox checked={selectedIds.includes(account.id)} onChange={() => toggleSelect(account.id)} />
                                </TableCell>
                                <TableCell>
                                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                        <Avatar sx={{ bgcolor: '#6366f1', width: 32, height: 32, fontSize: '0.875rem' }}>{account.name[0]}</Avatar>
                                        <Box>
                                            <Typography variant="body2" fontWeight="bold">{account.name}</Typography>
                                            <Typography variant="caption" color="text.secondary">{account.email}</Typography>
                                        </Box>
                                    </Box>
                                </TableCell>
                                <TableCell><Typography variant="body2">{account.role}</Typography></TableCell>
                                <TableCell>
                                    <Tooltip title={`Risk Score: ${account.riskScore}`}>
                                        <Chip
                                            label={account.riskScore}
                                            size="small"
                                            sx={{ bgcolor: getRiskColor(account.riskScore), color: 'white', fontWeight: 'bold' }}
                                        />
                                    </Tooltip>
                                </TableCell>
                                <TableCell>
                                    <Chip
                                        label={account.statusName}
                                        size="small"
                                        sx={{
                                            bgcolor: account.status === 11 ? '#f0fdf4' : account.status === 10 ? '#eff6ff' : '#fef2f2',
                                            color: account.status === 11 ? '#166534' : account.status === 10 ? '#1e40af' : '#991b1b',
                                            fontWeight: 'bold', borderRadius: '6px'
                                        }}
                                    />
                                </TableCell>
                                <TableCell>
                                    <Stack direction="row" spacing={0.5}>
                                        {account.hasDocument ? <Tooltip title="Document Uploaded"><CheckCircleOutlineIcon fontSize="small" color="success" /></Tooltip> : <Tooltip title="Missing Document"><HighlightOffIcon fontSize="small" color="error" /></Tooltip>}
                                        {account.bankVerified ? <Tooltip title="Bank Verified"><VerifiedUserIcon fontSize="small" color="success" /></Tooltip> : <Tooltip title="Bank Unverified"><HelpOutlineIcon fontSize="small" color="warning" /></Tooltip>}
                                    </Stack>
                                </TableCell>
                                <TableCell><Typography variant="caption">{new Date(account.createdAt).toLocaleDateString()}</Typography></TableCell>
                                <TableCell>
                                    <Stack direction="row" spacing={0.5}>
                                        <Tooltip title="View Detail"><IconButton size="small"><VisibilityIcon fontSize="small" /></IconButton></Tooltip>

                                        {account.status === 10 && (
                                            <>
                                                <Tooltip title="Approve"><IconButton size="small" onClick={() => handleApprove([account.id])} sx={{ color: '#10b981' }}><CheckCircleOutlineIcon fontSize="small" /></IconButton></Tooltip>
                                                <Tooltip title="Reject"><IconButton size="small" onClick={() => handleOpenRejectDialog(account.id)} sx={{ color: '#ef4444' }}><HighlightOffIcon fontSize="small" /></IconButton></Tooltip>
                                                <Tooltip title="Need More Info"><IconButton size="small" onClick={() => handleNeedMoreInfo(account.id)} sx={{ color: '#8b5cf6' }}><InfoOutlinedIcon fontSize="small" /></IconButton></Tooltip>
                                            </>
                                        )}

                                        {account.status === 12 && (
                                            <Tooltip title="Unreject"><IconButton size="small" onClick={() => handleUnreject(account.id)} sx={{ color: '#3b82f6' }}><ReplayIcon fontSize="small" /></IconButton></Tooltip>
                                        )}
                                    </Stack>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>

            {/* Reject Dialog */}
            <Dialog open={rejectDialogOpen} onClose={() => setRejectDialogOpen(false)} fullWidth maxWidth="sm">
                <DialogTitle>Reject Account Request</DialogTitle>
                <DialogContent>
                    <Typography variant="body2" sx={{ mb: 2 }}>Please provide a reason for rejection. This will be sent to the user via email.</Typography>
                    <TextField
                        autoFocus
                        multiline
                        rows={3}
                        fullWidth
                        placeholder="Reason for rejection..."
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                    />
                </DialogContent>
                <DialogActions sx={{ p: 2 }}>
                    <Button onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
                    <Button variant="contained" color="error" onClick={handleReject}>Reject Account(s)</Button>
                </DialogActions>
            </Dialog>
        </Box>
    );
};

export default AccountApprovalManagement;
