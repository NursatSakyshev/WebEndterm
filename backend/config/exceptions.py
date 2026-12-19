from rest_framework.exceptions import APIException
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Wrap every DRF error in one shape: {"error": {"status", "message", "details"}}."""
    response = exception_handler(exc, context)
    if response is None:
        return None  # unhandled -> Django returns 500

    data = response.data
    if isinstance(data, dict) and "detail" in data:
        message, details = str(data["detail"]), None
    else:
        message, details = "Validation error", data

    response.data = {
        "error": {
            "status": response.status_code,
            "message": message,
            "details": details,
        }
    }
    return response


class Conflict(APIException):
    status_code = 409
    default_detail = "Conflict with the current state of the resource."
    default_code = "conflict"
