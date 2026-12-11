class AppError(Exception):
    status_code: int = 400
    detail: str = "Bad request"

    def __init__(self, detail: str | None = None) -> None:
        message = detail if detail is not None else self.detail
        super().__init__(message)
        self.detail = message


class NotFoundError(AppError):
    status_code = 404
    detail = "Resource not found"


class ConflictError(AppError):
    status_code = 409
    detail = "Conflict"


class ForbiddenError(AppError):
    status_code = 403
    detail = "Forbidden"


class UnauthorizedError(AppError):
    status_code = 401
    detail = "Not authenticated"
