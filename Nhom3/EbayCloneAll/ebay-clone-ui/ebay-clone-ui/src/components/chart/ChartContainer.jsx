import React from 'react';
import { Box, Typography, Skeleton, Fade, Paper } from '@mui/material';
import LineChartWidget from './LineChartWidget';
import BarChartWidget from './BarChartWidget';
import PieChartWidget from './PieChartWidget';

/**
 * ChartContainer – card wrapper around any chart widget.
 * Handles: title, subtitle, loading skeleton, and fade transition.
 */
const ChartContainer = ({ title, subtitle, chartType, data, options = {}, loading = false, metricId, onSliceClick }) => {
  const renderChart = () => {
    if (!data) return null;
    switch (chartType) {
      case 'line':
        return <LineChartWidget data={data} options={options} />;
      case 'bar':
        return <BarChartWidget data={data} options={options} />;
      case 'pie':
        return <PieChartWidget data={data} options={options} onClick={onSliceClick} />;
      default:
        return null;
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 3,
        border: '1px solid',
        borderColor: 'divider',
        overflow: 'hidden',
        background: 'linear-gradient(145deg, #ffffff 0%, #fafbff 100%)',
      }}
    >
      {/* Header */}
      <Box sx={{ px: 3, pt: 3, pb: 1.5 }}>
        {loading ? (
          <>
            <Skeleton variant="text" width="40%" height={32} />
            <Skeleton variant="text" width="60%" height={20} sx={{ mt: 0.5 }} />
          </>
        ) : (
          <Fade in timeout={400}>
            <Box>
              <Typography
                variant="h6"
                fontWeight={700}
                sx={{ fontFamily: 'Inter, sans-serif', color: '#1e293b', letterSpacing: '-0.01em' }}
              >
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'Inter, sans-serif', mt: 0.25 }}>
                  {subtitle}
                </Typography>
              )}
            </Box>
          </Fade>
        )}
      </Box>

      {/* Chart Area */}
      <Box sx={{ flex: 1, px: 2, pb: 2, minHeight: 0 }}>
        {loading ? (
          <Skeleton variant="rounded" width="100%" height="100%" />
        ) : (
          <Fade in key={metricId} timeout={500}>
            <Box sx={{ width: '100%', height: '100%' }}>
              {renderChart()}
            </Box>
          </Fade>
        )}
      </Box>
    </Paper>
  );
};

export default ChartContainer;
