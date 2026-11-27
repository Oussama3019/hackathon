"""Reset the demo database from SQL. Run with python -m app.seed."""
from .bootstrap import reset_and_seed

if __name__ == "__main__":
    reset_and_seed()
    print("Database reset with demo data.")
