import React, { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Paper,
  Typography,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  TextField,
  CircularProgress,
  Stack,
  IconButton,
  Divider,
  Button,
} from '@mui/material';
import {
  Refresh as RefreshIcon,
  CalendarMonth as CalendarIcon,
  QueryStats as StatsIcon,
  FileDownload as DownloadIcon,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Legend
} from 'recharts';
import {
  getGMV,
  getTakeRate,
  getRepeatPurchaseRate,
  getActiveBuyersVsSellers,
  getSellerRetentionRate,
  getAverageItemsPerSeller,
  getODR,
  getDisputeRate,
  getAOV
} from '../apis/statisticApi';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';

const CHART_COLORS = {
  primary: '#38bdf8',   // Bright Sky Blue
  secondary: '#fb7185', // Soft Rose/Pink
  success: '#4ade80',   // Vibrant Green
  warning: '#fbbf24',   // Amber
  danger: '#f87171',    // Bright Red/Coral
  neutral: '#94a3b8'    // Slate
};

const formatChartData = (apiData, labels = ['Value']) => {
  if (!apiData || !apiData.timeline || !apiData.data) return [];

  const result = apiData.timeline.map((label, index) => {
    const entry = { name: label };
    if (labels.length > 1) {
      labels.forEach((l, i) => {
        entry[l] = apiData.data[index * labels.length + i] || 0;
      });
    } else {
      entry.value = apiData.data[index] || 0;
    }
    return entry;
  });
  return result;
};

const METRIC_CONFIG = [
  { id: 'gmv', label: 'GMV ($)', api: getGMV, color: '#38bdf8', keys: ['value'], type: 'value' },
  { id: 'takeRate', label: 'Take Rate (%)', api: getTakeRate, color: '#fb7185', keys: ['value'], type: 'percent' },
  { id: 'aov', label: 'AOV ($)', api: getAOV, color: '#4ade80', keys: ['value'], type: 'value' },
  { id: 'buyers', label: 'Người mua', api: getActiveBuyersVsSellers, color: '#8b5cf6', keys: ['Buyer', 'Seller'], subKey: 'Buyer', type: 'value' },
  { id: 'sellers', label: 'Người bán', api: getActiveBuyersVsSellers, color: '#f472b6', keys: ['Buyer', 'Seller'], subKey: 'Seller', type: 'value' },
  { id: 'retention', label: 'Retention (%)', api: getSellerRetentionRate, color: '#fbbf24', keys: ['value'], single: true, type: 'percent' },
  { id: 'repeat', label: 'Mua lại (%)', api: getRepeatPurchaseRate, color: '#f87171', keys: ['value'], type: 'percent' },
  { id: 'items', label: 'Sản phẩm/NB', api: getAverageItemsPerSeller, color: '#94a3b8', keys: ['value'], type: 'value' },
  { id: 'odr', label: 'ODR (%)', api: getODR, color: '#ea580c', keys: ['value'], type: 'percent' },
  { id: 'dispute', label: 'Khiếu nại (%)', api: getDisputeRate, color: '#b91c1c', keys: ['value'], type: 'percent' },
];

const ComparisonChart = ({ type = 'value', title = 'So Sánh Chỉ Số', defaultSelected = [] }) => {
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({ start: '2025-01-01', period: 'month' });
  const [selectedIds, setSelectedIds] = useState(defaultSelected);
  const [chartData, setChartData] = useState([]);

  // Filter metrics available for this specific chart type
  const availableMetrics = METRIC_CONFIG.filter(m => m.type === type);

  const fetchMergedData = useCallback(async () => {
    if (selectedIds.length === 0) {
      setChartData([]);
      return;
    }

    setLoading(true);
    try {
      const selectedMetrics = METRIC_CONFIG.filter(m => selectedIds.includes(m.id));
      const results = await Promise.all(
        selectedMetrics.map(m => m.single ? m.api(filters.start) : m.api(filters.start, filters.period))
      );

      const timelineMap = {};

      results.forEach((res, idx) => {
        const metric = selectedMetrics[idx];
        const apiData = res.data?.data;
        if (!apiData || !apiData.timeline) return;

        apiData.timeline.forEach((label, tidx) => {
          if (!timelineMap[label]) timelineMap[label] = { name: label };

          if (metric.keys.length > 1 && metric.subKey) {
            timelineMap[label][metric.id] = apiData.data[tidx * metric.keys.length + metric.keys.indexOf(metric.subKey)];
          } else {
            timelineMap[label][metric.id] = apiData.data[tidx];
          }
        });
      });

      const merged = Object.values(timelineMap).sort((a, b) => a.name.localeCompare(b.name));
      setChartData(merged);
    } catch (error) {
      console.error('Comparison fetch failed:', error);
      toast.error(`Lỗi khi tải dữ liệu: ${title}`);
    } finally {
      setLoading(false);
    }
  }, [filters, selectedIds, title]);

  useEffect(() => {
    fetchMergedData();
  }, [fetchMergedData]);

  return (
    <Paper sx={{ p: 4, borderRadius: 4, boxShadow: '0 8px 32px rgba(0,0,0,0.06)', mb: 6, border: '1px solid #f1f5f9' }}>
      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={3} mb={4} alignItems={{ lg: 'center' }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h5" fontWeight={800} sx={{ fontFamily: 'Inter', mb: 1, color: '#1e293b' }}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'Inter' }}>
            {type === 'percent' ? 'Đối chiếu các chỉ số tỷ lệ %' : 'Phân tích tương quan giữa các con số giá trị tuyệt đối'}
          </Typography>
        </Box>

        <Stack direction="row" spacing={2} flexWrap="wrap">
          <FormControl size="small" sx={{ minWidth: 250 }}>
            <InputLabel>Chọn chỉ số</InputLabel>
            <Select
              multiple
              value={selectedIds}
              onChange={(e) => setSelectedIds(e.target.value)}
              label="Chọn chỉ số"
              renderValue={(selected) => (
                <Stack direction="row" spacing={0.5} flexWrap="wrap">
                  {selected.map(id => availableMetrics.find(m => m.id === id)?.label).join(', ')}
                </Stack>
              )}
            >
              {availableMetrics.map(m => (
                <MenuItem key={m.id} value={m.id}>{m.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            type="date"
            size="small"
            label="Ngày bắt đầu"
            value={filters.start}
            onChange={(e) => setFilters(prev => ({ ...prev, start: e.target.value }))}
            InputLabelProps={{ shrink: true }}
            sx={{ width: 155 }}
          />

          <FormControl size="small" sx={{ width: 120 }}>
            <Select
              value={filters.period}
              onChange={(e) => setFilters(prev => ({ ...prev, period: e.target.value }))}
            >
              <MenuItem value="week">Tuần</MenuItem>
              <MenuItem value="month">Tháng</MenuItem>
              <MenuItem value="year">Năm</MenuItem>
            </Select>
          </FormControl>
        </Stack>
      </Stack>

      <Box sx={{ height: 450, width: '100%', position: 'relative' }}>
        {loading && (
          <Box sx={{ position: 'absolute', inset: 0, zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: 'rgba(255,255,255,0.7)' }}>
            <CircularProgress />
          </Box>
        )}
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }} dy={10} />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }}
              tickFormatter={(val) => type === 'percent' ? `${val}%` : val}
            />
            <Tooltip
              contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.1)', fontFamily: 'Inter' }}
              formatter={(value) => [type === 'percent' ? `${value}%` : value, 'Giá trị']}
            />
            <Legend verticalAlign="top" height={50} wrapperStyle={{ fontFamily: 'Inter', fontWeight: 600, paddingTop: 10 }} />
            {availableMetrics.filter(m => selectedIds.includes(m.id)).map(m => (
              <Line
                key={m.id}
                type="monotone"
                dataKey={m.id}
                name={m.label}
                stroke={m.color}
                strokeWidth={3}
                dot={{ r: 4, strokeWidth: 2 }}
                activeDot={{ r: 7 }}
                animationDuration={1000}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </Box>
    </Paper>
  );
};

const StatisticChartItem = ({ title, apiFunc, type = 'area', color = CHART_COLORS.primary, dataKeys = ['value'], suffix = '', hidePeriod = false }) => {
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    start: '2025-01-01',
    period: 'month'
  });
  const [chartData, setChartData] = useState([]);

  const fetchChartData = useCallback(async () => {
    setLoading(true);
    try {
      const response = await (hidePeriod ? apiFunc(filters.start) : apiFunc(filters.start, filters.period));
      const formatted = formatChartData(response.data?.data, dataKeys.includes('value') ? ['value'] : dataKeys);
      setChartData(formatted);
    } catch (error) {
      console.error(`Failed to fetch ${title}:`, error);
      toast.error(`Không thể tải dữ liệu: ${title}`);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.start, filters.period, apiFunc, hidePeriod, JSON.stringify(dataKeys)]);

  useEffect(() => {
    fetchChartData();
  }, [fetchChartData]);

  const handleExportIndividual = () => {
    if (chartData.length === 0) return toast.warning('Không có dữ liệu để xuất');
    const ws = XLSX.utils.json_to_sheet(chartData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Data");
    XLSX.writeFile(wb, `${title.replace(/\s+/g, '_')}.xlsx`);
    toast.success('Xuất file thành công');
  };

  const handleFilterChange = (field, value) => {
    setFilters(prev => ({ ...prev, [field]: value }));
  };

  const gradientId = `color-${title.replace(/\s+/g, '-').replace(/[^\w-]/g, '')}`;

  return (
    <Paper
      sx={{
        p: 4,
        borderRadius: 4,
        boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
        mb: 4,
        width: '100%',
      }}
    >
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', md: 'center' }} spacing={2} mb={4}>
        <Typography variant="h5" fontWeight={700} color="text.primary" sx={{ fontFamily: 'Inter, sans-serif' }}>
          {title}
        </Typography>

        <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
          <TextField
            type="date"
            label="Ngày bắt đầu"
            value={filters.start}
            onChange={(e) => handleFilterChange('start', e.target.value)}
            size="small"
            InputLabelProps={{ shrink: true }}
            sx={{ width: 160 }}
          />

          {!hidePeriod && (
            <FormControl size="small" sx={{ width: 140 }}>
              <InputLabel>Khoảng thời gian</InputLabel>
              <Select
                value={filters.period}
                label="Khoảng thời gian"
                onChange={(e) => handleFilterChange('period', e.target.value)}
              >
                <MenuItem value="week">Hàng tuần</MenuItem>
                <MenuItem value="month">Hàng tháng</MenuItem>
                <MenuItem value="year">Hàng năm</MenuItem>
              </Select>
            </FormControl>
          )}

          <IconButton onClick={fetchChartData} disabled={loading} size="small" sx={{ bgcolor: '#f1f5f9' }}>
            <RefreshIcon fontSize="small" />
          </IconButton>

          <IconButton onClick={handleExportIndividual} disabled={loading || chartData.length === 0} size="small" sx={{ bgcolor: '#f1f5f9', color: '#10b981' }}>
            <DownloadIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Stack>

      <Box sx={{ height: 400, width: '100%', position: 'relative' }}>
        {loading && (
          <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1, bgcolor: 'rgba(255,255,255,0.6)' }}>
            <CircularProgress />
          </Box>
        )}

        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            {type === 'area' ? (
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.8} />
                    <stop offset="95%" stopColor={color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }} tickFormatter={(val) => `${val}${suffix}`} />
                <Tooltip
                  contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontFamily: 'Inter' }}
                  formatter={(value) => [`${value}${suffix}`, 'Giá trị']}
                />
                <Area type="monotone" dataKey="value" stroke={color} fillOpacity={1} fill={`url(#${gradientId})`} strokeWidth={3} />
              </AreaChart>
            ) : type === 'line' ? (
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }} tickFormatter={(val) => `${val}${suffix}`} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontFamily: 'Inter' }} />
                <Legend verticalAlign="top" height={36} wrapperStyle={{ fontFamily: 'Inter' }} />
                {dataKeys.map((key, idx) => (
                  <Line
                    key={key}
                    type="monotone"
                    dataKey={key}
                    stroke={idx === 0 ? CHART_COLORS.primary : CHART_COLORS.secondary}
                    strokeWidth={3}
                    dot={{ r: 4, strokeWidth: 2 }}
                    activeDot={{ r: 6 }}
                  />
                ))}
              </LineChart>
            ) : (
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b', fontFamily: 'Inter' }} tickFormatter={(val) => `${val}${suffix}`} />
                <Tooltip contentStyle={{ borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontFamily: 'Inter' }} />
                <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        ) : (
          <Box display="flex" alignItems="center" justifyContent="center" height="100%">
            <Typography color="text.disabled" sx={{ fontFamily: 'Inter' }}>Không có dữ liệu</Typography>
          </Box>
        )}
      </Box>
    </Paper>
  );
};

const StatisticDashboardPage = () => {
  const [exporting, setExporting] = useState(false);

  const handleExportAll = async () => {
    setExporting(true);
    toast.info('Đang chuẩn bị dữ liệu xuất...');
    try {
      const start = '2025-01-01';
      const period = 'month';

      const endpoints = [
        { name: 'GMV', fn: getGMV, keys: ['value'] },
        { name: 'Take Rate', fn: getTakeRate, keys: ['value'] },
        { name: 'AOV', fn: getAOV, keys: ['value'] },
        { name: 'Active Users', fn: getActiveBuyersVsSellers, keys: ['Buyer', 'Seller'] },
        { name: 'Retention Rate', fn: getSellerRetentionRate, keys: ['value'], single: true },
        { name: 'Repeat Purchase', fn: getRepeatPurchaseRate, keys: ['value'] },
        { name: 'Avg Items', fn: getAverageItemsPerSeller, keys: ['value'] },
        { name: 'ODR', fn: getODR, keys: ['value'] },
        { name: 'Dispute Rate', fn: getDisputeRate, keys: ['value'] },
      ];

      const wb = XLSX.utils.book_new();

      for (const ep of endpoints) {
        const res = await (ep.single ? ep.fn(start) : ep.fn(start, period));
        const data = formatChartData(res.data?.data, ep.keys);
        const ws = XLSX.utils.json_to_sheet(data);
        XLSX.utils.book_append_sheet(wb, ws, ep.name);
      }

      XLSX.writeFile(wb, `Tong_Ket_Thong_Ke_Hệ_Thống.xlsx`);
      toast.success('Xuất toàn bộ dữ liệu thành công');
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Lỗi khi xuất dữ liệu');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Box sx={{ p: 4, bgcolor: '#f8fafc', minHeight: '100vh', maxWidth: '1200px', mx: 'auto' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} sx={{ mb: 6 }} spacing={2}>
        <Box>
          <Typography variant="h3" fontWeight={800} sx={{ color: '#1e293b', mb: 1, letterSpacing: '-0.02em', fontFamily: 'Inter, sans-serif' }}>
            Thống kê Chi tiết
          </Typography>
          <Typography variant="h6" sx={{ color: '#64748b', fontWeight: 400, fontFamily: 'Inter, sans-serif' }}>
            Theo dõi và xuất dữ liệu báo cáo hệ thống
          </Typography>
        </Box>
        <Button
          variant="contained"
          startIcon={exporting ? <CircularProgress size={20} color="inherit" /> : <DownloadIcon />}
          onClick={handleExportAll}
          disabled={exporting}
          sx={{
            borderRadius: 3,
            px: 4,
            py: 1.5,
            bgcolor: '#10b981',
            '&:hover': { bgcolor: '#059669' },
            boxShadow: '0 4px 14px 0 rgba(16, 185, 129, 0.39)',
            textTransform: 'none',
            fontWeight: 700,
            fontFamily: 'Inter'
          }}
        >
          {exporting ? 'Đang xuất...' : 'Xuất Báo Cáo (Excel)'}
        </Button>
      </Stack>

      <Divider sx={{ mb: 6 }} />

      {/* Comparison Charts Section */}
      <ComparisonChart
        type="value"
        title="So Sánh Chỉ Số Giá Trị"
        defaultSelected={['gmv', 'aov']}
      />

      <ComparisonChart
        type="percent"
        title="Đối Chiếu Tỷ Lệ %"
        defaultSelected={['takeRate', 'repeat']}
      />

      <Divider sx={{ my: 8 }} />

      <StatisticChartItem title="GMV (Doanh số)" apiFunc={getGMV} color={CHART_COLORS.primary} suffix="$" />

      <StatisticChartItem title="Take Rate (%)" apiFunc={getTakeRate} color={CHART_COLORS.secondary} suffix="%" />

      <StatisticChartItem title="AOV (Giá trị đơn TB)" apiFunc={getAOV} color={CHART_COLORS.success} suffix="$" />

      <StatisticChartItem
        title="Người dùng hoạt động"
        apiFunc={getActiveBuyersVsSellers}
        type="line"
        dataKeys={['Buyer', 'Seller']}
      />

      <StatisticChartItem
        title="Retention Rate (Người bán)"
        apiFunc={getSellerRetentionRate}
        color={CHART_COLORS.warning}
        suffix="%"
        hidePeriod={true}
      />

      <StatisticChartItem title="Tỷ lệ mua lại (%)" apiFunc={getRepeatPurchaseRate} color={CHART_COLORS.danger} suffix="%" />

      <StatisticChartItem title="Trung bình sản phẩm mỗi người bán" apiFunc={getAverageItemsPerSeller} type="bar" color={CHART_COLORS.neutral} />

      <StatisticChartItem title="ODR (Order Defect Rate)" apiFunc={getODR} color={CHART_COLORS.danger} suffix="%" />

      <StatisticChartItem title="Tỷ lệ khiếu nại (%)" apiFunc={getDisputeRate} color={CHART_COLORS.warning} suffix="%" />

    </Box>
  );
};

export default StatisticDashboardPage;
