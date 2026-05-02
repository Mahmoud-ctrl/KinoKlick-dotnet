import sqlite3

def inspect_sqlite_database():
    """Inspect SQLite database structure and sample data"""
    conn = sqlite3.connect('movies.db')
    cursor = conn.cursor()
    
    # Get all tables
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")
    tables = cursor.fetchall()
    
    print("=" * 80)
    print("SQLITE DATABASE STRUCTURE")
    print("=" * 80)
    
    for table in tables:
        table_name = table[0]
        print(f"\n📋 TABLE: {table_name}")
        print("-" * 80)
        
        # Get column info
        cursor.execute(f"PRAGMA table_info({table_name})")
        columns = cursor.fetchall()
        
        print(f"{'Column':<30} {'Type':<15} {'NotNull':<10} {'Default':<15} {'PK'}")
        print("-" * 80)
        for col in columns:
            print(f"{col[1]:<30} {col[2]:<15} {col[3]:<10} {str(col[4]):<15} {col[5]}")
        
        # Get row count
        cursor.execute(f"SELECT COUNT(*) FROM {table_name}")
        count = cursor.fetchone()[0]
        print(f"\nTotal rows: {count:,}")
        
        # Show sample row
        if count > 0:
            cursor.execute(f"SELECT * FROM {table_name} LIMIT 1")
            sample = cursor.fetchone()
            cursor.execute(f"PRAGMA table_info({table_name})")
            columns = cursor.fetchall()
            
            print("\nSample row:")
            for i, col in enumerate(columns):
                value = sample[i] if sample[i] is not None else "NULL"
                if isinstance(value, str) and len(value) > 100:
                    value = value[:100] + "..."
                print(f"  {col[1]}: {value}")
    
    conn.close()

if __name__ == "__main__":
    inspect_sqlite_database()