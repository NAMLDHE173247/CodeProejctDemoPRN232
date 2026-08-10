using EbayClone.dto.Attributes;
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
[AuditTrack]
[Table("Promotion")]
public class Promotion
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(50)]
    public string Code { get; set; }

    [Required]
    [MaxLength(200)]
    public string Name { get; set; }

    [Required]
    [MaxLength(50)]
    public string Type { get; set; }

    [Required]
    [MaxLength(20)]
    public string OwnerType { get; set; }

    public int? OwnerId { get; set; }

    [Required]
    [MaxLength(20)]
    public string Status { get; set; }

    public int Priority { get; set; }

    public DateTime StartAt { get; set; }

    public DateTime EndAt { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal BudgetTotal { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal BudgetUsed { get; set; }

    [Column(TypeName = "decimal(18,2)")]
    public decimal? ConditionValue { get; set; }

    public bool IsStackable { get; set; }

    [MaxLength(50)]
    public string Group { get; set; }

    public DateTime CreatedAt { get; set; }

    [MaxLength(100)]
    public string CreatedBy { get; set; }
}
