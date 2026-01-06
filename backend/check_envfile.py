from pathlib import Path
from dotenv import dotenv_values


def main() -> None:
    base_dir = Path(__file__).resolve().parent
    env_path = base_dir / ".env"
    print("BASE_DIR:", base_dir)
    print("Env path:", env_path)
    print("Exists:", env_path.exists())
    values = dotenv_values(env_path)
    print("Values:", values)


if __name__ == "__main__":
    main()
