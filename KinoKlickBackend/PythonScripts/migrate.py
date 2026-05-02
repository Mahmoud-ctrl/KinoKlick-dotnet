import sqlite3
import psycopg2
from psycopg2.extras import execute_batch

# PostgreSQL connection parameters
DB_CONFIG = {
    'dbname': 'movies',
    'user': 'postgres',
    'password': '1289',
    'host': 'localhost',
    'port': '5432'
}

def get_sqlite_columns(table_name):
    """Get actual column names from SQLite table"""
    conn = sqlite3.connect('movies.db')
    cursor = conn.cursor()
    cursor.execute(f"PRAGMA table_info({table_name})")
    columns = [col[1] for col in cursor.fetchall()]
    conn.close()
    return columns

def migrate_movies():
    """Migrate movies from SQLite to PostgreSQL"""
    sqlite_conn = sqlite3.connect('movies.db')
    pg_conn = psycopg2.connect(**DB_CONFIG)
    
    try:
        # Get actual columns from SQLite
        sqlite_cursor = sqlite_conn.cursor()
        sqlite_cursor.execute("SELECT * FROM movies")
        movies = sqlite_cursor.fetchall()
        
        # Get column names
        sqlite_columns = [description[0] for description in sqlite_cursor.description]
        
        # Define target PostgreSQL columns (matching our schema)
        pg_columns = ['id', 'title', 'genres', 'release_date', 'rating', 'duration', 
                      'overview', 'poster_path', 'top_billed_cast', 'cast_images',
                      'top_billed_cast_names', 'trailer_link', 'background_image', 'is_available']
        
        if movies:
            pg_cursor = pg_conn.cursor()
            
            # Map SQLite columns to PostgreSQL columns
            insert_values = []
            for movie in movies:
                movie_dict = dict(zip(sqlite_columns, movie))
                row = []
                for pg_col in pg_columns:
                    # Handle different possible column names
                    if pg_col == 'top_billed_cast':
                        value = movie_dict.get('top_billed_cast') or movie_dict.get('top_billed_cast_names')
                    elif pg_col == 'cast_images':
                        value = movie_dict.get('cast_images') or movie_dict.get('cast_image_urls')
                    elif pg_col == 'release_date':
                        # Handle empty strings for dates
                        value = movie_dict.get(pg_col)
                        if value == '' or value is None:
                            value = None
                    elif pg_col == 'is_available':
                        # Convert SQLite INTEGER (0/1) to PostgreSQL BOOLEAN
                        value = movie_dict.get(pg_col)
                        value = bool(value) if value is not None else True
                    else:
                        value = movie_dict.get(pg_col)
                    row.append(value)
                insert_values.append(tuple(row))
            
            # Prepare insert query with only PostgreSQL columns
            insert_query = f'''
                INSERT INTO movies ({', '.join(pg_columns)})
                VALUES ({', '.join(['%s'] * len(pg_columns))})
                ON CONFLICT (id) DO NOTHING
            '''
            
            execute_batch(pg_cursor, insert_query, insert_values, page_size=100)
            pg_conn.commit()
            
            print(f"✓ Migrated {len(insert_values)} movies successfully!")
            pg_cursor.close()
        else:
            print("⚠ No movies to migrate")
            
    except Exception as e:
        print(f"✗ Error migrating movies: {e}")
        pg_conn.rollback()
    finally:
        sqlite_conn.close()
        pg_conn.close()

def migrate_series():
    """Migrate series from SQLite to PostgreSQL"""
    sqlite_conn = sqlite3.connect('movies.db')
    pg_conn = psycopg2.connect(**DB_CONFIG)
    
    try:
        sqlite_cursor = sqlite_conn.cursor()
        sqlite_cursor.execute("SELECT * FROM series")
        series = sqlite_cursor.fetchall()
        
        sqlite_columns = [description[0] for description in sqlite_cursor.description]
        
        # Define target PostgreSQL columns
        pg_columns = ['id', 'title', 'overview', 'genres', 'release_date', 'rating', 
                      'poster_path', 'top_billed_cast', 'cast_images', 
                      'top_billed_cast_names', 'trailer_link']
        
        if series:
            pg_cursor = pg_conn.cursor()
            
            # Map SQLite columns to PostgreSQL columns
            insert_values = []
            for show in series:
                show_dict = dict(zip(sqlite_columns, show))
                row = []
                for pg_col in pg_columns:
                    if pg_col == 'top_billed_cast':
                        value = show_dict.get('top_billed_cast') or show_dict.get('top_billed_cast_names')
                    elif pg_col == 'cast_images':
                        value = show_dict.get('cast_images') or show_dict.get('cast_image_urls')
                    elif pg_col == 'release_date':
                        # Handle empty strings for dates
                        value = show_dict.get(pg_col)
                        if value == '' or value is None:
                            value = None
                    else:
                        value = show_dict.get(pg_col)
                    row.append(value)
                insert_values.append(tuple(row))
            
            insert_query = f'''
                INSERT INTO series ({', '.join(pg_columns)})
                VALUES ({', '.join(['%s'] * len(pg_columns))})
                ON CONFLICT (id) DO NOTHING
            '''
            
            execute_batch(pg_cursor, insert_query, insert_values, page_size=100)
            pg_conn.commit()
            
            print(f"✓ Migrated {len(insert_values)} series successfully!")
            pg_cursor.close()
        else:
            print("⚠ No series to migrate")
            
    except Exception as e:
        print(f"✗ Error migrating series: {e}")
        pg_conn.rollback()
    finally:
        sqlite_conn.close()
        pg_conn.close()

def migrate_seasons():
    """Migrate seasons from SQLite to PostgreSQL"""
    sqlite_conn = sqlite3.connect('movies.db')
    pg_conn = psycopg2.connect(**DB_CONFIG)
    
    try:
        # First verify which series exist in PostgreSQL
        pg_cursor = pg_conn.cursor()
        pg_cursor.execute("SELECT id FROM series")
        existing_series = set(row[0] for row in pg_cursor.fetchall())
        
        # Fetch all seasons from SQLite
        sqlite_cursor = sqlite_conn.cursor()
        sqlite_cursor.execute('SELECT series_id, season_number FROM seasons')
        seasons = sqlite_cursor.fetchall()
        
        if seasons:
            # Filter to only seasons whose series exist in PostgreSQL
            valid_seasons = [s for s in seasons if s[0] in existing_series]
            skipped = len(seasons) - len(valid_seasons)
            
            if valid_seasons:
                insert_query = '''
                    INSERT INTO seasons (series_id, season_number)
                    VALUES (%s, %s)
                    ON CONFLICT (series_id, season_number) DO NOTHING
                '''
                
                execute_batch(pg_cursor, insert_query, valid_seasons, page_size=100)
                pg_conn.commit()
                
                print(f"✓ Migrated {len(valid_seasons)} seasons successfully!")
                if skipped > 0:
                    print(f"⚠ Skipped {skipped} seasons (series not found in database)")
            else:
                print("⚠ No valid seasons to migrate (all series missing)")
            
            pg_cursor.close()
        else:
            print("⚠ No seasons to migrate")
            
    except Exception as e:
        print(f"✗ Error migrating seasons: {e}")
        pg_conn.rollback()
    finally:
        sqlite_conn.close()
        pg_conn.close()

def migrate_episodes():
    """Migrate episodes from SQLite to PostgreSQL"""
    sqlite_conn = sqlite3.connect('movies.db')
    pg_conn = psycopg2.connect(**DB_CONFIG)
    
    try:
        # Get PostgreSQL season mapping
        pg_cursor = pg_conn.cursor()
        pg_cursor.execute('SELECT id, series_id, season_number FROM seasons')
        pg_seasons = {(row[1], row[2]): row[0] for row in pg_cursor.fetchall()}
        
        # Get SQLite season mapping
        sqlite_cursor = sqlite_conn.cursor()
        sqlite_cursor.execute('SELECT id, series_id, season_number FROM seasons')
        sqlite_seasons = {row[0]: (row[1], row[2]) for row in sqlite_cursor.fetchall()}
        
        # Fetch all episodes from SQLite
        sqlite_cursor.execute('''
            SELECT series_id, season_id, episode_number, title, overview, 
                   release_date, rating, poster_path
            FROM episodes
        ''')
        sqlite_episodes = sqlite_cursor.fetchall()
        
        if sqlite_episodes:
            episodes_to_insert = []
            skipped = 0
            
            for episode in sqlite_episodes:
                series_id = episode[0]
                sqlite_season_id = episode[1]
                
                # Get the season number from SQLite
                if sqlite_season_id in sqlite_seasons:
                    series_id_from_season, season_number = sqlite_seasons[sqlite_season_id]
                    
                    # Get the PostgreSQL season ID
                    pg_season_id = pg_seasons.get((series_id, season_number))
                    
                    if pg_season_id:
                        # Handle empty release dates
                        release_date = episode[5]
                        if release_date == '' or release_date is None:
                            release_date = None
                        
                        episodes_to_insert.append((
                            series_id,
                            pg_season_id,
                            episode[2],  # episode_number
                            episode[3],  # title
                            episode[4],  # overview
                            release_date,  # release_date
                            episode[6],  # rating
                            episode[7]   # poster_path
                        ))
                    else:
                        skipped += 1
                else:
                    skipped += 1
            
            if episodes_to_insert:
                insert_query = '''
                    INSERT INTO episodes (series_id, season_id, episode_number, title, 
                                        overview, release_date, rating, poster_path)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (series_id, season_id, episode_number) DO NOTHING
                '''
                
                execute_batch(pg_cursor, insert_query, episodes_to_insert, page_size=100)
                pg_conn.commit()
                
                print(f"✓ Migrated {len(episodes_to_insert)} episodes successfully!")
                if skipped > 0:
                    print(f"⚠ Skipped {skipped} episodes (season not found)")
            else:
                print("⚠ No valid episodes to migrate")
            
            pg_cursor.close()
        else:
            print("⚠ No episodes to migrate")
            
    except Exception as e:
        print(f"✗ Error migrating episodes: {e}")
        pg_conn.rollback()
    finally:
        sqlite_conn.close()
        pg_conn.close()

def verify_migration():
    """Verify migration results"""
    try:
        sqlite_conn = sqlite3.connect('movies.db')
        pg_conn = psycopg2.connect(**DB_CONFIG)
        
        sqlite_cursor = sqlite_conn.cursor()
        pg_cursor = pg_conn.cursor()
        
        print("\n" + "=" * 80)
        print("MIGRATION VERIFICATION")
        print("=" * 80)
        
        tables = ['movies', 'series', 'seasons', 'episodes']
        
        for table in tables:
            sqlite_cursor.execute(f"SELECT COUNT(*) FROM {table}")
            sqlite_count = sqlite_cursor.fetchone()[0]
            
            pg_cursor.execute(f"SELECT COUNT(*) FROM {table}")
            pg_count = pg_cursor.fetchone()[0]
            
            status = "✓" if pg_count > 0 else "⚠"
            print(f"{status} {table.upper()}: SQLite={sqlite_count:,} → PostgreSQL={pg_count:,}")
        
        print("=" * 80)
        
        sqlite_conn.close()
        pg_conn.close()
        
    except Exception as e:
        print(f"Error during verification: {e}")

def main():
    """Run all migrations"""
    print("\n" + "=" * 80)
    print("STARTING MIGRATION FROM SQLite TO PostgreSQL")
    print("=" * 80)
    
    print("\n1️⃣  Migrating movies...")
    migrate_movies()
    
    print("\n2️⃣  Migrating series...")
    migrate_series()
    
    print("\n3️⃣  Migrating seasons...")
    migrate_seasons()
    
    print("\n4️⃣  Migrating episodes...")
    migrate_episodes()
    
    verify_migration()
    
    print("\n" + "=" * 80)
    print("✅ MIGRATION COMPLETED!")
    print("=" * 80)

if __name__ == "__main__":
    main()