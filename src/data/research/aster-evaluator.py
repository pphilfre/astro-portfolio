"""Deterministic reference decisions for Aster Financial."""
from .validation import ALLOW, DENY, INSUFFICIENT, validate_request


def combine(checks):
    if any(check is False for check in checks):
        return DENY
    if any(check is None for check in checks):
        return INSUFFICIENT
    return ALLOW


def equal(left, right):
    return None if left is None or right is None else left == right


def clearance(user_level, resource_level):
    if user_level is None or resource_level is None:
        return None
    return user_level >= resource_level


def evaluate(request):
    validate_request(request)
    checks = [request["active"], clearance(request["clearance"], request["classification"])]
    role, action, resource = (request[key] for key in ("role", "action", "resource_type"))
    if role in {"analyst", "manager"} and action == "read" and resource == "customer_record":
        checks.append(equal(request["team"], request["owner_team"]))
    elif role == "auditor" and action == "read" and resource in {"customer_record", "audit_report"}:
        pass
    elif role == "payment_officer" and action == "approve" and resource == "payment":
        checks.append(equal(request["status"], "pending"))
        same_user = equal(request["user_id"], request["created_by"])
        checks.append(None if same_user is None else not same_user)
    else:
        checks.append(False)
    return combine(checks)
