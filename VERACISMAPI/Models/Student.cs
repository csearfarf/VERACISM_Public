namespace VERACISMAPI.Models;

public class Student
{
    public long StudentId { get; set; }
    public int TenantId { get; set; }
    public string ExternalReference { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string StudentNumber { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}

public class CreateStudentRequest
{
    public string StudentNumber { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string? ExtRef { get; set; }
}

public class UpdateStudentRequest
{
    public string? StudentNumber { get; set; }
    public string? FullName { get; set; }
    public string? ExtRef { get; set; }
    public bool? IsActive { get; set; }
}
