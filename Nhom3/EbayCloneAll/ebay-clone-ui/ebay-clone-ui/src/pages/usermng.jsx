import { Box, Tabs, Tab, Paper, Typography, Chip, Stack, Pagination, CircularProgress, Alert, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, MenuItem } from '@mui/material';
import { useState, useEffect, useMemo } from 'react';
import requestApi from '../apis/apis';
import { BASE_URL } from '../constants/apiEndpoints';
import { activityLogs as initialLogs } from '../data/activitylogs';
import UserTable from '../components/usertable';
import ActivityLogTable from '../components/ActivityLogsTable';
import UserFilters from '../components/UserFilter';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';

// const API_BASE = '/api'; // Vite proxy → http://localhost:5001
const API_BASE = BASE_URL;

export default function UserManagement() {
  const [tab, setTab] = useState(0);

  // ── API state
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // ── Pagination
  const [page, setPage] = useState(1);
  const [pageSize] = useState(5);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);

  // ── Activity log (kept local for now)
  const [logs, setLogs] = useState(initialLogs);

  // ── Filters
  const [filters, setFilters] = useState({ search: '', status: 'All', role: 'All', date: '' });

  // ── Add Admin logic
  const currentUser = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('user')) || {}; } catch { return {}; }
  }, []);
  const isSuperAdmin = currentUser.role === 'SuperAdmin';
  const [openAddModal, setOpenAddModal] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '', role: 'Admin' });
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [formError, setFormError] = useState('');

  const submitAddAdmin = async (e) => {
    e.preventDefault();
    setFormError('');
    if (!addForm.name || !addForm.email || !addForm.password || !addForm.role) {
      setFormError('Vui lòng điền đầy đủ thông tin.');
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(addForm.email)) {
      setFormError('Email không đúng định dạng.');
      return;
    }
    if (addForm.password.length < 6) {
      setFormError('Mật khẩu phải dài ít nhất 6 ký tự.');
      return;
    }

    setAddingAdmin(true);
    setError(null);
    try {
      await requestApi('User/admin', 'POST', {
        Name: addForm.name,
        Email: addForm.email,
        Password: addForm.password,
        Role: addForm.role
      });
      setOpenAddModal(false);
      setAddForm({ name: '', email: '', password: '', role: 'Admin' });
      fetchUsers(page);
    } catch (err) {
      if (err?.response?.data?.errors) {
        setFormError(Object.values(err.response.data.errors).flat()[0]);
      } else {
        const d = err?.response?.data;
        const fallback = 'Lỗi khi tạo tài khoản Admin.';
        const msg = d?.message || d?.data?.message || d?.Data?.message || d?.data?.Message || d?.Data?.Message || d?.Message || fallback;
        setFormError(msg);
      }
    } finally {
      setAddingAdmin(false);
    }
  };

  // ── Fetch users from API
  const fetchUsers = async (currentPage = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await requestApi('User', 'GET', null, {
        params: { page: currentPage, pageSize },
      });

      // Support both camelCase and PascalCase
      const responseData = res.data?.data ?? res.data?.Data;

      if (responseData && (responseData.items || responseData.Items)) {
        const items = responseData.items ?? responseData.Items;
        setUsers(Array.isArray(items) ? items : []);
        setTotalPages(responseData.totalPages ?? responseData.TotalPages ?? 1);
        setTotalUsers(responseData.totalItems ?? responseData.TotalItems ?? 0);
        setPage(responseData.page ?? responseData.Page ?? currentPage);
      } else {
        // Fallback: if backend returns array directly in data/Data
        const raw = Array.isArray(responseData) ? responseData : [];
        setUsers(raw);
      }
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setError(err?.response?.data?.message || 'Failed to load users. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch on mount and page change
  useEffect(() => {
    fetchUsers(page);
  }, [page]);

  const handlePageChange = (_, newPage) => {
    setPage(newPage);
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  // ── Client-side filter on current page data
  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const s = filters.search.toLowerCase();
      const matchSearch = !s ||
        user.name?.toLowerCase().includes(s) ||
        user.email?.toLowerCase().includes(s);

      // status: 1 = Active, 0 = Locked, 2 = Restricted, 3 = Suspended, 4 = Banned
      let userStatusLabel = 'Unknown';
      switch (user.status) {
        case 1: userStatusLabel = 'Active'; break;
        case 0: userStatusLabel = 'Locked'; break;
        case 2: userStatusLabel = 'Restricted'; break;
        case 3: userStatusLabel = 'Suspended'; break;
        case 4: userStatusLabel = 'Banned'; break;
        default: userStatusLabel = user.status;
      }
      const matchStatus = filters.status === 'All' || userStatusLabel === filters.status;

      const matchRole = filters.role === 'All' || user.role === filters.role;

      return matchSearch && matchStatus && matchRole;
    });
  }, [filters, users]);

  // ── Action handler (calls API ideally; here we do optimistic local update + log)
  const handleUserAction = async (userId, actionType) => {
    const timestamp = new Date().toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });

    // Optimistic local update
    // ── API calls for actions
    try {
      if (actionType === 'Lock') {
        await requestApi(`User/ban/${userId}`, 'PUT');
      } else if (actionType === 'Unlock') {
        await requestApi(`User/unban/${userId}`, 'PUT');
      }
      // Note: 'Approve' isn't handled by API yet in this snippet, 
      // but we keep the optimistic update for it.
      fetchUsers(page); // Refresh list
    } catch (err) {
      console.error(`Failed to ${actionType} user:`, err);
      setError(`Failed to ${actionType} user. Please try again.`);
      // Rollback optimistic update
      fetchUsers(page);
    }
    const user = users.find(u => u.id === userId);
    setLogs(prev => [{
      id: `LOG-${String(prev.length + 1).padStart(3, '0')}`,
      email: user?.email || 'unknown@example.com',
      action: actionType === 'Approve' ? 'Approved' : actionType === 'Lock' ? 'Locked' : 'Unlocked',
      by: 'Admin',
      time: timestamp,
      note: `User status changed via ${actionType}`,
    }, ...prev]);
  };

  const filteredLogs = useMemo(() => {
    const s = filters.search.toLowerCase();
    return logs.filter(log =>
      log.email?.toLowerCase().includes(s) ||
      log.id?.toLowerCase().includes(s)
    );
  }, [filters.search, logs]);

  return (
    <Box sx={{ width: '100%', minHeight: '100vh', bgcolor: 'transparent', p: { xs: 1, md: 2 } }}>
      {/* ── Header */}
      <Box sx={{ mb: 4 }}>
        <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
          <Typography variant="h4" fontWeight={700} color="#1e293b">
            User Management
          </Typography>
          <Chip
            icon={<AdminPanelSettingsIcon sx={{ fontSize: '16px !important', color: '#0284c7 !important' }} />}
            label="Admin-only access"
            size="small"
            sx={{
              bgcolor: '#e0f2fe', color: '#0284c7', fontWeight: 500,
              borderRadius: '6px', border: '1px solid #bae6fd',
              '& .MuiChip-icon': { ml: '4px' },
            }}
          />
          {isSuperAdmin && (
            <Button
              variant="contained"
              size="small"
              sx={{ ml: 'auto !important', bgcolor: '#0f172a', fontWeight: 600, px: 2, '&:hover': { bgcolor: '#334155' } }}
              onClick={() => setOpenAddModal(true)}
            >
              + Thêm Quản trị viên
            </Button>
          )}
        </Stack>
        <Typography variant="body1" color="#64748b">
          Manage user accounts, roles, and access status
          {totalUsers > 0 && (
            <Box component="span" sx={{ ml: 1, fontWeight: 600, color: '#0ea5e9' }}>
              — {totalUsers} total user{totalUsers !== 1 ? 's' : ''}
            </Box>
          )}
        </Typography>
      </Box>

      <Paper elevation={0} sx={{ borderRadius: '12px', border: '1px solid #e2e8f0', overflow: 'hidden', bgcolor: '#ffffff' }}>
        {/* ── Tabs */}
        <Box sx={{ borderBottom: '1px solid #e2e8f0', px: 2, pt: 1 }}>
          <Tabs
            value={tab}
            onChange={(_, v) => setTab(v)}
            sx={{
              '& .MuiTabs-indicator': { height: 3, borderRadius: '3px 3px 0 0', bgcolor: '#0ea5e9' },
              '& .MuiTab-root': {
                textTransform: 'none', fontWeight: 600, fontSize: '15px', minWidth: 100, color: '#64748b',
                '&.Mui-selected': { color: '#0ea5e9' },
              },
            }}
          >
            <Tab label="User List" />
            {/* <Tab label="Activity Logs" /> */}
          </Tabs>
        </Box>

        <Box sx={{ p: 3 }}>
          {/* ── USER LIST TAB */}
          {tab === 0 && (
            <>
              <UserFilters filters={filters} onFilterChange={handleFilterChange} />

              <Box mt={3}>
                {/* Loading */}
                {loading && (
                  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', py: 6, gap: 2 }}>
                    <CircularProgress size={24} sx={{ color: '#0ea5e9' }} />
                    <Typography color="#64748b">Loading users...</Typography>
                  </Box>
                )}

                {/* Error */}
                {!loading && error && (
                  <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError(null)}>
                    {error}
                  </Alert>
                )}

                {/* Table */}
                {!loading && !error && (
                  <>
                    <UserTable users={filteredUsers} onAction={handleUserAction} />

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 3, flexWrap: 'wrap', gap: 1 }}>
                        <Typography variant="body2" color="#64748b" fontSize="0.82rem">
                          Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                          {' '}({totalUsers} users total)
                        </Typography>
                        <Pagination
                          count={totalPages}
                          page={page}
                          onChange={handlePageChange}
                          color="primary"
                          shape="rounded"
                          size="small"
                          sx={{
                            '& .MuiPaginationItem-root': { borderRadius: '6px', fontWeight: 500 },
                            '& .Mui-selected': { bgcolor: '#0ea5e9 !important', color: '#fff' },
                          }}
                        />
                      </Box>
                    )}
                  </>
                )}
              </Box>
            </>
          )}

          {/* ── ACTIVITY LOGS TAB */}
          {tab === 1 && (
            <>
              <UserFilters filters={filters} onFilterChange={handleFilterChange} />
              <Box mt={4}>
                <ActivityLogTable logs={filteredLogs} />
              </Box>
            </>
          )}
        </Box>
      </Paper>

      {/* ── ADD ADMIN MODAL ── */}
      <Dialog open={openAddModal} onClose={() => setOpenAddModal(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700, pb: 1 }}>Thêm nhân sự Quản trị mới</DialogTitle>
        <form onSubmit={submitAddAdmin}>
          <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <Alert severity="info" sx={{ mb: 1, borderRadius: 2 }}>Tài khoản mới sẽ có toàn quyền truy cập tương ứng với chức vụ được cấp.</Alert>
            {formError && <Alert severity="error" sx={{ mb: 1, borderRadius: 2 }}>{formError}</Alert>}
            <TextField label="Họ và Tên" fullWidth size="small" value={addForm.name} onChange={e => setAddForm({ ...addForm, name: e.target.value })} />
            <TextField label="Email liên hệ" type="email" fullWidth size="small" value={addForm.email} onChange={e => setAddForm({ ...addForm, email: e.target.value })} />
            <TextField label="Mật khẩu" type="password" fullWidth size="small" value={addForm.password} onChange={e => setAddForm({ ...addForm, password: e.target.value })} />
            <TextField select label="Phân quyền (Role)" fullWidth size="small" value={addForm.role} onChange={e => setAddForm({ ...addForm, role: e.target.value })}>
              <MenuItem value="Admin">Admin (Quản trị chung)</MenuItem>
              <MenuItem value="Support">Support (Hỗ trợ tranh chấp)</MenuItem>
              {/* <MenuItem value="Monitor">Monitor (Giám sát Seller)</MenuItem>
              <MenuItem value="Compliance">Compliance (Tuân thủ & Log)</MenuItem> */}
            </TextField>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={() => setOpenAddModal(false)} sx={{ color: '#64748b', fontWeight: 600 }}>Hủy</Button>
            <Button type="submit" variant="contained" disabled={addingAdmin} sx={{ bgcolor: '#0ea5e9', fontWeight: 600, boxShadow: 'none' }}>
              {addingAdmin ? <CircularProgress size={20} color="inherit" /> : 'Lưu tài khoản'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
}
