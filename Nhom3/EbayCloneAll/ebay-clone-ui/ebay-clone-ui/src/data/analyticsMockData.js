// ── Mock data for all analytics metrics ──────────────────────────
// Each entry has: { labels[], datasets[], chartType }

import dayjs from 'dayjs';

const LAST_30_DAYS = Array.from({ length: 30 }, (_, i) =>
  dayjs().subtract(29 - i, 'day').format('MM/DD')
);

const LAST_12_MONTHS = [
  'Apr 25', 'May 25', 'Jun 25', 'Jul 25', 'Aug 25', 'Sep 25',
  'Oct 25', 'Nov 25', 'Dec 25', 'Jan 26', 'Feb 26', 'Mar 26',
];

const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const randArr = (len, min, max) => Array.from({ length: len }, () => rand(min, max));

// Seeded arrays so re-renders don't flash
const REVENUE_DATA = [
  4200, 5800, 3900, 7100, 6200, 8400, 5600, 9200, 7800, 6500, 10200, 8900,
  7400, 11200, 9600, 8300, 12500, 10800, 9100, 13700, 11400, 10200, 14900, 12600,
  11300, 16100, 13800, 12200, 17400, 15000,
];

export const METRICS = [
  // 1. Revenue by day
  {
    id: 'revenue',
    label: 'Revenue by Day',
    icon: 'AttachMoney',
    chartType: 'line',
    data: {
      labels: LAST_30_DAYS,
      datasets: [
        {
          id: 'revenue',
          label: 'Revenue ($)',
          data: REVENUE_DATA,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99,102,241,0.12)',
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
        },
        {
          id: 'gmv',
          label: 'GMV (Gross Merchandise Value)',
          data: REVENUE_DATA.map(v => Math.floor(v * 1.2)), // Mock GMV as 1.2x Revenue
          borderColor: '#22c55e',
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
        },
        {
          id: 'refund',
          label: 'Refund ($)',
          data: REVENUE_DATA.map(v => Math.floor(v * 0.05)), // Mock Refund as 5% of Revenue
          borderColor: '#ef4444',
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
        },
        {
          id: 'cancel',
          label: 'Cancel ($)',
          data: REVENUE_DATA.map(v => Math.floor(v * 0.08)), // Mock Cancel as 8% of Revenue
          borderColor: '#94a3b8',
          backgroundColor: 'transparent',
          fill: false,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
        },
      ],
    },
  },


  // 3. User actions
  {
    id: 'userActions',
    label: 'User Actions',
    icon: 'TouchApp',
    chartType: 'bar',
    data: {
      labels: LAST_30_DAYS,
      datasets: [
        { id: 'login', label: 'Login', data: randArr(30, 100, 300), backgroundColor: '#38bdf8' },
        { id: 'register', label: 'Register', data: randArr(30, 20, 80), backgroundColor: '#818cf8' },
        { id: 'viewProduct', label: 'View Product', data: randArr(30, 300, 800), backgroundColor: '#34d399' },
        { id: 'addToCart', label: 'Add to Cart', data: randArr(30, 80, 200), backgroundColor: '#fb923c' },
        { id: 'purchase', label: 'Purchase', data: randArr(30, 30, 100), backgroundColor: '#a3e635' },
        { id: 'cancelOrder', label: 'Cancel Order', data: randArr(30, 5, 25), backgroundColor: '#f87171' },
      ],
    },
    options: { scales: { x: { stacked: false }, y: { stacked: false } } },
  },

  // 4. User distribution (pie)
  {
    id: 'userDist',
    label: 'User Distribution',
    icon: 'PieChart',
    chartType: 'pie',
    data: {
      labels: ['Buyers', 'Sellers', 'Admins'],
      datasets: [
        {
          label: 'Users',
          data: [12400, 3200, 150],
          backgroundColor: ['#6366f1', '#22c55e', '#f59e0b'],
          borderWidth: 2,
          borderColor: '#ffffff',
        },
      ],
      subDistributions: {
        'Buyers': {
          labels: ['Active', 'Restricted', 'Suspended', 'Banned', 'PendingApproval', 'Approved', 'Rejected'],
          data: [8000, 1200, 300, 100, 1500, 1000, 300],
          backgroundColor: ['#10b981', '#facc15', '#f97316', '#ef4444', '#818cf8', '#34d399', '#f43f5e'],
        },
        'Sellers': {
          labels: ['Active', 'Restricted', 'Suspended', 'Banned', 'PendingApproval', 'Approved', 'Rejected', 'NeedMoreInfo'],
          data: [2000, 400, 100, 50, 300, 200, 100, 50],
          backgroundColor: ['#10b981', '#facc15', '#f97316', '#ef4444', '#818cf8', '#34d399', '#f43f5e', '#94a3b8'],
        }
      }
    },
  },


  // 6. Reports per day by type
  {
    id: 'reports',
    label: 'Reports by Type',
    icon: 'Flag',
    chartType: 'bar',
    data: {
      labels: LAST_30_DAYS,
      datasets: [
        { id: 'InappropriateContent', label: 'Inappropriate Content', data: randArr(30, 1, 10), backgroundColor: '#ef4444' },
        { id: 'ProhibitedItem', label: 'Prohibited Item', data: randArr(30, 2, 8), backgroundColor: '#f97316' },
        { id: 'IntellectualProperty', label: 'IP Violation', data: randArr(30, 1, 5), backgroundColor: '#a855f7' },
        { id: 'FraudOrScam', label: 'Fraud or Scam', data: randArr(30, 5, 20), backgroundColor: '#06b6d4' },
        { id: 'FakeProduct', label: 'Fake Product', data: randArr(30, 3, 15), backgroundColor: '#3b82f6' },
        { id: 'MisleadingInfo', label: 'Misleading Info', data: randArr(30, 2, 12), backgroundColor: '#64748b' },
        { id: 'WrongCategory', label: 'Wrong Category', data: randArr(30, 4, 18), backgroundColor: '#eab308' },
        { id: 'DuplicateListing', label: 'Duplicate Listing', data: randArr(30, 10, 30), backgroundColor: '#10b981' },
        { id: 'PriceManipulation', label: 'Price Manipulation', data: randArr(30, 1, 6), backgroundColor: '#f43f5e' },
        { id: 'SellerViolation', label: 'Seller Violation', data: randArr(30, 2, 8), backgroundColor: '#14b8a6' },
        { id: 'Other', label: 'Other', data: randArr(30, 1, 5), backgroundColor: '#94a3b8' },
      ],
    },
    options: { scales: { x: { stacked: true }, y: { stacked: true } } },
  },

  // 8. Detailed order status rates
  {
    id: 'orderRate',
    label: 'Order Rate',
    icon: 'AssignmentReturn',
    chartType: 'line',
    data: {
      labels: LAST_12_MONTHS,
      datasets: [
        { id: 'PendingPayment', label: 'Pending Payment', data: randArr(12, 10, 30), borderColor: '#94a3b8', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'AwaitingConfirm', label: 'Awaiting Confirm', data: randArr(12, 15, 40), borderColor: '#fb923c', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'GoodPreparation', label: 'Good Preparation', data: randArr(12, 20, 50), borderColor: '#facc15', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'Shipped', label: 'Shipped', data: randArr(12, 30, 70), borderColor: '#38bdf8', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'Deliveried', label: 'Deliveried', data: randArr(12, 40, 80), borderColor: '#818cf8', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'Completed', label: 'Completed', data: randArr(12, 80, 98), borderColor: '#22c55e', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'Refunded', label: 'Refunded', data: randArr(12, 1, 5), borderColor: '#ef4444', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'CanceledByBuyer', label: 'Canceled By Buyer', data: randArr(12, 2, 8), borderColor: '#f87171', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'CanceledBySeller', label: 'Canceled By Seller', data: randArr(12, 1, 4), borderColor: '#fda4af', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'CanceledByAdmin', label: 'Canceled By Admin', data: randArr(12, 0, 2), borderColor: '#4b5563', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'ReturnRequested', label: 'Return Requested', data: randArr(12, 1, 6), borderColor: '#fbbf24', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'ReturnRejected', label: 'Return Rejected', data: randArr(12, 0, 3), borderColor: '#ea580c', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'Returning', label: 'Returning', data: randArr(12, 1, 4), borderColor: '#6366f1', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'Returned', label: 'Returned', data: randArr(12, 1, 4), borderColor: '#4f46e5', backgroundColor: 'transparent', fill: false, tension: 0.4 },
        { id: 'Disputed', label: 'Disputed', data: randArr(12, 0, 5), borderColor: '#ef4444', backgroundColor: 'transparent', fill: false, tension: 0.4 },
      ],
    },
  },

  // 9. API Request & Response
  {
    id: 'requests',
    label: 'API Request & Response',
    icon: 'Api',
    chartType: 'bar',
    options: {
      scales: {
        y: {
          type: 'linear',
          display: true,
          position: 'left',
          title: { display: true, text: 'Request Count' }
        },
        y2: {
          type: 'linear',
          display: true,
          position: 'right',
          grid: { drawOnChartArea: false },
          title: { display: true, text: 'Slow Request Count' }
        }
      }
    }
  },

  // 10. User registrations per day
  {
    id: 'registrations',
    label: 'New Registrations',
    icon: 'PersonAdd',
    chartType: 'line',
    data: {
      labels: LAST_30_DAYS,
      datasets: [
        {
          label: 'New Users',
          data: randArr(30, 30, 180),
          borderColor: '#22c55e',
          backgroundColor: 'rgba(34,197,94,0.12)',
          fill: true,
          tension: 0.4,
          pointRadius: 3,
          pointHoverRadius: 6,
        },
      ],
    },
  },

];

export default METRICS;
