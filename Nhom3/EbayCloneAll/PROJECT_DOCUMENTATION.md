# EbayClone Project Documentation
**System Setup & Feature Description Guide**

---

## 1. System Overview
EbayClone is a feature-rich e-commerce platform that implements modern cloud-native and micro-architecture practices. The application provides a seamless experience for buyers and sellers with real-time updates and secure data management.

### Architecture Highlights:
- **Scalability**: Designed for deployment on a multi-node Kubernetes cluster.
- **Real-time Engine**: Leverages SignalR with Redis Backplane for distributed real-time communication.
- **Reliable Messaging**: Uses RabbitMQ for asynchronous background tasks like email processing.
- **AI-Driven Experience**: Integrated with ML.NET for personalized user recommendations.

---

## 2. Prerequisites & Environment Setup

### Infrastructure Requirements:
- **VMs Management**: Vagrant and VirtualBox must be installed on the host.
- **Cluster Topology**:
    - **1 Master Node**: Orchestrates the Kubernetes cluster.
    - **2 Worker Nodes**: Run the application pods.
    - **1 LoadBalancer Node**: Nginx-based, handles traffic distribution to the worker nodes.
- **Host Services**:
    - **Redis**: Port 6379, accessible by the K8s cluster.
    - **RabbitMQ**: Port 5672, accessible by the K8s cluster.
    - **SQL Server**: Port 1433, accessible by the K8s cluster.

### Software Prerequisites:
- **Docker**: For building container images.
- **.NET 8 SDK**: To compile the backend.
- **Node.js & npm**: To manage the frontend.

---

## 3. Deployment Configuration

### Step 1: Backend Image Building
Run the following commands in the `EbayClone` directory:
```bash
# Build API Image
docker build -t ebayclone-api:v1 -f EbayClone/Dockerfile .

# Build Background Worker Image (Email Service)
docker build -t ebayclone-worker:v1 -f SendEmailWorker/Dockerfile .
```

### Step 2: Configure Application Settings
Modify `EbayClone/EbayClone/appsettings.json` to ensure connectivity from the VM nodes to the host services:
- **Connection Strings**: Use IP `192.168.56.1` (or your Vagrant host-only IP).
- **Redis**: `192.168.56.1:6379`.
- **RabbitMQ**: `192.168.56.1:5672`.

### Step 3: K8s Deployment
1. Provision the VMs using `vagrant up`.
2. Apply K8s manifests using `kubectl apply -f [manifest_dir]`.
3. Configure the Nginx VM to proxy requests to the master or worker nodes' nodeports.

### Step 4: Frontend Execution
```bash
cd ebay-clone-ui/ebay-clone-ui
npm install
# Ensure .env or vite.config.js points to the LB or API URL
npm run dev
```

---

## 4. Feature Descriptions

### 🛡️ User and Security System
- **JWT Authentication**: Secure login and session management.
- **Two-Factor Authentication**: Enhanced security for user accounts.
- **Account Approval Workflow**: Background workers automatically handle account verification.

### 🔨 Auction and Bidding
- **Real-time Updates**: Bids are published instantly to all viewers using SignalR.
- **Deadline Monitoring**: Background services track auction expiration and notify winners.

### 📦 Product & Inventory
- **Category System**: Hierarchical organization of products.
- **Variants**: Support for product variations (size, color).
- **Moderation**: Automated and manual product review system.

### 📧 Messaging & Notifications
- **Email Worker**: Asynchronous email delivery using RabbitMQ priority queues.
- **SignalR Hubs**: Dedicated hubs for Notifications, Disputes, and Reports.

### 🤖 Smart Features
- **ML.NET Recommendations**: Recommends products based on user viewing history and purchase behavior.
- **Elasticsearch Search**: High-performance full-text search across the product database.

### 📈 Analytics & Monitoring
- **Tracking Service**: Logs user interactions into Redis Streams for high throughput.
- **Audit Logs**: Securely records sensitive events to ensure system integrity.

---

## 5. Troubleshooting
- **Connection Issues**: Verify the host services (Redis, RabbitMQ) are allowing connections from the VM network range (typically `192.168.56.0/24`).
- **SignalR Issues**: Ensure Sticky Sessions are configured on the LoadBalancer or use the integrated Redis Backplane to share connectivity state across pods.
- **Database Connectivity**: Ensure SQL Server is configured to allow SQL Authentication and listen on external IPs.

---
*Created on: 2026-03-27*
