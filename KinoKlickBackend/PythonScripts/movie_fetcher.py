import requests
import psycopg2
from psycopg2.extras import execute_values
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

# Streaming servers to check
STREAMING_SERVERS = [
    "https://vidlink.pro/movie/{movie_id}?primaryColor=63b8bc&secondaryColor=a2a2a2&iconColor=eefdec&icons=default&player=default&title=true&poster=true&autoplay=false&nextbutton=false",
    "https://www.vidking.net/embed/movie/{movie_id}"
]

def get_db_connection():
    """Create and return a database connection"""
    return psycopg2.connect(**DB_CONFIG)

def is_movie_released(release_date):
    """Check if movie has been released (not in the future)"""
    if not release_date:
        return False
    try:
        release_dt = datetime.strptime(release_date, '%Y-%m-%d')
        return release_dt <= datetime.now()
    except ValueError:
        return False

def check_movie_streaming_availability(movie_id, timeout=5):
    """Check if movie is available on at least one streaming server"""
    for server_url in STREAMING_SERVERS:
        url = server_url.format(movie_id=movie_id)
        try:
            response = requests.head(url, timeout=timeout, allow_redirects=True)
            # Consider movie available if we get a successful response
            if response.status_code == 200:
                print(f"  ✓ Movie available on streaming server")
                return True
        except requests.exceptions.RequestException:
            continue
    return False

def fetch_movie_data(movie_id):
    """Fetch movie data from TMDb API"""
    try:
        endpoint = f'{base_url}/movie/{movie_id}'
        params = {'api_key': api_key, 'language': 'en-US'}
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()

        movie_data = {
            'id': data['id'],
            'title': data['title'],
            'genres': ', '.join([genre['name'] for genre in data['genres']]),
            'release_date': data['release_date'] if data['release_date'] else None,
            'rating': data['vote_average'],
            'duration': f"{data['runtime']//60}h {data['runtime']%60}m" if data['runtime'] else None,
            'overview': data['overview'],
            'poster_path': f"https://image.tmdb.org/t/p/w500{data['poster_path']}" if data['poster_path'] else None
        }

        # Fetch cast information
        credits_endpoint = f'{base_url}/movie/{movie_id}/credits'
        credits_response = requests.get(credits_endpoint, params=params)
        credits_response.raise_for_status()
        credits_data = credits_response.json()

        top_billed_cast = []
        cast_images = []
        for cast in credits_data['cast'][:5]:
            top_billed_cast.append(cast['name'])
            if cast['profile_path']:
                cast_images.append(f"https://image.tmdb.org/t/p/w500{cast['profile_path']}")

        movie_data['top_billed_cast'] = ', '.join(top_billed_cast)
        movie_data['cast_images'] = ', '.join(cast_images)

        return movie_data
    except requests.exceptions.RequestException as e:
        print(f"Error fetching movie ID {movie_id}: {e}")
        return None

def save_to_database(movie_data, conn):
    """Save movie data to PostgreSQL database"""
    try:
        cursor = conn.cursor()
        insert_query = '''
            INSERT INTO movies (id, title, genres, release_date, rating, duration, 
                              overview, poster_path, top_billed_cast, cast_images,
                              top_billed_cast_names, trailer_link, background_image, is_available)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
                title = EXCLUDED.title,
                genres = EXCLUDED.genres,
                release_date = EXCLUDED.release_date,
                rating = EXCLUDED.rating,
                duration = EXCLUDED.duration,
                overview = EXCLUDED.overview,
                poster_path = EXCLUDED.poster_path,
                top_billed_cast = EXCLUDED.top_billed_cast,
                cast_images = EXCLUDED.cast_images,
                top_billed_cast_names = EXCLUDED.top_billed_cast_names,
                trailer_link = EXCLUDED.trailer_link,
                background_image = EXCLUDED.background_image,
                is_available = EXCLUDED.is_available
        '''
        cursor.execute(insert_query, (
            movie_data['id'],
            movie_data['title'],
            movie_data['genres'],
            movie_data['release_date'],
            movie_data['rating'],
            movie_data['duration'],
            movie_data['overview'],
            movie_data['poster_path'],
            movie_data['top_billed_cast'],
            movie_data['cast_images'],
            movie_data.get('top_billed_cast_names'),
            movie_data.get('trailer_link'),
            movie_data.get('background_image'),
            movie_data.get('is_available', True)
        ))
        conn.commit()
        cursor.close()
    except Exception as e:
        print(f"Error saving movie data: {e}")
        conn.rollback()

def movie_exists(movie_id, conn):
    """Check if a movie ID already exists in the database"""
    cursor = conn.cursor()
    cursor.execute('SELECT 1 FROM movies WHERE id = %s', (movie_id,))
    exists = cursor.fetchone() is not None
    cursor.close()
    return exists

def fetch_popular_movie_ids(conn, count=500):
    """Fetch popular movies that don't exist in the database"""
    movie_ids = []
    page = 1
    
    while len(movie_ids) < count:
        endpoint = f'{base_url}/movie/popular'
        params = {'api_key': api_key, 'language': 'en-US', 'page': page}
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()
        
        for movie in data['results']:
            movie_id = movie['id']
            if not movie_exists(movie_id, conn):
                movie_ids.append(movie_id)
            if len(movie_ids) >= count:
                break
        page += 1
        sleep(1)
    
    return movie_ids

def main():
    """Main function to fetch and save movie data"""
    conn = get_db_connection()
    
    try:
        movie_ids = fetch_popular_movie_ids(conn, count=500)
        print(f"Found {len(movie_ids)} new movies to fetch\n")
        
        saved_count = 0
        skipped_count = 0
        
        for movie_id in movie_ids:
            # Fetch movie data
            movie_data = fetch_movie_data(movie_id)
            if not movie_data:
                skipped_count += 1
                continue
            
            print(f"\nProcessing: {movie_data['title']} (ID: {movie_id})")
            
            # Validation 1: Check if movie is already released
            if not is_movie_released(movie_data['release_date']):
                print(f"  ✗ Skipped: Movie not yet released (Release date: {movie_data['release_date']})")
                skipped_count += 1
                sleep(0.5)
                continue
            
            # Validation 2: Check if movie is available on streaming servers
            print(f"  Checking streaming availability...")
            if not check_movie_streaming_availability(movie_id):
                print(f"  ✗ Skipped: Movie not available on streaming servers")
                skipped_count += 1
                sleep(0.5)
                continue
            
            print(f"  ✓ Streaming validation passed")
            
            # All validations passed - save the movie
            save_to_database(movie_data, conn)
            print(f"  ✓ Saved movie: {movie_data['title']}")
            saved_count += 1
            
            sleep(0.5)
        
        print(f"\n{'='*60}")
        print(f"Summary:")
        print(f"  Total processed: {len(movie_ids)}")
        print(f"  Successfully saved: {saved_count}")
        print(f"  Skipped: {skipped_count}")
        print(f"{'='*60}")
        
    finally:
        conn.close()

if __name__ == "__main__":
    main()