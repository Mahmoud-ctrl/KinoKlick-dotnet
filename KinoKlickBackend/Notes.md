Before (Old Approach):
Controller → Database directly
```
- Controller had ALL the logic (HTTP handling + business rules + database queries)
- Hard to test, hard to change, everything mixed together

**After (New Approach):**
```
Controller → Service → Repository → Database
Why It's Better:

Separation of Concerns - Each layer has ONE job:

Controller: Handle HTTP requests/responses only
Service: Business logic (sorting, filtering, combining data)
Repository: Talk to database


Easier Testing - You can test each piece separately:

Mock the repository when testing service
Mock the service when testing controller
No need for a real database in tests


Reusability - Need movie data in a different controller? Just inject the IMovieService. Don't rewrite the query.
Easier to Change - Want to switch from PostgreSQL to MongoDB? Just change the repository. Services and controllers stay the same.
Cleaner Code - Each file is smaller and focused on one thing

Real Example:

Old: 50-line controller method with database queries, sorting, filtering
New: 5-line controller → calls service → service calls repository

Each piece is easy to understand and maintain