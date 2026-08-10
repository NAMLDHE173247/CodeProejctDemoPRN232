// src/data/order.js

export const products = [
  {
    id: 1,
    name: 'Áo thun nam',
    price: 125000,
    quantity: 2,
    image: 'https://via.placeholder.com/80',
  },
];

export const addresses = [
  {
    id: 1,
    name: 'Nguyễn Văn A',
    phone: '0901234567',
    address: '123 Lê Lợi, Quận 1, TP.HCM',
    isDefault: true,
  },
  {
    id: 2,
    name: 'Trần Thị B',
    phone: '0912345678',
    address: '456 Hai Bà Trưng, Quận 3, TP.HCM',
    isDefault: false,
  },
];

export const shippingMethods = [
  {
    id: 1,
    name: 'Giao hàng tiêu chuẩn',
    fee: 30000,
  },
  {
    id: 2,
    name: 'Giao hàng nhanh',
    fee: 50000,
  },
];

export const vouchers = [
  {
    id: 1,
    code: 'SALE50K',
    discount: 50000,
  },
];
