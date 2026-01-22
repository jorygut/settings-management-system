from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Any, Optional
import sqlite3
import json
import uuid
from contextlib import contextmanager

# Initialize app
app = FastAPI(title="Settings Management API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure Database path
DATABASE = "/data/settings.db"

# Initialize Database
# uuid: unique identifier
# data: JSON schema for stored data
# created_at: created timestamp
# updated_at: last updated timestamp
def init_db():
    with get_db() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                uid TEXT PRIMARY KEY,
                data TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)

# Create database connection
@contextmanager
def get_db():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()

#  POST/PUT request for new setting
# data: json object representing new setting
class SettingsCreate(BaseModel):
    data: Any

# Return object for single object request
# uid: identifier
# data: stored JSON data
# created_at: timestamp when created
# updated_at: timestamp for last update
class SettingsResponse(BaseModel):
    uid: str
    data: Any
    created_at: str
    updated_at: str

# Return object for all settings GET request
# items: all settings in array
# total: number of settings
# page_size: requested page number
# total_pages: number of all stored pages
class PaginatedResponse(BaseModel):
    items: list[SettingsResponse]
    total: int
    page: int
    page_size: int
    total_pages: int

# Start server
@app.on_event("startup")
def startup():
    init_db()

# Add json item to database
@app.post("/settings", response_model=SettingsResponse, status_code=201)
def create_settings(settings: SettingsCreate):
    uid = str(uuid.uuid4())
    data_json = json.dumps(settings.data)
    
    with get_db() as conn:
        conn.execute(
            "INSERT INTO settings (uid, data) VALUES (?, ?)",
            (uid, data_json)
        )
        row = conn.execute(
            "SELECT * FROM settings WHERE uid = ?", (uid,)
        ).fetchone()
    
    return SettingsResponse(
        uid=row["uid"],
        data=json.loads(row["data"]),
        created_at=row["created_at"],
        updated_at=row["updated_at"]
    )

# Get all settings 
@app.get("/settings", response_model=PaginatedResponse)
def read_all_settings(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=100)
):
    offset = (page - 1) * page_size
    
    with get_db() as conn:
        total = conn.execute("SELECT COUNT(*) FROM settings").fetchone()[0]
        rows = conn.execute(
            "SELECT * FROM settings ORDER BY created_at DESC LIMIT ? OFFSET ?",
            (page_size, offset)
        ).fetchall()
    
    items = [
        SettingsResponse(
            uid=row["uid"],
            data=json.loads(row["data"]),
            created_at=row["created_at"],
            updated_at=row["updated_at"]
        )
        for row in rows
    ]
    
    total_pages = (total + page_size - 1) // page_size if total > 0 else 1
    
    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages
    )

# Get settings for specific uid
@app.get("/settings/{uid}", response_model=SettingsResponse)
def read_settings(uid: str):
    with get_db() as conn:
        row = conn.execute(
            "SELECT * FROM settings WHERE uid = ?", (uid,)
        ).fetchone()
    
    if not row:
        raise HTTPException(status_code=404, detail="Settings not found")
    
    return SettingsResponse(
        uid=row["uid"],
        data=json.loads(row["data"]),
        created_at=row["created_at"],
        updated_at=row["updated_at"]
    )

# Check if a setting exists
@app.put("/settings/{uid}", response_model=SettingsResponse)
def update_settings(uid: str, settings: SettingsCreate):
    with get_db() as conn:
        existing = conn.execute(
            "SELECT * FROM settings WHERE uid = ?", (uid,)
        ).fetchone()
        
        if not existing:
            raise HTTPException(status_code=404, detail="Settings not found")
        
        data_json = json.dumps(settings.data)
        conn.execute(
            "UPDATE settings SET data = ?, updated_at = CURRENT_TIMESTAMP WHERE uid = ?",
            (data_json, uid)
        )
        row = conn.execute(
            "SELECT * FROM settings WHERE uid = ?", (uid,)
        ).fetchone()
    
    return SettingsResponse(
        uid=row["uid"],
        data=json.loads(row["data"]),
        created_at=row["created_at"],
        updated_at=row["updated_at"]
    )

# Delete setting
@app.delete("/settings/{uid}", status_code=204)
def delete_settings(uid: str):
    with get_db() as conn:
        conn.execute("DELETE FROM settings WHERE uid = ?", (uid,))
    return None
