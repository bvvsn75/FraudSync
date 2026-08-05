import time
from elastic_transport import ConnectionError as ElasticConnectionError
from elasticsearch import ApiError, Elasticsearch, NotFoundError
from app.config import settings


es = Elasticsearch(settings.elasticsearch_url)


class ElasticsearchUnavailableError(RuntimeError):
    pass


def _api_error_summary(error: ApiError) -> str:
    status = getattr(error, "status_code", "unknown")
    message = getattr(error, "message", None) or error.__class__.__name__
    return f"status {status}: {message}"


def _raise_if_service_error(error: ApiError, action: str) -> None:
    if getattr(error, "status_code", None) in {429, 502, 503, 504}:
        raise ElasticsearchUnavailableError(
            f"Elasticsearch failed while {action} at {settings.elasticsearch_url} "
            f"({_api_error_summary(error)})."
        ) from error


INDEX_MAPPINGS = {
    "transactions": {
        "mappings": {
            "properties": {
                "transaction_id": {"type": "keyword"},
                "user_id": {"type": "keyword"},
                "amount": {"type": "double"},
                "currency": {"type": "keyword"},
                "payment_type": {"type": "keyword"},
                "beneficiary_id": {"type": "keyword"},
                "device_id": {"type": "keyword"},
                "ip": {"type": "ip"},
                "location": {"type": "keyword"},
                "merchant_category": {"type": "keyword"},
                "risk_score": {"type": "integer"},
                "risk_level": {"type": "keyword"},
                "status": {"type": "keyword"},
                "triggered_rules": {"type": "keyword"},
                "scoring_latency_ms": {"type": "double"},
                "timestamp": {"type": "date"}
            }
        }
    },
    "login_events": {
        "mappings": {
            "properties": {
                "event_id": {"type": "keyword"},
                "user_id": {"type": "keyword"},
                "device_id": {"type": "keyword"},
                "ip": {"type": "ip"},
                "success": {"type": "boolean"},
                "location": {"type": "keyword"},
                "is_new_device": {"type": "boolean"},
                "timestamp": {"type": "date"}
            }
        }
    },
    "device_events": {
        "mappings": {
            "properties": {
                "device_id": {"type": "keyword"},
                "first_seen": {"type": "date"},
                "linked_users": {"type": "keyword"},
                "linked_fraud_cases": {"type": "keyword"},
                "risk_tag": {"type": "keyword"},
                "device_reputation_score": {"type": "integer"}
            }
        }
    },
    "beneficiary_events": {
        "mappings": {
            "properties": {
                "beneficiary_id": {"type": "keyword"},
                "received_from_users_30min": {"type": "integer"},
                "total_received_30min": {"type": "double"},
                "high_risk_sources": {"type": "integer"},
                "linked_cases": {"type": "keyword"},
                "mule_score": {"type": "integer"},
                "last_activity": {"type": "date"}
            }
        }
    },
    "fraud_cases": {
        "mappings": {
            "properties": {
                "case_id": {"type": "keyword"},
                "transaction_id": {"type": "keyword"},
                "user_id": {"type": "keyword"},
                "risk_level": {"type": "keyword"},
                "evidence": {"type": "text"},
                "status": {"type": "keyword"},
                "created_by": {"type": "keyword"},
                "created_at": {"type": "date"}
            }
        }
    },
    "audit_logs": {
        "mappings": {
            "properties": {
                "audit_id": {"type": "keyword"},
                "actor": {"type": "keyword"},
                "action": {"type": "keyword"},
                "transaction_id": {"type": "keyword"},
                "details": {"type": "text"},
                "timestamp": {"type": "date"}
            }
        }
    },
    "agent_investigation_summaries": {
        "mappings": {
            "properties": {
                "summary_id": {"type": "keyword"},
                "transaction_id": {"type": "keyword"},
                "entities": {"type": "object"},
                "agent_summary": {"type": "text"},
                "recommended_actions": {"type": "keyword"},
                "confidence": {"type": "double"},
                "created_at": {"type": "date"}
            }
        }
    },
        "workflow_runs": {
        "mappings": {
            "properties": {
                "workflow_id": {"type": "keyword"},
                "transaction_id": {"type": "keyword"},
                "approved_by": {"type": "keyword"},
                "requested_actions": {"type": "keyword"},
                "executed_actions": {"type": "keyword"},
                "failed_actions": {"type": "keyword"},
                "status": {"type": "keyword"},
                "started_at": {"type": "date"},
                "completed_at": {"type": "date"},
                "latency_ms": {"type": "double"},
                "details": {"type": "object"}
            }
        }
    },
    "customer_notifications": {
        "mappings": {
            "properties": {
                "notification_id": {"type": "keyword"},
                "transaction_id": {"type": "keyword"},
                "user_id": {"type": "keyword"},
                "channel": {"type": "keyword"},
                "message": {"type": "text"},
                "status": {"type": "keyword"},
                "created_at": {"type": "date"}
            }
        }
    },
    "analyst_escalations": {
        "mappings": {
            "properties": {
                "escalation_id": {"type": "keyword"},
                "transaction_id": {"type": "keyword"},
                "case_id": {"type": "keyword"},
                "priority": {"type": "keyword"},
                "assigned_team": {"type": "keyword"},
                "reason": {"type": "text"},
                "status": {"type": "keyword"},
                "created_at": {"type": "date"}
            }
        }
    },
    "analyst_notes": {
        "mappings": {
            "properties": {
                "note_id": {"type": "keyword"},
                "transaction_id": {"type": "keyword"},
                "author": {"type": "keyword"},
                "content": {"type": "text"},
                "created_at": {"type": "date"}
            }
        }
    }
}


def wait_for_elasticsearch(max_retries: int = 30) -> None:
    for _ in range(max_retries):
        try:
            if es.ping():
                return
        except ElasticConnectionError:
            pass
        time.sleep(2)

    raise ElasticsearchUnavailableError(
        f"Elasticsearch is not reachable at {settings.elasticsearch_url}. "
        "Start it with `docker compose up -d`, then run `POST /setup/init`."
    )


def create_indexes() -> None:
    wait_for_elasticsearch()

    try:
        for index_name, body in INDEX_MAPPINGS.items():
            if not es.indices.exists(index=index_name):
                es.indices.create(index=index_name, **body)
    except ApiError as error:
        _raise_if_service_error(error, "creating indexes")
        raise
    except ElasticConnectionError as error:
        raise ElasticsearchUnavailableError(
            f"Elasticsearch is not reachable at {settings.elasticsearch_url}."
        ) from error


def delete_indexes() -> None:
    wait_for_elasticsearch()

    try:
        for index_name in INDEX_MAPPINGS.keys():
            if es.indices.exists(index=index_name):
                es.indices.delete(index=index_name)
    except ApiError as error:
        _raise_if_service_error(error, "deleting indexes")
        raise
    except ElasticConnectionError as error:
        raise ElasticsearchUnavailableError(
            f"Elasticsearch is not reachable at {settings.elasticsearch_url}."
        ) from error


def index_document(index: str, document_id: str, body: dict) -> None:
    try:
        es.index(index=index, id=document_id, document=body, refresh=True)
    except ApiError as error:
        _raise_if_service_error(error, f"indexing document into `{index}`")
        raise
    except ElasticConnectionError as error:
        raise ElasticsearchUnavailableError(
            f"Elasticsearch is not reachable at {settings.elasticsearch_url}."
        ) from error


def search(index: str, query: dict, size: int = 10, sort: list | None = None) -> list[dict]:
    try:
        response = es.search(
            index=index,
            query=query,
            size=size,
            sort=sort
        )
    except NotFoundError:
        return []
    except ApiError as error:
        _raise_if_service_error(error, f"searching `{index}`")
        raise
    except ElasticConnectionError as error:
        raise ElasticsearchUnavailableError(
            f"Elasticsearch is not reachable at {settings.elasticsearch_url}."
        ) from error

    return [hit["_source"] for hit in response["hits"]["hits"]]


def update_document(index: str, document_id: str, body: dict) -> None:
    try:
        es.update(index=index, id=document_id, doc=body, refresh=True)
    except ApiError as error:
        _raise_if_service_error(error, f"updating document in `{index}`")
        raise
    except ElasticConnectionError as error:
        raise ElasticsearchUnavailableError(
            f"Elasticsearch is not reachable at {settings.elasticsearch_url}."
        ) from error
