import base64, os
from datetime import datetime, timedelta
from typing import Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBasic, HTTPBasicCredentials, HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
from core.config import settings

basic_auth = HTTPBasic()
bearer_auth = HTTPBearer(auto_error=False)
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 72


def gen_secret(length: int = 32) -> str:
    return base64.b32encode(os.urandom(length))[:length].decode("utf8").lower()


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta or timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, settings.secret_key, algorithm=ALGORITHM)


def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, settings.secret_key, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")


def get_annotator_id_from_token(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_auth),
) -> int:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Not authenticated")
    payload = decode_token(credentials.credentials)
    annotator_id = payload.get("annotator_id")
    if annotator_id is None:
        raise HTTPException(status_code=401, detail="Invalid token payload")
    return int(annotator_id)


def verify_admin(credentials: HTTPBasicCredentials = Depends(basic_auth)):
    if credentials.username != "admin" or credentials.password != settings.admin_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect credentials",
            headers={"WWW-Authenticate": "Basic"},
        )
    return credentials.username
