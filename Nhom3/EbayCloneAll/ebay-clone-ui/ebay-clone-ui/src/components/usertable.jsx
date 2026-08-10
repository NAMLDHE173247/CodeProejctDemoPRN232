import {
  Table, TableBody, TableCell, TableHead, TableRow,
  Chip, Button, Stack, Typography, Avatar, Box,
} from '@mui/material';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';

// status: 1 = Active, 0 = Locked, 2 = Restricted, 3 = Suspended, 4 = Banned
function resolveStatus(status) {
  if (status === 1 || status === 'Active') return 'Active';
  if (status === 0 || status === 'Locked') return 'Locked';
  if (status === 2 || status === 'Restricted') return 'Restricted';
  if (status === 3 || status === 'Suspended') return 'Suspended';
  if (status === 4 || status === 'Banned') return 'Banned';
  return status; // fallback string
}

const STATUS_STYLES = {
  Active: { bgcolor: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' },
  Locked: { bgcolor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' },
  Pending: { bgcolor: '#fff7ed', color: '#ea580c', border: '1px solid #fed7aa' },
  Restricted: { bgcolor: '#fefce8', color: '#ca8a04', border: '1px solid #fef08a' },
  Suspended: { bgcolor: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3' },
  Banned: { bgcolor: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1' },
};

const ROLE_CONFIG = {
  Buyer: { styles: { bgcolor: '#eff6ff', color: '#2563eb', border: '1px solid #dbeafe' }, icon: <ShoppingCartIcon sx={{ fontSize: 14 }} /> },
  Seller: { styles: { bgcolor: '#faf5ff', color: '#9333ea', border: '1px solid #f3e8ff' }, icon: <StorefrontIcon sx={{ fontSize: 14 }} /> },
  Admin: { styles: { bgcolor: '#f0fdf4', color: '#15803d', border: '1px solid #bbf7d0' }, icon: <AdminPanelSettingsIcon sx={{ fontSize: 14 }} /> },
  SuperAdmin: { styles: { bgcolor: '#fff1f2', color: '#be123c', border: '1px solid #fecdd3' }, icon: <AdminPanelSettingsIcon sx={{ fontSize: 14 }} /> },
  Support: { styles: { bgcolor: '#fffbeb', color: '#b45309', border: '1px solid #fef3c7' }, icon: <AdminPanelSettingsIcon sx={{ fontSize: 14 }} /> },
  Monitor: { styles: { bgcolor: '#f0f9ff', color: '#0369a1', border: '1px solid #e0f2fe' }, icon: <AdminPanelSettingsIcon sx={{ fontSize: 14 }} /> },
  Compliance: { styles: { bgcolor: '#f5f3ff', color: '#6d28d9', border: '1px solid #ede9fe' }, icon: <AdminPanelSettingsIcon sx={{ fontSize: 14 }} /> },
};

export default function UserTable({ users, onAction }) {
  if (!users || users.length === 0) {
    return (
      <Box sx={{ py: 6, textAlign: 'center' }}>
        <Typography color="#94a3b8">No users found.</Typography>
      </Box>
    );
  }

  return (
    <Table sx={{ width: '100%', tableLayout: 'fixed' }}>
      <TableHead>
        <TableRow sx={{ bgcolor: '#f8fafc' }}>
          {[
            { label: 'USER ID', width: '8%' },
            { label: 'USER', width: '25%' },
            { label: 'EMAIL', width: '22%' },
            { label: 'ROLE', width: '10%' },
            { label: 'STATUS', width: '10%' },
            { label: 'TRACKING', width: '10%' },
            { label: 'ACTIONS', width: '15%' }
          ].map(h => (
            <TableCell
              key={h.label}
              sx={{ color: '#64748b', fontWeight: 700, fontSize: '11px', py: 1.5, px: 1, textTransform: 'uppercase', width: h.width }}
            >
              {h.label}
            </TableCell>
          ))}
        </TableRow>
      </TableHead>

      <TableBody>
        {users.map((u) => {
          const statusLabel = resolveStatus(u.status);
          const statusStyle = STATUS_STYLES[statusLabel] || {};
          const roleData = ROLE_CONFIG[u.role] || ROLE_CONFIG['Buyer'];

          return (
            <TableRow key={u.id} hover sx={{ '&:hover': { bgcolor: '#f8fafc' } }}>
              {/* ID */}
              <TableCell sx={{ fontWeight: 600, color: '#1e293b', px: 1, fontSize: '13px' }}>
                #{u.id}
              </TableCell>

              {/* Avatar + Name */}
              <TableCell sx={{ px: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Avatar
                    src={u.avatarUrl}
                    alt={u.name}
                    sx={{ width: 32, height: 32, fontSize: 13, bgcolor: '#e0f2fe', color: '#0284c7' }}
                  >
                    {u.name?.charAt(0)}
                  </Avatar>
                  <Typography fontSize="13px" fontWeight={500} color="#1e293b" noWrap>
                    {u.name}
                  </Typography>
                </Box>
              </TableCell>

              {/* Email */}
              <TableCell sx={{ color: '#64748b', px: 1, fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {u.email}
              </TableCell>

              {/* Role */}
              <TableCell sx={{ px: 1 }}>
                <Chip
                  icon={roleData.icon}
                  label={u.role}
                  size="small"
                  sx={{ ...roleData.styles, fontWeight: 600, borderRadius: '6px', fontSize: '11px', '& .MuiChip-icon': { color: 'inherit' } }}
                />
              </TableCell>

              {/* Status */}
              <TableCell sx={{ px: 1 }}>
                <Chip
                  label={statusLabel}
                  size="small"
                  sx={{ ...statusStyle, fontWeight: 600, borderRadius: '6px', fontSize: '11px' }}
                />
              </TableCell>

              {/* isTracking */}
              <TableCell sx={{ px: 1 }}>
                <Chip
                  label={u.isTracking ? 'Yes' : 'No'}
                  size="small"
                  sx={{
                    bgcolor: u.isTracking ? '#fefce8' : '#f9fafb',
                    color: u.isTracking ? '#ca8a04' : '#6b7280',
                    border: u.isTracking ? '1px solid #fde68a' : '1px solid #e5e7eb',
                    fontWeight: 600, fontSize: '11px', borderRadius: '6px',
                  }}
                />
              </TableCell>

              {/* Actions */}
              <TableCell sx={{ px: 1 }}>
                <Stack direction="row" spacing={0.8}>
                  {statusLabel === 'Pending' && (
                    <Button
                      size="small"
                      variant="contained"
                      onClick={() => onAction(u.id, 'Approve')}
                      sx={{
                        textTransform: 'none', fontWeight: 600, borderRadius: '6px',
                        boxShadow: 'none', fontSize: '11px', padding: '4px 8px',
                        bgcolor: '#0ea5e9',
                        '&:hover': { bgcolor: '#0284c7', boxShadow: 'none' },
                      }}
                    >
                      Approve
                    </Button>
                  )}

                  <Button
                    size="small"
                    variant="outlined"
                    color={(statusLabel === 'Locked' || statusLabel === 'Banned' || statusLabel === 'Suspended') ? 'success' : 'error'}
                    onClick={() => onAction(u.id, (statusLabel === 'Locked' || statusLabel === 'Banned' || statusLabel === 'Suspended') ? 'Unlock' : 'Lock')}
                    sx={{
                      textTransform: 'none', fontWeight: 600, borderRadius: '6px',
                      borderWidth: '1px', fontSize: '11px', padding: '4px 8px',
                      '&:hover': { borderWidth: '1px' },
                    }}
                  >
                    {(statusLabel === 'Locked' || statusLabel === 'Banned' || statusLabel === 'Suspended') ? 'Unlock' : 'Lock'}
                  </Button>
                </Stack>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
