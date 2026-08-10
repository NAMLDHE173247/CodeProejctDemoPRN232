using EbayClone.Controllers.Statistic;
using EbayClone.dto;
using System.Text;

namespace EbayClone.Ulties
{
    public class Ulti<T>
    {
        public static List<T> Paging(List<T> list, int page,int size, out int totalItems, out int totalPages)
        {
            totalItems = list?.Count ?? 0;
            totalPages = (int)Math.Ceiling(totalItems / (double)size);
            return list
                .Skip((page - 1) * size)
                .Take(size)
                .ToList();
        }
        public static List<string> GetTimelineToNow(DateOnly start, string period)
        {
            List<string> timeline = new List<string>();
            DateTime startDate = start.ToDateTime(TimeOnly.MinValue);
            DateTime now = DateTime.Now;

            if (period == "week")
            {
                int offset = (int)startDate.DayOfWeek - (int)DayOfWeek.Monday;
                if (offset < 0) offset += 7;
                DateTime current = startDate.AddDays(-offset).Date;

                while (current <= now)
                {
                    timeline.Add(current.ToString("dd/MM"));
                    current = current.AddDays(7);
                }
            }
            else if (period == "month")
            {
                DateTime current = new DateTime(startDate.Year, startDate.Month, 1);
                while (current <= now)
                {
                    timeline.Add(current.ToString("MM/yyyy"));
                    current = current.AddMonths(1);
                }
            }
            else // year
            {
                DateTime current = new DateTime(startDate.Year, 1, 1);
                while (current <= now)
                {
                    timeline.Add(current.ToString("yyyy"));
                    current = current.AddYears(1);
                }
            }

            return timeline;
        }
        public static DateTime GetFirstDayOfWeek(DateOnly start)
        {
            DateTime inputDate = start.ToDateTime(TimeOnly.MinValue);

            // 2. Tìm ngày Thứ Hai của tuần chứa selectedDate
            // DayOfWeek: Sunday=0, Monday=1, ..., Saturday=6
            // Nếu là Thứ 2 (1) -> offset = 0. Nếu là CN (0) -> offset = 6.
            int offset = (int)inputDate.DayOfWeek - (int)DayOfWeek.Monday;
            if (offset < 0) offset += 7; // Xử lý trường hợp Chủ Nhật

            DateTime startOfFirstWeek = inputDate.AddDays(-offset).Date;
            return startOfFirstWeek;
        }
        public static string Normalize(string text)
        {
            if (string.IsNullOrWhiteSpace(text)) return string.Empty;

            // Chuyển về chữ thường
            text = text.ToLower().Trim();

            // Khử dấu tiếng Việt
            string[] forms = { "aàảãáạăằẳẵắặâầẩẫấậ", "dđ", "eèẻẽéẹêềểễếệ", "iìỉĩíị", "oòỏõóọôồổỗốộơờởỡớợ", "uùủũúụưừửữứự", "yỳỷỹýỵ" };
            foreach (var form in forms)
            {
                for (int i = 1; i < form.Length; i++)
                    text = text.Replace(form[i], form[0]);
            }

            // Thay thế ký tự đặc biệt bằng khoảng trắng
            var sb = new StringBuilder();
            foreach (char c in text)
            {
                if (char.IsLetterOrDigit(c)) sb.Append(c);
                else sb.Append(' ');
            }
            return sb.ToString();
        }

        public static HashSet<string> Tokenize(string name, string description)
        {
            string combined = Normalize($"{name} {description}");
            // Tách từ theo khoảng trắng và lấy các từ có nghĩa (>1 ký tự)
            return combined.Split(' ', StringSplitOptions.RemoveEmptyEntries)
                           .Where(w => w.Length > 1)
                           .ToHashSet();
        }
    }
}
