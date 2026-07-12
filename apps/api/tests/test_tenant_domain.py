from app.modules.tenants.domain.entities import Tenant, TenantStatus, TenantType
from app.shared.errors import DomainError


def test_inactive_tenant_cannot_accept_requests() -> None:
    tenant = Tenant(
        tenant_id="tenant-id",
        name="Suspended Clinic",
        slug="suspended-clinic",
        tenant_type=TenantType.CLINIC,
        status=TenantStatus.SUSPENDED,
    )

    assert tenant.can_accept_requests() is False

    try:
        tenant.require_active()
    except DomainError as error:
        assert error.code == "tenant_inactive"
        assert error.status_code == 403
    else:
        raise AssertionError("Expected an inactive tenant to be rejected")
