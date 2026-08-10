export const MOCK_ACCOUNTS = [
  {
    email: 'admin@system.com',
    password: '123',
    response: {
      message: "Login successful",
      data: {
        accessToken: "jwt_token_admin_super_secret",
        expiresIn: 3600,
        user: { id: 1, fullName: "Nguyễn Quản Trị", role: "SUPER_ADMIN" }
      }
    }
  },
  {
    email: 'user_mgr@system.com',
    password: '123',
    response: {
      message: "Login successful",
      data: {
        accessToken: "jwt_token_user_mgr",
        expiresIn: 3600,
        user: { id: 2, fullName: "Trần Quản Lý User", role: "USER_MANAGER" }
      }
    }
  },
  {
    email: 'product@system.com',
    password: '123',
    response: {
      message: "Login successful",
      data: {
        accessToken: "jwt_token_product",
        expiresIn: 3600,
        user: { id: 3, fullName: "Lê Sản Phẩm", role: "PRODUCT_MANAGER" }
      }
    }
  },
  {
    email: 'order@system.com',
    password: '123',
    response: {
      message: "Login successful",
      data: {
        accessToken: "jwt_token_order",
        expiresIn: 3600,
        user: { id: 4, fullName: "Phạm Đơn Hàng", role: "ORDER_MANAGER" }
      }
    }
  },
  {
    email: 'cskh@system.com',
    password: '123',
    response: {
      message: "Login successful",
      data: {
        accessToken: "jwt_token_cskh",
        expiresIn: 3600,
        user: { id: 5, fullName: "Vũ CSKH", role: "CUSTOMER_SUPPORT" }
      }
    }
  },
  {
    email: 'finance@system.com',
    password: '123',
    response: {
      message: "Login successful",
      data: {
        accessToken: "jwt_token_finance",
        expiresIn: 3600,
        user: { id: 6, fullName: "Đặng Kế Toán", role: "FINANCE" }
      }
    }
  },
  {
    email: 'marketing@system.com',
    password: '123',
    response: {
      message: "Login successful",
      data: {
        accessToken: "jwt_token_mkt",
        expiresIn: 3600,
        user: { id: 7, fullName: "Ngô Marketing", role: "MARKETING" }
      }
    }
  }
];

export const MOCK_OTP = {
  'admin@system.com': '123456',
  'user.manager@system.com': '654321'
};