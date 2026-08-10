import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import PropTypes from 'prop-types';
import NotFound from '../pages/NotFound';

const ProtectedRoute = ({ allowedRoles }) => {
  const token = localStorage.getItem('accessToken');
  const userStr = localStorage.getItem('user');

  // Kiểm tra cơ bản trước khi xử lý logic phức tạp
  if (!token || !userStr) {
    return <Navigate to="/login" replace />;
  }

  let isAllowed = true;
  let user = null;

  try {
    user = JSON.parse(userStr);

    if (allowedRoles && allowedRoles.length > 0) {
      // Kiểm tra quyền truy cập
      isAllowed = allowedRoles.some(role =>
        role.toLowerCase() === user.role?.toLowerCase()
      );
    }
  } catch (error) {
    console.error("ProtectedRoute Error:", error);
    // Nếu parse lỗi, coi như không hợp lệ
    return <Navigate to="/login" replace />;
  }

  // 2. Chuyển các lệnh return JSX ra khỏi khối try/catch
  if (!isAllowed) {
    console.warn(`[Access Denied] User Role: ${user?.role} is not in allowed list:`, allowedRoles);
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

// 3. Khai báo PropTypes để fix lỗi "missing in props validation"
ProtectedRoute.propTypes = {
  allowedRoles: PropTypes.arrayOf(PropTypes.string).isRequired
};

export default ProtectedRoute;