namespace EbayClone.dto.UserManagement.Response
{
    public class UserRespone
    {
        public int Id { get; set; }
        public string Name { get; set; }
        public string Email { get; set; }
        public string AvatarUrl { get; set; }
        public string Role { get; set; }
        public int Status { get; set; }
        public bool IsTracking { get; set; }
        public string? PhoneNumber { get; set; }
    }
}
