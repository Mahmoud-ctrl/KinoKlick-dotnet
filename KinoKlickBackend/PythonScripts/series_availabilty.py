import requests
import psycopg2
from psycopg2.extras import RealDictCursor
from time import sleep
import sys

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

def ensure_is_available_column():
    """Ensure is_available column exists"""
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute("""
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name='series' AND column_name='is_available'
        """)
        
        if not cursor.fetchone():
            print("📝 Creating 'is_available' column...")
            cursor.execute("ALTER TABLE series ADD COLUMN is_available BOOLEAN DEFAULT TRUE")
            conn.commit()
            print("✓ Column created\n")
        
        cursor.close()
    finally:
        conn.close()

def check_episode_availability(series_id, season_number, episode_number, timeout=5):
    """Check if a specific episode is available on streaming servers"""
    for server_template in STREAMING_SERVERS:
        try:
            url = server_template.format(
                series_id=series_id,
                season=season_number,
                episode=episode_number
            )
            
            response = requests.head(url, timeout=timeout, allow_redirects=True)
            
            # Consider 200-299 as available
            if 200 <= response.status_code < 300:
                return True
                
        except (requests.exceptions.Timeout, requests.exceptions.RequestException):
            continue
        
        sleep(0.1)  # Small delay between server checks
    
    return False

def check_series_availability(series_id, episodes_to_check):
    """Check multiple episodes of a series, return True if ANY are available"""
    available_count = 0
    
    for ep in episodes_to_check[:2]:  # Check max 2 episodes
        season = ep['season_number']
        episode = ep['episode_number']
        
        if check_episode_availability(series_id, season, episode):
            available_count += 1
            break  # If one is available, series is available
        
        sleep(0.2)
    
    return available_count > 0

def get_series_with_episodes():
    """Get all series that have at least one episode"""
    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        cursor.execute('''
            SELECT DISTINCT 
                s.id as series_id,
                s.title as series_title,
                s.is_available,
                COUNT(DISTINCT e.id) as episode_count
            FROM series s
            JOIN seasons se ON s.id = se.series_id
            JOIN episodes e ON se.id = e.season_id
            GROUP BY s.id, s.title, s.is_available
            HAVING COUNT(DISTINCT e.id) > 0
            ORDER BY s.id
        ''')
        
        return cursor.fetchall()
        
    finally:
        cursor.close()
        conn.close()

def get_sample_episodes(series_id, limit=2):
    """Get sample episodes from a series (preferably from different seasons)"""
    conn = get_db_connection()
    cursor = conn.cursor(cursor_factory=RealDictCursor)
    
    try:
        # Try to get episodes from different seasons
        cursor.execute('''
            SELECT DISTINCT ON (e.season_id)
                e.series_id,
                e.season_id,
                s.season_number,
                e.episode_number
            FROM episodes e
            JOIN seasons s ON e.season_id = s.id
            WHERE e.series_id = %s
            ORDER BY e.season_id, e.episode_number
            LIMIT %s
        ''', (series_id, limit))
        
        return cursor.fetchall()
        
    finally:
        cursor.close()
        conn.close()

def update_series_availability(series_id, is_available, conn):
    """Update series availability status"""
    try:
        cursor = conn.cursor()
        cursor.execute(
            'UPDATE series SET is_available = %s WHERE id = %s',
            (is_available, series_id)
        )
        conn.commit()
        cursor.close()
        return True
    except Exception as e:
        print(f"  ✗ Error updating series: {e}")
        conn.rollback()
        return False

def audit_series_availability(limit=None, batch_size=10, skip_already_checked=True):
    """Audit all series and flag unavailable ones"""
    
    ensure_is_available_column()
    
    all_series = get_series_with_episodes()
    
    if not all_series:
        print("❌ No series with episodes found!")
        return
    
    # Filter out already checked series if requested
    if skip_already_checked:
        series_to_check = [s for s in all_series if s['is_available'] is None or s['is_available'] is True]
    else:
        series_to_check = all_series
    
    total = len(series_to_check)
    
    if total == 0:
        print("✅ All series have been checked!")
        return
    
    if limit:
        series_to_check = series_to_check[:limit]
        print(f"\n🔍 Found {total:,} series to check")
        print(f"📝 Checking first {limit} series...\n")
    else:
        print(f"\n🔍 Found {total:,} series to check")
        print(f"📝 Checking all series...\n")
    
    conn = get_db_connection()
    checked = 0
    available = 0
    unavailable = 0
    errors = 0
    
    try:
        for i, series in enumerate(series_to_check, 1):
            series_id = series['series_id']
            series_title = series['series_title']
            episode_count = series['episode_count']
            
            print(f"[{i}/{len(series_to_check)}] {series_title} ({episode_count} episodes)")
            
            # Get sample episodes to check
            sample_episodes = get_sample_episodes(series_id, limit=2)
            
            if not sample_episodes:
                print(f"  ⚠ No episodes found to check, skipping...")
                errors += 1
                continue
            
            print(f"  🔍 Checking {len(sample_episodes)} episode(s)...")
            
            # Check if series is available
            is_available = check_series_availability(series_id, sample_episodes)
            
            if is_available:
                print(f"  ✓ Available - keeping series")
                update_series_availability(series_id, True, conn)
                available += 1
            else:
                print(f"  ✗ Unavailable - flagging series")
                update_series_availability(series_id, False, conn)
                unavailable += 1
            
            checked += 1
            
            # Rate limiting
            sleep(0.5)
            
            # Progress update every batch
            if i % batch_size == 0:
                print(f"\n📊 Progress: {i}/{len(series_to_check)} | Available: {available} | Unavailable: {unavailable}\n")
        
        print("\n" + "=" * 80)
        print("AUDIT SUMMARY")
        print("=" * 80)
        print(f"✓ Series checked: {checked:,}")
        print(f"✓ Available: {available:,}")
        print(f"✗ Unavailable: {unavailable:,}")
        print(f"⚠ Errors: {errors:,}")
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
            cursor.execute("SELECT COUNT(*) FROM series WHERE is_available = TRUE")
            available_series = cursor.fetchone()[0]
            
            cursor.execute("SELECT COUNT(*) FROM series WHERE is_available = FALSE")
            unavailable_series = cursor.fetchone()[0]
            
            cursor.execute("SELECT COUNT(*) FROM series WHERE is_available IS NULL")
            unchecked_series = cursor.fetchone()[0]
        else:
            available_series = 0
            unavailable_series = 0
            unchecked_series = total_series
        
        cursor.execute("SELECT COUNT(*) FROM episodes")
        total_episodes = cursor.fetchone()[0]
        
        print("\n" + "=" * 80)
        print("CURRENT DATABASE STATUS")
        print("=" * 80)
        print(f"Total Series: {total_series:,}")
        if has_availability:
            print(f"  ├─ Available: {available_series:,}")
            print(f"  ├─ Unavailable: {unavailable_series:,}")
            print(f"  └─ Unchecked: {unchecked_series:,}")
        print(f"Total Episodes: {total_episodes:,}")
        print("=" * 80)
        
    finally:
        cursor.close()
        conn.close()

def main():
    """Main function"""
    print("\n" + "=" * 80)
    print("SERIES AVAILABILITY AUDIT TOOL")
    print("=" * 80)
    print("\nThis tool checks if your series are actually streamable by testing")
    print("2 episodes from each series against streaming servers.")
    
    # Show current stats
    get_stats()
    
    # Ask user how many to process
    print("\nOptions:")
    print("1. Audit all unchecked series")
    print("2. Audit a specific number of series")
    print("3. Re-audit ALL series (including already checked)")
    print("4. Exit")
    
    choice = input("\nEnter your choice (1-4): ").strip()
    
    if choice == '1':
        confirm = input("\nThis may take a while. Continue? (yes/no): ").strip().lower()
        if confirm == 'yes':
            audit_series_availability(skip_already_checked=True)
            get_stats()
    elif choice == '2':
        try:
            limit = int(input("\nHow many series to check? ").strip())
            confirm = input(f"\nCheck {limit} series? (yes/no): ").strip().lower()
            if confirm == 'yes':
                audit_series_availability(limit=limit, skip_already_checked=True)
                get_stats()
        except ValueError:
            print("Invalid number")
    elif choice == '3':
        confirm = input("\nRe-check ALL series? This will take a very long time. (yes/no): ").strip().lower()
        if confirm == 'yes':
            audit_series_availability(skip_already_checked=False)
            get_stats()
    elif choice == '4':
        print("Goodbye!")
    else:
        print("Invalid choice")

if __name__ == "__main__":
    main()