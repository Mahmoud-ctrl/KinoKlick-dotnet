import requests
import psycopg2
from psycopg2.extras import RealDictCursor, execute_batch
from time import sleep
import sys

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
    "https://vidlink.pro/tv/{series_id}/{season}/{episode}",
    "https://www.vidking.net/embed/tv/{series_id}/{season}/{episode}"
]

def get_db_connection():
    """Create and return a database connection"""
    return psycopg2.connect(**DB_CONFIG)

def check_streaming_availability(series_id, season_number=1, episode_number=1, timeout=5):
    """Check if series is available on streaming servers"""
    print(f"  🔍 Checking streaming availability...")
    
    for i, server_template in enumerate(STREAMING_SERVERS, 1):
        try:
            url = server_template.format(
                series_id=series_id,
                season=season_number,
                episode=episode_number
            )
            
            response = requests.head(url, timeout=timeout, allow_redirects=True)
            
            # Consider 200-299 as available, 404 as not available
            if 200 <= response.status_code < 300:
                print(f"  ✓ Available on Server {i}")
                return True
            elif response.status_code == 404:
                print(f"  ✗ Not found on Server {i} (404)")
            else:
                print(f"  ? Server {i} returned {response.status_code}")
                
        except requests.exceptions.Timeout:
            print(f"  ⏱ Server {i} timeout")
        except requests.exceptions.RequestException as e:
            print(f"  ⚠ Server {i} error: {type(e).__name__}")
        
        sleep(0.2)  # Small delay between server checks
    
    print(f"  ✗ Not available on any streaming server")
    return False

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
    except requests.exceptions.HTTPError as e:
        if e.response.status_code == 404:
            # 404 means season doesn't exist on TMDb - treat as empty
            print(f"  ⚠ Season not found on TMDb (404)")
            return []  # Empty list = no episodes, will trigger deletion
        else:
            print(f"  ✗ HTTP Error {e.response.status_code}: {e}")
            return None  # Other errors = skip
    except requests.exceptions.RequestException as e:
        print(f"  ✗ Error fetching episodes: {e}")
        return None  # Network errors = skip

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
        return len(episodes_data)
    except Exception as e:
        print(f"  ✗ Error saving episodes: {e}")
        conn.rollback()
        return 0

def flag_series_unavailable(series_id, conn):
    """Flag series as unavailable (add a column if needed)"""
    try:
        cursor = conn.cursor()
        # First check if column exists, if not create it
        cursor.execute("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='series' AND column_name='is_available'
        """)
        
        if not cursor.fetchone():
            print(f"  📝 Creating 'is_available' column...")
            cursor.execute("ALTER TABLE series ADD COLUMN is_available BOOLEAN DEFAULT TRUE")
            conn.commit()
        
        cursor.execute('UPDATE series SET is_available = FALSE WHERE id = %s', (series_id,))
        conn.commit()
        cursor.close()
        return True
    except Exception as e:
        print(f"  ✗ Error flagging series: {e}")
        conn.rollback()
        return False

def delete_season(season_id, conn):
    """Delete a season from the database"""
    try:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM seasons WHERE id = %s', (season_id,))
        conn.commit()
        cursor.close()
        return True
    except Exception as e:
        print(f"  ✗ Error deleting season: {e}")
        conn.rollback()
        return False

def delete_series(series_id, conn):
    """Delete a series and all its seasons"""
    try:
        cursor = conn.cursor()
        cursor.execute('DELETE FROM series WHERE id = %s', (series_id,))
        conn.commit()
        cursor.close()
        return True
    except Exception as e:
        print(f"  ✗ Error deleting series: {e}")
        conn.rollback()
        return False

def check_and_handle_empty_series(series_id, series_title, conn):
    """Check if series has remaining seasons, handle deletion or flagging"""
    try:
        cursor = conn.cursor()
        cursor.execute('SELECT COUNT(*) FROM seasons WHERE series_id = %s', (series_id,))
        season_count = cursor.fetchone()[0]
        cursor.close()
        
        if season_count == 0:
            # No seasons left, check streaming availability
            is_available = check_streaming_availability(series_id)
            
            if is_available:
                # Series is streamable, flag as unavailable but keep it
                if flag_series_unavailable(series_id, conn):
                    print(f"  ⚠ Series kept but flagged as unavailable (streamable)")
                    return 'flagged'
            else:
                # Not streamable, delete it
                if delete_series(series_id, conn):
                    print(f"  🗑️  Series '{series_title}' deleted (not streamable)")
                    return 'deleted'
        
        return 'kept'
    except Exception as e:
        print(f"  ✗ Error handling series: {e}")
        return 'error'

def find_incomplete_seasons():
    """Find seasons that have no episodes or incomplete episodes"""
    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # Find seasons with no episodes at all
        cursor.execute('''
            SELECT s.id as season_id, s.series_id, s.season_number, 
                   ser.title as series_title,
                   COUNT(e.id) as episode_count
            FROM seasons s
            JOIN series ser ON s.series_id = ser.id
            LEFT JOIN episodes e ON s.id = e.season_id
            GROUP BY s.id, s.series_id, s.season_number, ser.title
            HAVING COUNT(e.id) = 0
            ORDER BY s.series_id, s.season_number
        ''')
        
        incomplete_seasons = cursor.fetchall()
        return incomplete_seasons
        
    finally:
        cursor.close()
        conn.close()

def fill_missing_episodes(limit=None, batch_size=10):
    """Fill in missing episodes for seasons, delete or flag based on streaming availability"""
    incomplete_seasons = find_incomplete_seasons()
    
    if not incomplete_seasons:
        print("✅ All seasons have episodes!")
        return
    
    total = len(incomplete_seasons)
    if limit:
        incomplete_seasons = incomplete_seasons[:limit]
        print(f"\n🔍 Found {total:,} seasons without episodes")
        print(f"📝 Processing first {limit} seasons...\n")
    else:
        print(f"\n🔍 Found {total:,} seasons without episodes")
        print(f"📝 Processing all seasons...\n")
    
    conn = get_db_connection()
    processed = 0
    total_episodes_added = 0
    seasons_deleted = 0
    series_deleted = 0
    series_flagged = 0
    failed = 0
    
    # Track which series we've already checked streaming for
    checked_series = {}
    
    try:
        for i, season in enumerate(incomplete_seasons, 1):
            series_id = season['series_id']
            season_id = season['season_id']
            season_number = season['season_number']
            series_title = season['series_title']
            
            print(f"[{i}/{len(incomplete_seasons)}] {series_title} - Season {season_number}")
            
            # Fetch episodes from TMDb
            episodes_data = fetch_episodes_data(series_id, season_number)
            
            if episodes_data is None:
                # API error occurred (not 404)
                print(f"  ⚠ Network/API error, skipping...")
                failed += 1
            elif len(episodes_data) > 0:
                # Episodes found, save them
                added = save_episodes_to_database(episodes_data, season_id, conn)
                total_episodes_added += added
                print(f"  ✓ Added {added} episodes")
                processed += 1
            else:
                # No episodes found (empty list or 404) - delete season
                print(f"  🗑️  Deleting season...")
                if delete_season(season_id, conn):
                    seasons_deleted += 1
                    
                    # Check series only once per series_id
                    if series_id not in checked_series:
                        result = check_and_handle_empty_series(series_id, series_title, conn)
                        checked_series[series_id] = result
                        
                        if result == 'deleted':
                            series_deleted += 1
                        elif result == 'flagged':
                            series_flagged += 1
                    else:
                        print(f"  ℹ️  Season deleted (series already processed)")
            
            # Rate limiting
            sleep(0.3)
            
            # Progress update every batch
            if i % batch_size == 0:
                print(f"\n📊 Progress: {i}/{len(incomplete_seasons)} | Episodes: +{total_episodes_added:,} | Deleted: {seasons_deleted} seasons, {series_deleted} series | Flagged: {series_flagged} series\n")
        
        print("\n" + "=" * 80)
        print("SUMMARY")
        print("=" * 80)
        print(f"✓ Processed: {processed:,} seasons")
        print(f"✓ Episodes added: {total_episodes_added:,}")
        print(f"🗑️  Seasons deleted: {seasons_deleted:,}")
        print(f"🗑️  Series deleted: {series_deleted:,} (not streamable)")
        print(f"⚠  Series flagged unavailable: {series_flagged:,} (kept, streamable)")
        print(f"⚠ Failed/Skipped: {failed:,}")
        print("=" * 80)
        
    finally:
        conn.close()

def get_stats():
    """Get current database statistics"""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    try:
        cursor.execute("SELECT COUNT(*) FROM series")
        total_series = cursor.fetchone()[0]
        
        # Check if is_available column exists
        cursor.execute("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='series' AND column_name='is_available'
        """)
        has_availability = cursor.fetchone() is not None
        
        if has_availability:
            cursor.execute("SELECT COUNT(*) FROM series WHERE is_available = FALSE")
            unavailable_series = cursor.fetchone()[0]
        else:
            unavailable_series = 0
        
        cursor.execute("SELECT COUNT(*) FROM seasons")
        total_seasons = cursor.fetchone()[0]
        
        cursor.execute('''
            SELECT COUNT(DISTINCT s.id)
            FROM seasons s
            LEFT JOIN episodes e ON s.id = e.season_id
            WHERE e.id IS NULL
        ''')
        seasons_without_episodes = cursor.fetchone()[0]
        
        cursor.execute("SELECT COUNT(*) FROM episodes")
        total_episodes = cursor.fetchone()[0]
        
        completion = 0
        if total_seasons > 0:
            completion = ((total_seasons - seasons_without_episodes) / total_seasons * 100)
        
        print("\n" + "=" * 80)
        print("CURRENT DATABASE STATUS")
        print("=" * 80)
        print(f"Total Series: {total_series:,}")
        if has_availability:
            print(f"  └─ Flagged unavailable: {unavailable_series:,}")
        print(f"Total Seasons: {total_seasons:,}")
        print(f"Seasons without episodes: {seasons_without_episodes:,}")
        print(f"Total Episodes: {total_episodes:,}")
        print(f"Completion: {completion:.1f}%")
        print("=" * 80)
        
    finally:
        cursor.close()
        conn.close()

def main():
    """Main function"""
    print("\n" + "=" * 80)
    print("FILL MISSING EPISODES TOOL (WITH STREAMING CHECK)")
    print("=" * 80)
    
    # Show current stats
    get_stats()
    
    # Ask user how many to process
    print("\nOptions:")
    print("1. Process all missing seasons")
    print("2. Process a specific number of seasons")
    print("3. Exit")
    print("\n⚠️  Note: Empty seasons will be deleted!")
    print("   Series checked against streaming servers:")
    print("   - If streamable: flagged as unavailable but kept")
    print("   - If not streamable: deleted completely")
    
    choice = input("\nEnter your choice (1-3): ").strip()
    
    if choice == '1':
        confirm = input("\nThis will delete/flag empty series. Continue? (yes/no): ").strip().lower()
        if confirm == 'yes':
            fill_missing_episodes()
            get_stats()
    elif choice == '2':
        try:
            limit = int(input("\nHow many seasons to process? ").strip())
            confirm = input(f"\nProcess {limit} seasons with streaming checks? (yes/no): ").strip().lower()
            if confirm == 'yes':
                fill_missing_episodes(limit=limit)
                get_stats()
        except ValueError:
            print("Invalid number")
    elif choice == '3':
        print("Goodbye!")
    else:
        print("Invalid choice")

if __name__ == "__main__":
    main()