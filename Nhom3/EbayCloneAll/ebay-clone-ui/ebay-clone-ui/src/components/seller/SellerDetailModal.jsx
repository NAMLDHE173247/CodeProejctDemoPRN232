import React, { useState } from 'react';
import requestApi from '../../apis/apis';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  IconButton,
  Typography,
  Box,
  Avatar,
  Grid,
  Card,
  CardContent,
  Chip,
  Button,
  Divider,
  LinearProgress
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import StorefrontIcon from '@mui/icons-material/Storefront';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import ReportProblemOutlinedIcon from '@mui/icons-material/ReportProblemOutlined';
import StarOutlineIcon from '@mui/icons-material/StarOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

const SellerDetailModal = ({ open, handleClose, seller, onUpdate }) => {
  const [loading, setLoading] = useState(false);

  if (!seller) return null;

  const handleAction = async (action) => {
    let reason = "";
    if (action === 'restrict' || action === 'suspend') {
      reason = prompt(`Please enter the reason for ${action}:`);
      if (!reason) return;
    }

    try {
      setLoading(true);
      const endpoint = `admin-safety/users/${seller.id}/${action}`;
      const response = await requestApi(endpoint, 'POST', action === 'activate' ? {} : { reason });
      
      if (response.data.status === "SUCCESS" || response.status === 200) {
        toast.success(`User ${action}ed successfully`);
        if (onUpdate) onUpdate();
      } else {
        toast.error(`Failed to ${action} user`);
      }
    } catch (error) {
      console.error(`Error during ${action}:`, error);
      toast.error(`An error occurred while ${action}ing the user`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog 
      open={open} 
      onClose={handleClose} 
      maxWidth="md" 
      fullWidth 
      PaperProps={{ 
        sx: { borderRadius: '16px', overflow: 'hidden' } 
      }}
    >
      {/* Dark Header */}
      <Box sx={{ bgcolor: '#1a1f2e', color: 'white', p: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar 
            src={`/${seller.avatarUrl}`}
            sx={{ 
              bgcolor: '#6366f1', 
              width: 56, 
              height: 56, 
              fontSize: '1.5rem',
              fontWeight: 'bold'
            }}
          >
            {seller.sellerName?.charAt(0)}
          </Avatar>
          <Box>
            <Typography variant="h6" fontWeight="bold">
              {seller.sellerName}
            </Typography>
            <Typography variant="body2" sx={{ opacity: 0.7 }}>
              Seller ID: #{seller.id}
            </Typography>
          </Box>
        </Box>
        <IconButton onClick={handleClose} sx={{ color: 'white', bgcolor: 'rgba(255,255,255,0.1)', '&:hover': { bgcolor: 'rgba(255,255,255,0.2)' } }}>
          <CloseIcon />
        </IconButton>
      </Box>

      <DialogContent sx={{ p: 4, bgcolor: '#f8fafc' }}>
        <Grid container spacing={3}>
          {/* Contact Information */}
          <Grid item xs={12} md={12}>
            <Box sx={{ mb: 3 }}>
              <Typography variant="subtitle1" fontWeight="bold" sx={{ mb: 2 }}>Contact Information</Typography>
              <Stack spacing={2} direction="row" sx={{ flexWrap: 'wrap', gap: 4 }}>
                <Box>
                  <Typography variant="caption" color="text.secondary">Email</Typography>
                  <Typography variant="body2" fontWeight="medium">{seller.email}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Account Status</Typography>
                  <Box mt={0.5}>
                    <Chip 
                      label={seller.status === 1 ? 'Active' : 'Banned'} 
                      size="small" 
                      sx={{ 
                        bgcolor: seller.status === 1 ? '#f0fdf4' : '#fef2f2', 
                        color: seller.status === 1 ? '#166534' : '#991b1b',
                        fontWeight: 'bold', border: '1px solid currentColor' 
                      }} 
                    />
                  </Box>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Total Stores</Typography>
                  <Typography variant="body2" fontWeight="medium">{seller.responses?.length || 0}</Typography>
                </Box>
              </Stack>
            </Box>
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        {/* Iterate over Stores */}
        {seller.responses?.map((store, index) => (
          <Box key={store.id} sx={{ mb: 6, p: 3, border: '1px solid #e2e8f0', borderRadius: '16px', bgcolor: 'white' }}>
            <Typography variant="h6" fontWeight="bold" sx={{ mb: 3, color: '#1e293b', display: 'flex', alignItems: 'center', gap: 1 }}>
              <StorefrontIcon color="primary" /> Store #{index + 1}: {store.name}
            </Typography>

            {/* Performance Banner */}
            <Box 
              sx={{ 
                bgcolor: store.isTopRated ? '#10b981' : store.isAboveStandard ? '#3b82f6' : '#ef4444', 
                color: 'white', 
                p: 2, 
                borderRadius: '12px', 
                mb: 4, 
                display: 'flex', 
                alignItems: 'center', 
                gap: 2,
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 1, bgcolor: 'rgba(255,255,255,0.2)', borderRadius: '50%' }}>
                <WorkspacePremiumIcon />
              </Box>
              <Box>
                <Typography variant="caption" sx={{ opacity: 0.9, display: 'block' }}>Performance Status</Typography>
                <Typography variant="subtitle1" fontWeight="bold">
                  {store.isTopRated ? 'Top-Rated Seller' : 
                   store.isAboveStandard ? 'Above Standard' : 'Below Standard'}
                </Typography>
              </Box>
            </Box>

            <Grid container spacing={3}>
              {/* Store Details */}
              <Grid item xs={12} md={6}>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="caption" color="text.secondary">Verification</Typography>
                  <Box mt={0.5}>
                    <Chip 
                      label={store.isOfficial === "True" ? "Official" : "Standard"} 
                      size="small" 
                      sx={{ 
                        bgcolor: '#f0fdf4', 
                        color: '#166534',
                        fontWeight: 'bold', border: '1px solid currentColor' 
                      }} 
                    />
                  </Box>
                </Box>
                <Box sx={{ mb: 2 }}>
                  <Typography variant="caption" color="text.secondary">Member Since</Typography>
                  <Typography variant="body2" fontWeight="medium">{new Date(store.createdAt || Date.now()).toLocaleDateString()}</Typography>
                </Box>
                <Box>
                  <Typography variant="caption" color="text.secondary">Total Revenue</Typography>
                  <Typography variant="h5" fontWeight="bold" color="#0369a1">${store.revenue?.toLocaleString() || 0}</Typography>
                </Box>
              </Grid>

              {/* Key Metrics */}
              <Grid item xs={12} md={6}>
                <Grid container spacing={2}>
                  <Grid item xs={6}>
                    <Card variant="outlined" sx={{ borderRadius: '12px' }}>
                      <CardContent sx={{ p: 2 }}>
                        <ShoppingCartOutlinedIcon color="primary" fontSize="small" sx={{ mb: 1 }} />
                        <Typography variant="caption" color="text.secondary" display="block">Items Sold</Typography>
                        <Typography variant="h6" fontWeight="bold">{store.itemsSold || 0}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                  <Grid item xs={6}>
                    <Card variant="outlined" sx={{ borderRadius: '12px' }}>
                      <CardContent sx={{ p: 2 }}>
                        <ReportProblemOutlinedIcon color="error" fontSize="small" sx={{ mb: 1 }} />
                        <Typography variant="caption" color="text.secondary" display="block">Active Disputes</Typography>
                        <Typography variant="h6" fontWeight="bold">{store.activeDisputes || 0}</Typography>
                      </CardContent>
                    </Card>
                  </Grid>
                </Grid>
              </Grid>
            </Grid>

            {/* Performance Rates */}
            <Box sx={{ mt: 4 }}>
              <Typography variant="subtitle2" fontWeight="bold" sx={{ mb: 2, color: 'text.secondary' }}>Performance Rates</Typography>
              <Grid container spacing={2}>
                {[
                  { label: 'Defect Rate', value: `${((store.defectRate || 0) * 100).toFixed(2)}%`, target: '< 1%', color: (store.defectRate || 0) < 0.01 ? '#10b981' : '#ef4444', icon: <ErrorOutlineIcon fontSize="small" />, progress: Math.min((store.defectRate || 0) * 100 * 10, 100) },
                  { label: 'Late Rate', value: `${((store.lateRate || 0) * 100).toFixed(2)}%`, target: '< 2%', color: (store.lateRate || 0) < 0.02 ? '#10b981' : '#ef4444', icon: <AccessTimeIcon fontSize="small" />, progress: Math.min((store.lateRate || 0) * 100 * 5, 100) },
                  { label: 'Unresolved', value: `${((store.unresolvedRate || 0) * 100).toFixed(2)}%`, target: '< 1%', color: (store.unresolvedRate || 0) < 0.01 ? '#10b981' : '#ef4444', icon: <WarningAmberIcon fontSize="small" />, progress: Math.min((store.unresolvedRate || 0) * 100 * 10, 100) },
                ].map((rate, idx) => (
                  <Grid item xs={4} key={idx}>
                    <Card variant="outlined" sx={{ borderRadius: '12px', bgcolor: rate.color === '#10b981' ? '#f0fdf4' : '#fef2f2', borderColor: rate.color === '#10b981' ? '#bbf7d0' : '#fecaca' }}>
                      <CardContent sx={{ p: 1.5 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', color: rate.color === '#10b981' ? '#166534' : '#991b1b', mb: 0.5 }}>
                          <Typography sx={{ fontSize: '0.7rem', fontWeight: 'bold' }}>{rate.label}</Typography>
                          {React.cloneElement(rate.icon, { sx: { fontSize: '1rem' } })}
                        </Box>
                        <Typography variant="subtitle1" fontWeight="bold" color={rate.color === '#10b981' ? '#166534' : '#991b1b'}>{rate.value}</Typography>
                        <LinearProgress 
                          variant="determinate" 
                          value={rate.progress} 
                          sx={{ 
                            mt: 1, 
                            height: 4, 
                            borderRadius: 2, 
                            bgcolor: rate.color === '#10b981' ? '#dcfce7' : '#fee2e2',
                            '& .MuiLinearProgress-bar': { bgcolor: rate.color }
                          }} 
                        />
                      </CardContent>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Box>
          </Box>
        ))}

        {/* Footer Actions */}
        <Box sx={{ display: 'flex', gap: 2, mt: 4, flexWrap: 'wrap' }}>
          {seller.status !== 1 && (
            <Button 
              fullWidth 
              variant="contained" 
              onClick={() => handleAction('activate')}
              disabled={loading}
              sx={{ 
                bgcolor: '#10b981', 
                '&:hover': { bgcolor: '#059669' },
                borderRadius: '8px',
                py: 1.5,
                textTransform: 'none',
                fontWeight: 'bold'
              }}
            >
              Activate Account
            </Button>
          )}

          {seller.status === 1 && (
            <Button 
              fullWidth 
              variant="contained" 
              onClick={() => handleAction('restrict')}
              disabled={loading}
              sx={{ 
                bgcolor: '#7c3aed', 
                '&:hover': { bgcolor: '#6d28d9' },
                borderRadius: '8px',
                py: 1.5,
                textTransform: 'none',
                fontWeight: 'bold'
              }}
            >
              Restrict Seller
            </Button>
          )}

          {seller.status !== 3 && (
            <Button 
              fullWidth 
              variant="contained" 
              onClick={() => handleAction('suspend')}
              disabled={loading}
              sx={{ 
                bgcolor: '#ea580c', 
                '&:hover': { bgcolor: '#c2410c' },
                borderRadius: '8px',
                py: 1.5,
                textTransform: 'none',
                fontWeight: 'bold'
              }}
            >
              Suspend Account
            </Button>
          )}

          <Button 
            fullWidth 
            variant="contained" 
            sx={{ 
              bgcolor: '#dc2626', 
              '&:hover': { bgcolor: '#b91c1c' },
              borderRadius: '8px',
              py: 1.5,
              textTransform: 'none',
              fontWeight: 'bold'
            }}
          >
            Ban Seller
          </Button>
        </Box>
      </DialogContent>
    </Dialog>
  );
};

// Helper for Stack if not imported correctly or to keep code clean
const Stack = ({ children, spacing = 0, direction = 'column' }) => (
  <Box sx={{ display: 'flex', flexDirection: direction, gap: spacing }}>
    {children}
  </Box>
);

export default SellerDetailModal;
