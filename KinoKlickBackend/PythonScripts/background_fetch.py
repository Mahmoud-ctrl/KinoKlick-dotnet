import psycopg2
import requests
import time
from typing import Optional

# TMDB API Configuration
API_KEY = '1709edde126519066e426b1ffecaad20'
BASE_URL = 'https://api.themoviedb.org/3'

# PostgreSQL connection parameters
DB_CONFIG = {
    'dbname': 'movies',
    'user': 'postgres',
    'password': '1289',
    'host': 'localhost',
    'port': '5432'
}

def get_background_image(movie_title: str, movie_id: Optional[int] = None) -> Optional[str]:
    """
    Fetch background image (backdrop) from TMDB for a given movie.
    
    Args:
        movie_title: The title of the movie
        movie_id: Optional TMDB movie ID if already known
        
    Returns:
        URL of the background image or None if not found
    """
    try:
        # If we don't have the TMDB ID, search for the movie first
        if movie_id is None:
            search_url = f"{BASE_URL}/search/movie"
            search_params = {
                'api_key': API_KEY,
                'query': movie_title,
                'language': 'en-US'
            }
            
            search_response = requests.get(search_url, params=search_params)
            search_response.raise_for_status()
            search_data = search_response.json()
            
            if not search_data.get('results'):
                print(f"  ⚠️  No results found for: {movie_title}")
                return None
            
            movie_id = search_data['results'][0]['id']
        
        # Get movie details including backdrop
        movie_url = f"{BASE_URL}/movie/{movie_id}"
        movie_params = {
            'api_key': API_KEY,
            'language': 'en-US'
        }
        
        movie_response = requests.get(movie_url, params=movie_params)
        movie_response.raise_for_status()
        movie_data = movie_response.json()
        
        backdrop_path = movie_data.get('backdrop_path')
        
        if backdrop_path:
            # TMDB image base URL (w1280 for high quality)
            background_url = f"https://image.tmdb.org/t/p/w1280{backdrop_path}"
            return background_url
        else:
            print(f"  ⚠️  No backdrop found for: {movie_title}")
            return None
            
    except requests.exceptions.RequestException as e:
        print(f"  ❌ Error fetching data for {movie_title}: {e}")
        return None
    except Exception as e:
        print(f"  ❌ Unexpected error for {movie_title}: {e}")
        return None

def fetch_and_update_backgrounds(batch_size: int):
    """
    Fetch background images for movies without them and update the database.
    
    Args:
        batch_size: Number of movies to process in this run
    """
    conn = None
    cursor = None
    
    try:
        # Connect to PostgreSQL
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # Get movies without background images
        cursor.execute("""
            SELECT id, title 
            FROM movies 
            WHERE background_image IS NULL OR background_image = ''
            ORDER BY id
            LIMIT %s
        """, (batch_size,))
        
        movies = cursor.fetchall()
        total_movies = len(movies)
        
        if total_movies == 0:
            print("✅ No movies found without background images!")
            return
        
        print(f"\n🎬 Found {total_movies} movies without background images")
        print(f"📥 Processing {total_movies} movies...\n")
        
        success_count = 0
        failed_count = 0
        
        for idx, (movie_id, title) in enumerate(movies, 1):
            print(f"[{idx}/{total_movies}] Processing: {title}")
            
            background_url = get_background_image(title)
            
            if background_url:
                # Update the database
                cursor.execute("""
                    UPDATE movies 
                    SET background_image = %s 
                    WHERE id = %s
                """, (background_url, movie_id))
                conn.commit()
                
                print(f"  ✅ Updated successfully!")
                success_count += 1
            else:
                failed_count += 1
            
            # Rate limiting: TMDB allows 50 requests per second
            # We'll be conservative with 10 requests per second
            time.sleep(0.1)
            
            # Progress update every 10 movies
            if idx % 10 == 0:
                print(f"\n--- Progress: {idx}/{total_movies} processed ---\n")
        
        print(f"\n" + "="*50)
        print(f"📊 SUMMARY")
        print(f"="*50)
        print(f"✅ Successfully updated: {success_count}")
        print(f"❌ Failed: {failed_count}")
        print(f"📈 Total processed: {total_movies}")
        print(f"="*50 + "\n")
        
    except psycopg2.Error as e:
        print(f"\n❌ Database error: {e}")
        if conn:
            conn.rollback()
    except Exception as e:
        print(f"\n❌ Unexpected error: {e}")
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

def get_movies_without_background_count():
    """Get the total count of movies without background images."""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT COUNT(*) 
            FROM movies 
            WHERE background_image IS NULL OR background_image = ''
        """)
        
        count = cursor.fetchone()[0]
        
        cursor.close()
        conn.close()
        
        return count
    except Exception as e:
        print(f"❌ Error getting count: {e}")
        return 0

def main():
    """Main function to run the background image fetcher."""
    print("\n" + "="*50)
    print("🎬 TMDB Background Image Fetcher")
    print("="*50 + "\n")
    
    # Get total count of movies without backgrounds
    total_without_bg = get_movies_without_background_count()
    print(f"📊 Total movies without background images: {total_without_bg}\n")
    
    if total_without_bg == 0:
        print("✅ All movies already have background images!")
        return
    
    # Ask user how many to process
    while True:
        try:
            batch_size = int(input(f"How many movies do you want to process? (1-{total_without_bg}): "))
            
            if 1 <= batch_size <= total_without_bg:
                break
            else:
                print(f"⚠️  Please enter a number between 1 and {total_without_bg}")
        except ValueError:
            print("⚠️  Please enter a valid number")
    
    # Confirm before proceeding
    confirm = input(f"\n🔄 Process {batch_size} movies? (yes/no): ").lower()
    
    if confirm in ['yes', 'y']:
        print("\n🚀 Starting process...\n")
        fetch_and_update_backgrounds(batch_size)
    else:
        print("\n❌ Process cancelled")

if __name__ == "__main__":
    main()