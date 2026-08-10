# EbayClone Project - Full Stack E-commerce Platform

## 📌 Project Overview
EbayClone is a comprehensive e-commerce application designed to replicate core features of Ebay, including real-time auctions, product management, dispute resolution between buyers and sellers, and a machine learning-based recommendation system.

### Key Features:
- **Auction System**: Real-time bidding for products.
- **Product Management**: CRUD operations for various categories and products.
- **Order & Payments**: Integrated checkout and order tracking.
- **Dispute System**: Real-time communication for resolving issues between buyers and sellers.
- **Notifications**: Instant alerts via SignalR for auctions, orders, and system updates.
- **Recommendation Engine**: Personalized product suggestions using ML.NET.
- **Search**: Advanced product search powered by Elasticsearch.
- **Audit Logs**: Comprehensive tracking of system activities for security and transparency.

## 🛠 Tech Stack
- **Backend**: ASP.NET Core 8.0, Entity Framework Core.
- **Frontend**: React.js with Vite.
- **Database**: SQL Server.
- **Messaging & Cache**: RabbitMQ (Message Queue), Redis (Distributed Cache & SignalR Backplane).
- **Real-time**: SignalR.
- **AI/ML**: ML.NET (Recommendation System).
- **Search**: Elasticsearch.
- **Infrastructure**: Docker, Kubernetes (K8s), Nginx (Load Balancer), Vagrant, VirtualBox.

---

## 🚀 Setup & Execution Guide

### 1. Prerequisites
- **VirtualBox & Vagrant**: To manage the virtual environment.
- **Docker**: For building and managing container images.
- **.NET 8 SDK & Node.js**: For local development.
- **Redis & RabbitMQ**: Installed and running on your host machine (mapped to specific ports).

### 2. Infrastructure Setup (K8s Cluster)
The project is designed to run on a Kubernetes cluster composed of 4 Virtual Machines managed by Vagrant:
- **1 K8s Master Node**
- **2 K8s Worker Nodes**
- **1 Nginx LoadBalancer Node**

*Note: Ensure your `Vagrantfile` is configured correctly to provision these 4 VMs.*

### 3. Backend Services Configuration
Verify the `appsettings.json` in `EbayClone/EbayClone/`:
- **Redis Connection**: `"ConnectionString": "192.168.56.1:6379,abortConnect=false"`
- **RabbitMQ Connection**:
  ```json
  "RabbitMQ": {
      "HostName": "192.168.56.1",
      "Port": 5672,
      "UserName": "admin",
      "Password": "123456"
  }
  ```
- **SQL Server Connection**: Ensure the connection string points to your database instance.

### 4. Docker Build & Deployment
Build the Docker images for the backend components:
```bash
# In the EbayClone directory
docker build -t ebayclone-api -f EbayClone/Dockerfile .
docker build -t ebayclone-worker -f SendEmailWorker/Dockerfile .
```
Push the images to your local or private registry to be pulled by the K8s cluster.

### 5. Running the Application
- **K8s Deploy**: Apply the deployment manifests (Deployment, Service, Ingress) to the cluster.
- **Nginx Config**: Ensure the LoadBalancer node redirects traffic to the K8s cluster workers.
- **Frontend**: Run the React application:
  ```bash
  cd ebay-clone-ui/ebay-clone-ui
  npm install
  npm run dev
  ```

---
## 📝 Documentation
For a detailed guide on system architecture, component interaction, and troubleshooting, please refer to the `PROJECT_DOCUMENTATION.md` (or the Docx version provided).
