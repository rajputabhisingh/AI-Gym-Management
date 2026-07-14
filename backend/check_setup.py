"""
Pre-flight check — run this BEFORE `uvicorn app.main:app --reload`.

Usage (must run from the `backend/` folder):
    python check_setup.py
"""
import sys


def main():
    print("1. Checking .env is loadable...")
    try:
        from app.config import get_settings
        settings = get_settings()
        print("   OK — SUPABASE_URL:", settings.SUPABASE_URL)
    except Exception as e:
        print("   FAILED:", e)
        sys.exit(1)

    print("2. Checking Supabase connection (profiles table)...")
    try:
        from app.config import get_supabase_admin
        admin = get_supabase_admin()
        res = admin.table("profiles").select("id").limit(1).execute()
        print(f"   OK — profiles table reachable ({len(res.data)} row(s) returned)")
    except Exception as e:
        print("   FAILED:", e)
        print("   -> Did you run supabase/schema.sql in the Supabase SQL Editor?")
        sys.exit(1)

    print("\nAll checks passed. Safe to run: uvicorn app.main:app --reload")


if __name__ == "__main__":
    main()
