import os
from dotenv import load_dotenv

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
# SUPABASE_SERVICE_ROLE_KEY é o nome antigo; sai quando o Render e os .env passarem ao novo.
SUPABASE_SECRET_KEY = os.getenv("SUPABASE_SECRET_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY")
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET")
DEFAULT_TIER = os.getenv("DEFAULT_TIER", "gen9ou")
SMOGON_STATS_TABLE = "smogon_stats"
# Origens autorizadas a chamar a API a partir do browser (CORS), separadas por vírgula.
# Ex.: ALLOWED_ORIGINS=https://smearglepediaa.netlify.app,http://localhost:5173
ALLOWED_ORIGINS = [
    o.strip().rstrip("/")
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]

if not SUPABASE_URL or not SUPABASE_SECRET_KEY:
    raise ValueError("SUPABASE_URL e SUPABASE_SECRET_KEY devem estar definidas no .env")
