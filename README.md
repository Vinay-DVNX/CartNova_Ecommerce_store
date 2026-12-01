# CartNova E-Commerce Store

CartNova is a full-stack e-commerce demo built for the CodeAlpha Task 1: Simple E-commerce Store.

## Features
- Product listing and product details
- Search and category filtering
- Shopping cart with quantity controls
- User registration, login and logout
- Checkout and order processing (Cash on Delivery demo)
- Persistent products, users and orders stored in local JSON data files
- Password hashing with bcryptjs
- Responsive HTML, CSS and JavaScript frontend

## Requirements
- Node.js 18 or newer
- npm

## Run locally
1. Open this folder in VS Code.
2. Open the integrated terminal.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the server:
   ```bash
   npm start
   ```
5. Open http://localhost:3001

## Demo notes
- Register an account to place an order.
- Checkout uses a simulated Cash on Delivery flow. No real payment is collected.
- Data is stored in `data/products.json`, `data/users.json` and `data/orders.json`.
- This project is an educational demo. For production, use a managed database, secure environment-based session secrets, HTTPS, CSRF protection, validation, and a real payment provider.

## GitHub upload
Do not upload `node_modules`, `.env`, real credentials, or private customer data.
