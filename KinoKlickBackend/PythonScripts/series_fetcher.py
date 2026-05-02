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

# Streaming servers to check
STREAMING_SERVERS = [
    "https://vidlink.pro/tv/{series_id}/{season_number}/{episode_number}",
    "https://www.vidking.net/embed/tv/{series_id}/{season_number}/{episode_number}"
]

def get_db_connection():
    """Create and return a database connection"""
    return psycopg2.connect(**DB_CONFIG)

def is_series_released(release_date):
    """Check if series has been released (not in the future)"""
    if not release_date:
        return False
    try:
        release_dt = datetime.strptime(release_date, '%Y-%m-%d')
        return release_dt <= datetime.now()
    except ValueError:
        return False

def check_episode_availability(series_id, season_number, episode_number, timeout=5):
    """Check if an episode is available on streaming servers"""
    for server_url in STREAMING_SERVERS:
        url = server_url.format(
            series_id=series_id,
            season_number=season_number,
            episode_number=episode_number
        )
        try:
            response = requests.head(url, timeout=timeout, allow_redirects=True)
            # Consider episode available if we get a successful response
            if response.status_code == 200:
                return True
        except requests.exceptions.RequestException:
            continue
    return False

def validate_series_streaming_availability(series_id, seasons_data):
    """
    Validate that at least 2 episodes are available on streaming servers
    Returns True if validation passes, False otherwise
    """
    available_episodes = 0
    
    # Check first season's first few episodes
    for season in seasons_data[:3]:  # Check up to first 3 seasons
        season_number = season['season_number']
        
        # Check first 5 episodes of each season
        for episode_number in range(1, 6):
            if check_episode_availability(series_id, season_number, episode_number):
                available_episodes += 1
                print(f"    ✓ Episode available: S{season_number}E{episode_number}")
                
                # If we found at least 2 available episodes, validation passes
                if available_episodes >= 2:
                    return True
            
            # Add small delay to avoid overwhelming servers
            sleep(0.3)
        
        # If we found enough episodes, no need to check more seasons
        if available_episodes >= 2:
            break
    
    return available_episodes >= 2

def fetch_series_data(series_id):
    """Fetch series data from TMDb API"""
    try:
        endpoint = f'{base_url}/tv/{series_id}'
        params = {'api_key': api_key, 'language': 'en-US'}
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()

        series_data = {
            'id': data['id'],
            'title': data['name'],
            'overview': data['overview'],
            'genres': ', '.join([genre['name'] for genre in data['genres']]),
            'release_date': data['first_air_date'] if data['first_air_date'] else None,
            'rating': data['vote_average'],
            'poster_path': f"https://image.tmdb.org/t/p/w500{data['poster_path']}" if data['poster_path'] else None
        }

        # Fetch cast information
        credits_endpoint = f'{base_url}/tv/{series_id}/credits'
        credits_response = requests.get(credits_endpoint, params=params)
        credits_response.raise_for_status()
        credits_data = credits_response.json()

        top_billed_cast = []
        cast_images = []
        for cast in credits_data['cast'][:5]:
            top_billed_cast.append(cast['name'])
            if cast['profile_path']:
                cast_images.append(f"https://image.tmdb.org/t/p/w500{cast['profile_path']}")

        series_data['top_billed_cast'] = ', '.join(top_billed_cast)
        series_data['cast_images'] = ', '.join(cast_images)

        return series_data
    except requests.exceptions.RequestException as e:
        print(f"Error fetching series ID {series_id}: {e}")
        return None

def fetch_seasons_data(series_id):
    """Fetch seasons data for a series"""
    try:
        endpoint = f'{base_url}/tv/{series_id}'
        params = {'api_key': api_key, 'language': 'en-US'}
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()
        
        # Exclude season 0 (specials)
        seasons_data = [
            {'series_id': series_id, 'season_number': season['season_number']}
            for season in data['seasons'] if season['season_number'] > 0
        ]
        return seasons_data
    except requests.exceptions.RequestException as e:
        print(f"Error fetching seasons for series ID {series_id}: {e}")
        return []

def fetch_episodes_data(series_id, season_number):
    """Fetch episodes data for a specific season"""
    try:
        endpoint = f'{base_url}/tv/{series_id}/season/{season_number}'
        params = {'api_key': api_key, 'language': 'en-US'}
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()
        
        episodes_data = [{
            'series_id': series_id,
            'season_number': season_number,
            'episode_number': episode['episode_number'],
            'title': episode['name'],
            'overview': episode['overview'],
            'release_date': episode['air_date'] if episode['air_date'] else None,
            'rating': episode['vote_average'],
            'poster_path': f"https://image.tmdb.org/t/p/w500{episode['still_path']}" if episode['still_path'] else None
        } for episode in data['episodes']]
        
        return episodes_data
    except requests.exceptions.RequestException as e:
        print(f"Error fetching episodes for series ID {series_id}, season {season_number}: {e}")
        return []

def save_series_to_database(series_data, conn):
    """Save series data to PostgreSQL database"""
    try:
        cursor = conn.cursor()
        insert_query = '''
            INSERT INTO series (id, title, overview, genres, release_date, rating, 
                              poster_path, top_billed_cast, cast_images,
                              top_billed_cast_names, trailer_link)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (id) DO UPDATE SET
                title = EXCLUDED.title,
                overview = EXCLUDED.overview,
                genres = EXCLUDED.genres,
                release_date = EXCLUDED.release_date,
                rating = EXCLUDED.rating,
                poster_path = EXCLUDED.poster_path,
                top_billed_cast = EXCLUDED.top_billed_cast,
                cast_images = EXCLUDED.cast_images,
                top_billed_cast_names = EXCLUDED.top_billed_cast_names,
                trailer_link = EXCLUDED.trailer_link
        '''
        cursor.execute(insert_query, (
            series_data['id'],
            series_data['title'],
            series_data['overview'],
            series_data['genres'],
            series_data['release_date'],
            series_data['rating'],
            series_data['poster_path'],
            series_data['top_billed_cast'],
            series_data['cast_images'],
            series_data.get('top_billed_cast_names'),
            series_data.get('trailer_link')
        ))
        conn.commit()
        cursor.close()
    except Exception as e:
        print(f"Error saving series data: {e}")
        conn.rollback()

def save_season_to_database(season_data, conn):
    """Save season data and return season ID"""
    try:
        cursor = conn.cursor()
        insert_query = '''
            INSERT INTO seasons (series_id, season_number)
            VALUES (%s, %s)
            ON CONFLICT (series_id, season_number) DO UPDATE SET
                series_id = EXCLUDED.series_id
            RETURNING id
        '''
        cursor.execute(insert_query, (season_data['series_id'], season_data['season_number']))
        season_id = cursor.fetchone()[0]
        conn.commit()
        cursor.close()
        return season_id
    except Exception as e:
        print(f"Error saving season data: {e}")
        conn.rollback()
        return None

def save_episodes_to_database(episodes_data, season_id, conn):
    """Save episodes data to PostgreSQL database"""
    try:
        cursor = conn.cursor()
        insert_query = '''
            INSERT INTO episodes (series_id, season_id, episode_number, title, 
                                overview, release_date, rating, poster_path)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
            ON CONFLICT (series_id, season_id, episode_number) DO UPDATE SET
                title = EXCLUDED.title,
                overview = EXCLUDED.overview,
                release_date = EXCLUDED.release_date,
                rating = EXCLUDED.rating,
                poster_path = EXCLUDED.poster_path
        '''
        for episode in episodes_data:
            cursor.execute(insert_query, (
                episode['series_id'],
                season_id,
                episode['episode_number'],
                episode['title'],
                episode['overview'],
                episode['release_date'],
                episode['rating'],
                episode['poster_path']
            ))
        conn.commit()
        cursor.close()
    except Exception as e:
        print(f"Error saving episodes data: {e}")
        conn.rollback()

def get_existing_series_ids(conn):
    """Get list of existing series IDs from database"""
    cursor = conn.cursor()
    cursor.execute('SELECT id FROM series')
    existing_ids = [row[0] for row in cursor.fetchall()]
    cursor.close()
    return existing_ids

def fetch_popular_series_ids(existing_ids, count=100):
    """Fetch popular series IDs that don't exist in database"""
    series_ids = []
    page = 1
    
    while len(series_ids) < count:
        endpoint = f'{base_url}/tv/popular'
        params = {'api_key': api_key, 'language': 'en-US', 'page': page}
        response = requests.get(endpoint, params=params)
        response.raise_for_status()
        data = response.json()
        
        for series in data['results']:
            if series['id'] not in existing_ids:
                series_ids.append(series['id'])
                if len(series_ids) == count:
                    break
        page += 1
        sleep(1)
    
    return series_ids

def process_single_series(series_id, conn, skip_validations=False):
    """Process and save a single series by ID"""
    # Fetch series data
    series_data = fetch_series_data(series_id)
    if not series_data:
        print(f"  ✗ Failed to fetch series data")
        return False

    print(f"\nProcessing: {series_data['title']} (ID: {series_id})")

    if not skip_validations:
        # Validation 1: Check if series is already released
        if not is_series_released(series_data['release_date']):
            print(f"  ✗ Skipped: Series not yet released (Release date: {series_data['release_date']})")
            return False

    # Fetch seasons data
    seasons_data = fetch_seasons_data(series_id)
    if not seasons_data:
        print(f"  ✗ Skipped: No seasons found")
        return False

    print(f"  Found {len(seasons_data)} seasons")

    if not skip_validations:
        # Validation 2: Check if at least 2 episodes are available on streaming servers
        print(f"  Checking streaming availability...")
        if not validate_series_streaming_availability(series_id, seasons_data):
            print(f"  ✗ Skipped: Less than 2 episodes available on streaming servers")
            return False
        print(f"  ✓ Streaming validation passed")

    # All validations passed - save the series
    save_series_to_database(series_data, conn)
    print(f"  ✓ Saved series: {series_data['title']}")

    # Save seasons and episodes
    for season in seasons_data:
        season_id = save_season_to_database(season, conn)
        if season_id:
            episodes_data = fetch_episodes_data(series_id, season['season_number'])
            if episodes_data:
                save_episodes_to_database(episodes_data, season_id, conn)
                print(f"    ✓ Saved {len(episodes_data)} episodes for season {season['season_number']}")

    return True

def fetch_by_tmdb_id(conn):
    """Fetch a specific series by TMDb ID"""
    print("\n" + "="*60)
    print("FETCH SERIES BY TMDb ID")
    print("="*60)
    
    while True:
        try:
            series_id = input("\nEnter TMDb series ID (or 'q' to quit): ").strip()
            
            if series_id.lower() == 'q':
                return
            
            if not series_id.isdigit():
                print("  ✗ Please enter a valid numeric ID")
                continue
            
            series_id = int(series_id)
            
            # Ask if user wants to skip validations
            skip_val = input("Skip validations? (y/n, default=n): ").strip().lower()
            skip_validations = skip_val == 'y'
            
            # Check if series already exists
            existing_ids = get_existing_series_ids(conn)
            if series_id in existing_ids:
                overwrite = input("  ! Series already exists in database. Overwrite? (y/n): ").strip().lower()
                if overwrite != 'y':
                    print("  Skipped.")
                    continue
            
            # Process the series
            success = process_single_series(series_id, conn, skip_validations)
            
            if success:
                print(f"\n  ✓ Successfully saved series ID {series_id}")
            else:
                print(f"\n  ✗ Failed to save series ID {series_id}")
            
            # Ask if user wants to fetch another
            another = input("\nFetch another series? (y/n): ").strip().lower()
            if another != 'y':
                break
                
        except KeyboardInterrupt:
            print("\n\nOperation cancelled by user.")
            break
        except Exception as e:
            print(f"  ✗ Error: {e}")

def fetch_popular_batch(conn):
    """Fetch popular series in batch mode"""
    print("\n" + "="*60)
    print("FETCH POPULAR SERIES (BATCH MODE)")
    print("="*60)
    
    try:
        count = input("\nHow many series to fetch? (default=100): ").strip()
        count = int(count) if count.isdigit() else 100
        
        existing_ids = get_existing_series_ids(conn)
        series_ids = fetch_popular_series_ids(existing_ids, count=count)
        print(f"Found {len(series_ids)} new series to fetch\n")

        saved_count = 0
        skipped_count = 0

        for series_id in series_ids:
            if process_single_series(series_id, conn, skip_validations=False):
                saved_count += 1
            else:
                skipped_count += 1
            sleep(0.5)

        print(f"\n{'='*60}")
        print(f"Summary:")
        print(f"  Total processed: {len(series_ids)}")
        print(f"  Successfully saved: {saved_count}")
        print(f"  Skipped: {skipped_count}")
        print(f"{'='*60}")
        
    except Exception as e:
        print(f"Error in batch mode: {e}")

def main():
    """Main function with menu system"""
    conn = get_db_connection()
    
    try:
        while True:
            print("\n" + "="*60)
            print("TMDb SERIES FETCHER")
            print("="*60)
            print("\nChoose an option:")
            print("  1. Fetch series by TMDb ID")
            print("  2. Fetch popular series (batch mode)")
            print("  3. Exit")
            print("="*60)
            
            choice = input("\nEnter your choice (1-3): ").strip()
            
            if choice == '1':
                fetch_by_tmdb_id(conn)
            elif choice == '2':
                fetch_popular_batch(conn)
            elif choice == '3':
                print("\nExiting... Goodbye!")
                break
            else:
                print("  ✗ Invalid choice. Please enter 1, 2, or 3.")
    
    except KeyboardInterrupt:
        print("\n\nOperation cancelled by user. Exiting...")
    finally:
        conn.close()

if __name__ == "__main__":  
    main()