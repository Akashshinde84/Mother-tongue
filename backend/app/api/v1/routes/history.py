from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel

from app.api.dependencies import get_current_user
from app.schemas.translation import HistoryCreate, HistoryItem
from app.schemas.user import UserResponse
from app.services.history_service import HistoryService

router = APIRouter()


class DeleteHistoryResponse(BaseModel):
    message: str


@router.post("", response_model=HistoryItem, status_code=status.HTTP_201_CREATED)
async def create_history_item(payload: HistoryCreate, current_user: UserResponse = Depends(get_current_user)):
    return await HistoryService.create_history_item(current_user.id, payload)


@router.get("", response_model=list[HistoryItem])
async def list_history_items(limit: int = 20, current_user: UserResponse = Depends(get_current_user)):
    if limit < 1 or limit > 100:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Limit must be between 1 and 100.")
    return await HistoryService.list_history_items(current_user.id, limit=limit)


@router.delete("/{item_id}", response_model=DeleteHistoryResponse)
async def delete_history_item(item_id: str, current_user: UserResponse = Depends(get_current_user)):
    try:
        return await HistoryService.delete_history_item(current_user.id, item_id)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=str(exc)) from exc
