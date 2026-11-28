import sqlite3, json, os
from pathlib import Path
from ..core.config import DB_PATH
from ..core.utils import now_iso

SCHEMA = """
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  national_id TEXT,
  business TEXT,
  city TEXT,
  risk_profile TEXT DEFAULT 'normal',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS face_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  descriptor TEXT NOT NULL,
  quality REAL DEFAULT 0,
  created_at TEXT NOT NULL,
  FOREIGN KEY(member_id) REFERENCES members(id)
);
CREATE TABLE IF NOT EXISTS savings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  type TEXT NOT NULL, -- deposit/withdrawal
  note TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY(member_id) REFERENCES members(id)
);
CREATE TABLE IF NOT EXISTS loans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  duration_months INTEGER NOT NULL,
  interest_rate REAL NOT NULL,
  status TEXT NOT NULL, -- pending/approved/rejected/active/repaid
  reason TEXT,
  approved_by TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(member_id) REFERENCES members(id)
);
CREATE TABLE IF NOT EXISTS repayments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  loan_id INTEGER NOT NULL,
  amount REAL NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY(loan_id) REFERENCES loans(id)
);
CREATE TABLE IF NOT EXISTS transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  kind TEXT NOT NULL,
  amount REAL,
  status TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY(member_id) REFERENCES members(id)
);
CREATE TABLE IF NOT EXISTS agent_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER,
  agent TEXT NOT NULL,
  input TEXT,
  output TEXT,
  created_at TEXT NOT NULL
);
"""

def get_conn():
    Path(DB_PATH).parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute('PRAGMA foreign_keys=ON')
    return conn

def init_db():
    conn=get_conn()
    try:
        conn.executescript(SCHEMA)
        conn.commit()
        seed_if_empty(conn)
    finally:
        conn.close()

def row_to_dict(r):
    return dict(r) if r is not None else None

def seed_if_empty(conn):
    cur=conn.execute('SELECT COUNT(*) as c FROM members')
    if cur.fetchone()['c']>0:
        return
    now=now_iso()
    members=[
        ('Amina Kabila','+243810000101','KIN-1001','Petite commerçante','Kinshasa','bon_payeur'),
        ('Jean-Pierre Mbala','+243810000102','KIN-1002','Vendeur kiosque','Kinshasa','retard_recent'),
        ('Clarisse Nzuzi','+243810000103','KIN-1003','Coiffeuse','Matadi','petit_commercant'),
        ('Patrick Ilunga','+243810000104','KIN-1004','Transport moto','Lubumbashi','a_verifier'),
    ]
    for m in members:
        conn.execute('INSERT INTO members(full_name,phone,national_id,business,city,risk_profile,created_at) VALUES(?,?,?,?,?,?,?)', (*m,now))
    # Savings
    savings=[
        (1,120,'deposit','Épargne initiale',now),(1,80,'deposit','Vente semaine',now),(1,50,'deposit','Épargne',now),
        (2,60,'deposit','Épargne initiale',now),(2,30,'deposit','Dépôt',now),
        (3,40,'deposit','Épargne initiale',now),(3,25,'deposit','Épargne',now),(3,20,'deposit','Épargne',now),
        (4,30,'deposit','Ouverture',now)
    ]
    for s in savings:
        conn.execute('INSERT INTO savings(member_id,amount,type,note,created_at) VALUES(?,?,?,?,?)',s)
        conn.execute('INSERT INTO transactions(member_id,kind,amount,status,details,created_at) VALUES(?,?,?,?,?,?)',(s[0],'savings_deposit',s[1],'completed',s[3],s[4]))
    # Loans
    loans=[
        (1,200,3,5.0,'repaid','Bon historique','system',now,now),
        (2,150,3,6.0,'active','Retard récent','agent_demo',now,now),
        (3,100,2,5.0,'pending','Demande en cours',None,now,now),
    ]
    for l in loans:
        conn.execute('INSERT INTO loans(member_id,amount,duration_months,interest_rate,status,reason,approved_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?)',l)
        conn.execute('INSERT INTO transactions(member_id,kind,amount,status,details,created_at) VALUES(?,?,?,?,?,?)',(l[0],'loan_'+l[4],l[1],l[4],l[5],now))
    # Repayments for active/repaid
    conn.execute('INSERT INTO repayments(loan_id,amount,created_at) VALUES(?,?,?)',(1,210,now))
    conn.execute('INSERT INTO repayments(loan_id,amount,created_at) VALUES(?,?,?)',(2,50,now))
    conn.commit()
