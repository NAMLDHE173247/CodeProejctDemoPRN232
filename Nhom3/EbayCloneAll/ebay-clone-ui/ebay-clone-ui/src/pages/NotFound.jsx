import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ShieldAlert } from 'lucide-react';

const NotFound = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
            <div className="text-center max-w-md w-full">
                {/* Visual element */}
                <div className="relative mb-8 flex justify-center">
                    <div className="absolute inset-0 bg-blue-100 rounded-full blur-3xl opacity-50 scale-150"></div>
                    <div className="relative bg-white p-6 rounded-2xl shadow-xl border border-gray-100">
                        <ShieldAlert size={80} className="text-blue-600 mb-2" />
                        <h1 className="text-8xl font-black text-gray-900 tracking-tighter">404</h1>
                    </div>
                </div>

                <h2 className="text-3xl font-bold text-gray-900 mb-4">
                    Trang không tồn tại
                </h2>
                <p className="text-gray-600 mb-10 leading-relaxed">
                    Có vẻ như đường dẫn này không còn hoạt động hoặc bạn không có quyền truy cập.
                    Vui lòng kiểm tra lại địa chỉ hoặc quay về trang chủ.
                </p>

                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-8 rounded-xl transition-all duration-200 transform hover:scale-105 active:scale-95 shadow-lg shadow-blue-200"
                    >
                        <Home size={20} />
                        Về trang chủ
                    </button>
                    <button
                        onClick={() => navigate(-1)}
                        className="flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-3 px-8 rounded-xl transition-all duration-200 active:scale-95"
                    >
                        Quay lại
                    </button>
                </div>
            </div>

            {/* Subtle background decoration */}
            <div className="fixed bottom-10 left-10 text-gray-100 -z-10 select-none">
                <p className="text-9xl font-bold">MISSING</p>
            </div>
        </div>
    );
};

export default NotFound;
