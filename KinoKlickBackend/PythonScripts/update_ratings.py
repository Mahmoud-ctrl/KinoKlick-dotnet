import requests
import psycopg2
from time import sleep
from datetime import datetime

api_key = '1709edde126519066e426b1ffecaad20'
base_url = 'https://api.themoviedb.org/3'

# PostgreSQL connection parameters
DB_CONFIG = {
    'dbname': 'movies',
    'user': 'postgres',
    'password': '1289',
    'host': 'localhost',
    'port': '5432'
}

def get_db_connection():
    """Create and return a database connection"""
    return psycopg2.connect(**DB_CONFIG)

def get_all_movie_ids(conn):
    """Fetch all movie IDs from the database"""
    cursor = conn.cursor()
    cursor.execute('SELECT id, title FROM movies ORDER BY id')
    movies = cursor.fetchall()
    cursor.close()
    return movies

def fetch_updated_rating(movie_id):
    """Fetch updated rating from TMDb API"""
    try:
        endpoint = f'{base_url}/movie/{movie_id}'
        params = {'api_key': api_key, 'language': 'en-US'}
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()
        
        return {
            'id': data['id'],
            'rating': data['vote_average'],
            'vote_count': data['vote_count']
        }
    except requests.exceptions.RequestException as e:
        print(f"  ✗ Error fetching rating for movie ID {movie_id}: {e}")
        return None

def update_movie_rating(movie_id, new_rating, conn):
    """Update movie rating in the database"""
    try:
        cursor = conn.cursor()
        update_query = '''
            UPDATE movies 
            SET rating = %s
            WHERE id = %s
        '''
        cursor.execute(update_query, (new_rating, movie_id))
        conn.commit()
        cursor.close()
        return True
    except Exception as e:
        print(f"  ✗ Error updating rating: {e}")
        conn.rollback()
        return False

def main():
    """Main function to update movie ratings"""
    conn = get_db_connection()
    
    try:
        # Get all movies from database
        movies = get_all_movie_ids(conn)
        total_movies = len(movies)
        print(f"Found {total_movies} movies in database\n")
        print(f"{'='*60}")
        
        updated_count = 0
        unchanged_count = 0
        error_count = 0
        
        for idx, (movie_id, title) in enumerate(movies, 1):
            print(f"\n[{idx}/{total_movies}] Processing: {title} (ID: {movie_id})")
            
            # Get current rating from database
            cursor = conn.cursor()
            cursor.execute('SELECT rating FROM movies WHERE id = %s', (movie_id,))
            result = cursor.fetchone()
            cursor.close()
            old_rating = result[0] if result else None
            
            # Fetch updated rating from API
            rating_data = fetch_updated_rating(movie_id)
            
            if not rating_data:
                error_count += 1
                sleep(0.5)
                continue
            
            new_rating = rating_data['rating']
            vote_count = rating_data['vote_count']
            
            # Check if rating changed
            if old_rating == new_rating:
                print(f"  ○ Rating unchanged: {old_rating} ({vote_count} votes)")
                unchanged_count += 1
            else:
                # Update the rating
                if update_movie_rating(movie_id, new_rating, conn):
                    print(f"  ✓ Rating updated: {old_rating} → {new_rating} ({vote_count} votes)")
                    updated_count += 1
                else:
                    error_count += 1
            
            # Rate limiting - be nice to the API
            sleep(0.3)
        
        # Print summary
        print(f"\n{'='*60}")
        print(f"Summary:")
        print(f"  Total movies processed: {total_movies}")
        print(f"  Ratings updated: {updated_count}")
        print(f"  Ratings unchanged: {unchanged_count}")
        print(f"  Errors: {error_count}")
        print(f"{'='*60}")
        
    except Exception as e:
        print(f"\nFatal error: {e}")
    finally:
        conn.close()
        print("\nDatabase connection closed")

if __name__ == "__main__":
    print("="*60)
    print("Movie Ratings Update Script")
    print(f"Started at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("="*60)
    main()
    print(f"\nCompleted at: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")