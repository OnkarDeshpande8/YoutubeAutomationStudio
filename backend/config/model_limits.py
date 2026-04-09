MODEL_LIMITS = {
    "gemini-2.0-flash": {
        "rpm": 5,
        "tpm": 250000,
        "rpd": 20
    },
    "gemini-2.0-flash-lite": {
        "rpm": 10,
        "tpm": 250000,
        "rpd": 20
    },
    "gemini-2.0-flash-tts": {
        "rpm": 3,
        "tpm": 10000,
        "rpd": 10
    },
    "imagen-4.0-generate-001": {
        "rpm": -1,
        "tpm": -1,
        "rpd": 25  # Shared pool
    },
    "imagen-4.0-ultra-generate-001": {
        "rpm": -1,
        "tpm": -1,
        "rpd": 25  # Shared pool
    },
    "imagen-4.0-fast-generate-001": {
        "rpm": -1,
        "tpm": -1,
        "rpd": 25  # Shared pool
    }
}

SHARED_QUOTA_GROUPS = {
    "image": ["imagen-4.0-generate-001", "imagen-4.0-ultra-generate-001", "imagen-4.0-fast-generate-001"]
}
