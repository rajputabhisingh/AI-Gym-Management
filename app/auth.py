from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from supabase import create_client, Client

from .config import get_settings, get_supabase_admin
from .schemas import ProfileOut, UserRole

bearer_scheme = HTTPBearer()


def decode_supabase_jwt(token: str) -> dict:
    settings = get_settings()
    try:
        return jwt.decode(
            token,
            settings.SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            audience="authenticated",
        )
    except JWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
        )


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> ProfileOut:
    payload = decode_supabase_jwt(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token payload")

    admin = get_supabase_admin()
    res = admin.table("profiles").select("*").eq("id", user_id).single().execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Profile not found")

    return ProfileOut(**res.data)


def get_user_client(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> Client:
    """Supabase client scoped to the caller's own identity (via their access token).
    Every query made through this client is filtered by RLS as that user —
    ownership checks don't need to be re-implemented in Python."""
    decode_supabase_jwt(credentials.credentials)  # 401s on bad/expired token
    settings = get_settings()
    client = create_client(settings.SUPABASE_URL, settings.SUPABASE_ANON_KEY)
    client.postgrest.auth(credentials.credentials)
    return client


def require_role(*allowed_roles: UserRole):
    """Usage: Depends(require_role(UserRole.owner))"""
    def _guard(user: ProfileOut = Depends(get_current_user)) -> ProfileOut:
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Requires role: {', '.join(r.value for r in allowed_roles)}",
            )
        return user
    return _guard
