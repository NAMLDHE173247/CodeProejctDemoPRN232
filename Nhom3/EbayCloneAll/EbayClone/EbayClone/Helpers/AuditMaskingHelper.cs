using EbayClone.dto.Attributes;

namespace EbayClone.Helpers
{
    public static class AuditMaskingHelper
    {
        public static object? MaskValue(object? value, AuditSensitiveAttribute? attr)
        {
            if (value == null) return null;
            if (attr == null) return value;

            if (attr.RedactFully)
                return "[REDACTED]";

            var raw = value.ToString();
            if (string.IsNullOrWhiteSpace(raw))
                return raw;

            return attr.MaskType switch
            {
                AuditMaskType.None => raw,
                AuditMaskType.Full => "[MASKED]",
                AuditMaskType.Email => MaskEmail(raw),
                AuditMaskType.Phone => MaskPhone(raw),
                AuditMaskType.Last4 => MaskLast4(raw, attr.MaskChar),
                AuditMaskType.Custom => MaskCustom(raw, attr.PrefixVisible, attr.SuffixVisible, attr.MaskChar),
                _ => "[MASKED]"
            };
        }

        public static string MaskEmail(string email)
        {
            var atIndex = email.IndexOf('@');
            if (atIndex <= 1) return "***@***";

            var name = email[..atIndex];
            var domain = email[(atIndex + 1)..];

            var visible = Math.Min(3, name.Length);
            return name[..visible] + "***@" + domain;
        }

        public static string MaskPhone(string phone)
        {
            if (phone.Length <= 5) return "***";
            return MaskCustom(phone, 3, 3, '*');
        }

        public static string MaskLast4(string value, char maskChar = '*')
        {
            if (string.IsNullOrEmpty(value)) return value;
            if (value.Length <= 4) return new string(maskChar, value.Length);

            return new string(maskChar, value.Length - 4) + value[^4..];
        }

        public static string MaskCustom(string value, int prefixVisible, int suffixVisible, char maskChar = '*')
        {
            if (string.IsNullOrEmpty(value)) return value;

            if (prefixVisible < 0) prefixVisible = 0;
            if (suffixVisible < 0) suffixVisible = 0;

            if (prefixVisible + suffixVisible >= value.Length)
                return new string(maskChar, value.Length);

            var middleLength = value.Length - prefixVisible - suffixVisible;

            return value[..prefixVisible]
                   + new string(maskChar, middleLength)
                   + value[(value.Length - suffixVisible)..];
        }
    }
}