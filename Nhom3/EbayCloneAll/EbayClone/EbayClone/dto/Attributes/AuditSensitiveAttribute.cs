using System;

namespace EbayClone.dto.Attributes
{
    [AttributeUsage(AttributeTargets.Property, AllowMultiple = false)]
    public class AuditSensitiveAttribute : Attribute
    {
        public AuditMaskType MaskType { get; set; } = AuditMaskType.Full;

        // true thì không lưu raw protected, chỉ để [REDACTED]
        public bool RedactFully { get; set; } = false;

        public int PrefixVisible { get; set; } = 0;
        public int SuffixVisible { get; set; } = 0;
        public char MaskChar { get; set; } = '*';

        public AuditSensitiveAttribute()
        {
        }

        public AuditSensitiveAttribute(AuditMaskType maskType)
        {
            MaskType = maskType;
        }
    }
}