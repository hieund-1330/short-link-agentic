# Feature Specification: Tạo Link Rút Gọn

**Feature Branch**: `01-url-shortening`  
**Created**: 2025-12-31  
**Status**: Draft  
**Input**: User description: "Tạo link rút gọn"

## Clarifications

### Session 2025-12-31
- Q: Độ dài của Short URL nên bao nhiêu? → A: 6 ký tự (cân bằng giữa 62^6 combinations)
- Q: Custom alias nên có độ dài bao nhiêu? → A: 3-20 ký tự (cân bằng flexibility và usability)
- Q: Short URLs expiration policy? → A: Không expiration - Tồn tại vĩnh viễn đến khi xóa

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Tạo URL ngắn từ URL dài (Priority: P1)

Là một người dùng, tôi muốn nhập một URL dài để hệ thống tạo ra một đường link ngắn dễ chia sẻ.

**Why this priority**: Đây là chức năng cốt lõi của hệ thống, là MVP cơ bản nhất để người dùng sử dụng dịch vụ.

**Independent Test**: Có thể test độc lập bằng cách nhập URL dài và nhận về short URL, không cần các tính năng khác.

**Acceptance Scenarios**:

1. **Given** Người dùng truy cập trang tạo link, **When** nhập một URL hợp lệ và nhấn tạo, **Then** hệ thống trả về một short URL duy nhất.
2. **Given** Người dùng nhận được short URL, **When** copy và chia sẻ, **Then** người khác có thể truy cập được.
3. **Given** Người dùng nhập URL không hợp lệ, **When** nhấn tạo, **Then** hệ thống hiển thị thông báo lỗi rõ ràng.

---

### User Story 2 - Tùy chỉnh short URL (Priority: P2)

Là một người dùng, tôi muốn có thể tùy chỉnh phần cuối của short URL để dễ nhớ hơn.

**Why this priority**: Tăng tính cá nhân hóa và giúp người dùng tạo link dễ nhớ, nhưng không phải là yêu cầu bắt buộc cho MVP.

**Independent Test**: Có thể test bằng cách nhập custom alias và kiểm tra hệ thống chấp nhận/từ chối.

**Acceptance Scenarios**:

1. **Given** Người dùng nhập URL dài và custom alias khả dụng, **When** nhấn tạo, **Then** hệ thống tạo short URL với alias tùy chỉnh.
2. **Given** Người dùng nhập custom alias đã tồn tại, **When** nhấn tạo, **Then** hệ thống thông báo alias đã được sử dụng.
3. **Given** Người dùng nhập custom alias không hợp lệ (ký tự đặc biệt), **When** nhấn tạo, **Then** hệ thống hiển thị lỗi định dạng.

---

### Edge Cases

- Điều gì xảy ra khi người dùng nhập URL quá dài ( > 2000 ký tự)?
- Hệ thống xử lý như thế nào khi tạo URL trùng lặp?
- Khi hết các short code khả dụng thì sao?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST chấp nhận URL dài từ người dùng và tạo ra short URL duy nhất.
- **FR-002**: System MUST validate định dạng URL trước khi tạo short link.
- **FR-003**: System MUST đảm bảo short URL generated là duy nhất và không trùng lặp với short code 6 ký tự.
- **FR-004**: System MUST lưu mapping giữa short code và URL gốc.
- **FR-005**: System MUST hiển thị thông báo lỗi rõ ràng khi input không hợp lệ.
- **FR-006**: System MUST cho phép copy short URL với một click.
- **FR-007**: System MUST hỗ trợ tùy chọn custom alias cho short URL với độ dài 3-20 ký tự.
- **FR-008**: System MUST kiểm tra custom alias có khả dụng trước khi tạo.
- **FR-009**: System NOT tự động expire short URLs - tồn tại vĩnh viễn đến khi xóa thủ công.

### Key Entities

- **ShortURL**: Đại diện cho một URL rút gọn, chứa short code, URL gốc, ngày tạo, số lượt click.
- **URLMapping**: Lưu trữ mối quan hệ giữa short code và URL gốc để lookup nhanh.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Người dùng có thể tạo short URL thành công trong dưới 5 giây.
- **SC-002**: 99.9% short URLs được tạo là duy nhất không trùng lặp.
- **SC-003**: 95% người dùng có thể tạo link thành công ngay lần thử đầu tiên.
- **SC-004**: Hệ thống xử lý được 100 requests tạo link/giây mà không có degradation.
- **SC-005**: Tỷ lệ click-through của short URLs đạt trung bình 60% trong 24h đầu tiên.
