import { Stack, TextField, MenuItem, InputAdornment, Box, Typography } from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';

export default function UserFilters({ filters, onFilterChange }) {
  const handleChange = (field) => (event) => {
    onFilterChange(field, event.target.value);
  };

  return (
    <Box>
      <TextField
        fullWidth
        placeholder="Search by email or user name"
        value={filters.search}
        onChange={handleChange('search')}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ color: '#94a3b8' }} />
              </InputAdornment>
            ),
            sx: {
              borderRadius: '8px',
              bgcolor: '#fff',
              '& .MuiOutlinedInput-notchedOutline': {
                borderColor: '#e2e8f0',
              },
            }
          },
        }}
        sx={{ mb: 3 }}
      />

      <Stack direction="row" spacing={2} flexWrap="wrap" sx={{ gap: 2 }}>
        <Box sx={{ flex: '1 1 200px' }}>
          <Typography variant="caption" fontWeight={600} color="#64748b" sx={{ mb: 1, display: 'block' }}>
            User Status
          </Typography>
          <TextField
            select
            fullWidth
            size="small"
            value={filters.status}
            onChange={handleChange('status')}
            slotProps={{
              select: {
                sx: { borderRadius: '8px', bgcolor: '#fff' }
              }
            }}
          >
            <MenuItem value="All">All</MenuItem>
            <MenuItem value="Active">Active</MenuItem>
            <MenuItem value="Pending">Pending</MenuItem>
            <MenuItem value="Locked">Locked</MenuItem>
            <MenuItem value="Restricted">Restricted</MenuItem>
            <MenuItem value="Suspended">Suspended</MenuItem>
            <MenuItem value="Banned">Banned</MenuItem>
          </TextField>
        </Box>

        <Box sx={{ flex: '1 1 200px' }}>
          <Typography variant="caption" fontWeight={600} color="#64748b" sx={{ mb: 1, display: 'block' }}>
            Role
          </Typography>
          <TextField
            select
            fullWidth
            size="small"
            value={filters.role}
            onChange={handleChange('role')}
            slotProps={{
              select: {
                sx: { borderRadius: '8px', bgcolor: '#fff' }
              }
            }}
          >
            <MenuItem value="All">All</MenuItem>
            <MenuItem value="Buyer">Buyer</MenuItem>
            <MenuItem value="Seller">Seller</MenuItem>
          </TextField>
        </Box>

        <Box sx={{ flex: '1 1 250px' }}>
          <Typography variant="caption" fontWeight={600} color="#64748b" sx={{ mb: 1, display: 'block' }}>
            Joined Date (from)
          </Typography>
          <TextField
            type="date"
            fullWidth
            size="small"
            value={filters.date}
            onChange={handleChange('date')}
            slotProps={{
              input: {
                sx: { borderRadius: '8px', bgcolor: '#fff' }
              }
            }}
          />
        </Box>
      </Stack>
    </Box>
  );
}
