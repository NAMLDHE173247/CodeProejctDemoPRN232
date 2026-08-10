import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ROUTES } from './constants/routes';
// Pages
import AdminLogin from './pages/AdminLogin';
import RegisterPage from './pages/RegisterPage';
import TwoFactorSetup from './pages/TwoFactorSetup';
import Unauthorized from './pages/Unauthorized';
import ProtectedRoute from './components/ProtectedRoute';
import ForgotPassword from './pages/ForgotPassword';
import VerifyOTP from './pages/VerifyOTP';
import ResetPasswordPage from './pages/ResetPasswordPage';
import MainLayout from './components/MainLayout';
import UserManagement from './pages/usermng';
import UserLayout from './components/UserLayout';
import ProductUpload from './pages/ProductUpload';
import ProductDisplayPage from './pages/ProductDisplayPage';
import HomePage from './pages/HomePage';
import ProductDetail from './pages/ProductDetail';
import FeedbackListPage from './pages/FeedbackListPage';
import CreateFeedbackPage from './pages/CreateFeedbackPage';
import FeedbackDashboardPage from './pages/FeedbackDashboardPage';
import Report from './pages/Report';
// import  UserManagement  from './pages/usermng'
import SellerOrderConfirmation from './pages/SellerOrderConfirmation';
import DisputedOrdersPage from './pages/DisputedOrdersPage';
import OrderPage from './pages/OrderPage';
import CartPage from './pages/CartPage';
import DisputeAdminPage from './pages/DisputeAdminPage';
import EmailManagement from './pages/admin/EmailManagement';
import SellerMyDisputesPage from './pages/SellerMyDisputesPage';
import SellerCreateDisputePage from './pages/SellerCreateDisputePage';
import DisbursementList from './pages/admin/DisbursementList';
import NotFound from './pages/NotFound';
import SellerManagement from './pages/SellerManagement';
import SubmitAppeal from './pages/SubmitAppeal';
import SellerMessages from './pages/SellerMessages';
import AccountApprovalManagement from './pages/AccountApprovalManagement';
import OrderAdminPage from './pages/OrderAdminPage';
import AdminProductManage from './pages/admin/AdminProductManage';

import AdminAuctionsPage from "./pages/auction/AdminAuctionsPage";
import AdminAuctionDetailPage from "./pages/auction/AdminAuctionDetailPage"; // Bỏ { } ở đây
// Order & Dispute Pages (Sửa lỗi trùng lặp và đường dẫn)

import { OrderDetail } from './components/product/OrderDetail'; // Page bọc OrderDetail component
import { OrderList } from './components/product/OrderList';
import { DisputeForm as DisputePage } from './pages/Disputeform';
import { UpdateProductForm } from './components/product/UpdateProductForm';
import { AddVariantForm } from './components/product/AddAfterEditVariantForm';



// Component Layout tạm cho các role quản lý
const DashboardLayout = ({ title, roleRequired, bgColor }) => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  return (
    <div className="min-h-screen flex">
      {/* Sidebar */}
      <div className={`w-64 p-6 text-white ${bgColor}`}>
        <h2 className="text-xl font-bold mb-8">System</h2>
        <div className="mb-8">
          <p className="text-sm opacity-80">Xin chào:</p>
          <p className="font-bold">{user.fullName || 'Người dùng'}</p>
          <span className="text-xs bg-black/20 px-2 py-1 rounded mt-1 inline-block">{user.role || 'Guest'}</span>
        </div>
        <button
          onClick={() => { localStorage.clear(); window.location.href = '/login'; }}
          className="w-full text-left py-2 px-4 hover:bg-white/10 rounded transition"
        >
          Đăng xuất
        </button>
      </div>
      {/* Content */}
      <div className="flex-1 p-10 bg-gray-50">
        <h1 className="text-3xl font-bold text-gray-800 mb-4">{title}</h1>
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <p className="text-gray-600">Đây là khu vực dành riêng cho: <strong>{roleRequired}</strong></p>
        </div>
      </div>
    </div>
  );
};

import StatisticDashboardPage from './pages/StatisticDashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';


function App() {
  return (
    <Router>
      <Toaster position="top-right" richColors />
      <Routes>
        {/* PUBLIC ROUTES */}
        <Route path={ROUTES.HOME} element={<HomePage />} />
        <Route path={ROUTES.LOGIN} element={<AdminLogin />} />
        <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
        <Route path={ROUTES.SETUP_2FA} element={<TwoFactorSetup />} />
        <Route path={ROUTES.UNAUTHORIZED} element={<Unauthorized />} />
        <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPassword />} />
        <Route path={ROUTES.VERIFY_OTP} element={<VerifyOTP />} />
        <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
        <Route path={ROUTES.MAIN_LAYOUT} element={<MainLayout />} />
        <Route path={ROUTES.PRODUCT_DETAIL} element={<ProductDetail />} />
        <Route path={ROUTES.PRODUCT_EDIT} element={<UpdateProductForm />} />
        <Route path={ROUTES.PRODUCT_ADD_VARIANT} element={<AddVariantForm />} />
        <Route path={ROUTES.PRODUCT_UPLOAD} element={<ProductUpload />} />

        {/* FEEDBACK ROUTES */}
        <Route path={ROUTES.FEEDBACK_LIST} element={<FeedbackListPage />} />
        <Route path={ROUTES.FEEDBACK_CREATE} element={<CreateFeedbackPage />} />
        <Route path={ROUTES.USER_MAIN_LAYOUT} element={<UserLayout />} />


        {/* ORDER SYSTEM ROUTES (Người dùng) */}
        {/* <Route path="/order" element={<OrderSummaryPage />} /> */}
        <Route path={ROUTES.ORDER_DETAIL} element={<OrderDetail />} />
        <Route path={ROUTES.ORDER_LIST} element={<OrderList />} />
        <Route path={ROUTES.DISPUTE_DETAIL} element={<DisputePage />} />

        {/* PROTECTED ROUTES (Cần Login + Đúng Role) */}

        {/* 1. Admin Tổng (tất cả role admin-level đều vào được layout) */}
        <Route element={<ProtectedRoute allowedRoles={['SuperAdmin', 'Admin', 'Support', 'Monitor', 'Compliance']} />}>
          <Route element={<MainLayout />}>

            {/* Nhóm quyền SuperAdmin & Admin */}
            <Route element={<ProtectedRoute allowedRoles={['SuperAdmin', 'Admin']} />}>
              <Route path={ROUTES.ADMIN_DASHBOARD} element={<StatisticDashboardPage />} />
              <Route path={ROUTES.ADMIN_SELLERS} element={<SellerManagement />} />
              <Route path={ROUTES.ADMIN_ACCOUNT_APPROVALS} element={<AccountApprovalManagement />} />
              <Route path={ROUTES.USER_MANAGEMENT} element={<UserManagement />} />
              <Route path={ROUTES.ADMIN_EMAIL_MANAGEMENT} element={<EmailManagement />} />
              <Route path={ROUTES.ADMIN_DISBURSEMENTS} element={<DisbursementList />} />
              <Route path="/admin/order-admin" element={<OrderAdminPage />} />
              <Route path={ROUTES.ADMIN_PRODUCT_MANAGEMENT} element={<AdminProductManage />} />
            </Route>

            {/* Nhóm quyền SuperAdmin & Support */}
            <Route element={<ProtectedRoute allowedRoles={['SuperAdmin', 'Support']} />}>
              <Route path={ROUTES.ADMIN_DISPUTE_MANAGEMENT} element={<DisputeAdminPage />} />
              <Route path={ROUTES.FEEDBACK_DASHBOARD} element={<FeedbackDashboardPage />} />
            </Route>

            {/* Nhóm quyền Monitor */}
            <Route element={<ProtectedRoute allowedRoles={['SuperAdmin', 'Monitor']} />}>
              <Route path={ROUTES.ADMIN_SAFETY} element={<DashboardLayout title="Giám Sát An Toàn (Safety)" roleRequired="Monitor" bgColor="bg-red-600" />} />
            </Route>

            {/* Nhóm quyền Compliance */}
            <Route element={<ProtectedRoute allowedRoles={['SuperAdmin', 'Compliance']} />}>
              <Route path={ROUTES.ADMIN_AUDIT_LOGS} element={<DashboardLayout title="Nhật Ký Hệ Thống (Audit Logs)" roleRequired="Compliance" bgColor="bg-gray-800" />} />
            </Route>

            {/* Placeholder routes chung hoặc chưa gán cụ thể */}
            <Route path={ROUTES.ADMIN_USER_MANAGEMENT} element={<DashboardLayout title="Tổng Quan Hệ Thống" roleRequired="Admin Tổng" bgColor="bg-slate-800" />} />
            <Route path={ROUTES.FEEDBACK_DASHBOARD} element={<FeedbackDashboardPage />} />

            <Route path={ROUTES.ADMIN_AUCTIONS} element={<AdminAuctionsPage />} />
            <Route path={ROUTES.ADMIN_AUCTION_DETAIL} element={<AdminAuctionDetailPage />} />

            <Route path={ROUTES.ADMIN_DISPUTE_MANAGEMENT} element={<DisputeAdminPage />} />
            <Route path={ROUTES.ADMIN_EMAIL_MANAGEMENT} element={<EmailManagement />} />
            <Route path={ROUTES.ADMIN_DISBURSEMENTS} element={<DisbursementList />} />
            <Route path={ROUTES.USER_MANAGE} element={<DashboardLayout title="Quản Lý Người Dùng" roleRequired="User Manager" bgColor="bg-blue-600" />} />
            <Route path={ROUTES.SUPPORT_TICKETS} element={<DashboardLayout title="Hỗ Trợ Khách Hàng" roleRequired="CSKH" bgColor="bg-pink-500" />} />
            <Route path={ROUTES.FINANCE_OVERVIEW} element={<DashboardLayout title="Báo Cáo Tài Chính" roleRequired="Finance" bgColor="bg-emerald-600" />} />
            <Route path={ROUTES.MARKETING_CAMPAIGNS} element={<DashboardLayout title="Chiến Dịch Marketing" roleRequired="Marketing" bgColor="bg-rose-500" />} />

            {/* Report & Analytics inside MainLayout */}
            <Route path={ROUTES.REPORT} element={<Report />} />
            <Route path={ROUTES.ANALYTICS} element={<AnalyticsPage />} />
          </Route>
        </Route>

        {/* 2. Seller/User Routes */}
        <Route element={<ProtectedRoute allowedRoles={['Seller']} />}>
          <Route element={<UserLayout />}>
            <Route path={ROUTES.SELLER_ORDERS} element={<SellerOrderConfirmation />} />
            <Route path={ROUTES.SELLER_DISPUTES} element={<SellerMyDisputesPage />} />
            <Route path={ROUTES.SELLER_DISPUTES + "/create"} element={<Navigate to={ROUTES.SELLER_DISPUTES} replace />} />
            <Route path={ROUTES.SELLER_APPEAL} element={<SubmitAppeal />} />
            <Route path={ROUTES.SELLER_MESSAGES} element={<SellerMessages />} />
            <Route path={ROUTES.PRODUCT_INVENTORY} element={<DashboardLayout title="Kho Hàng & Sản Phẩm" roleRequired="Product Manager" bgColor="bg-purple-600" />} />
            <Route path={ROUTES.PRODUCT_DISPLAY} element={<ProductDisplayPage />} />
          </Route>
        </Route>

        {/* COMMON PAGES */}
        <Route path={ROUTES.ORDER_PAGE} element={<OrderPage />} />
        <Route path={ROUTES.CART} element={<CartPage />} />
        <Route path={ROUTES.ADMIN_DISPUTES} element={<DisputedOrdersPage />} />



        {/* 404 Route */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
