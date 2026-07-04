from fastapi import Depends, HTTPException, status

from app.core.security import decode_access_token
from app.schemas.token import TokenPayload
from app.schemas.user import UserResponse
from app.services.user_service import UserService


async def get_current_user(token_payload: TokenPayload = Depends(decode_access_token)) -> UserResponse:
    user = await UserService.get_user_by_id(token_payload.sub)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authenticated user no longer exists.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user
