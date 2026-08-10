using EbayClone.dto.Attributes;

namespace EbayClone.Model
{
    public class RefreshToken
    {
        public int Id { get; set; }

        public string? Token { get; set; }

        public DateTime? ExpireTime { get; set; }

        public bool? IsEnable { get; set; }

        public int? UserId { get; set; }

        public virtual User? User { get; set; }
        public string IpLocate { get; set; }
    }
}
