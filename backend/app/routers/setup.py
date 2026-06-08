from fastapi import APIRouter
from app.elastic_client import create_indexes, delete_indexes
from app.seed_data import seed_demo_data

router = APIRouter(prefix="/setup", tags=["Setup"])


@router.post("/init")
def init_system():
    create_indexes()
    seed_demo_data()

    return {
        "status": "ok",
        "message": "Indexes created and demo data seeded."
    }


@router.post("/reset")
def reset_system():
    delete_indexes()
    create_indexes()
    seed_demo_data()

    return {
        "status": "ok",
        "message": "Indexes reset and demo data seeded."
    }