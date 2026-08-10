import React, { useEffect, useState } from 'react';
import { BASE_SERVER_URL } from '../../constants/apiEndpoints';
import requestApi from '../../apis/apis';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  IconButton, Typography, Box, Grid, Card, Button, Stack, Chip, Divider,
  CircularProgress, Alert
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import VisibilityIcon from '@mui/icons-material/Visibility';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import PersonIcon from '@mui/icons-material/Person';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import LabelIcon from '@mui/icons-material/Label';
import StorefrontIcon from '@mui/icons-material/Storefront';
import CategoryIcon from '@mui/icons-material/Category';
import { StatusBadge } from './StatusBadge.jsx';

function InfoRow({ icon: Icon, label, value, valueColor }) {
  if (value === undefined || value === null || value === '') return null;
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', py: 1, borderBottom: '1px solid #f5f5f5' }}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Icon sx={{ fontSize: 16, color: 'text.secondary' }} />
        <Typography variant="body2" color="text.secondary">{label}</Typography>
      </Stack>
      <Typography variant="body2" fontWeight={600} color={valueColor || 'text.primary'} textAlign="right">
        {value}
      </Typography>
    </Box>
  );
}

function SectionLabel({ children }) {
  return (
    <Stack direction="row" alignItems="center" spacing={1} mb={1}>
      <Box sx={{ width: 4, height: 16, borderRadius: 1, bgcolor: 'primary.main' }} />
      <Typography variant="overline" fontWeight={700} color="text.secondary" letterSpacing="0.05em">
        {children}
      </Typography>
    </Stack>
  );
}

export function ReportDetailsPanel({ report, onClose, onResolve, onReject, onRemoveProduct }) {
  const [adminNote, setAdminNote] = useState('');
  const [reportData, setReportData] = useState(report);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchDetails = async () => {
      if (!report?.id) return;
      try {
        setLoading(true);
        setError(null);
        const result = await requestApi(`reports/${report.id}`, 'GET');
        const data = result.data?.data || result.data || result;
        setReportData(data);
      } catch (err) {
        console.error("Fetch report details error:", err);
        // Fallback to the report prop if fetch fails
        setReportData(report);
      } finally {
        setLoading(false);
      }
    };

    fetchDetails();
  }, [report?.id]);

  useEffect(() => {
    if (reportData) {
      console.log("DEBUG: Report object in Details Panel (Stringified):", JSON.stringify(reportData, null, 2));
      window.lastReportData = reportData;
    }
  }, [reportData]);

  const getImageUrl = (url) => {
    let finalUrl = url;
    if (finalUrl && finalUrl.startsWith('http://localhost:5246/')) {
      // finalUrl = finalUrl.replace('http://localhost:5246', 'http://localhost:5001');
      finalUrl = finalUrl.replace('http://localhost:5246', BASE_SERVER_URL);
    }

    if (!finalUrl) {
      return 'https://via.placeholder.com/400x200?text=No+Product+Image';
    }

    // full URL
    if (finalUrl.startsWith('http')) {
      return finalUrl;
    }

    // const BASE_URL = 'http://localhost:5001/';
    const BASE_URL = `${BASE_SERVER_URL}/`;

    // path có / ở đầu
    if (finalUrl.startsWith('/')) {
      return BASE_URL + finalUrl.substring(1);
    }

    // filename thuần
    return BASE_URL + finalUrl;
  };

  const productImg = reportData.imageName || reportData.ImageName || reportData.productImage || reportData.ProductImage || 
    reportData.image || reportData.Image || reportData.img || reportData.productImg ||
    reportData.product?.imageName || reportData.product?.ImageName ||
    reportData.product?.productImage || reportData.product?.image || reportData.product?.ProductImage || reportData.product?.thumbnail ||
    reportData.thumbnailUrl || reportData.thumbnail || reportData.imageUrl || reportData.ImageUrl;

  return (
    <Dialog open={!!report} onClose={onClose} maxWidth="md" fullWidth PaperProps={{ sx: { borderRadius: 3, bgcolor: '#fafafe' } }}>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #f0f0f5', pb: 2 }}>
        <Box>
          <Typography variant="h6" fontWeight={700} color="text.primary">Report Details</Typography>
          <Stack direction="row" alignItems="center" spacing={1} mt={0.5}>
            <Chip label={`#${reportData.id}`} size="small" sx={{ bgcolor: 'primary.50', color: 'primary.main', fontWeight: 700, borderRadius: 1.5 }} />
            <StatusBadge status={reportData.status} />
          </Stack>
        </Box>
        <IconButton onClick={onClose} size="small" sx={{ bgcolor: 'action.hover', borderRadius: 2 }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>

      <DialogContent sx={{ p: 3, bgcolor: '#fff', position: 'relative', minHeight: 200 }}>
        {loading && (
          <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, bgcolor: 'rgba(255,255,255,0.7)', zIndex: 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CircularProgress size={40} thickness={4} />
          </Box>
        )}
        
        {error && (
          <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>{error}</Alert>
        )}

        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <Stack spacing={3}>
              <Box>
                <SectionLabel>Report Information</SectionLabel>
                <InfoRow icon={PersonIcon} label="Reported By" value={reportData.reportedBy} />
                <InfoRow icon={CalendarTodayIcon} label="Date" value={new Date(reportData.createdDate || reportData.createdAt || reportData.createAt || new Date()).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })} />
                <InfoRow icon={LabelIcon} label="Reason" value={reportData.reason} valueColor="error.main" />
              </Box>

              {reportData.description && (
                <Box>
                  <SectionLabel>Description</SectionLabel>
                  <Box sx={{ p: 2, bgcolor: '#fafafe', borderRadius: 2, border: '1px solid #f0f0f5' }}>
                    <Typography variant="body2" color="text.secondary" lineHeight={1.6}>
                      {reportData.description}
                    </Typography>
                  </Box>
                </Box>
              )}

              <Box>
                <SectionLabel>Admin Notes</SectionLabel>
                <Box
                  component="textarea"
                  placeholder="Add internal notes..."
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  rows={3}
                  sx={{
                    width: '100%', p: 1.5, bgcolor: '#fafafe', border: '1px solid #e0e0e0',
                    borderRadius: 2, fontSize: 13, color: 'text.primary', outline: 'none',
                    resize: 'none', fontFamily: 'inherit', boxSizing: 'border-box'
                  }}
                />
              </Box>
            </Stack>
          </Grid>

          <Grid item xs={12} md={4}>
            <Box>
              <SectionLabel>Product</SectionLabel>
              <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#fafafe', height: '100%', display: 'flex', flexDirection: 'column' }}>
                <Box component="img" src={getImageUrl(productImg)} alt={reportData.productName} sx={{ width: '100%', height: 140, objectFit: 'cover' }} />
                <Box p={2} sx={{ flexGrow: 1 }}>
                   <Typography variant="subtitle1" fontWeight={700} color="text.primary">{reportData.productName}</Typography>
                   {reportData.price && <Typography variant="subtitle2" fontWeight={800} color="primary.main" mt={0.5}>{reportData.price}</Typography>}
                  <Box mt={2}>
                    <InfoRow icon={StorefrontIcon} label="Seller" value={reportData.seller} />
                    <InfoRow icon={CategoryIcon} label="Category" value={reportData.category} />
                  </Box>
                </Box>
              </Card>
            </Box>
          </Grid>

          <Grid item xs={12} md={4}>
            <Box>
              <SectionLabel>Evidence</SectionLabel>
              <Card variant="outlined" sx={{ borderRadius: 3, bgcolor: '#fafafe', height: '100%', minHeight: 280, display: 'flex', flexDirection: 'column' }}>
                {reportData.evidence?.length > 0 ? (
                  <Box p={2}>
                    <Grid container spacing={1}>
                      {reportData.evidence.map((src, i) => (
                        <Grid item xs={i === 0 && reportData.evidence.length === 1 ? 12 : 6} key={i}>
                          <Box 
                            component="img" 
                            src={getImageUrl(src)} 
                            alt={`Evidence ${i + 1}`} 
                            sx={{ 
                              width: '100%', 
                              height: i === 0 && reportData.evidence.length === 1 ? 140 : 90, 
                              objectFit: 'cover', 
                              borderRadius: 2, 
                              border: '1px solid #f0f0f5' 
                            }} 
                          />
                        </Grid>
                      ))}
                    </Grid>
                  </Box>
                ) : (
                  <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 4 }}>
                    <Box sx={{ textAlign: 'center' }}>
                      <Box sx={{ width: 60, height: 60, borderRadius: '50%', bgcolor: '#fff', border: '1px dashed #e0e0e0', mx: 'auto', mb: 2, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <VisibilityIcon sx={{ color: 'text.disabled', opacity: 0.5 }} />
                      </Box>
                      <Typography variant="body2" color="text.disabled">No evidence provided</Typography>
                    </Box>
                  </Box>
                )}
              </Card>
            </Box>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ p: 2.5, px: 3, borderTop: '1px solid #f0f0f5', bgcolor: '#fafafe', display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 1 }}>
        <Typography variant="overline" fontWeight={700} color="text.secondary" align="left" mb={0.5}>
          Admin Actions
        </Typography>
        <Grid container spacing={1}>
          <Grid item xs={6}>
            <Button disabled={reportData.status === 'Approved' || reportData.status === 'Rejected'} fullWidth variant="contained" color="success" onClick={() => onResolve(reportData.id, adminNote)} startIcon={<CheckCircleIcon />} sx={{ borderRadius: 2, textTransform: 'none' }}>
              Approve
            </Button>
          </Grid>
          <Grid item xs={6}>
            <Button disabled={reportData.status === 'Approved' || reportData.status === 'Rejected'} fullWidth variant="outlined" color="inherit" onClick={() => onReject(reportData.id, adminNote)} startIcon={<CancelIcon />} sx={{ borderRadius: 2, textTransform: 'none', color: reportData.status === 'Approved' || reportData.status === 'Rejected' ? 'text.disabled' : 'text.secondary', borderColor: 'divider' }}>
              Reject
            </Button>
          </Grid>
        </Grid>
        <Button
          fullWidth
          variant="outlined"
          color="error"
          onClick={() => onRemoveProduct(reportData.id)}
          startIcon={<DeleteOutlineIcon />}
          sx={{ mt: 1, borderRadius: 2, textTransform: 'none', bgcolor: 'error.50' }}
        >
          Remove Product from Platform
        </Button>
      </DialogActions>
    </Dialog>
  );
}
