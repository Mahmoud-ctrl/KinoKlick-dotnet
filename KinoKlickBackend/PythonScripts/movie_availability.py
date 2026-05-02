import psycopg2
from datetime import date
from psycopg2.extras import RealDictCursor

# PostgreSQL connection parameters
DB_CONFIG = {
    'dbname': 'movies',
    'user': 'postgres',
    'password': '1289',
    'host': 'localhost',
    'port': '5432'
}

def update_movie_availability():
    """
    Update is_available status for movies based on release date.
    Movies with release_date <= today are marked as AVAILABLE (released).
    Movies with release_date > today are marked as UNAVAILABLE (not yet released).
    """
    conn = None
    cursor = None
    
    try:
        # Connect to PostgreSQL
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        
        # Get today's date
        today = date.today()
        print(f"Today's date: {today}")
        
        # Mark movies as AVAILABLE if release date is today or in the past
        available_query = """
            UPDATE movies
            SET is_available = TRUE
            WHERE release_date <= %s
            AND is_available = FALSE
        """
        
        cursor.execute(available_query, (today,))
        available_count = cursor.rowcount
        
        # Mark movies as UNAVAILABLE if release date is in the future
        unavailable_query = """
            UPDATE movies
            SET is_available = FALSE
            WHERE release_date > %s
            AND is_available = TRUE
        """
        
        cursor.execute(unavailable_query, (today,))
        unavailable_count = cursor.rowcount
        
        # Commit the changes
        conn.commit()
        
        print(f"\nUpdated {available_count} movie(s) to AVAILABLE (already released).")
        print(f"Updated {unavailable_count} movie(s) to UNAVAILABLE (not yet released).")
        
        # Show statistics
        cursor.execute("SELECT COUNT(*) as total FROM movies")
        total = cursor.fetchone()['total']
        
        cursor.execute("SELECT COUNT(*) as available FROM movies WHERE is_available = TRUE")
        available = cursor.fetchone()['available']
        
        cursor.execute("SELECT COUNT(*) as future FROM movies WHERE release_date > %s", (today,))
        future_releases = cursor.fetchone()['future']
        
        print(f"\nStatistics:")
        print(f"Total movies: {total}")
        print(f"Available movies (released): {available}")
        print(f"Unavailable movies: {total - available}")
        print(f"Future releases: {future_releases}")
        
    except psycopg2.Error as e:
        print(f"Database error: {e}")
        if conn:
            conn.rollback()
    except Exception as e:
        print(f"Error: {e}")
    finally:
        # Close cursor and connection
        if cursor:
            cursor.close()
        if conn:
            conn.close()
        print("\nDatabase connection closed.")

if __name__ == "__main__":
    update_movie_availability()