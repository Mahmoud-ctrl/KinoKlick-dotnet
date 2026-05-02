import psycopg2
from psycopg2 import sql

# Youtube API
# AIzaSyDtkG_JKByXnBAnr4AIQfKWN-ItfiQMfl8

# PostgreSQL connection parameters
DB_CONFIG = {
    'dbname': 'movies',
    'user': 'postgres',
    'password': '1289',
    'host': 'localhost',
    'port': '5432'
}

def create_tables():
    """Create all tables in PostgreSQL database"""
    try:
        conn = psycopg2.connect(**DB_CONFIG)
        cursor = conn.cursor()
        
        # Create movies table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS movies (
                id INTEGER PRIMARY KEY,
                title TEXT NOT NULL,
                genres TEXT,
                release_date DATE,
                rating REAL,
                duration TEXT,
                overview TEXT,
                poster_path TEXT,
                top_billed_cast TEXT,
                cast_images TEXT,
                top_billed_cast_names TEXT,
                trailer_link TEXT,
                background_image TEXT,
                is_available BOOLEAN DEFAULT true,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create series table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS series (
                id INTEGER PRIMARY KEY,
                title TEXT NOT NULL,
                overview TEXT,
                genres TEXT,
                release_date DATE,
                rating REAL,
                poster_path TEXT,
                top_billed_cast TEXT,
                cast_images TEXT,
                top_billed_cast_names TEXT,
                trailer_link TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # Create seasons table with foreign key
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS seasons (
                id SERIAL PRIMARY KEY,
                series_id INTEGER NOT NULL,
                season_number INTEGER NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (series_id) REFERENCES series (id) ON DELETE CASCADE,
                UNIQUE (series_id, season_number)
            )
        ''')
        
        # Create episodes table with foreign keys
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS episodes (
                id SERIAL PRIMARY KEY,
                series_id INTEGER NOT NULL,
                season_id INTEGER NOT NULL,
                episode_number INTEGER NOT NULL,
                title TEXT,
                overview TEXT,
                release_date DATE,
                rating REAL,
                poster_path TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (season_id) REFERENCES seasons (id) ON DELETE CASCADE,
                FOREIGN KEY (series_id) REFERENCES series (id) ON DELETE CASCADE,
                UNIQUE (series_id, season_id, episode_number)
            )
        ''')

        cursor.execute('''
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                username VARCHAR(50) UNIQUE NOT NULL,
                email VARCHAR(100) UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_login TIMESTAMP,
                is_active BOOLEAN DEFAULT true
            )
        ''')
        
        # Create user watchlist (for movies/series they want to watch)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS user_watchlist (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL,
                movie_id INTEGER,
                series_id INTEGER,
                added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
                FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE,
                CHECK ((movie_id IS NOT NULL AND series_id IS NULL) OR 
                       (movie_id IS NULL AND series_id IS NOT NULL))
            )
        ''')

        cursor.execute('''
            CREATE TABLE IF NOT EXISTS watch_progress (
                id SERIAL PRIMARY KEY,
                user_id INTEGER NOT NULL,
                movie_id INTEGER,
                series_id INTEGER,
                episode_id INTEGER,
                progress_seconds INTEGER DEFAULT 0,
                duration_seconds INTEGER,
                last_watched TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                completed BOOLEAN DEFAULT false,
                FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY (movie_id) REFERENCES movies(id) ON DELETE CASCADE,
                FOREIGN KEY (series_id) REFERENCES series(id) ON DELETE CASCADE,
                FOREIGN KEY (episode_id) REFERENCES episodes(id) ON DELETE CASCADE,
                UNIQUE (user_id, movie_id, episode_id)
            )
        ''')
        
        # Indexes for performance
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_watchlist_user ON user_watchlist(user_id)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_history_user ON viewing_history(user_id)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_progress_user ON watch_progress(user_id)')
        
        
        # Create indexes for better query performance
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_movies_rating ON movies(rating DESC)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_series_rating ON series(rating DESC)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_seasons_series_id ON seasons(series_id)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_episodes_series_id ON episodes(series_id)')
        cursor.execute('CREATE INDEX IF NOT EXISTS idx_episodes_season_id ON episodes(season_id)')
        
        conn.commit()
        print("All tables created successfully!")
        
    except Exception as e:
        print(f"Error creating tables: {e}")
        if conn:
            conn.rollback()
    finally:
        if cursor:
            cursor.close()
        if conn:
            conn.close()

if __name__ == "__main__":
    create_tables()