# 🛒 E-Commerce Web Application

A full-stack e-commerce web application built with **HTML, CSS, and Vanilla JavaScript** on the frontend, powered by a **Node.js, Express, and MongoDB** backend structured using the **MVCS (Model–View–Controller–Service)** architectural pattern and secured with **JWT (JSON Web Token)** authentication.

---

## 🔗 Project Links & Architecture

| Resource | Description | Link |
| :--- | :--- | :--- |
| 🎨 **UI/UX Design** | Wireframes, storefront pages, and responsive layouts | [View Figma Pages](https://www.figma.com/design/ONqShtJDaNqlQ0wSX9UgF3/Elan?node-id=0-1&p=f&t=n91PdlHbsS0CNnDG-0) |
| 🗄️ **Database Design** | MongoDB collections, schema relationships & ER diagram | [View Eraser.io Diagram](https://app.eraser.io/workspace/dugsXM3w6PVXLv38nt0K) |
| 📡 **API Documentation** | REST API endpoints, request/response payloads & JWT headers | [View API Documentation](https://documenter.getpostman.com/view/54629587/2sBYPv3Cj4) |
| 🌐 **Live Demo** | Deployed full-stack application | [Visit Live Site](.......) |

---

## 🛠️ Tech Stack & Architecture

- **Architecture:** MVCS (Model–View–Controller–Service)
- **Frontend (View):** HTML5, CSS3, Vanilla JavaScript (ES6+, Fetch API)
- **Backend:** Node.js, Express.js
- **Database (Model):** MongoDB (Mongoose ODM)
- **Authentication:** JSON Web Tokens (JWT) & bcrypt
- **Design & Documentation:** Figma, Eraser.io, Postman

---

## 🏗️ MVCS Architecture Overview

This project separates concerns cleanly across four layers:
- **Models (`models/`):** Mongoose schemas and database definitions (`User`, `Product`, `Cart`, `Order`).
- **Views (`public/`):** Client-side HTML, CSS, and Vanilla JavaScript UI interacting with protected APIs using `fetch()` and `Authorization: Bearer <token>` headers.
- **Controllers (`controllers/`):** Handles incoming HTTP requests, extracts user payloads, delegates logic to services, and returns HTTP responses.
- **Services (`services/`):** Encapsulates core business logic, password hashing, JWT token generation, database queries, and order processing.

---

## 📁 Folder Structure

```text
├── public/                 # View: Frontend static files (HTML, CSS, JS)
│   ├── index.html          # Main storefront page
│   ├── css/                # Stylesheets
│   └── js/                 # Client-side JS, Fetch API & JWT storage handling
├── models/                 # Model: Mongoose schemas (User, Product, Order)
├── controllers/            # Controller: Request/response handling
├── services/               # Service: Core business logic, JWT & DB operations
├── routes/                 # Express API route definitions
├── middlewares/            # JWT verification & error-handling middlewares
├── server.js               # Express app entry point
├── .env                    # Environment variables (excluded from Git)
├── .gitignore              # Ignored files (node_modules, .env)
└── package.json            # Project dependencies
```

---

## ✨ Key Features

- **JWT Authentication & Authorization:** Stateless user signup/login issuing signed JWT tokens to protect cart, profile, and checkout endpoints.
- **Dynamic Product Catalog:** Fetches products from MongoDB via REST API with search and category filtering.
- **Shopping Cart:** Add/remove items, update quantities, and calculate totals dynamically.
- **Order Management:** Processes authenticated customer orders and updates inventory through dedicated service methods.

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com
cd YOUR-REPO-NAME
```

### 2. Install backend dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory and add your configuration:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/ecommerce
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
```

### 4. Start the server
```bash
npm start
```
Open `http://localhost:5000` in your browser to view the application.
