import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Tooltip, Legend);

const DEFAULT_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 600, easing: 'easeInOutQuart' },
  plugins: {
    legend: {
      position: 'top',
      labels: {
        font: { family: 'Inter, sans-serif', size: 12 },
        usePointStyle: true,
        padding: 16,
      },
    },
    tooltip: {
      backgroundColor: 'rgba(15,23,42,0.92)',
      titleFont: { family: 'Inter, sans-serif', size: 12 },
      bodyFont: { family: 'Inter, sans-serif', size: 12 },
      padding: 12,
      cornerRadius: 8,
      mode: 'index',
      intersect: false,
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { font: { family: 'Inter, sans-serif', size: 11 }, color: '#64748b' },
    },
    y: {
      grid: { color: 'rgba(148,163,184,0.12)' },
      ticks: { font: { family: 'Inter, sans-serif', size: 11 }, color: '#64748b' },
      beginAtZero: true,
    },
  },
};

const BarChartWidget = ({ data, options = {} }) => {
  const merged = {
    ...DEFAULT_OPTIONS,
    ...options,
    plugins: { ...DEFAULT_OPTIONS.plugins, ...(options.plugins || {}) },
    scales: {
      ...DEFAULT_OPTIONS.scales,
      ...(options.scales || {}),
    },
  };

  return <Bar data={data} options={merged} />;
};

export default BarChartWidget;
