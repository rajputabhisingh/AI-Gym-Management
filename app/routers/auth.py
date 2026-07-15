from fastapi import APIRouter, HTTPException, Depends

from ..config import get_supabase_client, get_supabase_admin
from ..schemas import SignupRequest, LoginRequest, TokenResponse, ProfileOut
from ..auth import get_current_user

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/signup", response_model=ProfileOut, status_code=201)
def signup(payload: SignupRequest):
    supabase = get_supabase_client()
    try:
        result = supabase.auth.sign_up({
            "email": payload.email,
            "password": payload.password,
            "options": {
                "data": {
                    "full_name": payload.full_name,
                    "phone": payload.phone,
                    "role": payload.role.value,
                }
            },
        })
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

    if not result.user:
        raise HTTPException(status_code=400, detail="Signup failed")

    # DB trigger `handle_new_user` already inserted the profile row
    admin = get_supabase_admin()
    res = admin.table("profiles").select("*").eq("id", result.user.id).single().execute()
    return ProfileOut(**res.data)


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest):
    supabase = get_supabase_client()
    try:
        result = supabase.auth.sign_in_with_password({
            "email": payload.email,
            "password": payload.password,
        })
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if not result.session:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    admin = get_supabase_admin()
    res = admin.table("profiles").select("*").eq("id", result.user.id).single().execute()
    if not res.data:
        raise HTTPException(status_code=404, detail="Profile not found")

    return TokenResponse(
        access_token=result.session.access_token,
        refresh_token=result.session.refresh_token,
        profile=ProfileOut(**res.data),
    )


@router.get("/me", response_model=ProfileOut)
def me(current_user: ProfileOut = Depends(get_current_user)):
    return current_user
