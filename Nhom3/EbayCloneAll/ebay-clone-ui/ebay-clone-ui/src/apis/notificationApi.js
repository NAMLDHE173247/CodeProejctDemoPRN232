import * as signalR from "@microsoft/signalr";
import requestApi from "./apis";
import { HUB_NOTIFICATION } from "../constants/apiEndpoints";

class NotificationService {
    constructor() {
        this.connection = null;
        this.callbacks = [];
    }

    /**
     * Lấy danh sách thông báo đã lưu từ database
     */
    async getNotifications() {
        try {
            const response = await requestApi("notifications", "GET");
            return response.data?.data ?? [];
        } catch (error) {
            console.warn("[NotificationService] Cannot fetch notifications:", error?.response?.status);
            return [];
        }
    }

    /**
     * Đánh dấu 1 thông báo là đã đọc
     */
    async markAsRead(id) {
        try {
            await requestApi(`notifications/${id}/read`, "POST");
        } catch (error) {
            console.error("[NotificationService] Cannot mark notification as read:", error);
        }
    }

    /**
     * Kết nối SignalR Hub — gọi sau khi đã có accessToken trong localStorage
     */
    startConnection() {
        // Không kết nối lại nếu đã kết nối
        if (this.connection && this.connection.state !== signalR.HubConnectionState.Disconnected) {
            return;
        }

        const token = localStorage.getItem("accessToken");
        if (!token) {
            console.warn("[NotificationService] No token, skipping SignalR.");
            return;
        }

        // Dùng relative URL — vite proxy sẽ chuyển tới backend
        this.connection = new signalR.HubConnectionBuilder()
            .withUrl(HUB_NOTIFICATION, {
                accessTokenFactory: () => localStorage.getItem("accessToken")
            })
            .withAutomaticReconnect()
            .configureLogging(signalR.LogLevel.Warning)
            .build();

        this.connection.on("ReceiveNotification", (notification) => {
            console.log("[SignalR] Received:", notification);
            this.callbacks.forEach(cb => cb(notification));
        });

        this.connection.start()
            .then(() => console.log("[SignalR] Connected to NotificationHub"))
            .catch(err => console.error("[SignalR] Connection failed:", err));
    }

    /**
     * Đăng ký callback khi có notification mới qua SignalR
     */
    onReceiveNotification(callback) {
        // Tránh đăng ký trùng lặp — singleton service, component có thể re-render
        if (!this.callbacks.includes(callback)) {
            this.callbacks.push(callback);
        }
    }

    /**
     * Huỷ đăng ký callback (gọi trong cleanup useEffect)
     */
    offReceiveNotification(callback) {
        this.callbacks = this.callbacks.filter(cb => cb !== callback);
    }

    /**
     * Đóng kết nối — gọi khi logout
     */
    stopConnection() {
        if (this.connection) {
            this.connection.stop();
            this.connection = null;
        }
        this.callbacks = [];
    }
}

const notificationService = new NotificationService();
export default notificationService;
