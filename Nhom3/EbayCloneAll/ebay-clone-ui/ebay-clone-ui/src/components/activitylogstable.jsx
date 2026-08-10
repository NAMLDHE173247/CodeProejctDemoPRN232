import { Table, TableBody, TableCell, TableHead, TableRow, Chip } from '@mui/material';

export default function ActivityLogTable({ logs }) {
  const getActionStyles = (action) => {
    switch (action) {
      case 'Approved':
        return { bgcolor: '#f0fdf4', color: '#16a34a', border: '1px solid #bbf7d0' };
      case 'Locked':
        return { bgcolor: '#fef2f2', color: '#dc2626', border: '1px solid #fecaca' };
      default:
        return { bgcolor: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' };
    }
  };

  return (
    <Table sx={{ width: '100%', tableLayout: 'fixed' }}>
      <TableHead>
        <TableRow sx={{ bgcolor: '#f8fafc' }}>
          <TableCell sx={{ width: '10%', color: '#64748b', fontWeight: 700, fontSize: '11px', py: 1.5, px: 1, textTransform: 'uppercase' }}>Log ID</TableCell>
          <TableCell sx={{ width: '22%', color: '#64748b', fontWeight: 700, fontSize: '11px', py: 1.5, px: 1, textTransform: 'uppercase' }}>User Email</TableCell>
          <TableCell sx={{ width: '15%', color: '#64748b', fontWeight: 700, fontSize: '11px', py: 1.5, px: 1, textTransform: 'uppercase' }}>Action Type</TableCell>
          <TableCell sx={{ width: '15%', color: '#64748b', fontWeight: 700, fontSize: '11px', py: 1.5, px: 1, textTransform: 'uppercase' }}>Performed By</TableCell>
          <TableCell sx={{ width: '18%', color: '#64748b', fontWeight: 700, fontSize: '11px', py: 1.5, px: 1, textTransform: 'uppercase' }}>Timestamp</TableCell>
          <TableCell sx={{ width: '20%', color: '#64748b', fontWeight: 700, fontSize: '11px', py: 1.5, px: 1, textTransform: 'uppercase' }}>Notes</TableCell>
        </TableRow>
      </TableHead>

      <TableBody>
        {logs.map((l) => (
          <TableRow key={l.id} sx={{ '&:hover': { bgcolor: '#f8fafc' } }}>
            <TableCell sx={{ fontWeight: 600, color: '#1e293b', px: 1, fontSize: '13px' }}>{l.id}</TableCell>
            <TableCell sx={{ color: '#64748b', px: 1, fontSize: '13px' }}>{l.email}</TableCell>
            <TableCell sx={{ px: 1 }}>
              <Chip
                label={l.action}
                size="small"
                sx={{
                  ...getActionStyles(l.action),
                  fontWeight: 600,
                  borderRadius: '6px',
                  fontSize: '11px'
                }}
              />
            </TableCell>
            <TableCell sx={{ fontWeight: 500, color: '#1e293b', px: 1, fontSize: '13px' }}>{l.by}</TableCell>
            <TableCell sx={{ color: '#64748b', fontSize: '12px', px: 1 }}>{l.time}</TableCell>
            <TableCell sx={{ color: '#64748b', fontSize: '12px', px: 1 }}>{l.note}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
