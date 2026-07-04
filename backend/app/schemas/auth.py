from app.schemas.token import Token
from app.schemas.user import UserResponse


class AuthResponse(Token):
    user: UserResponse
