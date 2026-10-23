"""Business logic. Each service picks the Hugging Face model when it is loaded
and otherwise a built-in "lite" algorithm, and returns plain dicts that match
the response schemas in `database.schema`."""
