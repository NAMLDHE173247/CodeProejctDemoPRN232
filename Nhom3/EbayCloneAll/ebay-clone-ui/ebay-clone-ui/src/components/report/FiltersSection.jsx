import React from 'react';
import { 
  Box, Grid, TextField, Select, MenuItem, 
  Button, InputAdornment, Typography, Card, FormControl
} from '@mui/material';
import FilterListIcon from '@mui/icons-material/FilterList';
import SearchIcon from '@mui/icons-material/Search';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { REASONS } from "../../data/data.js";

const STATUSES = ['All', 'Pending', 'Approved', 'Rejected'];

export function FiltersSection({ search, onSearchChange, status, onStatusChange, reason, onReasonChange, dateFrom, onDateFromChange, dateTo, onDateToChange, onReset }) {
  return (
    <Card elevation={0} sx={{ p: 2, borderRadius: 3, border: '1px solid #f0f0f5' }}>
      <Grid container spacing={2} alignItems="center">
        {/* Label */}
        <Grid item sx={{ display: 'flex', alignItems: 'center', pr: 1 }}>
          <FilterListIcon sx={{ fontSize: 20, color: 'primary.main', mr: 1 }} />
          <Typography variant="subtitle2" fontWeight={700} color="text.primary">
            Filters
          </Typography>
        </Grid>

        <Grid item sx={{ display: { xs: 'none', md: 'block' } }}>
          <Box sx={{ width: 1, height: 24, bgcolor: 'divider' }} />
        </Grid>

        {/* Search */}
        <Grid item xs={12} sm={6} md={3}>
          <TextField
            fullWidth
            size="small"
            placeholder="Product, seller, report ID..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              sx: { bgcolor: '#f9f9fc', borderRadius: 2 }
            }}
          />
        </Grid>

        {/* Status */}
        <Grid item xs={6} sm={3} md={2}>
          <FormControl fullWidth size="small">
            <Select
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              displayEmpty
              sx={{ bgcolor: '#f9f9fc', borderRadius: 2 }}
            >
              {STATUSES.map((s) => (
                <MenuItem key={s} value={s}>
                  {s === 'All' ? 'All Status' : s}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        {/* Reason */}
        <Grid item xs={6} sm={3} md={2}>
          <FormControl fullWidth size="small">
            <Select
              value={reason}
              onChange={(e) => onReasonChange(e.target.value)}
              displayEmpty
              sx={{ bgcolor: '#f9f9fc', borderRadius: 2 }}
            >
              <MenuItem value="All">All Reasons</MenuItem>
              {REASONS.map((r) => (
                <MenuItem key={r.id} value={r.label}>
                  {r.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Grid>

        {/* Date range */}
        <Grid item xs={12} md={true} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <TextField
            type="date"
            size="small"
            value={dateFrom}
            onChange={(e) => onDateFromChange(e.target.value)}
            fullWidth
            sx={{ bgcolor: '#f9f9fc', borderRadius: 2 }}
            InputLabelProps={{ shrink: true }}
          />
          <Typography color="text.secondary">—</Typography>
          <TextField
            type="date"
            size="small"
            value={dateTo}
            onChange={(e) => onDateToChange(e.target.value)}
            fullWidth
            sx={{ bgcolor: '#f9f9fc', borderRadius: 2 }}
            InputLabelProps={{ shrink: true }}
          />
        </Grid>

        {/* Reset */}
        <Grid item>
          <Button
            variant="outlined"
            onClick={onReset}
            startIcon={<RestartAltIcon />}
            sx={{
              textTransform: 'none',
              borderRadius: 2,
              color: 'text.secondary',
              borderColor: 'divider',
              '&:hover': { bgcolor: 'action.hover' }
            }}
          >
            Reset
          </Button>
        </Grid>
      </Grid>
    </Card>
  );
}
