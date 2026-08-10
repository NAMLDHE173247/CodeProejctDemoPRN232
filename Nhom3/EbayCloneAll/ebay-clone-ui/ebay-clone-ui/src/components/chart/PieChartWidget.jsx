import React from 'react';
import { Pie } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const DEFAULT_OPTIONS = {
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 700, easing: 'easeInOutQuart' },
  plugins: {
    legend: {
      position: 'right',
      labels: {
        font: { family: 'Inter, sans-serif', size: 12 },
        usePointStyle: true,
        padding: 16,
        generateLabels: (chart) => {
          const { data } = chart;
          if (data.labels.length && data.datasets.length) {
            const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
            return data.labels.map((label, i) => {
              const value = data.datasets[0].data[i];
              if (isNaN(value)) return null;
              const pct = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
              return {
                text: `${label}: ${pct}%`,
                fillStyle: data.datasets[0].backgroundColor[i],
                strokeStyle: data.datasets[0].borderColor?.[i] || '#fff',
                lineWidth: 0,
                hidden: chart.getDatasetMeta(0).data[i].hidden,
                index: i,
              };
            }).filter(Boolean);
          }
          return [];
        },
      },
    },
    tooltip: {
      backgroundColor: 'rgba(15,23,42,0.92)',
      titleFont: { family: 'Inter, sans-serif', size: 12 },
      bodyFont: { family: 'Inter, sans-serif', size: 12 },
      padding: 12,
      cornerRadius: 8,
      callbacks: {
        label: (ctx) => {
          const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
          const pct = total > 0 ? ((ctx.parsed / total) * 100).toFixed(1) : 0;
          return ` ${ctx.label}: ${ctx.formattedValue} (${pct}%)`;
        },
      },
    },
  },
};

const PieChartWidget = ({ data, options = {}, onClick }) => {
  const merged = {
    ...DEFAULT_OPTIONS,
    ...options,
    plugins: { ...DEFAULT_OPTIONS.plugins, ...(options.plugins || {}) },
    onClick: (evt, elements) => {
      if (elements && elements.length > 0 && onClick) {
        const index = elements[0].index;
        const label = data.labels[index];
        onClick(label, index);
      }
    },
  };

  return <Pie data={data} options={merged} />;
};

export default PieChartWidget;
