import { Chip } from '@mui/material';

const CFG = {
  Pending: { bg: '#fffbeb', color: '#b45309', border: '#fde68a' },
  Approved: { bg: '#ecfdf5', color: '#065f46', border: '#a7f3d0' },
  Rejected: { bg: '#f3f4f6', color: '#6b7280', border: '#e5e7eb' },
};

export function StatusBadge({ status }) {
  const c = CFG[status] || CFG.Rejected;
  return (
    <Chip
      label={status}
      size="small"
      sx={{
        bgcolor: c.bg,
        color: c.color,
        fontWeight: 600,
        fontSize: '0.75rem',
        border: `1px solid ${c.border}`,
      }}
    />
  );
}
