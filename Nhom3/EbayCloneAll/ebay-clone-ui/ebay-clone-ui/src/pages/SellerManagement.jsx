import React, { useState, useMemo, useEffect } from 'react';
import { toast } from 'sonner';
import requestApi from '../apis/apis';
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
  Stack
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';
import AddIcon from '@mui/icons-material/Add';
import GroupIcon from '@mui/icons-material/Group';
import PersonIcon from '@mui/icons-material/Person';
import PersonOffIcon from '@mui/icons-material/PersonOff';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import ErrorOutlineOutlinedIcon from '@mui/icons-material/ErrorOutlineOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import VerifiedIcon from '@mui/icons-material/Verified';
import GavelIcon from '@mui/icons-material/Gavel';

import SellerDetailModal from '../components/seller/SellerDetailModal';
import AppealReviewModal from '../components/seller/AppealReviewModal';

// Data fetching will be handled in the component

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

const SellerManagement = () => {
  const [sellersData, setSellersData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ total: 0, active: 0, suspended: 0, pending: 0 });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalPages, setTotalPages] = useState(1);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [verificationFilter, setVerificationFilter] = useState('All Verification');
  const [joinDateSort, setJoinDateSort] = useState('Newest');

  const [selectedSeller, setSelectedSeller] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAppealModalOpen, setIsAppealModalOpen] = useState(false);
  const [selectedSellerIdForAppeal, setSelectedSellerIdForAppeal] = useState(null);

  const handleOpenAppealModal = (sellerId) => {
    setSelectedSellerIdForAppeal(sellerId);
    setIsAppealModalOpen(true);
  };

  useEffect(() => {
    fetchSellers();
  }, [page, pageSize]);

  const fetchSellers = async () => {
    try {
      setLoading(true);
      const response = await requestApi(`User/sellers?page=${page}&pageSize=${pageSize}`, 'GET');
      if (response.data.status === "SUCCESS") {
        const data = response.data.data;
        // Map the backend data to match the UI expectation if needed, or update UI
        setSellersData(data.items);
        setTotalPages(data.totalPages);

        // Update stats (mocked logic or if backend provides it)
        setStats({
          total: data.totalSellers,
          active: data.activeSellers,
          suspended: data.suspendedSellers,
          banned: data.bannedSellers,
          restricted: data.restrictedSellers,
          pending: 0
        });
      }
    } catch (error) {
      console.error("Failed to fetch sellers:", error);
    } finally {
      setLoading(false);
    }
  };

  // Filtering Logic
  const filteredSellers = useMemo(() => {
    return sellersData
      .filter(seller => {
        const matchesSearch =
          (seller.sellerName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
          (seller.email || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
          (seller.id || "").toString().includes(searchTerm);

        const matchesStatus = statusFilter === 'All Status' ||
          (statusFilter === 'Active' && seller.status === 1) ||
          (statusFilter === 'Restricted' && seller.status === 2) ||
          (statusFilter === 'Suspended' && seller.status === 3) ||
          (statusFilter === 'Banned' && seller.status === 4);

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => {
        const dateA = new Date(a.responses?.[0]?.createdAt || 0);
        const dateB = new Date(b.responses?.[0]?.createdAt || 0);
        if (joinDateSort === 'Newest') return dateB - dateA;
        if (joinDateSort === 'Oldest') return dateA - dateB;
        return 0;
      });
  }, [searchTerm, statusFilter, joinDateSort, sellersData]);

  const handleOpenModal = (seller) => {
    setSelectedSeller(seller);
    setIsModalOpen(true);
  };

  const handleTableAction = async (userId, action) => {
    let reason = "";
    if (action === 'restrict' || action === 'suspend') {
      reason = prompt(`Please enter the reason for ${action}:`);
      if (!reason) return;
    }

    try {
      const endpoint = `admin-safety/users/${userId}/${action}`;
      const response = await requestApi(endpoint, 'POST', action === 'activate' ? {} : { reason });
      
      if (response.data.status === "SUCCESS" || response.status === 200) {
        toast.success(`User ${action}ed successfully`);
        fetchSellers();
      } else {
        toast.error(`Failed to ${action} user`);
      }
    } catch (error) {
      console.error(`Error during ${action}:`, error);
      toast.error(`An error occurred while ${action}ing the user`);
    }
  };

  return (
    <Box sx={{ p: 4, bgcolor: '#f8fafc', minHeight: '100vh' }}>
      <Typography variant="h4" fontWeight="bold" sx={{ color: '#1e293b', mb: 0.5 }}>Seller Management</Typography>
      <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>Monitor, verify, and manage seller accounts</Typography>

      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Total Sellers" value={stats.total} icon={<GroupIcon />} color="#3b82f6" bgColor="#eff6ff" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Active Sellers" value={stats.active} icon={<PersonIcon />} color="#10b981" bgColor="#ecfdf5" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Suspended" value={stats.suspended} icon={<HistoryToggleOffIcon />} color="#f59e0b" bgColor="#fffbeb" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Restricted" value={stats.restricted} icon={<ErrorOutlineOutlinedIcon />} color="#8b5cf6" bgColor="#f5f3ff" />
        </Grid>
        <Grid item xs={12} sm={6} md={2.4}>
          <StatCard title="Banned" value={stats.banned} icon={<PersonOffIcon />} color="#ef4444" bgColor="#fef2f2" />
        </Grid>
      </Grid>

      {/* Filter Bar */}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} sx={{ mb: 4 }} alignItems={{ md: 'center' }}>
        <TextField
          placeholder="Search by seller name or email..."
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

        <FormControl size="small" sx={{ minWidth: 140, bgcolor: 'white' }}>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            sx={{ borderRadius: '8px' }}
            startAdornment={<InputAdornment position="start"><FilterListIcon fontSize="small" /></InputAdornment>}
          >
            <MenuItem value="All Status">Status</MenuItem>
            <MenuItem value="Active">Active</MenuItem>
            <MenuItem value="Restricted">Restricted</MenuItem>
            <MenuItem value="Suspended">Suspended</MenuItem>
            <MenuItem value="Banned">Banned</MenuItem>
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 160, bgcolor: 'white' }}>
          <Select
            value={verificationFilter}
            onChange={(e) => setVerificationFilter(e.target.value)}
            sx={{ borderRadius: '8px' }}
            startAdornment={<InputAdornment position="start"><FilterListIcon fontSize="small" /></InputAdornment>}
          >
            <MenuItem value="All Verification">Verification</MenuItem>
            <MenuItem value="Verified">Verified</MenuItem>
            <MenuItem value="Pending">Pending</MenuItem>
          </Select>
        </FormControl>

        <FormControl size="small" sx={{ minWidth: 140, bgcolor: 'white' }}>
          <Select
            value={joinDateSort}
            onChange={(e) => setJoinDateSort(e.target.value)}
            sx={{ borderRadius: '8px' }}
            startAdornment={<InputAdornment position="start"><FilterListIcon fontSize="small" /></InputAdornment>}
          >
            <MenuItem value="Newest">Join Date</MenuItem>
            <MenuItem value="Newest">Newest First</MenuItem>
            <MenuItem value="Oldest">Oldest First</MenuItem>
          </Select>
        </FormControl>
      </Stack>

      <TableContainer component={Paper} elevation={0} sx={{ borderRadius: '16px', border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        <Table sx={{ minWidth: 650 }}>
          <TableHead sx={{ bgcolor: '#f8fafc' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>SELLER ID</TableCell>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>SELLER NAME</TableCell>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>EMAIL</TableCell>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>STORE NAME</TableCell>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>STATUS</TableCell>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>SOLD / DISPUTES</TableCell>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>VERIFICATION</TableCell>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>JOIN DATE</TableCell>
              <TableCell sx={{ fontWeight: 'bold', color: '#64748b', fontSize: '0.75rem', py: 2 }}>ACTIONS</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredSellers.map((seller) => (
              <TableRow key={seller.id} hover sx={{ '&:last-child td, &:last-child th': { border: 0 } }}>
                <TableCell sx={{ fontWeight: 500, color: '#1e293b' }}>#{seller.id}</TableCell>
                <TableCell>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Avatar src={`/${seller.avatarUrl}`} sx={{ bgcolor: '#6366f1', width: 32, height: 32, fontSize: '0.875rem' }}>
                      {seller.sellerName?.charAt(0)}
                    </Avatar>
                    <Typography variant="body2" fontWeight="bold" sx={{ color: '#1e293b' }}>{seller.sellerName}</Typography>
                  </Box>
                </TableCell>
                <TableCell sx={{ color: '#64748b' }}>{seller.email}</TableCell>
                <TableCell sx={{ color: '#64748b' }}>
                  {seller.responses && seller.responses.length > 0 ? seller.responses[0].name : 'No Store'}
                  {seller.responses && seller.responses.length > 1 && ` (+${seller.responses.length - 1} more)`}
                </TableCell>
                <TableCell>
                  <Chip
                    label={
                      seller.status === 1 ? 'Active' :
                        seller.status === 2 ? 'Restricted' :
                          seller.status === 3 ? 'Suspended' :
                            'Banned'
                    }
                    size="small"
                    sx={{
                      bgcolor:
                        seller.status === 1 ? '#f0fdf4' :
                          seller.status === 2 ? '#fffbeb' :
                            seller.status === 3 ? '#fef3c7' :
                              '#fef2f2',
                      color:
                        seller.status === 1 ? '#166534' :
                          seller.status === 2 ? '#b45309' :
                            seller.status === 3 ? '#92400e' :
                              '#991b1b',
                      fontWeight: 'bold',
                      borderRadius: '6px'
                    }}
                  />
                </TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#1e293b' }}>
                      {seller.responses?.reduce((acc, curr) => acc + (curr.itemsSold || 0), 0)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">sold</Typography>
                    <Typography variant="body2" sx={{ fontWeight: 'bold', color: '#ef4444', ml: 1 }}>
                      {seller.responses?.reduce((acc, curr) => acc + (curr.activeDisputes || 0), 0)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">disputes</Typography>
                  </Stack>
                </TableCell>
                <TableCell>
                  <Chip
                    label={seller.responses?.[0]?.isOfficial === "True" ? "Official" : "Standard"}
                    size="small"
                    variant="outlined"
                    sx={{
                      borderColor: seller.responses?.[0]?.isOfficial === "True" ? '#10b981' : '#64748b',
                      color: seller.responses?.[0]?.isOfficial === "True" ? '#10b981' : '#64748b',
                      fontWeight: 'bold',
                      borderRadius: '6px'
                    }}
                  />
                </TableCell>
                <TableCell sx={{ color: '#64748b' }}>{new Date(seller.responses?.[0]?.createdAt || Date.now()).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Stack direction="row" spacing={1}>
                    <IconButton size="small" title="View Details" onClick={() => handleOpenModal(seller)} sx={{ color: '#6366f1', bgcolor: '#f5f3ff' }}>
                      <VisibilityOutlinedIcon fontSize="small" />
                    </IconButton>
                    
                    {seller.status === 1 && (
                      <IconButton 
                        size="small" 
                        title="Restrict Seller"
                        onClick={() => handleTableAction(seller.id, 'restrict')}
                        sx={{ color: '#7c3aed', bgcolor: '#f5f3ff' }}
                      >
                        <ErrorOutlineOutlinedIcon fontSize="small" />
                      </IconButton>
                    )}

                    {seller.status !== 3 && (
                      <IconButton 
                        size="small" 
                        title="Suspend Seller"
                        onClick={() => handleTableAction(seller.id, 'suspend')}
                        sx={{ color: '#ea580c', bgcolor: '#fffbeb' }}
                      >
                        <HistoryToggleOffIcon fontSize="small" />
                      </IconButton>
                    )}

                    {seller.status === 3 && (
                      <IconButton 
                        size="small" 
                        title="Review Appeal"
                        onClick={() => handleOpenAppealModal(seller.id)}
                        sx={{ color: '#3b82f6', bgcolor: '#eff6ff' }}
                      >
                        <GavelIcon fontSize="small" />
                      </IconButton>
                    )}

                    {seller.status !== 1 && (
                      <IconButton 
                        size="small" 
                        title="Activate Seller"
                        onClick={() => handleTableAction(seller.id, 'activate')}
                        sx={{ color: '#31c48d', bgcolor: '#edfdf7' }}
                      >
                        <VerifiedIcon fontSize="small" />
                      </IconButton>
                    )}
                  </Stack>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <SellerDetailModal
        open={isModalOpen}
        handleClose={() => setIsModalOpen(false)}
        seller={selectedSeller}
        onUpdate={fetchSellers}
      />

      <AppealReviewModal 
        open={isAppealModalOpen}
        handleClose={() => setIsAppealModalOpen(false)}
        sellerId={selectedSellerIdForAppeal}
        onUpdate={fetchSellers}
      />
    </Box>
  );
};

export default SellerManagement;
