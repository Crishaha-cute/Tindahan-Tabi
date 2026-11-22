# Tindahan Tabi — AGENTS.md

## 1. Project Overview

Tindahan Tabi is a mobile-first web application/PWA designed primarily for Filipino sari-sari store owners.

The application helps store owners manage:

- Customer utang (credit)
- Payments
- Customer balances
- Due dates and overdue balances
- Products
- Product prices
- Inventory
- Transaction history
- Reports
- Reminders

The application should feel simple enough for everyday sari-sari store use while maintaining professional, production-ready UI/UX and engineering practices.

---

# 2. Project Architecture

Tindahan Tabi uses a separate frontend and backend.

```text
React + TypeScript + Vite
          ↓
      REST API
          ↓
        Laravel
          ↓
        MySQL
```

Project folders:

```text
Desktop/
├── tindahan-tabi/
│   └── React frontend
│
└── tindahan-tabi-api/
    └── Laravel backend
```

Do not merge the frontend and backend into one application unless explicitly requested.

---

# 3. Frontend Stack

Use:

- React
- TypeScript
- Vite
- React Router
- CSS
- Lucide React
- Axios
- PWA support when implemented

Do not introduce another frontend framework without explicit approval.

Do not use Supabase.

---

# 4. Backend Stack

Use:

- Laravel
- PHP 8.4.x
- MySQL
- Laravel Sanctum
- Laravel Socialite
- REST API / JSON

Laravel is responsible for:

- Authentication
- Authorization
- Validation
- Business logic
- Financial calculations
- Database access
- Google OAuth
- API responses

The frontend must NEVER connect directly to MySQL.

---

# 5. Database

Development database:

```text
MySQL
Database: tindahan_tabi
```

Local development uses Laragon.

Primary planned tables include:

```text
users
stores
customers
products
transactions
transaction_items
```

Laravel system tables may include:

```text
sessions
cache
jobs
migrations
personal_access_tokens
```

Use Laravel migrations for database schema changes.

Do not manually depend on database changes that are not represented by migrations.

---

# 6. Financial Architecture

Use a ledger-style transaction model.

Transaction types should distinguish at minimum:

```text
UTANG
PAYMENT
```

Conceptually:

```text
UTANG   = increases customer balance
PAYMENT = decreases customer balance
```

Customer balances should be derived from transaction records whenever practical.

Do not create an independently editable balance that can become inconsistent with transaction history.

Laravel must validate and calculate financial totals server-side.

Never trust totals calculated only by the frontend.

---

# 7. Transaction Items

Utang transactions may contain multiple products.

Each transaction item should preserve historical information such as:

- product reference
- quantity
- unit price at time of transaction
- subtotal

If a product's current selling price changes later, previous transaction records must NOT change.

Historical financial records must remain accurate.

---

# 8. Product System

Products may contain:

- Product name
- Barcode
- Selling price
- Category
- Stock
- Unit
- Other relevant inventory information

Barcode behavior:

### Known barcode

```text
Scan barcode
→ Find product
→ Load product information
→ Add to transaction
```

### Unknown barcode

```text
Scan barcode
→ Product not found
→ Ask for product information
→ Save product
→ Add product to transaction
```

The barcode primarily acts as a product identifier.

Products without barcodes must also be supported.

Do not require every product to have a barcode.

---

# 9. Authentication

Authentication uses:

```text
Laravel Sanctum
+
Laravel session/cookie authentication
```

Do NOT implement authentication by storing API authentication tokens in localStorage.

Axios should use credentials when communicating with Laravel.

Example architecture:

```text
React
  ↓
/sanctum/csrf-cookie
  ↓
Laravel session
  ↓
Authenticated API requests
```

The application should be able to use:

```text
/api/user
```

or the project's equivalent authenticated-user endpoint to determine the current session.

---

# 10. Email/Password Registration

Expected registration flow:

```text
Register
→ Laravel validates information
→ Create account
→ Show "Account Created!" notification
→ Redirect to Login
```

Registration should NOT automatically send the user through onboarding after account creation.

Do not automatically authenticate newly registered email/password users unless the project requirements are intentionally changed.

---

# 11. Email/Password Login

Expected flow:

```text
Login
→ Validate credentials
→ Laravel establishes authenticated session
→ Dashboard
```

Login errors should be displayed using the application's notification/toast system.

Do not use browser `alert()` for normal application feedback.

---

# 12. Google Authentication

Google authentication uses:

```text
Laravel Socialite
```

Expected flow:

```text
Login
→ Continue with Google
→ Google account selection
→ Laravel OAuth callback
→ Find/Create user
→ Authenticate Laravel session
→ Dashboard
```

For a new Google user:

```text
Google authentication
→ No matching account
→ Create user
→ Authenticate
→ Dashboard
```

For an existing user:

```text
Google authentication
→ Existing account found
→ Authenticate
→ Dashboard
```

When appropriate, an existing email/password account with the same verified Google email should be safely linked instead of creating a duplicate account.

---

# 13. Google OAuth Security

Never expose:

- GOOGLE_CLIENT_SECRET
- APP_KEY
- OAuth authorization codes
- OAuth access tokens
- OAuth state values
- Session cookies
- Database passwords

Never commit secrets to Git.

Do NOT use:

```php
Socialite::driver('google')->stateless()
```

simply to bypass an `InvalidStateException`.

OAuth state validation must remain enabled.

Session/cookie problems should be fixed correctly instead of disabling OAuth security.

Temporary debugging such as:

```php
dd()
dump()
var_dump()
```

must be removed before production.

---

# 14. Google Login Success

After successful Google authentication:

```text
Google
→ Laravel callback
→ Authenticated session
→ /dashboard
```

The Dashboard may display:

```text
Login Successful!

You have successfully signed in with Google.
```

The success notification should only appear once.

A temporary query parameter may be used:

```text
/dashboard?google_login=success
```

React should remove it using history/router replacement after detecting it so refreshing the Dashboard does not display the toast again.

---

# 15. Google Login Failure

If Google authentication fails:

```text
Google OAuth failure
→ /login
→ Error notification
```

Use a safe message such as:

```text
Google Login Failed

We couldn't sign you in with Google. Please try again.
```

Never expose internal OAuth exceptions or stack traces to users.

---

# 16. Public Routes

The application should support public routes such as:

```text
/
/welcome
/login
/register
/forgot-password
/privacy
/terms
```

Privacy Policy and Terms of Service must remain accessible without authentication.

Do not accidentally place them inside a ProtectedRoute.

---

# 17. Production Homepage

The Welcome page should serve as the public production homepage.

It should clearly communicate:

- Tindahan Tabi
- What the application does
- Who it is for
- Customer utang management
- Payments
- Products
- Store records

Provide clear actions for:

```text
Log In
Create Account / Get Started
```

Do not overload the homepage with unnecessary marketing sections.

---

# 18. Privacy Policy

Public route:

```text
/privacy
```

The Privacy Policy should accurately describe the application's actual data practices.

Google authentication may provide basic information such as:

- Name
- Email
- Google account identifier
- Profile image

Do not claim access to Gmail, Google Drive, Google Calendar, Contacts, or other Google services unless those scopes are actually implemented.

Do not invent security certifications or privacy guarantees.

---

# 19. Terms of Service

Public route:

```text
/terms
```

The Terms should explain that Tindahan Tabi is a store and credit management tool.

Users remain responsible for verifying their:

- Transactions
- Customer balances
- Payments
- Inventory
- Financial records

---

# 20. UI/UX Design System

Tindahan Tabi should have a modern, professional, friendly Filipino small-business identity.

Primary visual direction:

- Warm cream/off-white backgrounds
- Dark/deep green primary color
- White/light cream cards
- Soft neutral borders
- Subtle shadows
- Rounded corners
- Modern sans-serif typography
- Clear hierarchy
- Comfortable spacing
- Lucide icons
- Accessible contrast

Avoid:

- Excessive gradients
- Glassmorphism everywhere
- Neon colors
- Excessive shadows
- Excessive animations
- Clutter
- Emoji as primary interface icons
- Tiny text
- Oversized decorative elements
- Unnecessary dashboard widgets

The interface should prioritize clarity and speed.

---

# 21. Dashboard

The Dashboard is focused primarily on utang management rather than generic e-commerce sales.

Important metrics include:

```text
Total Utang
Payments Collected
Customers with Balance
Overdue Amount
```

Useful Dashboard sections include:

- Utang & Payments Trend
- Top Customers by Balance
- Recent Transactions
- Low Stock Items
- Reminders
- Quick actions
- Reports

Desktop may provide quick actions such as:

```text
New Utang
Record Payment
Manage Products
View Reports
```

Do not overload the Dashboard with information that does not help the store owner make decisions.

---

# 22. Desktop Navigation

Desktop should use a left sidebar.

Possible navigation:

```text
Dashboard
New Utang
Payments
Transactions
Customers
Products
Inventory
Reports
Reminders
Settings
```

The sidebar should clearly indicate the active route.

It should remain visually simple and professional.

---

# 23. Mobile Dashboard

The application must be mobile-first and production-ready.

The mobile Dashboard should prioritize:

1. Store/app header
2. Greeting
3. Date/filter
4. Summary metrics
5. Utang/payment information
6. Recent transactions
7. Important alerts

IMPORTANT:

Do NOT display a large standalone:

```text
Record Utang
```

button inside the mobile Dashboard content.

Utang creation should instead be accessible through navigation or an appropriate mobile action pattern.

Avoid duplicate actions on small screens.

---

# 24. Mobile Navigation

Use mobile-friendly navigation instead of shrinking the desktop sidebar.

Suggested bottom navigation:

```text
Home
Customers
Products
More
```

If a central quick-action button is implemented, it must have a clear purpose and accessible label.

The mobile interface must account for safe areas on modern Android and iOS devices.

Do not allow bottom navigation to cover content.

---

# 25. Responsive Breakpoints

Design mobile-first.

Test at minimum around:

```text
375px
768px
1024px
1440px
```

Requirements:

- No horizontal page scrolling
- Cards resize naturally
- Tables transform appropriately on mobile
- Buttons remain touch friendly
- Text remains readable
- Navigation adapts instead of simply shrinking
- Charts remain understandable
- Forms work comfortably with the mobile keyboard

Do not assume desktop hover interactions exist on mobile.

---

# 26. Touch Accessibility

Interactive mobile elements should generally provide comfortable touch targets.

Important actions must not depend exclusively on tiny icons.

Icon-only controls should have accessible labels.

Use appropriate:

```text
aria-label
aria-live
focus states
```

where required.

Keyboard accessibility must also be preserved on desktop.

---

# 27. Toast / Notification System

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

Typical styling:

- Top center
- Rounded corners
- Soft shadow
- Appropriate success/error icon
- Smooth fade/slide animation

Do not use browser `alert()` unless explicitly requested for debugging.

---

# 28. Loading States

Network operations should provide clear loading feedback.

Examples:

```text
Signing in...
Saving...
Loading customers...
Recording payment...
```

Prevent accidental duplicate submissions.

Use disabled/loading button states where appropriate.

Do not leave users wondering whether an action is processing.

---

# 29. Empty States

Provide meaningful empty states.

Examples:

```text
No customers yet
No transactions yet
No overdue balances
No products found
```

Where appropriate, provide a relevant next action.

Do not show broken or meaningless empty tables.

---

# 30. Error Handling

Frontend errors should use safe, user-friendly messages.

Laravel validation errors should be translated into useful form feedback.

Never expose:

- SQL errors
- stack traces
- environment variables
- OAuth secrets
- internal filesystem paths

to production users.

---

# 31. PWA Direction

Tindahan Tabi is intended to eventually work as an installable PWA.

Frontend hosting may use Vercel.

The PWA should eventually provide:

- Installable application
- App icon
- Standalone display
- Splash experience
- Appropriate manifest
- Service worker

Do NOT assume that making the application installable automatically makes all Laravel/MySQL features available offline.

Offline support must be designed intentionally.

---

# 32. Production Architecture

Preferred production structure:

```text
tindahantabi.com
        ↓
React/Vite frontend

api.tindahantabi.com
        ↓
Laravel API
        ↓
Hosted MySQL
```

Use HTTPS in production.

The production database must be hosted remotely.

Never configure a deployed Laravel application to expect the developer's local Laragon MySQL instance.

---

# 33. Environment Variables

Frontend environment variables belong in the frontend project.

Example:

```env
VITE_API_URL=http://localhost:8000
```

Backend Laravel configuration belongs in:

```text
tindahan-tabi-api/.env
```

Never place Laravel secrets in the frontend.

Never expose secrets through variables beginning with:

```text
VITE_
```

because Vite variables are available to client-side code.

---

# 34. Local Development URLs

Frontend:

```text
http://localhost:5173
```

Backend:

```text
http://localhost:8000
```

Google callback:

```text
http://localhost:8000/auth/google/callback
```

Use `localhost` consistently for browser-facing development URLs unless there is a specific reason not to.

---

# 35. Code Quality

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

Check PHP syntax where appropriate.

Fix errors introduced by the implementation.

Do not ignore build or lint failures caused by your changes.

---

# 36. Codex Working Rules

Before modifying code:

1. Inspect the existing implementation.
2. Understand the current routing.
3. Look for reusable components.
4. Look for existing styles.
5. Understand authentication flow.
6. Determine whether the requested feature already partially exists.

Do not blindly replace working code.

Prefer small, maintainable changes.

---

# 37. Preserve Existing UI

Unless explicitly asked for a redesign:

- Preserve existing layout
- Preserve branding
- Preserve working animations
- Preserve existing routes
- Preserve responsive behavior
- Preserve working authentication
- Preserve unrelated features

Do not redesign unrelated pages while implementing a feature.

---

# 38. Reuse Components

Before creating a new component, check whether an appropriate component already exists.

Prefer reusable components for:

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

---

# 39. TypeScript Rules

Avoid unnecessary:

```ts
any
```

Use clear interfaces/types for:

- API responses
- Users
- Customers
- Products
- Transactions
- Transaction items
- Forms

Handle nullable API data intentionally.

Do not silence TypeScript errors instead of fixing them.

---

# 40. API Rules

Use consistent JSON responses.

Laravel should return appropriate HTTP status codes.

Examples:

```text
200 OK
201 Created
204 No Content
401 Unauthorized
403 Forbidden
404 Not Found
422 Validation Error
500 Internal Server Error
```

Do not return successful HTTP status codes for failed operations.

---

# 41. Validation

Frontend validation improves UX.

Backend validation is authoritative.

Never rely only on React validation.

Laravel must validate:

- Required values
- Data types
- Ownership/access
- Financial amounts
- Product quantities
- Customer references
- Transaction information

---

# 42. Security

Always consider:

- CSRF protection
- Session security
- Authorization
- Input validation
- SQL injection protection
- XSS prevention
- OAuth state validation
- Secret management
- Rate limiting where appropriate

Use Laravel/Eloquent parameterization.

Do not construct unsafe raw SQL from user input.

---

# 43. Data Ownership

Store data should be scoped to the authenticated store/user.

A user must never be able to retrieve or modify another store owner's:

- Customers
- Transactions
- Products
- Payments
- Inventory
- Reports

Never rely only on frontend filtering for data isolation.

Enforce ownership on the Laravel backend.

---

# 44. Destructive Actions

Actions such as deleting:

- Customers
- Products
- Transactions
- Accounts

must be handled carefully.

Use confirmation UI where appropriate.

Do not silently destroy financial records.

For financial records, prefer audit-safe approaches when appropriate rather than destructive deletion.

---

# 45. Production Readiness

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

---

# 46. Current Product Principle

When making design or engineering decisions, prioritize:

```text
Simple
Fast
Clear
Reliable
Mobile-friendly
Secure
Useful for sari-sari store owners
```

Tindahan Tabi should feel like a practical daily business tool, not a complicated enterprise accounting system.

When uncertain, choose the solution that reduces steps for the store owner without sacrificing data integrity or security.