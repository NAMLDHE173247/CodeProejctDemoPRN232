export const mockProducts = [
  {
    id: 'P001',
    productName: 'iPhone 15 Pro Max',
    category: 'Điện thoại',
    brand: 'Apple',
    description: 'iPhone 15 Pro Max chính hãng VN/A',
    createdAt: new Date().toISOString(),
    images: [
      'https://via.placeholder.com/400x400?text=iPhone+1',
      'https://via.placeholder.com/400x400?text=iPhone+2'
    ],
    variants: [
      { name: '256GB - Titan', price: 32000000, stock: 10, sku: 'IP15PM-256' },
      { name: '512GB - Titan', price: 35000000, stock: 5, sku: 'IP15PM-512' }
    ]
  },

  {
    id: 'P002',
    productName: 'Samsung Galaxy S24 Ultra',
    category: 'Điện thoại',
    brand: 'Samsung',
    description: 'Galaxy S24 Ultra Snapdragon chính hãng',
    createdAt: new Date().toISOString(),
    images: [
      'https://via.placeholder.com/400x400?text=S24+1',
      'https://via.placeholder.com/400x400?text=S24+2'
    ],
    variants: [
      { name: '256GB - Đen', price: 29000000, stock: 12, sku: 'S24U-256' },
      { name: '512GB - Xám', price: 33000000, stock: 6, sku: 'S24U-512' }
    ]
  },

  {
    id: 'P003',
    productName: 'MacBook Pro M3',
    category: 'Laptop',
    brand: 'Apple',
    description: 'MacBook Pro M3 14 inch',
    createdAt: new Date().toISOString(),
    images: [
      'https://via.placeholder.com/400x400?text=MBP+1',
      'https://via.placeholder.com/400x400?text=MBP+2'
    ],
    variants: [
      { name: '16GB / 512GB', price: 48000000, stock: 8, sku: 'MBPM3-16' }
    ]
  },

  {
    id: 'P004',
    productName: 'Sony WH-1000XM5',
    category: 'Tai nghe',
    brand: 'Sony',
    description: 'Tai nghe chống ồn cao cấp Sony',
    createdAt: new Date().toISOString(),
    images: [
      'https://via.placeholder.com/400x400?text=SonyXM5+1'
    ],
    variants: [
      { name: 'Đen', price: 8500000, stock: 15, sku: 'XM5-BLACK' }
    ]
  },

  {
    id: 'P005',
    productName: 'iPad Pro M2 12.9',
    category: 'Tablet',
    brand: 'Apple',
    description: 'iPad Pro M2 màn hình Liquid Retina XDR',
    createdAt: new Date().toISOString(),
    images: [
      'https://via.placeholder.com/400x400?text=iPad+1',
      'https://via.placeholder.com/400x400?text=iPad+2'
    ],
    variants: [
      { name: '128GB WiFi', price: 26000000, stock: 9, sku: 'IPADP-128' }
    ]
  },

  {
    id: 'P006',
    productName: 'Logitech MX Master 3S',
    category: 'Phụ kiện',
    brand: 'Logitech',
    description: 'Chuột không dây cao cấp cho dân văn phòng',
    createdAt: new Date().toISOString(),
    images: [
      'https://via.placeholder.com/400x400?text=MX3S'
    ],
    variants: [
      { name: 'Graphite', price: 2400000, stock: 20, sku: 'MX3S-GRAY' }
    ]
  }
];
