// DTOs
public class UpdateProgressDto
{
    public int? MovieId { get; set; }
    public int? EpisodeId { get; set; }
    public int ProgressSeconds { get; set; }
    public int DurationSeconds { get; set; }
}