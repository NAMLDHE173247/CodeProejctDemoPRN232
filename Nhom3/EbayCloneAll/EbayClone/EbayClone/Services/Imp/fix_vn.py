import re

file_path = r'Services\Imp\DisputeBuyerSellerService.cs'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# The file has mojibake (Latin-1 bytes decoded as UTF-8).
# We fix by replacing the garbled sequences with correct Vietnamese.

replacements = [
    # BuyerRespondAsync - broken duplicate lines cleanup
    (
        '                // Seller cÄ3 3 ngÄ yÂ ä·ÂÆÂ¸ cung cáº¥p tracking\r\n'
        '                // Seller có 3 ngày để cung cấp tracking\r\n',
        '                // Seller có 3 ngày để cung cấp tracking\r\n'
    ),
    # Remove the broken stray line
    (
        '            }                await LogActionAsync(disputeId, buyerId, "Buyer Ch\u1ecdn Ti\u1ebfp T\u1ee5c \u0110\u1ee3i",\r\n'
        '                    "Seller c\u00f3 3 ng\u00e0y \u0111\u1ec3 cung c\u1ea5p th\u00f4ng tin tracking.");\r\n'
        '            }\r\n',
        '            }\r\n'
    ),
    # RequestRefund garbled comment
    (
        '// RequestRefund â€" buyer sáº½ nháº­n hoÄ n tiá»n Ä\'áº§y Ä\'á»§ bao gá»"m phÄ­ váº­n chuyá»ÆÂ¸n ban Ä\'áº§u',
        '// RequestRefund \u2014 buyer s\u1ebd nh\u1eadn ho\u00e0n ti\u1ec1n \u0111\u1ea7y \u0111\u1ee7 bao g\u1ed3m ph\u00ed v\u1eadn chuy\u1ec3n ban \u0111\u1ea7u'
    ),
    # LogAction strings garbled
    ('Buyer Y\u0102\u00aau C\u00e1\u00ba\u00a7u Ho\u0102 n Ti\u00e1\u00bbn', 'Buyer Y\u00eau C\u1ea7u Ho\u00e0n Ti\u1ec1n'),
    ('Buyer y\u0102\u00aau c\u00e1\u00ba\u00a7u ho\u0102 n ti\u00e1\u00bbn', 'Buyer y\u00eau c\u1ea7u ho\u00e0n ti\u1ec1n'),
    ('\u00c4\'\u00e1\u00ba\u00a7y \u00c4\'\u00e1\u00bb\u00a7 bao g\u00e1\u00bb"m ph\u0102\u00ad v\u00e1\u00ba\u00adn chuy\u00e1\u00bb\u0192n ban \u00c4\'\u00e1\u00ba\u00a7u', '\u0111\u1ea7y \u0111\u1ee7 bao g\u1ed3m ph\u00ed v\u1eadn chuy\u1ec3n ban \u0111\u1ea7u'),
    # EscalateToAdmin
    ('Buyer Nh\u00e1\u00bb\u00a3 Admin Can Thi\u00e1\u00bb\u0087p', 'Buyer Nh\u1eddi Admin Can Thi\u1ec7p'),
    ('Hai b\u00c4\u00aan kh\u00c4\u00b4ng gi\u00e1\u00ba\u00a3i quy\u00e1\u00ba\u00bft \u00c4\'\u00c6\u00b0\u00e1\u00bb\u00a3c trong 3 ng\u00c4 y', 'Hai b\u00ean kh\u00f4ng gi\u1ea3i quy\u1ebft \u0111\u01b0\u1ee3c trong 3 ng\u00e0y'),
    # BuyerChooseEscalation
    ('Buyer Ch\u00e1\u00ba\u00a5p Nh\u00e1\u00ba\u00adn K\u00e1\u00ba\u00bft Qu\u00e1\u00ba\u00a3 Admin', 'Buyer Ch\u1ea5p Nh\u1eadn K\u1ebft Qu\u1ea3 Admin'),
    ('Buyer \u00c4\'\u00e1\u00bb"ng \u00c3\u00bd v\u00e1\u00bb\u009bi quy\u00e1\u00ba\u00bft \u00c4\'\u00e1\u00bb\u008bnh c\u00e1\u00bb\u00a7a Admin', 'Buyer \u0111\u1ed3ng \u00fd v\u1edbi quy\u1ebft \u0111\u1ecbnh c\u1ee7a Admin'),
    ('Buyer Ti\u00e1\u00ba\u00bfp T\u00e1\u00bb\u00a5c Tranh Ch\u00e1\u00ba\u00a5p (Kh\u00c4\u00a1ng C\u00c4\u00a1o)', 'Buyer Ti\u1ebfp T\u1ee5c Tranh Ch\u1ea5p (Kh\u00e1ng C\u00e1o)'),
    ('Buyer kh\u00c4\u00b4ng \u00c4\'\u00e1\u00bb"ng \u00c3\u00bd v\u00e1\u00bb\u009bi quy\u00e1\u00ba\u00bft \u00c4\'\u00e1\u00bb\u008bnh Admin', 'Buyer kh\u00f4ng \u0111\u1ed3ng \u00fd v\u1edbi quy\u1ebft \u0111\u1ecbnh Admin'),
    # Seller tracking
    ('Seller Cung C\u00e1\u00ba\u00a5p Tracking', 'Seller Cung C\u1ea5p Tracking'),
    ('Seller G\u00e1\u00bb\u00adi H\u00c4\u0082ng Thay Th\u00e1\u00ba\u00bfp', 'Seller G\u1eedi H\u00e0ng Thay Th\u1ebf'),
    ('Seller \u00c4\'\u00c4\u0082\u00a3 g\u00e1\u00bb\u00a7i s\u00e1\u00ba\u00a3n ph\u00e1\u00ba\u00a9m thay th\u00e1\u00ba\u00bfp cho Buyer', 'Seller \u0111\u00e3 g\u1eedii s\u1ea3n ph\u1ea9m thay th\u1ebf cho Buyer'),
    # SellerContactBuyer
    ('Seller Li\u00c4\u00aan H\u00e1\u00bb\u0087 Buyer', 'Seller Li\u00ean H\u1ec7 Buyer'),
    ('Buyer Li\u00c4\u00aan H\u00e1\u00bb\u0087 Seller', 'Buyer Li\u00ean H\u1ec7 Seller'),
    # SellerRefundResponse
    ('Seller Ch\u00e1\u00bb\u00a9ng Minh \u00c4\u00c4\u0082\u00a3 G\u00e1\u00bb\u00adi H\u00c4\u0082ng', 'Seller Ch\u1ee9ng Minh \u0110\u00e3 G\u1eedi H\u00e0ng'),
    ('Seller c\u00c4\u00b3 b\u00e1\u00ba\u00b1ng ch\u00e1\u00bb\u00a9ng h\u00c4\u0082ng \u00c4\'\u00c4\u0082\u00a3 \u00c4\'\u00c6\u00b0\u00e1\u00bb\u00a3c chuy\u00e1\u00bb\u0192n \u00c4\'i \u00c4\'\u00c4\u00bbng', 'Seller c\u00f3 b\u1eb1ng ch\u1ee9ng h\u00e0ng \u0111\u00e3 \u0111\u01b0\u1ee3c chuy\u1ec3n \u0111i \u0111\u00fang'),
    ('Seller Ch\u00e1\u00ba\u00a5p Nh\u00e1\u00ba\u00adn Ho\u00c4\u0082n Ti\u00e1\u00bbn', 'Seller Ch\u1ea5p Nh\u1eadn Ho\u00e0n Ti\u1ec1n'),
    ('Seller \u00c4\'\u00e1\u00bb"ng \u00c3\u00bd ho\u00c4\u0082n ti\u00e1\u00bbn \u00c4\'\u00e1\u00ba\u00a7y \u00c4\'\u00e1\u00bb\u00a7 cho Buyer', 'Seller \u0111\u1ed3ng \u00fd ho\u00e0n ti\u1ec1n \u0111\u1ea7y \u0111\u1ee7 cho Buyer'),
    ('Seller \u00c4\u00e1\u00bb\u0082 Xu\u00e1\u00ba\u00a5t Ho\u00c4\u0082n M\u00e1\u00bb\u0099t Ph\u00e1\u00ba\u00a7n', 'Seller \u0110\u1ec1 Xu\u1ea5t Ho\u00e0n M\u1ed9t Ph\u1ea7n'),
    ('Seller T\u00e1\u00bb\u00ab Ch\u00e1\u00bb\u00b3i Ho\u00c4\u0082n Ti\u00e1\u00bbn', 'Seller T\u1eeb Ch\u1ed1i Ho\u00e0n Ti\u1ec1n'),
    ('Kh\u00c4\u00b4ng cung c\u00e1\u00ba\u00a5p l\u00c3\u00bd do', 'Kh\u00f4ng cung c\u1ea5p l\u00fd do'),
    # Admin
    ('Admin T\u00e1\u00bb\u00ab Ch\u00e1\u00bb\u00b3i Ho\u00c4\u0082n Ti\u00e1\u00bbn Buyer', 'Admin T\u1eeb Ch\u1ed1i Ho\u00e0n Ti\u1ec1n Buyer'),
    ('Admin H\u00e1\u00bb\u00a3n Ti\u00e1\u00bbn Buyer', 'Admin Ho\u00e0n Ti\u1ec1n Buyer'),
    ('Admin H\u00e1\u00bb\u00a7y \u00c4\u00c4\u0082\u00a1n H\u00c4\u0082ng', 'Admin H\u1ee7y \u0110\u01a1n H\u00e0ng'),
    ('Admin \u00c3\u0089p Ho\u00c4\u0082n T\u00e1\u00ba\u00a5t \u00c4\u00c4\u0082\u00a1n H\u00c4\u0082ng', 'Admin \u00c9p Ho\u00e0n T\u1ea5t \u0110\u01a1n H\u00e0ng'),
    ('Admin Gi\u00e1\u00ba\u00a3i Ph\u00c3\u00b3ng Ti\u00e1\u00bbn Cho Seller', 'Admin Gi\u1ea3i Ph\u00f3ng Ti\u1ec1n Cho Seller'),
    ('Admin Ph\u00e1\u00ba\u00a1t Seller', 'Admin Ph\u1ea1t Seller'),
    ('Admin G\u00e1\u00bb\u00a1 Ph\u00e1\u00ba\u00a1t Seller', 'Admin G\u1ee1 Ph\u1ea1t Seller'),
    # Case closed
    ('Case \u00c4\u00c4\u00b3ng \u00e2\u20ac\u201c H\u00e1\u00ba\u00bft H\u00e1\u00ba\u00a1n Tr\u00e1\u00ba\u00a3 H\u00c4\u0082ng', 'Case \u0110\u00f3ng \u2014 H\u1ebft H\u1ea1n Tr\u1ea3 H\u00e0ng'),
    ('Th\u00c4\u00aem B\u00e1\u00ba\u00b1ng Ch\u00e1\u00bb\u00a9ng', 'Th\u00eam B\u1eb1ng Ch\u1ee9ng'),
    ('H\u00e1\u00bb\u00a7y Tranh Ch\u00e1\u00ba\u00a5p', 'H\u1ee7y Tranh Ch\u1ea5p'),
]

for garbled, correct in replacements:
    content = content.replace(garbled, correct)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Done!")
