# NovaStore E-Commerce NestJS Backend (Lab 10 - PostgreSQL + TypeORM)

**Student:** Roman Fatima (241878)

## 1. Create the PostgreSQL Database in pgAdmin 4

1. Open **pgAdmin 4** and enter your master password if prompted.
2. In the left **Browser** panel, expand **Servers** -> **PostgreSQL** (enter password `admin123` for user `postgres` if prompted).
3. Right-click **Databases** -> **Create** -> **Database...**
4. In the **Database** field, type `nest_ecommerce`.
5. Make sure **Owner** is `postgres`.
6. Click **Save**.

## 2. Setup & Run

```bash
npm install
npm run setup:env
npm run start:dev
```

The server runs on `http://localhost:3000/api` and automatically creates tables (`users`, `products`, `cart_items`, `orders`, `reviews`, `refresh_sessions`) via TypeORM `synchronize: true` and seeds initial demo accounts, products, and reviews on startup.

## 3. Seeded Demo Accounts

- Customer: `roman.fatima@students.au.edu.pk` / `student2026`
- Admin: `admin@novastore.edu.pk` / `admin123`

## 4. API Endpoints

- `GET /api/health` - Check PostgreSQL connection and table counts
- `POST /api/auth/signup` (or `/api/auth/register`) - Create account & issue JWT + refresh session
- `POST /api/auth/login` - Authenticate & store refresh session in `refresh_sessions`
- `POST /api/auth/refresh` - Rotate refresh token
- `POST /api/auth/logout` - Revoke active refresh session (Bearer token)
- `GET /api/auth/me` - Get authenticated profile (Bearer token)
- `GET /api/products` & `GET /api/products/:id` - List / view seeded products
- `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id` - Product CRUD
- `GET /api/store/cart`, `POST /api/store/cart/items`, `PATCH /api/store/cart/items/:productId`, `DELETE /api/store/cart/items/:productId`, `DELETE /api/store/cart` - Persistent PostgreSQL cart (Bearer token)
- `POST /api/store/orders`, `GET /api/store/orders`, `GET /api/store/orders/:orderNumber` - Persistent PostgreSQL orders (Bearer token)
- `GET /api/store/reviews`, `POST /api/store/reviews` - Persistent PostgreSQL reviews
