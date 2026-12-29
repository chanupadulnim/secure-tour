
import os
from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.errors import PyMongoError

load_dotenv(override=True)

MONGODB_URI = os.getenv("MONGODB_URI")
DATABASE_NAME = os.getenv("MONGODB_DATABASE", "TouristSafetyDB")

def main():
    client = None

    try:
        if not MONGODB_URI:
            raise ValueError("MONGODB_URI is missing from the .env file.")

        client = MongoClient(
            MONGODB_URI,
            serverSelectionTimeoutMS=20000
        )

        client.admin.command("ping")

        database = client[DATABASE_NAME]

        print("\nMongoDB connection successful!")
        print(f"Database: {DATABASE_NAME}")
        print("\nExisting collections:")

        for collection_name in database.list_collection_names():
            count = database[collection_name].count_documents({})
            print(f"- {collection_name}: {count} documents")

    except (PyMongoError, ValueError) as error:
        print(f"\nDatabase test failed: {error}")

    finally:
        if client:
            client.close()

if __name__ == "__main__":
    main()
