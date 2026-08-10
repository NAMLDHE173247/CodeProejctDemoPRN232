import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Box,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Chip,
  Paper,
  Divider,
  TextField,
  Tooltip,
  Avatar,
  Fade,
  Checkbox,
  FormControlLabel,
  MenuItem,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  IconButton,
  Button,
  CircularProgress,
} from '@mui/material';

// Icons
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import PieChartIcon from '@mui/icons-material/PieChart';
import ApiIcon from '@mui/icons-material/Api';
import FlagIcon from '@mui/icons-material/Flag';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import AssignmentReturnIcon from '@mui/icons-material/AssignmentReturn';
import PersonAddIcon from '@mui/icons-material/PersonAdd';
import RepeatIcon from '@mui/icons-material/Repeat';
import BarChartRoundedIcon from '@mui/icons-material/BarChartRounded';
import TodayIcon from '@mui/icons-material/Today';
import DateRangeIcon from '@mui/icons-material/DateRange';

import {
  getRevenueAnalytics,
  getUserActionsAnalytics,
  getUserDistAnalytics,
  getApiRequestsAnalytics,
  getReportsAnalytics,
  getOrderRateAnalytics,
  getRegistrationsAnalytics,
  getRetentionAnalytics
} from '../apis/statisticApi';
import ChartContainer from '../components/chart/ChartContainer';
import { METRICS } from '../data/analyticsMockData';
import dayjs from 'dayjs';
import { getApiRequestDailyStats, getApiEndpointRanking } from '../apis/telemetryApi';
import CloseIcon from '@mui/icons-material/Close';

// ── Icon map ─────────────────────────────────────────────────────
const ICON_MAP = {
  AttachMoney: AttachMoneyIcon,
  ShoppingCart: ShoppingCartIcon,
  TouchApp: TouchAppIcon,
  PieChart: PieChartIcon,
  Api: ApiIcon,
  Flag: FlagIcon,
  AccountBalance: AccountBalanceIcon,
  AssignmentReturn: AssignmentReturnIcon,
  PersonAdd: PersonAddIcon,
  Repeat: RepeatIcon,
};

// ── Accent colours per metric id ─────────────────────────────────
const METRIC_ACCENT = {
  revenue: '#6366f1',
  userActions: '#f59e0b',
  userDist: '#8b5cf6',
  requests: '#06b6d4',
  reports: '#ef4444',
  orderRate: '#22c55e',
  registrations: '#059669',
  retentionDays: '#818cf8',
};

// ── Colors for sub-metrics ────────────────────────────────────────
const SUBMETRIC_COLORS = {
  // Revenue
  revenue: '#6366f1', gmv: '#22c55e', refund: '#ef4444', cancel: '#94a3b8',
  // User Actions
  login: '#38bdf8', register: '#818cf8', viewProduct: '#34d399', addToCart: '#fb923c', purchase: '#a3e635', cancelOrder: '#f87171',
  // API Requests
  req2xx: '#22c55e', req4xx: '#f59e0b', req5xx: '#ef4444', reqAvg: '#818cf8',
  // Reports
  InappropriateContent: '#ef4444', ProhibitedItem: '#f97316', IntellectualProperty: '#a855f7', FraudOrScam: '#06b6d4', FakeProduct: '#3b82f6',
  MisleadingInfo: '#64748b', WrongCategory: '#eab308', DuplicateListing: '#10b981', PriceManipulation: '#f43f5e', SellerViolation: '#14b8a6', Other: '#94a3b8',
  // Orders
  PendingPayment: '#94a3b8', AwaitingConfirm: '#fb923c', GoodPreparation: '#facc15', Shipped: '#38bdf8', Deliveried: '#818cf8',
  Completed: '#22c55e', Refunded: '#ef4444', CanceledByBuyer: '#f87171', CanceledBySeller: '#fda4af', CanceledByAdmin: '#4b5563',
  ReturnRequested: '#fbbf24', ReturnRejected: '#ea580c', Returning: '#6366f1', Returned: '#4f46e5', Disputed: '#ef4444',
  // Retention
  retention1: '#818cf8', retention3: '#38bdf8', retention5: '#34d399', retention7: '#fb923c', retention15: '#f43f5e', retention30: '#a855f7'
  // Telemetry
  // req2xx: '#22c55e', req4xx: '#f59e0b', req5xx: '#ef4444', reqAvg: '#818cf8'
};

// ── Quick filter presets ──────────────────────────────────────────
const QUICK_FILTERS = [
  { label: 'Today', icon: TodayIcon, days: 0 },
  { label: 'Last 7 days', icon: DateRangeIcon, days: 7 },
  { label: 'Last 30 days', icon: DateRangeIcon, days: 30 },
  { label: 'This Month', icon: DateRangeIcon, days: null },
];

const getQuickRange = (preset) => {
  const today = dayjs();
  if (preset.days === 0) return { start: today.format('YYYY-MM-DD'), end: today.format('YYYY-MM-DD') };
  if (preset.days === null) return { start: today.startOf('month').format('YYYY-MM-DD'), end: today.format('YYYY-MM-DD') };
  return { start: today.subtract(preset.days, 'day').format('YYYY-MM-DD'), end: today.format('YYYY-MM-DD') };
};

// ── Filter data by active sub-metrics or drill-down ───────────
const processChartData = (id, rawData, activeSubMetrics, drillDownRole) => {
  if (!rawData) return null;

  let data = { ...rawData };

  // --- ADAPTER: Convert raw array from DB to Chart.js format ---
  if (Array.isArray(rawData)) {
    data = { labels: [], datasets: [] };

    if (id === 'orderRate') {
      data.labels = rawData.map(i => i.status || i.Status || i.label || '');
      data.datasets = [{ id: 'orderRate', data: rawData.map(i => i.count || i.Count || i.value || 0) }];
    } else if (id === 'userDist') {
      data.labels = rawData.map(i => i.role || i.Role || i.label || '');
      data.datasets = [{ id: 'userDist', data: rawData.map(i => i.count || i.Count || i.userCount || i.UserCount || i.value || 0) }];
    } else if (id === 'reports') {
      data.labels = rawData.map(i => i.reportType || i.ReportType || i.type || i.label || '');
      data.datasets = [{ id: 'reports', data: rawData.map(i => i.count || i.Count || i.value || 0) }];
    } else if (id === 'requests') {
      data.labels = rawData.map(i => `${(i.hourOfDay ?? i.HourOfDay ?? 0).toString().padStart(2, '0')}:00`);
      data.datasets = [
        { id: 'req2xx', label: '2xx Server Success', data: rawData.map(i => i.Req2xx ?? i.req2xx ?? 0) },
        { id: 'req4xx', label: '4xx Client Error', data: rawData.map(i => i.Req4xx ?? i.req4xx ?? 0) },
        { id: 'req5xx', label: '5xx Server Error', data: rawData.map(i => i.Req5xx ?? i.req5xx ?? 0) },
        { id: 'reqAvg', label: 'Avg Response (ms)', data: rawData.map(i => i.ReqAvg ?? i.reqAvg ?? 0), type: 'line', borderColor: '#818cf8', backgroundColor: 'transparent' },
      ];
    } else if (id === 'retentionDays') {
      data.labels = rawData.map(i => i.cohortDate || i.CohortDate || i.date || i.Date || '');
      data.datasets = [
        { id: 'retention1', label: 'After 1 day', data: rawData.map(i => i.Retained1Day ?? i.retained1Day ?? i.retention1 ?? 0) },
        { id: 'retention3', label: 'After 3 days', data: rawData.map(i => i.Retained3Days ?? i.retained3Days ?? i.retention3 ?? 0) },
        { id: 'retention5', label: 'After 5 days', data: rawData.map(i => i.Retained5Days ?? i.retained5Days ?? i.retention5 ?? 0) },
        { id: 'retention7', label: 'After 7 days', data: rawData.map(i => i.Retained7Days ?? i.retained7Days ?? i.retention7 ?? 0) },
        { id: 'retention15', label: 'After 15 days', data: rawData.map(i => i.Retained15Days ?? i.retained15Days ?? i.retention15 ?? 0) },
        { id: 'retention30', label: 'After 30 days', data: rawData.map(i => i.Retained30Days ?? i.retained30Days ?? i.retention30 ?? 0) },
      ];
    } else {
      data.labels = rawData.map(i => i.date || i.Date || i.time || i.label || '');
      const keys = rawData.length > 0 ? Object.keys(rawData[0]).filter(k => !['date', 'Date', 'time', 'label', 'id'].includes(k)) : [];
      data.datasets = keys.map(k => ({ id: k, label: k, data: rawData.map(i => i[k]) }));
    }
  }

  if (!data.datasets) return data;

  // Helper to normalize IDs for filtering and colors
  const normalizeId = (rawId, labelStr) => {
    const s = String(rawId || labelStr || '').toLowerCase();
    const match = activeSubMetrics.find(sub => sub.toLowerCase() === s);
    if (match) return match;

    if (s.includes('retained1day') || s.includes('after 1')) return 'retention1';
    if (s.includes('retained3day') || s.includes('after 3')) return 'retention3';
    if (s.includes('retained5day') || s.includes('after 5')) return 'retention5';
    if (s.includes('retained7day') || s.includes('after 7')) return 'retention7';
    if (s.includes('retained15day') || s.includes('after 15')) return 'retention15';
    if (s.includes('retained30day') || s.includes('after 30')) return 'retention30';
    if (s.includes('req4xx') || s.includes('4xx')) return 'req4xx';
    if (s.includes('req5xx') || s.includes('5xx')) return 'req5xx';
    if (s.includes('reqavg') || s.includes('avg')) return 'reqAvg';
    if (s.includes('req2xx') || s.includes('2xx')) return 'req2xx';
    if (s.includes('inappropriate')) return 'InappropriateContent';
    if (s.includes('prohibited')) return 'ProhibitedItem';
    if (s.includes('fraud') || s.includes('scam')) return 'FraudOrScam';

    // Fallback: remove spaces/underscores and try exact match
    const cleanS = s.replace(/[\s_]/g, '');
    const fallbackMatch = activeSubMetrics.find(sub => sub.toLowerCase() === cleanS);
    if (fallbackMatch) return fallbackMatch;

    return rawId;
  };

  // Assign internal IDs based on labels/raw IDs if necessary, so color mapping works
  data.datasets = data.datasets.map(ds => ({
    ...ds,
    id: normalizeId(ds.id, ds.label) || ds.id
  }));

  // Assign colors to datasets if missing
  data.datasets = data.datasets.map((ds, index) => {
    // If it's a structural chart like pie/doughnut, usually backgroundColor is an array.
    // We only apply string colors if it's not a pie chart or if data elements need individual colors.
    // For Order Rate or Reports (often bar charts), we still want unique colors per dataset.
    let color = ds.backgroundColor;
    if (!color || Array.isArray(rawData)) {
      color = SUBMETRIC_COLORS[ds.id] || ['#6366f1', '#22c55e', '#ef4444', '#f59e0b', '#8b5cf6'][index % 5];
    }

    return {
      ...ds,
      backgroundColor: color,
      borderColor: ds.borderColor || color,
      borderWidth: ds.borderWidth || 2,
      tension: ds.tension ?? 0.4,
      pointRadius: ds.pointRadius ?? 3,
    };
  });

  // For charts that display arrays of numbers inside a single dataset (like reports, orderRate, userDist)
  // Let's ensure the single dataset has an array of colors corresponding to the labels
  if (['reports', 'orderRate', 'userDist'].includes(id) && data.datasets.length === 1 && data.labels?.length > 0) {
    const ds = data.datasets[0];
    if (!Array.isArray(ds.backgroundColor)) {
      ds.backgroundColor = data.labels.map(label => SUBMETRIC_COLORS[normalizeId(null, label)] || '#6366f1');
      ds.borderColor = ds.backgroundColor;
    }
  }

  // Filter datasets based on activeSubMetrics
  if (['revenue', 'userActions', 'retentionDays', 'requests'].includes(id) && activeSubMetrics) {
    data.datasets = data.datasets.filter(ds => activeSubMetrics.includes(ds.id));
  }

  // If it's the user distribution pie chart and we have a drill-down role
  if (id === 'userDist' && drillDownRole && data.subDistributions?.[drillDownRole]) {
    const sub = data.subDistributions[drillDownRole];
    return {
      labels: sub.labels,
      datasets: [{
        label: `${drillDownRole} Distribution`,
        data: sub.data,
        backgroundColor: sub.backgroundColor || ['#6366f1', '#22c55e', '#ef4444', '#f59e0b', '#8b5cf6'],
        borderWidth: 2,
        borderColor: '#ffffff'
      }]
    };
  }

  return data;
};

// ── AnalyticsPage ─────────────────────────────────────────────────
const AnalyticsPage = () => {
  const [selectedId, setSelectedId] = useState(METRICS[0].id);
  const [dateRange, setDateRange] = useState({
    start: dayjs().subtract(29, 'day').format('YYYY-MM-DD'),
    end: dayjs().format('YYYY-MM-DD'),
  });
  const [drillDownRoles, setDrillDownRoles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeQuick, setActiveQuick] = useState('Last 30 days');
  const [chartData, setChartData] = useState(null);
  const [endpointFilter, setEndpointFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [rankingModal, setRankingModal] = useState({ open: false, title: '', data: [], loading: false });

  const [activeSubMetrics, setActiveSubMetrics] = useState([
    'revenue', 'gmv', 'refund', 'cancel',
    'login', 'register', 'viewProduct', 'addToCart', 'purchase', 'cancelOrder',
    'retention1', 'retention3', 'retention5', 'retention7', 'retention15', 'retention30',
    'PendingPayment', 'AwaitingConfirm', 'GoodPreparation', 'Shipped', 'Deliveried',
    'Completed', 'Refunded', 'CanceledByBuyer', 'CanceledBySeller', 'CanceledByAdmin',
    'ReturnRequested', 'ReturnRejected', 'Returning', 'Returned', 'Disputed',
    'InappropriateContent', 'ProhibitedItem', 'IntellectualProperty', 'FraudOrScam', 'FakeProduct',
    'MisleadingInfo', 'WrongCategory', 'DuplicateListing', 'PriceManipulation', 'SellerViolation', 'Other',
    'req2xx', 'req4xx', 'req5xx', 'reqAvg'
  ]);

  const [apiRequestsData, setApiRequestsData] = useState(null);
  const [apiRequestsRawItems, setApiRequestsRawItems] = useState(null);

  const handleOpenRankingModal = async (from, to, method, title) => {
    setRankingModal(prev => ({ ...prev, open: true, title, loading: true, data: [] }));
    try {
      const res = await getApiEndpointRanking({ dateFrom: from, dateTo: to, method: method || undefined });
      if (res.data?.data) {
        setRankingModal(prev => ({ ...prev, data: res.data.data.items || res.data.data.Items || [], loading: false }));
      } else {
        setRankingModal(prev => ({ ...prev, data: [], loading: false }));
      }
    } catch (error) {
      console.error('Failed to load endpoint rankings', error);
      setRankingModal(prev => ({ ...prev, data: [], loading: false }));
    }
  };

  const activeMetricConfig = useMemo(() => METRICS.find((m) => m.id === selectedId), [selectedId]);

  const fetchMetricData = useCallback(async () => {
    if (selectedId === 'requests') {
      setLoading(true);
      setApiRequestsData({ labels: [], datasets: [] });
      setApiRequestsRawItems([]);

      try {
        const res = await getApiRequestDailyStats({
          dateFrom: dateRange.start,
          dateTo: dateRange.end,
          endpoint: endpointFilter || undefined,
          method: methodFilter || undefined
        });

        if (res.data?.data) {
          const items = res.data.data.items || res.data.data.Items || [];
          if (items.length > 0) {
            setApiRequestsRawItems(items);
            const labels = items.map(item => dayjs(item.date || item.Date).format('MM/DD'));
            const req2xx = items.map(item => {
              const total = item.totalRequests ?? item.TotalRequests ?? 0;
              const errors = item.errorRequests ?? item.ErrorRequests ?? 0;
              return total - errors;
            });
            const req4xx = items.map(item => item.clientErrorRequests ?? item.ClientErrorRequests ?? 0);
            const req5xx = items.map(item => item.serverErrorRequests ?? item.ServerErrorRequests ?? 0);
            const reqAvg = items.map(item => item.slowRequests ?? item.SlowRequests ?? 0);

            setApiRequestsData({
              labels,
              datasets: [
                { id: 'req2xx', label: '2xx Success', data: req2xx, backgroundColor: '#22c55e', yAxisID: 'y' },
                { id: 'req4xx', label: '4xx Client', data: req4xx, backgroundColor: '#f59e0b', yAxisID: 'y' },
                { id: 'req5xx', label: '5xx Server', data: req5xx, backgroundColor: '#ef4444', yAxisID: 'y' },
                {
                  id: 'reqAvg',
                  label: 'Slow Requests',
                  data: reqAvg,
                  type: 'line',
                  borderColor: '#818cf8',
                  backgroundColor: 'transparent',
                  pointRadius: 3,
                  tension: 0.4,
                  yAxisID: 'y2',
                },
              ].filter(ds => activeSubMetrics.includes(ds.id))
            });
          } else {
            setApiRequestsRawItems([]);
            setApiRequestsData({ labels: [], datasets: [] });
          }
        }
      } catch (error) {
        console.error('Failed to fetch api request stats', error);
        setApiRequestsRawItems([]);
        setApiRequestsData({ labels: [], datasets: [] });
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      let res;
      switch (selectedId) {
        case 'revenue': res = await getRevenueAnalytics(dateRange.start, dateRange.end); break;
        case 'userActions': res = await getUserActionsAnalytics(dateRange.start, dateRange.end); break;
        case 'userDist': res = await getUserDistAnalytics(); break;
        case 'requests': res = await getApiRequestsAnalytics(dateRange.end); break; // Using end date for hourly requests
        case 'reports': res = await getReportsAnalytics(dateRange.start, dateRange.end); break;
        case 'orderRate': res = await getOrderRateAnalytics(dateRange.start, dateRange.end); break;
        case 'registrations': res = await getRegistrationsAnalytics(dateRange.start, dateRange.end); break;
        case 'retentionDays': res = await getRetentionAnalytics(dateRange.start, dateRange.end); break;
        default: break;
      }

      if (res && res.data) {
        const data = res.data.data || res.data;
        setChartData(data);
      }
    } catch (err) {
      console.error(`Error fetching ${selectedId} analytics:`, err);
      setChartData(null);
    } finally {
      setTimeout(() => setLoading(false), 300);
    }
  }, [selectedId, dateRange, endpointFilter, methodFilter, activeSubMetrics]);

  useEffect(() => {
    fetchMetricData();
  }, [fetchMetricData]);

  const handleQuickFilter = (preset) => {
    const range = getQuickRange(preset);
    setDateRange(range);
    setActiveQuick(preset.label);
  };

  const handleMetricSelect = (id) => {
    if (id !== selectedId) {
      setSelectedId(id);
      setDrillDownRoles([]);
    }
  };

  const accent = METRIC_ACCENT[selectedId] || '#6366f1';

  return (
    <Box
      sx={{
        display: 'flex',
        height: '100vh',
        bgcolor: '#f1f5f9',
        fontFamily: 'Inter, sans-serif',
        overflow: 'hidden',
      }}
    >
      {/* ══ LEFT 80% ══════════════════════════════════════════════ */}
      <Box
        sx={{
          flex: '0 0 85%',
          display: 'flex',
          flexDirection: 'column',
          p: 2.5,
          gap: 2,
          overflow: 'hidden',
        }}
      >
        {/* ── Time Filter Panel — 20% ── */}
        <Paper
          elevation={0}
          sx={{
            flex: '0 0 20%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            px: 3,
            py: 2,
            background: 'linear-gradient(135deg, #ffffff 0%, #f8faff 100%)',
            boxShadow: '0 2px 12px rgba(99,102,241,0.06)',
          }}
        >
          {/* Header row */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 1.5 }}>
            <Avatar
              sx={{
                width: 36,
                height: 36,
                bgcolor: `${accent}18`,
                color: accent,
              }}
            >
              <DateRangeIcon sx={{ fontSize: 18 }} />
            </Avatar>
            <Box>
              <Typography variant="subtitle1" fontWeight={700} sx={{ fontFamily: 'Inter', color: '#1e293b', lineHeight: 1.2 }}>
                Filter
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'Inter' }}>
                Select date range or use quick preset
              </Typography>
            </Box>
          </Box>

          {/* Date pickers + quick chips */}
          <Box
            sx={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <TextField
              type="date"
              label="Start Date"
              size="small"
              value={dateRange.start}
              onChange={(e) => {
                setDateRange((p) => ({ ...p, start: e.target.value }));
                setActiveQuick(null);
              }}
              InputLabelProps={{ shrink: true }}
              sx={{ width: 155, bgcolor: '#fff', borderRadius: 2 }}
            />
            <TextField
              type="date"
              label="End Date"
              size="small"
              value={dateRange.end}
              onChange={(e) => {
                setDateRange((p) => ({ ...p, end: e.target.value }));
                setActiveQuick(null);
              }}
              InputLabelProps={{ shrink: true }}
              sx={{ width: 155, bgcolor: '#fff', borderRadius: 2 }}
            />

            <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

            {QUICK_FILTERS.map((qf) => (
              <Chip
                key={qf.label}
                label={qf.label}
                size="small"
                onClick={() => handleQuickFilter(qf)}
                variant={activeQuick === qf.label ? 'filled' : 'outlined'}
                sx={{
                  fontFamily: 'Inter',
                  fontWeight: activeQuick === qf.label ? 700 : 500,
                  fontSize: 12,
                  height: 30,
                  cursor: 'pointer',
                  transition: 'all 0.2s',
                  ...(activeQuick === qf.label
                    ? {
                      bgcolor: accent,
                      color: '#fff',
                      borderColor: accent,
                      boxShadow: `0 3px 10px ${accent}44`,
                      '&:hover': { bgcolor: accent, opacity: 0.9 },
                    }
                    : {
                      color: '#64748b',
                      borderColor: '#cbd5e1',
                      '&:hover': { borderColor: accent, color: accent, bgcolor: `${accent}0a` },
                    }),
                }}
              />
            ))}
          </Box>

          {/* Sub-metrics filters for Revenue */}
          {selectedId === 'revenue' && (
            <Box sx={{ display: 'flex', gap: 2, mt: 1, borderTop: '1px dashed #e2e8f0', pt: 1 }}>
              {[
                { id: 'revenue', label: 'Revenue', color: '#6366f1' },
                { id: 'gmv', label: 'GMV (Gross Merchandise Value)', color: '#22c55e' },
                { id: 'refund', label: 'Refund', color: '#ef4444' },
                { id: 'cancel', label: 'Cancel', color: '#94a3b8' },
              ].map((sub) => (
                <FormControlLabel
                  key={sub.id}
                  control={
                    <Checkbox
                      size="small"
                      checked={activeSubMetrics.includes(sub.id)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setActiveSubMetrics(prev =>
                          checked ? [...prev, sub.id] : prev.filter(id => id !== sub.id)
                        );
                      }}
                      sx={{
                        color: sub.color,
                        '&.Mui-checked': { color: sub.color },
                      }}
                    />
                  }
                  label={
                    <Typography variant="caption" fontWeight={600} color="text.secondary">
                      {sub.label}
                    </Typography>
                  }
                />
              ))}
            </Box>
          )}

          {/* Sub-metrics filters for User Actions */}
          {selectedId === 'userActions' && (
            <Box sx={{ display: 'flex', gap: 2, mt: 1, borderTop: '1px dashed #e2e8f0', pt: 1, flexWrap: 'wrap' }}>
              {[
                { id: 'login', label: 'Login', color: '#38bdf8' },
                { id: 'register', label: 'Register', color: '#818cf8' },
                { id: 'viewProduct', label: 'View Product', color: '#34d399' },
                { id: 'addToCart', label: 'Add to Cart', color: '#fb923c' },
                { id: 'purchase', label: 'Purchase', color: '#a3e635' },
                { id: 'cancelOrder', label: 'Cancel Order', color: '#f87171' },
              ].map((sub) => (
                <FormControlLabel
                  key={sub.id}
                  control={
                    <Checkbox
                      size="small"
                      checked={activeSubMetrics.includes(sub.id)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setActiveSubMetrics(prev =>
                          checked ? [...prev, sub.id] : prev.filter(id => id !== sub.id)
                        );
                      }}
                      sx={{
                        color: sub.color,
                        '&.Mui-checked': { color: sub.color },
                      }}
                    />
                  }
                  label={
                    <Typography variant="caption" fontWeight={600} color="text.secondary">
                      {sub.label}
                    </Typography>
                  }
                />
              ))}
            </Box>
          )}

          {/* Sub-metrics filters for API Requests & Response */}
          {selectedId === 'requests' && (
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, mt: 1, borderTop: '1px dashed #e2e8f0', pt: 1 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap' }}>
                <Typography variant="caption" fontWeight={600} color="text.secondary">
                  Filter by:
                </Typography>
                <TextField
                  select
                  size="small"
                  label="Endpoint"
                  value={endpointFilter}
                  onChange={(e) => setEndpointFilter(e.target.value)}
                  sx={{ width: 180, bgcolor: '#fff', '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                >
                  <MenuItem value="">All Endpoints</MenuItem>
                  {[
                    'AdminManagement', 'Analystic', 'Auctions', 'Audit', 'Authentication',
                    'Carts', 'Categories', 'Checkout', 'Dispute', 'DisputeBuyerSeller',
                    'Feedback', 'Notifications', 'OrderManagement', 'Orders', 'Payment',
                    'Products', 'Report', 'SellerSafety', 'Statistic', 'StressTessController',
                    'Telemetry', 'Recommendation', 'User', 'WeatherForecast'
                  ].map(ep => (
                    <MenuItem key={ep} value={ep}>{ep}</MenuItem>
                  ))}
                </TextField>

                <TextField
                  select
                  size="small"
                  label="Method"
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  sx={{ width: 140, bgcolor: '#fff', '& .MuiOutlinedInput-root': { borderRadius: 2 } }}
                >
                  <MenuItem value="">All Methods</MenuItem>
                  <MenuItem value="GET">GET</MenuItem>
                  <MenuItem value="POST">POST</MenuItem>
                  <MenuItem value="PUT">PUT</MenuItem>
                  <MenuItem value="DELETE">DELETE</MenuItem>
                  <MenuItem value="PATCH">PATCH</MenuItem>
                </TextField>
              </Box>

              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                {[
                  { id: 'req2xx', label: '2xx Success', color: '#22c55e' },
                  { id: 'req4xx', label: '4xx Client', color: '#f59e0b' },
                  { id: 'req5xx', label: '5xx Server', color: '#ef4444' },
                  { id: 'reqAvg', label: 'Slow Requests', color: '#818cf8' },
                ].map((sub) => (
                  <FormControlLabel
                    key={sub.id}
                    control={
                      <Checkbox
                        size="small"
                        checked={activeSubMetrics.includes(sub.id)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setActiveSubMetrics(prev =>
                            checked ? [...prev, sub.id] : prev.filter(id => id !== sub.id)
                          );
                        }}
                        sx={{
                          color: sub.color,
                          '&.Mui-checked': { color: sub.color },
                        }}
                      />
                    }
                    label={
                      <Typography variant="caption" fontWeight={600} color="text.secondary">
                        {sub.label}
                      </Typography>
                    }
                  />
                ))}
              </Box>
            </Box>
          )}

          {/* Sub-metrics filters for Reports by Type */}
          {selectedId === 'reports' && (
            <Box sx={{ display: 'flex', gap: 1, mt: 1, borderTop: '1px dashed #e2e8f0', pt: 1, flexWrap: 'wrap' }}>
              {[
                { id: 'InappropriateContent', label: 'Inappropriate Content', color: '#ef4444' },
                { id: 'ProhibitedItem', label: 'Prohibited Item', color: '#f97316' },
                { id: 'IntellectualProperty', label: 'IP Violation', color: '#a855f7' },
                { id: 'FraudOrScam', label: 'Fraud or Scam', color: '#06b6d4' },
                { id: 'FakeProduct', label: 'Fake Product', color: '#3b82f6' },
                { id: 'MisleadingInfo', label: 'Misleading Info', color: '#64748b' },
                { id: 'WrongCategory', label: 'Wrong Category', color: '#eab308' },
                { id: 'DuplicateListing', label: 'Duplicate Listing', color: '#10b981' },
                { id: 'PriceManipulation', label: 'Price Manipulation', color: '#f43f5e' },
                { id: 'SellerViolation', label: 'Seller Violation', color: '#14b8a6' },
                { id: 'Other', label: 'Other', color: '#94a3b8' },
              ].map((sub) => (
                <FormControlLabel
                  key={sub.id}
                  sx={{ mr: 1 }}
                  control={
                    <Checkbox
                      size="small"
                      checked={activeSubMetrics.includes(sub.id)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setActiveSubMetrics(prev =>
                          checked ? [...prev, sub.id] : prev.filter(id => id !== sub.id)
                        );
                      }}
                      sx={{
                        p: 0.5,
                        color: sub.color,
                        '&.Mui-checked': { color: sub.color },
                      }}
                    />
                  }
                  label={
                    <Typography variant="caption" sx={{ fontSize: '10px', fontWeight: 600, color: 'text.secondary' }}>
                      {sub.label}
                    </Typography>
                  }
                />
              ))}
            </Box>
          )}

          {/* Sub-metrics filters for Returning Users */}
          {selectedId === 'retentionDays' && (
            <Box sx={{ display: 'flex', gap: 2, mt: 1, borderTop: '1px dashed #e2e8f0', pt: 1, flexWrap: 'wrap' }}>
              {[
                { id: 'retention1', label: 'After 1 day', color: '#818cf8' },
                { id: 'retention3', label: 'After 3 days', color: '#38bdf8' },
                { id: 'retention5', label: 'After 5 days', color: '#34d399' },
                { id: 'retention7', label: 'After 7 days', color: '#fb923c' },
                { id: 'retention15', label: 'After 15 days', color: '#f43f5e' },
                { id: 'retention30', label: 'After 30 days', color: '#a855f7' },
              ].map((sub) => (
                <FormControlLabel
                  key={sub.id}
                  control={
                    <Checkbox
                      size="small"
                      checked={activeSubMetrics.includes(sub.id)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setActiveSubMetrics(prev =>
                          checked ? [...prev, sub.id] : prev.filter(id => id !== sub.id)
                        );
                      }}
                      sx={{
                        color: sub.color,
                        '&.Mui-checked': { color: sub.color },
                      }}
                    />
                  }
                  label={
                    <Typography variant="caption" fontWeight={600} color="text.secondary">
                      {sub.label}
                    </Typography>
                  }
                />
              ))}
            </Box>
          )}

          {/* Sub-metrics filters for Order Rate */}
          {selectedId === 'orderRate' && (
            <Box sx={{ display: 'flex', gap: 1, mt: 1, borderTop: '1px dashed #e2e8f0', pt: 1, flexWrap: 'wrap' }}>
              {[
                { id: 'PendingPayment', label: 'Pending Payment', color: '#94a3b8' },
                { id: 'AwaitingConfirm', label: 'Awaiting Confirm', color: '#fb923c' },
                { id: 'GoodPreparation', label: 'Good Preparation', color: '#facc15' },
                { id: 'Shipped', label: 'Shipped', color: '#38bdf8' },
                { id: 'Deliveried', label: 'Deliveried', color: '#818cf8' },
                { id: 'Completed', label: 'Completed', color: '#22c55e' },
                { id: 'Refunded', label: 'Refunded', color: '#ef4444' },
                { id: 'CanceledByBuyer', label: 'Canceled By Buyer', color: '#f87171' },
                { id: 'CanceledBySeller', label: 'Canceled By Seller', color: '#fda4af' },
                { id: 'CanceledByAdmin', label: 'Canceled By Admin', color: '#4b5563' },
                { id: 'ReturnRequested', label: 'Return Requested', color: '#fbbf24' },
                { id: 'ReturnRejected', label: 'Return Rejected', color: '#ea580c' },
                { id: 'Returning', label: 'Returning', color: '#6366f1' },
                { id: 'Returned', label: 'Returned', color: '#4f46e5' },
                { id: 'Disputed', label: 'Disputed', color: '#ef4444' },
              ].map((sub) => (
                <FormControlLabel
                  key={sub.id}
                  sx={{ mr: 1 }}
                  control={
                    <Checkbox
                      size="small"
                      checked={activeSubMetrics.includes(sub.id)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setActiveSubMetrics(prev =>
                          checked ? [...prev, sub.id] : prev.filter(id => id !== sub.id)
                        );
                      }}
                      sx={{
                        p: 0.5,
                        color: sub.color,
                        '&.Mui-checked': { color: sub.color },
                      }}
                    />
                  }
                  label={
                    <Typography variant="caption" sx={{ fontSize: '10px', fontWeight: 600, color: 'text.secondary' }}>
                      {sub.label}
                    </Typography>
                  }
                />
              ))}
            </Box>
          )}
        </Paper>

        {/* ── Chart Display Area — 80% ── */}
        {selectedId === 'userDist' ? (
          /* ══ Special userDist layout ══ */
          <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 1.5, overflow: 'hidden' }}>
            {/* Role summary stats */}
            {(() => {
              if (loading || !chartData) return null;
              const distData = chartData;
              const labels = distData?.labels || [];
              const datasets = distData?.datasets || [];
              const values = datasets[0]?.data || [];
              const colors = datasets[0]?.backgroundColor || ['#6366f1', '#22c55e', '#ef4444'];
              const total = Array.isArray(values) ? values.reduce((a, b) => (Number(a) || 0) + (Number(b) || 0), 0) : 0;
              const roleIcons = { Buyers: '🛒', Sellers: '🏪', Admins: '🛡️' };

              if (labels.length === 0) return (
                <Box sx={{ p: 4, textAlign: 'center', bgcolor: '#fff', borderRadius: 3, border: '1px dashed #cbd5e1' }}>
                  <Typography variant="body2" color="text.secondary">No distribution data available</Typography>
                </Box>
              );

              return (
                <Box sx={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                  {labels.map((label, i) => {
                    const count = values[i] || 0;
                    const pct = total > 0 ? ((count / total) * 100).toFixed(1) : 0;
                    const color = colors[i % colors.length] || '#6366f1';
                    return (
                      <Paper
                        key={label}
                        elevation={0}
                        sx={{
                          flex: 1,
                          p: 2,
                          borderRadius: 3,
                          border: `1.5px solid ${color}33`,
                          background: `linear-gradient(135deg, ${color}0d 0%, #ffffff 100%)`,
                          display: 'flex',
                          alignItems: 'center',
                          gap: 2,
                          boxShadow: `0 2px 12px ${color}18`,
                        }}
                      >
                        <Box
                          sx={{
                            width: 48,
                            height: 48,
                            borderRadius: '50%',
                            bgcolor: `${color}20`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 22,
                            flexShrink: 0,
                          }}
                        >
                          {roleIcons[label] || '👤'}
                        </Box>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="caption" color="text.secondary" fontFamily="Inter" fontWeight={600}>
                            {label}
                          </Typography>
                          <Typography variant="h5" fontWeight={800} fontFamily="Inter" sx={{ color, lineHeight: 1.1 }}>
                            {Number(count).toLocaleString()}
                          </Typography>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                            <Box sx={{ flex: 1, height: 4, borderRadius: 2, bgcolor: '#e2e8f0', overflow: 'hidden' }}>
                              <Box sx={{ width: `${pct}%`, height: '100%', bgcolor: color, borderRadius: 2, transition: 'width 0.6s ease' }} />
                            </Box>
                            <Typography variant="caption" fontWeight={700} sx={{ color, flexShrink: 0 }}>{pct}%</Typography>
                          </Box>
                        </Box>
                      </Paper>
                    );
                  })}
                </Box>
              );
            })()}

            {/* Buyers + Sellers drill-down charts */}
            {(!loading && chartData) && (
              <Box sx={{ flex: 1, minHeight: 0, display: 'flex', gap: 2, overflow: 'hidden' }}>
                {['Buyers', 'Sellers'].map((role) => {
                  const ROLE_ACCENT = { Buyers: '#6366f1', Sellers: '#22c55e' };
                  const roleAccent = ROLE_ACCENT[role];
                  const subData = processChartData(selectedId, chartData, activeSubMetrics, role);
                  return (
                    <Box key={role} sx={{ flex: 1, minWidth: 0 }}>
                      <ChartContainer
                        title={`${role} Distribution`}
                        subtitle={`${dateRange.start}  →  ${dateRange.end}`}
                        chartType="pie"
                        data={subData}
                        options={{}}
                        loading={loading}
                        metricId={`userDist-${role}`}
                        onSliceClick={undefined}
                      />
                    </Box>
                  );
                })}
              </Box>
            )}
          </Box>
        ) : (
          <Box
            sx={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 2,
            }}
          >
            <Box
              sx={{
                flex: selectedId === 'requests' ? '0 0 50%' : 1,
                minHeight: 0,
              }}
            >
              {(() => {
                let displayData = null;
                if (selectedId === 'requests') {
                  displayData = apiRequestsData;
                } else {
                  displayData = processChartData(selectedId, chartData, activeSubMetrics, null);
                }

                const hasData = displayData?.datasets?.some((ds) => ds.data?.length > 0) || false;

                if (!loading && (selectedId === 'requests' ? apiRequestsData : chartData) && !hasData) {
                  return (
                    <Box
                      sx={{
                        height: '100%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'center',
                        bgcolor: '#fff',
                        borderRadius: 4,
                        border: '1px dashed #cbd5e1',
                      }}
                    >
                      <Typography variant="h6" color="text.secondary" fontWeight={600}>
                        No Data Found
                      </Typography>
                      <Typography variant="caption" color="text.disabled">
                        Try adjusting the date range or filters
                      </Typography>
                    </Box>
                  );
                }

                return (
                  <ChartContainer
                    title={activeMetricConfig?.label}
                    subtitle={`${dateRange.start}  →  ${dateRange.end}`}
                    chartType={activeMetricConfig?.chartType}
                    data={displayData}
                    options={activeMetricConfig?.options || {}}
                    loading={loading}
                    metricId={selectedId}
                    onSliceClick={undefined}
                  />
                );
              })()}
            </Box>

            {selectedId === 'requests' && apiRequestsRawItems && (
              <Paper
                elevation={0}
                sx={{
                  flex: 1,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  borderRadius: 3,
                  border: '1px solid',
                  borderColor: 'divider',
                  minHeight: 0,
                  boxShadow: '0 2px 12px rgba(99,102,241,0.06)',
                }}
              >
                <Box
                  sx={{
                    px: 3,
                    py: 1.5,
                    borderBottom: '1px solid',
                    borderColor: 'divider',
                    background: 'linear-gradient(135deg, #fafbff 0%, #ffffff 100%)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <Typography
                    variant="h6"
                    fontWeight={700}
                    sx={{ fontFamily: 'Inter, sans-serif', color: '#1e293b', fontSize: '1rem' }}
                  >
                    Telemetry Data Table
                  </Typography>
                  <Button
                    variant="outlined"
                    size="small"
                    onClick={() =>
                      handleOpenRankingModal(
                        dateRange.start,
                        dateRange.end,
                        methodFilter,
                        `Chi tiết các API được gọi (${dateRange.start} → ${dateRange.end})`
                      )
                    }
                    sx={{ textTransform: 'none', borderRadius: 2 }}
                  >
                    Chi tiết đợt này
                  </Button>
                </Box>
                <TableContainer sx={{ flex: 1, overflow: 'auto' }}>
                  <Table stickyHeader size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc' }}>Date</TableCell>
                        <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc' }} align="right">
                          Total Requests
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc', color: '#22c55e' }} align="right">
                          Success (2xx)
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc', color: '#f59e0b' }} align="right">
                          Client Error (4xx)
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc', color: '#ef4444' }} align="right">
                          Server Error (5xx)
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc', color: '#818cf8' }} align="right">
                          Slow Requests
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {apiRequestsRawItems.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={6}
                            align="center"
                            sx={{ py: 3, color: 'text.secondary', fontStyle: 'italic' }}
                          >
                            Không có dữ liệu cho khoảng thời gian này (hoặc xảy ra lỗi khi tải API).
                          </TableCell>
                        </TableRow>
                      ) : (
                        apiRequestsRawItems.map((row) => {
                          const date = row.date || row.Date;
                          const total = row.totalRequests ?? row.TotalRequests ?? 0;
                          const errors = row.errorRequests ?? row.ErrorRequests ?? 0;
                          const clientErrs = row.clientErrorRequests ?? row.ClientErrorRequests ?? 0;
                          const serverErrs = row.serverErrorRequests ?? row.ServerErrorRequests ?? 0;
                          const slowReqs = row.slowRequests ?? row.SlowRequests ?? 0;

                          return (
                            <TableRow
                              key={date}
                              hover
                              onClick={() =>
                                handleOpenRankingModal(
                                  dayjs(date).format('YYYY-MM-DD'),
                                  dayjs(date).format('YYYY-MM-DD'),
                                  methodFilter,
                                  `Chi tiết API ngày ${dayjs(date).format('YYYY-MM-DD')}`
                                )
                              }
                              sx={{ cursor: 'pointer', '&:hover': { bgcolor: '#f1f5f9' } }}
                            >
                              <TableCell sx={{ fontFamily: 'Inter', fontWeight: 500 }}>
                                {dayjs(date).format('YYYY-MM-DD')}
                              </TableCell>
                              <TableCell sx={{ fontFamily: 'Inter' }} align="right">
                                {total.toLocaleString()}
                              </TableCell>
                              <TableCell sx={{ fontFamily: 'Inter' }} align="right">
                                {(total - errors).toLocaleString()}
                              </TableCell>
                              <TableCell sx={{ fontFamily: 'Inter' }} align="right">
                                {clientErrs.toLocaleString()}
                              </TableCell>
                              <TableCell sx={{ fontFamily: 'Inter' }} align="right">
                                {serverErrs.toLocaleString()}
                              </TableCell>
                              <TableCell sx={{ fontFamily: 'Inter' }} align="right">
                                {slowReqs.toLocaleString()}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            )}
          </Box>
        )}
      </Box>

      {/* ══ RIGHT 20% — Metrics Panel ═══════════════════════════ */}
      <Paper
        elevation={0}
        sx={{
          flex: '0 0 15%',
          display: 'flex',
          flexDirection: 'column',
          borderLeft: '1px solid',
          borderColor: 'divider',
          bgcolor: '#ffffff',
          overflow: 'hidden',
        }}
      >
        {/* Panel header */}
        <Box
          sx={{
            px: 2.5,
            py: 2.5,
            borderBottom: '1px solid',
            borderColor: 'divider',
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 0.5 }}>
            <BarChartRoundedIcon sx={{ color: '#fff', fontSize: 22 }} />
            <Typography variant="subtitle1" fontWeight={800} sx={{ color: '#fff', fontFamily: 'Inter', letterSpacing: '-0.01em' }}>
              Metrics
            </Typography>
          </Box>
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.75)', fontFamily: 'Inter' }}>
            Click a metric to view its chart
          </Typography>
        </Box>

        {/* Scrollable list */}
        <Box sx={{ flex: 1, overflowY: 'auto', py: 1 }}>
          <List dense disablePadding>
            {METRICS.map((metric, idx) => {
              const IconComp = ICON_MAP[metric.icon] || PieChartIcon;
              const isSelected = metric.id === selectedId;
              const color = METRIC_ACCENT[metric.id] || '#6366f1';

              return (
                <React.Fragment key={metric.id}>
                  <Tooltip title={metric.label} placement="left" arrow>
                    <ListItemButton
                      selected={isSelected}
                      onClick={() => handleMetricSelect(metric.id)}
                      sx={{
                        mx: 1,
                        my: 0.3,
                        borderRadius: 2,
                        transition: 'all 0.2s ease',
                        py: 2.2,
                        ...(isSelected
                          ? {
                            bgcolor: `${color}15 !important`,
                            borderLeft: `3px solid ${color}`,
                            pl: '10px',
                          }
                          : {
                            borderLeft: '3px solid transparent',
                            pl: '10px',
                            '&:hover': {
                              bgcolor: `${color}0a`,
                              borderLeft: `3px solid ${color}55`,
                            },
                          }),
                      }}
                    >
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Avatar
                          sx={{
                            width: 28,
                            height: 28,
                            bgcolor: isSelected ? `${color}25` : '#f1f5f9',
                            color: isSelected ? color : '#64748b',
                            transition: 'all 0.2s',
                          }}
                        >
                          <IconComp sx={{ fontSize: 15 }} />
                        </Avatar>
                      </ListItemIcon>
                      <ListItemText
                        primary={metric.label}
                        primaryTypographyProps={{
                          fontSize: 12.5,
                          fontWeight: isSelected ? 700 : 500,
                          fontFamily: 'Inter, sans-serif',
                          color: isSelected ? color : '#475569',
                          lineHeight: 1.35,
                        }}
                      />
                      {isSelected && (
                        <Fade in>
                          <Box
                            sx={{
                              width: 6,
                              height: 6,
                              borderRadius: '50%',
                              bgcolor: color,
                              flexShrink: 0,
                              boxShadow: `0 0 6px ${color}`,
                            }}
                          />
                        </Fade>
                      )}
                    </ListItemButton>
                  </Tooltip>
                  {idx < METRICS.length - 1 && (
                    <Divider variant="middle" sx={{ my: 0.2, opacity: 0.4 }} />
                  )}
                </React.Fragment>
              );
            })}
          </List>
        </Box>

        {/* Footer */}
        <Box
          sx={{
            px: 2.5,
            py: 1.5,
            borderTop: '1px solid',
            borderColor: 'divider',
            bgcolor: '#f8fafc',
          }}
        >
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'Inter' }}>
            {METRICS.length} metrics available
          </Typography>
        </Box>
      </Paper>

      {/* ── Endpoint Ranking Modal ── */}
      <Dialog
        open={rankingModal.open}
        onClose={() => setRankingModal(prev => ({ ...prev, open: false }))}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontFamily: 'Inter', fontWeight: 700, display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Typography variant="h6" fontWeight={700}>{rankingModal.title}</Typography>
          <IconButton onClick={() => setRankingModal(prev => ({ ...prev, open: false }))} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers sx={{ p: 0, '&.MuiDialogContent-dividers': { borderBottom: 'none' } }}>
          {rankingModal.loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', p: 5 }}>
              <CircularProgress size={32} />
            </Box>
          ) : rankingModal.data.length === 0 ? (
            <Box sx={{ p: 4, textAlign: 'center', color: 'text.secondary' }}>
              <Typography fontStyle="italic">Không có chi tiết API nào được ghi nhận.</Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc' }}>Endpoint</TableCell>
                    <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc' }} align="right">Tổng Requests</TableCell>
                    <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc', color: '#818cf8' }} align="right">Chậm</TableCell>
                    <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc', color: '#f59e0b' }} align="right">Lỗi (Client)</TableCell>
                    <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc', color: '#ef4444' }} align="right">Lỗi (Server)</TableCell>
                    <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc' }} align="right">TB (ms)</TableCell>
                    <TableCell sx={{ fontWeight: 600, bgcolor: '#f8fafc' }} align="right">Max (ms)</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rankingModal.data.map((row, i) => (
                    <TableRow key={i} hover>
                      <TableCell sx={{ fontFamily: 'monospace', fontSize: '0.8rem', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={row.endpoint || row.Endpoint}>
                        {row.endpoint || row.Endpoint}
                      </TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'Inter' }}>{(row.totalRequests ?? row.TotalRequests).toLocaleString()}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'Inter' }}>{(row.slowRequests ?? row.SlowRequests).toLocaleString()}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'Inter' }}>{(row.clientErrorRequests ?? row.ClientErrorRequests).toLocaleString()}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'Inter' }}>{(row.serverErrorRequests ?? row.ServerErrorRequests).toLocaleString()}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'Inter' }}>{Math.round(row.avgDurationMs ?? row.AvgDurationMs)}</TableCell>
                      <TableCell align="right" sx={{ fontFamily: 'Inter' }}>{(row.maxDurationMs ?? row.MaxDurationMs).toLocaleString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default AnalyticsPage;
