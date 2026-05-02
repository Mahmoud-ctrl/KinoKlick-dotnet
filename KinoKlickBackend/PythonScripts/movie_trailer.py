import psycopg2
import requests
from datetime import datetime
import time

# YouTube Data API Configuration
YOUTUBE_API_KEY = 'AIzaSyDtkG_JKByXnBAnr4AIQfKWN-ItfiQMfl8'
YOUTUBE_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search'

# PostgreSQL connection parameters
DB_CONFIG = {
    'dbname': 'movies',
    'user': 'postgres',
    'password': '1289',
    'host': 'localhost',
    'port': '5432'
}

def get_youtube_trailer(movie_title, release_date):
    """
    Search YouTube for a movie trailer and return the first result.
    
    Args:
        movie_title: The title of the movie
        release_date: The release date (DATE format)
    
    Returns:
        YouTube video URL or None if not found
    """
    try:
        # Extract year from release_date
        if release_date:
            year = release_date.year if hasattr(release_date, 'year') else datetime.strptime(str(release_date), '%Y-%m-%d').year
            search_query = f"{movie_title} {year} official trailer"
        else:
            search_query = f"{movie_title} official trailer"
        
        # YouTube API parameters
        params = {
            'part': 'snippet',
            'q': search_query,
            'type': 'video',
            'maxResults': 1,
            'key': YOUTUBE_API_KEY,
            'videoEmbeddable': 'true',  # Only get embeddable videos
            'order': 'relevance'
        }
        
        response = requests.get(YOUTUBE_SEARCH_URL, params=params)
        response.raise_for_status()
        
        data = response.json()
        
        if 'items' in data and len(data['items']) > 0:
            video_id = data['items'][0]['id']['videoId']
            return f"https://www.youtube.com/watch?v={video_id}"
        else:
            return None
            
    except Exception as e:
        print(f"Error searching YouTube for '{movie_title}': {e}")
        return None

def update_missing_trailers(delay=1):
    """
    Update movies that don't have trailer links by searching YouTube.
    
    Args:
        delay: Delay in seconds between API calls (to avoid rate limits)
    """
    try:
        # Connect to PostgreSQL
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # Find movies without trailer links
        cursor.execute('''
            SELECT id, title, release_date 
            FROM movies 
            WHERE trailer_link IS NULL OR trailer_link = ''
        ''')
        
        movies_without_trailers = cursor.fetchall()
        
        print(f"Found {len(movies_without_trailers)} movies without trailers")
        
        updated_count = 0
        failed_count = 0
        
        for movie_id, title, release_date in movies_without_trailers:
            print(f"\nSearching for: {title} ({release_date})")
            
            # Search YouTube for trailer
            trailer_url = get_youtube_trailer(title, release_date)
            
            if trailer_url:
                # Update the database
                cursor.execute('''
                    UPDATE movies 
                    SET trailer_link = %s 
                    WHERE id = %s
                ''', (trailer_url, movie_id))
                
                print(f"✓ Found trailer: {trailer_url}")
                updated_count += 1
            else:
                print(f"✗ No trailer found")
                failed_count += 1
            
            # Commit after each update to avoid losing progress
            conn.commit()
            
            # Add delay to avoid hitting API rate limits
            time.sleep(delay)
        
        cursor.close()
        conn.close()
        
        print(f"\n{'='*50}")
        print(f"Summary:")
        print(f"Total processed: {len(movies_without_trailers)}")
        print(f"Successfully updated: {updated_count}")
        print(f"Failed to find: {failed_count}")
        print(f"{'='*50}")
        
    except psycopg2.Error as e:
        print(f"Database error: {e}")
    except Exception as e:
        print(f"Error: {e}")

if __name__ == '__main__':
    # Run the update
    update_missing_trailers(delay=1)