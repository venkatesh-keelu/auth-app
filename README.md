# Full-Stack User Authentication Web Application

A full-stack, responsive User Authentication Web Application built with **React 18 (Vite) + Bootstrap 5**, a **C# .NET 8 Minimal API** backend running in **Docker**, persistent **PostgreSQL** storage, and **BCrypt + JWT** security.

---

## 🏗 Project Architecture & Structure

```
.
├── schema.sql                # PostgreSQL database schema (Supabase format)
├── README.md                 # Complete local testing & deployment guide
├── backend/
│   ├── AuthApi.csproj        # .NET 8 Web API project & dependencies
│   ├── Program.cs            # C# Minimal API (JWT, BCrypt, Npgsql, CORS)
│   ├── appsettings.json      # Local development configuration
│   └── Dockerfile            # Multi-stage Docker deployment build (Port 8080)
└── frontend/
    ├── index.html            # Entry HTML with Bootstrap 5 CDN & Icons
    ├── package.json          # React + Vite dependencies
    ├── vite.config.js        # Vite config with dev API proxy
    └── src/
        ├── main.jsx          # React DOM entry point
        └── App.jsx           # Single-Page Auth & Dashboard UI
```

---

## 🚀 Step-by-Step Terminal Commands for Local Testing

### Option A: Testing Locally (Native Terminal)

#### 1. Start a Local PostgreSQL Container
```bash
docker run --name postgres-auth -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=userauthdb -p 5432:5432 -d postgres:16-alpine
```

#### 2. Initialize Database Schema
Connect to your PostgreSQL database and run `schema.sql`:
```bash
# Using psql inside Docker
docker exec -i postgres-auth psql -U postgres -d userauthdb < schema.sql
```

#### 3. Run C# .NET 8 Backend API
Navigate to `/backend` and launch the API:
```bash
cd backend
dotnet restore
dotnet run
```
*The API will start listening at `http://localhost:8080` (or `http://localhost:5000` depending on launch profile).*

#### 4. Run React Frontend (Vite)
Open a new terminal tab, navigate to `/frontend`, install dependencies, and launch dev server:
```bash
cd frontend
npm install
npm run dev
```
*Access the React app in your browser at `http://localhost:5173`.*

---

### Option B: Docker Containerized Backend Testing

Build and run the .NET 8 Minimal API Docker container:

```bash
# Build Docker image
docker build -t auth-api ./backend

# Run container connected to host network or Postgres container
docker run -d -p 8080:8080 \
  -e DATABASE_URL="Host=host.docker.internal;Port=5432;Database=userauthdb;Username=postgres;Password=postgres" \
  -e JWT_SECRET="SuperSecretKeyForJWTTokenGenerationMinimum32CharsLong!" \
  --name auth-api-instance auth-api
```

---

## 🌐 Free Cloud Deployment Instructions

### 1. Database Deployment (Supabase)
1. Go to [Supabase](https://supabase.com/) and create a free PostgreSQL project.
2. In the Supabase Dashboard, navigate to **SQL Editor**.
3. Copy the contents of [`schema.sql`](file:///d:/AI%20web%20site/schema.sql) and execute it to create the `users` table and index.
4. Navigate to **Project Settings** -> **Database** -> **Connection String** -> URI (or Connection Pooling URI) and copy your URI connection string.

### 2. Backend Deployment (Render)
1. Push your repository to GitHub.
2. Sign up / Log in to [Render](https://render.com/).
3. Click **New +** -> **Web Service**.
4. Connect your GitHub repository and select the repository directory.
5. Choose **Docker** as the Runtime environment and set root directory to `backend`.
6. Add Environment Variables under **Advanced**:
   - `DATABASE_URL`: *Your Supabase PostgreSQL Connection String*
   - `JWT_SECRET`: *A secure random string (minimum 32 characters)*
   - `ASPNETCORE_URLS`: `http://+:8080`
7. Click **Create Web Service**. Render will build the Docker container and expose a public HTTPS endpoint (e.g., `https://auth-api.onrender.com`).

### 3. Frontend Deployment (Vercel)
1. Log in to [Vercel](https://vercel.com/).
2. Click **Add New** -> **Project** and import your GitHub repository.
3. Select `frontend` as the **Root Directory**.
4. Add an Environment Variable:
   - `VITE_API_BASE_URL`: `https://auth-api.onrender.com` *(your Render backend URL)*
5. Click **Deploy**. Vercel will build and host your React application with free SSL and global CDN distribution.
