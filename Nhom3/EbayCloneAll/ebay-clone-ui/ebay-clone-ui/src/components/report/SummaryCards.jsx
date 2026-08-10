import React from 'react';
import { Box, Card, Typography, Grid, Stack } from '@mui/material';
import FlagIcon from '@mui/icons-material/Flag';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';

export function SummaryCards({ reports = [] }) {
  const total = reports.length;
  const pending = reports.filter(r => r.status === 'Pending').length;
  const approved = reports.filter(r => r.status === 'Approved').length;
  const rejected = reports.filter(r => r.status === 'Rejected').length;

  const CARDS = [
    {
      Icon: FlagIcon,
      label: 'Total Reports',
      value: total,
      iconBg: '#eef2ff',
      iconColor: '#4f46e5',
      bar: '#4f46e5',
    },
    {
      Icon: HourglassEmptyIcon,
      label: 'Pending',
      value: pending,
      iconBg: '#fffbeb',
      iconColor: '#d97706',
      bar: '#f59e0b',
    },
    {
      Icon: CheckCircleIcon,
      label: 'Approved',
      value: approved,
      iconBg: '#ecfdf5',
      iconColor: '#059669',
      bar: '#10b981',
    },
    {
      Icon: CancelIcon,
      label: 'Rejected',
      value: rejected,
      iconBg: '#f3f4f6',
      iconColor: '#6b7280',
      bar: '#6b7280',
    },
  ];

  return (
    <Grid container spacing={3}>
      {CARDS.map(({ Icon, label, value, trend, iconBg, iconColor, bar }) => (
        <Grid item xs={12} sm={6} md={3} key={label}>
          <Card
            elevation={0}
            sx={{
              position: 'relative',
              borderRadius: 3,
              border: '1px solid #f0f0f5',
              overflow: 'hidden',
              height: '100%',
              display: 'flex',
              flexDirection: 'column'
            }}
          >
            <Box p={3} flexGrow={1}>
              <Box display="flex" justifyContent="space-between" alignItems="flex-start">
                <Box>
                  <Typography variant="overline" color="text.secondary" fontWeight={600} letterSpacing="0.05em">
                    {label}
                  </Typography>
                  <Typography variant="h4" fontWeight={800} color="#1a1a2e" sx={{ mt: 0.5 }}>
                    {value}
                  </Typography>
                </Box>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    borderRadius: 2.5,
                    bgcolor: iconBg,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon sx={{ fontSize: 24, color: iconColor }} />
                </Box>
              </Box>
            </Box>
            <Box sx={{ height: 4, bgcolor: bar, opacity: 0.8 }} />
          </Card>
        </Grid>
      ))}
    </Grid>
  );
}
