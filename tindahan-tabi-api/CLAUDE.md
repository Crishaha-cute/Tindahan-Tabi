# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Tindahan Tabi is a mobile-first web application/PWA for managing sari-sari store finances. Built with React + TypeScript + Vite frontend and Laravel API backend.

## Development Commands

**Frontend (React + Vite):**
```bash
cd tindahan-tabi
npm install
npm run dev          # Start dev server on http://localhost:5173
npm run build        # Production build
npm run lint         # Run ESLint
```

**Backend (Laravel):**
```bash
cd tindahan-tabi-api
composer install
php artisan key:generate
php artisan migrate
php artisan serve     # Start Laravel API on http://localhost:8000
php artisan test      # Run PHPUnit tests
php artisan route:list  # List all routes
```

**Backend Setup:**
```bash
cd tindahan-tabi-api
composer install
php artisan key:generate
php artisan migrate
php artisan db:seed   # Run seeders if needed
```

**Development URLs:**
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- Google OAuth callback: http://localhost:8000/auth/google/callback

## Architecture

Tindahan Tabi uses a separate frontend and backend with REST API communication:

```
React + TypeScript + Vite (Frontend)
          ↓
      REST API (/api/*)
          ↓
        Laravel (Backend)
          ↓
        MySQL (Database)
```

**Frontend Stack:**
- React 18
- TypeScript
- Vite
- React Router v6
- Axios for HTTP requests
- CSS (custom, no framework)
- Lucide React icons

**Backend Stack:**
- Laravel 13 (PHP 8.3+)
- MySQL
- Laravel Sanctum (session/cookie auth)
- Laravel Socialite (Google OAuth)
- REST API / JSON responses

**Database:**
- MySQL (tindahan_tabi database)
- Primary tables: users, stores, customers, products, transactions, transaction_items
- Laravel system tables: sessions, cache, jobs, migrations, personal_access_tokens

**Key Backend Routes:**
- `/api/user` - Get authenticated user
- `/api/customers` - Customer CRUD
- `/api/transactions` - Transaction CRUD
- `/api/products` - Product CRUD
- `/auth/google/callback` - Google OAuth callback

## Authentication Flow

Uses Laravel Sanctum with session/cookie authentication:

1. Frontend calls `/sanctum/csrf-cookie` to get CSRF token
2. Laravel establishes authenticated session via cookies
3. Subsequent API requests include credentials

**Never use localStorage for API tokens** — use Laravel Sanctum session/cookie auth.

## Google OAuth

Uses Laravel Socialite with state validation enabled:

- Client secret must never be committed to Git
- OAuth state validation must remain enabled
- Never use `Socialite::driver('google')->stateless()` to bypass `InvalidStateException`
- Temporary debugging (`dd()`, `dump()`, `var_dump()`) must be removed before production

## Financial Architecture

Ledger-style transaction model with two transaction types:

- **UTANG** - Increases customer balance
- **PAYMENT** - Decreases customer balance

Customer balances are derived from transaction records, never independently editable.

**Important:**
- Server-side validation and calculation required
- Never trust totals calculated only by frontend
- Historical transaction records must remain accurate (price changes don't affect past transactions)

## Product System

Products support:
- Product name
- Barcode (optional but recommended)
- Selling price
- Category
- Stock
- Unit

**Barcode behavior:**
- Scan barcode → Find product → Load info → Add to transaction
- Unknown barcode → Ask for product info → Save → Add to transaction
- Products without barcodes are fully supported

## UI/UX Design System

**Primary visual direction:**
- Warm cream/off-white backgrounds (#f8f3e8)
- Dark/deep green primary color (#123f31)
- White/light cream cards
- Soft neutral borders
- Subtle shadows
- Rounded corners
- Modern sans-serif typography (Inter)
- Clear hierarchy
- Comfortable spacing
- Lucide icons
- Accessible contrast

**Avoid:**
- Excessive gradients
- Glassmorphism everywhere
- Neon colors
- Excessive shadows
- Excessive animations
- Emoji as primary interface icons
- Tiny text
- Oversized decorative elements
- Unnecessary dashboard widgets

**Mode:**
- Mobile-first design
- Clear, fast, reliable
- Simple interface for everyday sari-sari store use

## Responsive Design

Design mobile-first. Test at minimum:
- 375px (mobile)
- 768px (tablet)
- 1024px (desktop)
- 1440px (large desktop)

**Requirements:**
- No horizontal page scrolling
- Cards resize naturally
- Tables transform appropriately on mobile
- Buttons remain touch friendly
- Text remains readable
- Navigation adapts instead of simply shrinking
- Charts remain understandable
- Forms work comfortably with mobile keyboard

## Navigation

**Desktop:**
- Left sidebar navigation
- Routes: Dashboard, New Utang, Payments, Transactions, Customers, Products, Inventory, Reports, Reminders, Settings

**Mobile:**
- Bottom navigation (Home, Customers, Products, More)
- Central quick-action button with clear purpose and accessible label
- Safe area support for modern Android and iOS

**Important:**
- Do NOT display large standalone "Record Utang" button inside mobile Dashboard
- Utang creation should be accessible through navigation or appropriate mobile action pattern
- Avoid duplicate actions on small screens

## Code Quality

Before completing significant frontend work:
```bash
npm run lint
npm run build
```

Before completing significant Laravel work:
```bash
php artisan optimize:clear
php artisan route:list
```

**TypeScript Rules:**
- Avoid unnecessary `any`
- Use clear interfaces/types for API responses, Users, Customers, Products, Transactions, Transaction items
- Handle nullable API data intentionally
- Do not silence TypeScript errors instead of fixing them

**API Rules:**
- Use consistent JSON responses
- Return appropriate HTTP status codes (200 OK, 201 Created, 204 No Content, 401 Unauthorized, 403 Forbidden, 404 Not Found, 422 Validation Error, 500 Internal Server Error)
- Do not return successful HTTP status codes for failed operations

**Validation:**
- Frontend validation improves UX
- Backend validation is authoritative
- Laravel must validate: Required values, Data types, Ownership/access, Financial amounts, Product quantities, Customer references, Transaction information

## Security

Always consider:
- CSRF protection
- Session security
- Authorization
- Input validation
- SQL injection protection
- XSS prevention
- OAuth state validation
- Secret management (APP_KEY, GOOGLE_CLIENT_SECRET, etc.)
- Rate limiting where appropriate

Use Laravel/Eloquent parameterization. Do not construct unsafe raw SQL from user input.

## Data Ownership

Store data should be scoped to authenticated store/user. A user must never be able to retrieve or modify another store owner's:
- Customers
- Transactions
- Products
- Payments
- Inventory
- Reports

Enforce ownership on Laravel backend. Never rely only on frontend filtering for data isolation.

## Environment Variables

**Frontend (tindahan-tabi/.env):**
```
VITE_API_URL=http://localhost:8000
```

**Backend (tindahan-tabi-api/.env):**
```
APP_NAME="Tindahan Tabi"
APP_URL=http://localhost
FRONTEND_URL=http://localhost:5173
APP_DEBUG=false
APP_ENV=local
```

**Never place Laravel secrets in frontend** — Vite variables are available to client-side code.

## Production Architecture

Preferred production structure:
```
tindahantabi.com
        ↓
React/Vite frontend (hosted on Vercel)

api.tindahantabi.com
        ↓
Laravel API
        ↓
Hosted MySQL
```

Use HTTPS in production. Production database must be hosted remotely. Never configure a deployed Laravel application to expect developer's local MySQL instance.

## PWA Direction

Tindahan Tabi is intended to eventually work as an installable PWA:

- Installable application
- App icon
- Standalone display
- Splash experience
- Appropriate manifest
- Service worker

**Important:** Offline support must be designed intentionally. Making the application installable does NOT automatically make all Laravel/MySQL features available offline.

## Current Product Principle

When making design or engineering decisions, prioritize:
- Simple
- Fast
- Clear
- Reliable
- Mobile-friendly
- Secure
- Useful for sari-sari store owners

Tindahan Tabi should feel like a practical daily business tool, not a complicated enterprise accounting system. When uncertain, choose the solution that reduces steps for the store owner without sacrificing data integrity or security.

## Codex Working Rules

Before modifying code:
1. Inspect existing implementation
2. Understand current routing
3. Look for reusable components
4. Look for existing styles
5. Understand authentication flow
6. Determine whether requested feature already partially exists

**Do not blindly replace working code.** Prefer small, maintainable changes.

## Preserve Existing UI

Unless explicitly asked for a redesign:
- Preserve existing layout
- Preserve branding
- Preserve working animations
- Preserve existing routes
- Preserve responsive behavior
- Preserve working authentication
- Preserve unrelated features

**Do not redesign unrelated pages** while implementing a feature.

## Reuse Components

Before creating a new component, check whether an appropriate component already exists. Prefer reusable components for:
- Buttons
- Form controls
- Cards
- Toasts
- Modals
- Navigation
- Empty states
- Loading states
- Search
- Filters

Avoid duplicate implementations.

## Public Routes

The application should support public routes without authentication:
- `/` (Welcome page)
- `/welcome`
- `/login`
- `/register`
- `/forgot-password`
- `/privacy`
- `/terms`

Privacy Policy and Terms of Service must remain accessible without authentication. Do not accidentally place them inside a ProtectedRoute.

## Notification System

Use reusable notifications for:
- Successful login
- Registration success
- Errors
- Payments
- Saved transactions
- Other important application feedback

Notifications should be:
- Accessible
- Mobile responsive
- Visually consistent
- Non-blocking when appropriate

Do not use browser `alert()` unless explicitly requested for debugging.

## Error Handling

Frontend errors should use safe, user-friendly messages. Laravel validation errors should be translated into useful form feedback.

Never expose:
- SQL errors
- Stack traces
- Environment variables
- OAuth secrets
- Internal filesystem paths

to production users.

## Destructive Actions

Actions such as deleting Customers, Products, Transactions, or Accounts must be handled carefully:

- Use confirmation UI where appropriate
- Do not silently destroy financial records
- For financial records, prefer audit-safe approaches when appropriate rather than destructive deletion

## Production Readiness

Before considering a feature production-ready, verify:
- Responsive behavior
- Authentication
- Authorization
- Validation
- Loading states
- Error states
- Empty states
- Accessibility
- Build success
- No debug code
- No secrets committed
- No console errors
- No unnecessary mock data in production paths