import React, { useState } from 'react';
import {
  Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Paper, IconButton, Tooltip, TablePagination,
  Typography
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import CancelOutlinedIcon from '@mui/icons-material/CancelOutlined';
import { StatusBadge } from './StatusBadge.jsx';

export function ReportsTable({ reports = [], onViewDetails, onResolve, onReject }) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const handleChangePage = (event, newPage) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event) => {
    setRowsPerPage(parseInt(event.target.value, 10));
    setPage(0);
  };

  const formatDate = (date) => {
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const currentReports = reports.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  return (
    <>
      <TableContainer component={Paper} elevation={0} sx={{ border: '1px solid #f0f0f5', borderRadius: 3 }}>
        <Table sx={{ minWidth: 650 }} aria-label="reports table">
          <TableHead sx={{ bgcolor: '#f9fafb' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 600, color: '#4b5563' }}>ID</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#4b5563' }}>Product</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#4b5563' }}>Seller</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#4b5563' }}>Reporter</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#4b5563' }}>Reason</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#4b5563' }}>Date</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#4b5563' }}>Status</TableCell>
              <TableCell sx={{ fontWeight: 600, color: '#4b5563' }} align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {currentReports.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <Typography variant="body1" color="text.secondary">
                    No reports found
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              currentReports.map((r) => (
                <TableRow key={r.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600} color="primary">
                      #{r.id}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={500}>
                      {r.productName}
                    </Typography>
                  </TableCell>
                  <TableCell><Typography variant="body2">{r.seller}</Typography></TableCell>
                  <TableCell><Typography variant="body2">{r.reportedBy}</Typography></TableCell>
                  <TableCell><Typography variant="body2" color="error.main">{r.reason}</Typography></TableCell>
                  <TableCell><Typography variant="body2" color="text.secondary">{formatDate(r.createdDate || r.createdAt || r.createAt)}</Typography></TableCell>
                  <TableCell>
                    <StatusBadge status={r.status} />
                  </TableCell>
                  <TableCell align="right">
                    <Tooltip title="View Details">
                      <IconButton onClick={() => onViewDetails(r)} size="small" sx={{ color: 'primary.main' }}>
                        <VisibilityIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Approve">
                      <span>
                        <IconButton disabled={r.status === 'Approved' || r.status === 'Rejected'} onClick={() => onResolve(r.id)} size="small" sx={{ color: (r.status === 'Approved' || r.status === 'Rejected') ? 'text.disabled' : 'success.main' }}>
                          <CheckCircleOutlineIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                    <Tooltip title="Reject">
                      <span>
                        <IconButton disabled={r.status === 'Approved' || r.status === 'Rejected'} onClick={() => onReject(r.id)} size="small" sx={{ color: (r.status === 'Approved' || r.status === 'Rejected') ? 'text.disabled' : 'error.main' }}>
                          <CancelOutlinedIcon fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        rowsPerPageOptions={[5, 10, 25]}
        component="div"
        count={reports.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={handleChangePage}
        onRowsPerPageChange={handleChangeRowsPerPage}
      />
    </>
  );
}