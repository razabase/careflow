from pathlib import Path


def test_health_endpoints_are_registered_in_v1_router() -> None:
    source = Path("src/app/api/v1/router.py").read_text(encoding="utf-8")
    assert "health_router" in source


def test_production_dependencies_are_declared() -> None:
    project = Path("pyproject.toml").read_text(encoding="utf-8")
    for dependency in ("fastapi", "beanie", "motor", "redis", "celery"):
        assert dependency in project
