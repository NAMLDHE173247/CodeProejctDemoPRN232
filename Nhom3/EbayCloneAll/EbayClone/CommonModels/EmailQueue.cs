using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace CommonModels
{
        public record SendEmailRequest(
            string ToEmail,
            string Subject,
            string Body,
            int Priority // 1: Thấp, 5: Trung bình, 10: Cao
        );
}
