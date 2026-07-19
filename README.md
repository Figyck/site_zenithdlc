# Site — Production-Ready Full-Stack Web Application

A modern, secure, and scalable web application built with Next.js (App Router), TypeScript, PostgreSQL, and Prisma.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 16, React 19, TypeScript, TailwindCSS 4, shadcn/ui |
| **Backend** | Next.js API Routes, NextAuth.js v5 |
| **Database** | PostgreSQL, Prisma ORM |
| **Auth** | NextAuth.js v5 (Credentials), bcryptjs, JWT |
| **Validation** | Zod, React Hook Form |
| **State** | TanStack Query |
| **Styling** | TailwindCSS, CSS Variables, Dark/Light mode |
| **Container** | Docker, docker-compose |

## Features

### Authentication & Security
- Registration with password strength validation
- Login with brute-force protection
- Password reset via email (architecturally prepared)
- Email verification (architecturally prepared)
- JWT-based sessions with rotation
- Rate limiting on auth endpoints
- Security headers (CSP, HSTS, X-Frame-Options, etc.)
- CSRF protection via NextAuth.js
- SQL injection prevention via Prisma
- XSS protection via output encoding
- bcrypt password hashing (12 rounds)
- Audit logging for all sensitive actions

### User Dashboard
- Profile management
- Password change
- Theme settings (light/dark/system)
- Session management (view/terminate)
- Login history

### Admin Panel
- User management (list, search, filter)
- Role management (USER, MODERATOR, MANAGER, SUPPORT, ADMIN)
- User ban/unban
- User deletion
- Audit log viewer with filtering

### Architecture
- Clean Architecture with separation of concerns
- Server Components for performance
- Middleware for auth & role checks
- RESTful API with consistent response format
- TypeScript strict mode
- Modular feature structure
- Extensible role system

## Getting Started

### Prerequisites

- Node.js 20+
- PostgreSQL 16+
- npm/pnpm

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd site

# Install dependencies
pnpm install

# Copy environment variables
cp .env.example .env
# Edit .env with your database credentials and secrets

# Generate Prisma client
pnpm db:generate

# Create database and run migrations
pnpm db:migrate

# Seed the database (creates admin user)
pnpm db:seed

# Start development server
pnpm dev
```

### Default Admin Credentials

After seeding:
- **Email:** `admin@example.com`
- **Password:** `Admin123!`

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | Yes |
| `AUTH_SECRET` | NextAuth.js secret (min 32 chars) | Yes |
| `AUTH_URL` | Application URL | Yes |
| `JWT_SECRET` | Additional JWT secret | No |
| `SMTP_HOST` | SMTP server hostname | For emails |
| `SMTP_PORT` | SMTP server port | For emails |
| `SMTP_USER` | SMTP username | For emails |
| `SMTP_PASSWORD` | SMTP password | For emails |
| `SMTP_FROM` | From email address | For emails |
| `NEXT_PUBLIC_APP_URL` | Public app URL | Yes |
| `NEXT_PUBLIC_APP_NAME` | App display name | No |

## Docker

```bash
# Build and start all services
docker-compose up -d

# Run migrations
docker-compose exec app npx prisma migrate deploy

# Seed database
docker-compose exec app node prisma/seed.js
```

## Database Schema

- **User** — Core user with roles, status, verification
- **Account** — OAuth account linking (extensible)
- **Session** — User sessions with device info
- **PasswordResetToken** — Secure password reset flow
- **EmailVerificationToken** — Email verification flow
- **AuditLog** — All sensitive action logging
- **UserSetting** — User preferences (theme, notifications)
- **LoginAttempt** — Brute force detection

## Project Structure

```
src/
├── app/                 # Next.js App Router pages
│   ├── api/             # REST API routes
│   ├── auth/            # Authentication pages
│   ├── dashboard/       # User dashboard
│   └── admin/           # Admin panel
├── components/          # Reusable UI components
│   └── ui/              # Base UI components (shadcn-style)
├── config/              # Application configuration
├── features/            # Feature modules
├── lib/                 # Core utilities
├── server/              # Server-side services
├── types/               # TypeScript type definitions
└── middleware.ts        # Next.js middleware
prisma/
├── schema.prisma        # Database schema
└── seed.ts              # Database seeder
```

## API Response Format

```json
{
  "success": true,
  "data": {},
  "message": ""
}
```

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

## Deployment

### Ubuntu Server + Nginx

1. Build the application:
   ```bash
   pnpm build
   ```

2. Set up PostgreSQL and configure `.env`

3. Run migrations:
   ```bash
   npx prisma migrate deploy
   ```

4. Start with PM2:
   ```bash
   npm install -g pm2
   pm2 start npm --name "site" -- start
   ```

5. Configure Nginx reverse proxy with SSL:
   ```nginx
   server {
       listen 443 ssl;
       server_name your-domain.com;

       ssl_certificate /etc/letsencrypt/live/your-domain.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/your-domain.com/privkey.pem;

       location / {
           proxy_pass http://127.0.0.1:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
       }
   }
   ```

### Docker (Production)

```bash
docker-compose -f docker-compose.yml up -d
```

## License

MIT
