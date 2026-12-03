# ElanSpecs — Full-Stack E-Commerce Web Application

A full-stack e-commerce web application for premium eyewear built with **HTML5, CSS3, and Vanilla JavaScript** on the frontend, powered by a **Node.js, Express.js, and MongoDB** backend structured using the **MVCS (Model–View–Controller–Service)** architectural pattern and secured with **JWT (JSON Web Token)** authentication.

---

## Project Planning & Architecture Links

| Resource | Description | Link |
| :--- | :--- | :--- |
| **UI/UX Design** | Wireframes, storefront pages, and responsive layouts | [View Figma Design](https://www.figma.com/design/ONqShtJDaNqlQ0wSX9UgF3/Elan?node-id=0-1&p=f&t=n91PdlHbsS0CNnDG-0) |
| **Database Design** | MongoDB collections, schema relationships & ER diagram | [View Eraser.io Diagram](https://app.eraser.io/workspace/dugsXM3w6PVXLv38nt0K) |

---

## Tech Stack & Architecture

- **Architecture:** MVCS (Model–View–Controller–Service)
- **Frontend (View):** HTML5, CSS3, Vanilla JavaScript (ES6+, Fetch API)
- **Backend:** Node.js, Express.js
- **Database (Model):** MongoDB (Mongoose ODM)
- **Authentication:** JSON Web Tokens (JWT) & Bcrypt
- **Design & API Testing:** Figma, Eraser.io, Postman

---

## MVCS Architecture Overview

This project separates concerns cleanly across four layers:
- **Models (`models/`):** Mongoose schemas and database definitions (`User`, `Product`, `Cart`, `Order`, `Coupon`, `Wallet`).
- **Views (`public/`):** Client-side HTML, CSS, and Vanilla JavaScript UI interacting with protected APIs using `fetch()` and `Authorization: Bearer <token>` headers.
- **Controllers (`controllers/`):** Handles incoming HTTP requests, extracts user payloads, delegates logic to services, and returns HTTP responses.
- **Services (`services/`):** Encapsulates core business logic, password hashing, JWT token generation, database queries, and order processing.

---

## Key Features

- **JWT Authentication & Authorization:** Stateless user signup/login issuing signed JWT tokens to protect cart, profile, and checkout endpoints.
- **Dynamic Product Catalog:** Fetches products from MongoDB via REST API with search and category filtering.
- **Shopping Cart & Coupons:** Add/remove items, update quantities, apply coupons, and calculate totals dynamically.
- **Order & Wallet Management:** Processes authenticated customer orders and updates inventory through dedicated service methods.

---

## Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/VishnuKR-Official/ElanSpecs-Ecommerce.git
cd ElanSpecs-Ecommerce
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the root directory:
```env
PORT=5000
MONGO_URI=mongodb+srv://<username>:<password>@cluster.mongodb.net/elanspecs
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
```

### 4. Start the server
```bash
npm start
```
Open `http://localhost:5000` in your browser.
