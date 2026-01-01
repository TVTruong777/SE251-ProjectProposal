# 🚀 Full-Stack Application Setup Guide (Python & React)

This document provides comprehensive instructions for setting up the development environment, configuring the database, and running both the Python backend and React frontend servers.

---

## 📋 Table of Contents
1. [Prerequisites](#-prerequisites)
2. [Environment Architecture](#-environment-architecture)
3. [Database Configuration](#-database-configuration)
4. [Backend Setup (Python)](#-backend-setup-python)
5. [Frontend Setup (React)](#-frontend-setup-react)
6. [Troubleshooting](#-troubleshooting)

---

## 🛠 Prerequisites

Before you begin, ensure you have the following installed on your local machine:

* **Python:** v3.10 or higher ([Download](https://www.python.org/))
* **Node.js:** v18.x.x or higher ([Download](https://nodejs.org/))
* **Docker Desktop:** Required for containerized database ([Download](https://www.docker.com/products/docker-desktop/))
* **Git:** For version control ([Download](https://git-scm.com/))

---

## 🏗 Environment Architecture

Understanding how the components connect:



* **Frontend:** React / Vite (Running on Port `5173` or `3000`)
* **Backend:** Python / FastAPI or Flask (Running on Port `8000`)
* **Database:** MySQL (Running on Port `3306` or `3307`)

---

## 🗄 Database Configuration

We use Docker to ensure the database environment is consistent across all machines.

1.  **Start the Database Container:**
    Open your terminal in the root directory and run:
    ```bash
    docker-compose up -d
    ```
2.  **Verify the Container is Running:**
    ```bash
    docker ps
    ```
    *You should see your database container status as "Up".*

---

## ⚙️ Backend Setup (Python)

The backend handles API requests, authentication, and database logic using a Python virtual environment.

1.  **Navigate to Directory:**
    ```bash
    cd backend
    ```
2.  **Create & Activate Virtual Environment:**
    ```bash
    # Create the environment
    python -m venv venv

    # Activate (Windows)
    .\venv\Scripts\activate
    # Activate (macOS/Linux)
    source venv/bin/activate
    ```
3.  **Install Dependencies:**
    ```bash
    pip install -r requirements.txt
    ```
4.  **Configure Environment Variables:**
    Create a file named `.env` in the `backend` folder:
    ```env
    DATABASE_URL = \
    "mysql+pymysql://root:password@localhost:port_number/database_name"
    ```
5.  **Run Database Migrations:**
    ```bash
    # If using Alembic
    alembic upgrade head
    # If using Django
    python manage.py migrate
    ```
6.  **Start the Development Server:**
    ```bash
    # Example for FastAPI
    uvicorn main:app --reload
    ```

---

## 💻 Frontend Setup (React)

The frontend is the user interface that communicates with the Python API.

1.  **Navigate to Directory:**
    ```bash
    cd ../frontend
    ```
2.  **Install Dependencies:**
    ```bash
    npm install
    ```
3.  **Launch the Application:**
    ```bash
    npm run dev
    ```

---

## 🆘 Troubleshooting

| Issue | Likely Cause | Solution |
| :--- | :--- | :--- |
| **"Command not found: python"** | Python not in PATH. | Use `python3` or check your Python installation settings. |
| **"ModuleNotFoundError"** | venv not active. | Re-run the activation command for your OS. |
| **"ECONNREFUSED"** | DB container down. | Run `docker-compose up -d` and check `docker logs`. |
| **Migration Failures** | Schema mismatch. | Ensure `.env` DATABASE_URL is correct and the DB container is healthy. |

---

## 📜 Deployment Notes

To build the project for production:

1.  **Backend:** Use a production WSGI/ASGI server like `gunicorn` or `uvicorn`.
2.  **Frontend:** `npm run build` (Deploy the resulting `dist/` or `build/` folder).
3.  Ensure all environment variables are set in your hosting provider's dashboard.